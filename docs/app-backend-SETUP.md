# アプリ化バックエンド セットアップ手順（Phase 1）

Web版に Firebase（Auth + Firestore）と `/api/extract` の認証＋無料枠ゲートを載せるための手順。
コードは実装済み。以下は**コンソール操作と環境変数**（＝当方環境では実行できない部分）。

---

## 0. 依存パッケージのインストール（必須・最初に）
当方環境では `npm install` が実行できなかったため、サーバー用 SDK が未導入です。
```bash
npm install firebase-admin
```
（Web/アプリのクライアント側 `firebase` は、ログインUI実装の回で追加します）

導入後にビルド確認：
```bash
npx tsc --noEmit -p tsconfig.json
```

---

## 1. Firebase プロジェクト作成
1. https://console.firebase.google.com/ で新規プロジェクト作成（例: `receipt-raku-csv`）。
2. **Authentication** を有効化し、サインイン方法で以下を ON：
   - メール／パスワード
   - Google
   - Apple（※Apple Developer 登録後に設定。iOSで他ソーシャルを出すなら必須）
3. **Cloud Firestore** を作成（本番モード / ロケーションは `asia-northeast1` 東京 推奨）。

## 2. セキュリティルールの反映
リポジトリの `firestore.rules` を Firestore に適用する。
- 手軽な方法：Firebase コンソール → Firestore → ルール にコピペして「公開」。
- CLI 派：`firebase deploy --only firestore:rules`（`firebase.json` の `firestore.rules` に本ファイルを指定）。

## 3. サーバー資格情報（Admin SDK 用）
Firebase コンソール → プロジェクトの設定 → **サービス アカウント** → 「新しい秘密鍵を生成」で JSON を取得。
その中の3値を環境変数に設定する（**鍵はコミットしない**）：

| 環境変数 | 値（JSON内のキー） |
|---|---|
| `FIREBASE_PROJECT_ID` | `project_id` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` |
| `FIREBASE_PRIVATE_KEY` | `private_key`（改行を `\n` にエスケープして1行で格納） |

任意（未設定なら既定値）：
| 環境変数 | 用途 | 既定 |
|---|---|---|
| `ANON_HASH_SALT` | 匿名カウントのIPハッシュ用ソルト（任意の長い文字列） | `receipt-to-csv` |
| `ANON_DAILY_LIMIT` | 未ログインの1日上限 | `3` |

- **ローカル**：`.env.local` に記載（gitignore 済み）。`FIREBASE_PRIVATE_KEY="-----BEGIN...\n...\n-----END PRIVATE KEY-----\n"` のようにダブルクオートで囲む。
- **本番（Vercel）**：Project → Settings → Environment Variables に3値を追加（Production/Preview）。

> これらが**未設定の間はゲートが無効**（＝現状どおり誰でも匿名利用可）。設定した瞬間に認証＋無料枠が有効化されます。段階移行できるよう、そう設計しています。

## 4. Web クライアント設定値（ログインUI実装回で使用）
Firebase コンソール → プロジェクトの設定 → 全般 → 「ウェブアプリ」を追加して取得する公開設定を、後で以下の環境変数に入れます（公開値なので `NEXT_PUBLIC_` 接頭辞）。
```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```
（この回の実装範囲外。認証UIを作る際に配線します）

## 5. anonUsage の自動削除（推奨）
匿名カウント `anonUsage/{ipHash_YYYY-MM-DD}` は日次で増えるので、TTLで自動削除する。
- Firestore → TTL → コレクション `anonUsage`、フィールド `updatedAt` を指定（数日後に失効）。

## 6. Stripe（Web課金）
月額¥580・年額¥3,800 のサブスク。購入時に Webhook が Firestore の `plan="paid"` を更新する。
1. Stripe ダッシュボードで **商品と価格（Price）** を2つ作成：月額¥580 / 年額¥3,800（通貨JPY・継続）。
2. 環境変数（**シークレットはコミットしない**）：
   | 環境変数 | 値 |
   |---|---|
   | `STRIPE_SECRET_KEY` | シークレットキー（`sk_...`） |
   | `STRIPE_PRICE_MONTHLY` | 月額の price ID（`price_...`） |
   | `STRIPE_PRICE_YEARLY` | 年額の price ID（`price_...`） |
   | `STRIPE_WEBHOOK_SECRET` | 下記Webhookの署名シークレット（`whsec_...`） |
3. **Webhook** を登録：エンドポイント `https://aidevelope.jp/api/stripe/webhook`、対象イベント
   `checkout.session.completed` / `customer.subscription.created` / `customer.subscription.updated` / `customer.subscription.deleted`。
   発行された署名シークレットを `STRIPE_WEBHOOK_SECRET` に設定。
4. `NEXT_PUBLIC_SITE_URL`（または既定 `https://aidevelope.jp`）が success/cancel URL に使われます。
5. 動作確認：`/pricing` でプラン選択 → Stripe Checkout → 決済後 `users/{uid}.plan` が `paid` になり、`/receipts` の残枠が150に。解約時は `free` に戻る。

> 未設定の間は `/pricing` の申込は 503（準備中）を返し、他機能は通常どおり動作します。

---

## データモデル（実装済み）
- `users/{uid}`：`plan`("free"|"paid") / `usageThisMonth` / `usageResetAt` / `subscription?` / `createdAt`
- `users/{uid}/receipts/{id}`：`date` `amount` `payee` `account` `invoiceNumber`(登録番号) `taxRate` `taxAmount` `needsReview` `status`("draft"|"confirmed") `createdAt` `updatedAt`
  - **画像は保存しない**。抽出後の構造化データのみ。
- `anonUsage/{ipHash_日付}`：`count` / `updatedAt`（サーバー専用・クライアント不可）

型の単一情報源：`src/lib/firestore-schema.ts`

---

## `/api/extract` の挙動（実装済み）
1. `Authorization: Bearer <Firebase IDトークン>` を検証（Admin SDK）。
2. 認証ユーザー：`plan`/`usageThisMonth` を確認。free=15・paid=150 を超えたら **402 `quota_exceeded`** を返し **Claudeを呼ばない**。
3. 未ログイン：IP×日で `ANON_DAILY_LIMIT`（既定3）超で **429 `anon_limit`**。
4. 月次リセット：`usageResetAt`（翌月1日 00:00 JST）到達で `usageThisMonth` を0に。
5. 抽出**成功時のみ** `usageThisMonth`（または匿名カウント）を +1。
6. プロンプト・JSON Schema・戻り値（`{ rows }`）は現行を踏襲（Web・アプリ共通の単一実装）。
7. ゲート基盤の障害時は **503**（原価暴走を避けフェイルクローズ）。

### 動作確認（境界テスト）
- free ユーザーで16枚目 → 402 が返り Claude 未呼び出しになること。
- paid（`users/{uid}.plan="paid"` を手動更新）で 151枚目 → 402。
- 未ログインで4回目（既定）→ 429。
- 月替わり（`usageResetAt` を過去日時に手動設定）→ 次リクエストで 0 にリセット。

---

## Phase 1 実装済み
- Firebase基盤（Admin/Client）・Firestoreデータモデル・セキュリティルール
- `/api/extract` 認証＋無料枠ゲート（free15/paid150・月次リセット・匿名IP制限）
- Web：ログインUI（メール/Google/Apple）・同期明細一覧・編集・期間指定CSV書き出し・残枠表示
- Web課金：Stripe（`/pricing`・Checkout・Webhookで `plan="paid"` 集約）
- プライバシーポリシー更新（ログイン時の保存範囲・Firebase・Stripe を明記）

## 次フェーズ（未実装）
- Phase 2：Flutter iOSアプリ（撮影→抽出→同期）、Apple IAP（`plan` フラグに集約）
