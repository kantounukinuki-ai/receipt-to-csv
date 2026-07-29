# 領収書らくらくCSV — モバイル（Flutter / iOS先行）

Web版（Next.js / aidevelope.jp）と **`/api/extract`・抽出プロンプト・JSON Schema・Firebase を共有**するモバイルアプリ。
「撮る → 抽出 → アカウントに同期」。**領収書画像は保存せず**、抽出後の構造化データのみ Firestore に保存する。
コードは iOS 固有前提を避けており、後日 Android を同コードで追加できる。

> このディレクトリには `lib/` と設定のみが入っています。**ネイティブのプロジェクト（ios/・android/）と実機ビルドは Mac が必要**です（当開発環境が Windows のため未生成）。以下の手順で生成してください。

## セットアップ（Mac）

### 1. ネイティブ雛形の生成
```bash
cd mobile
flutter create . --platforms=ios,android --org jp.aidevelope --project-name receipt_raku
# 上記が ios/ android/ を生成する。lib/ と pubspec.yaml は本リポジトリのものを使う：
git checkout -- lib pubspec.yaml analysis_options.yaml
flutter pub get
```

### 2. Firebase（Web版と同一プロジェクト）
```bash
dart pub global activate flutterfire_cli
flutterfire configure --project=<web版と同じFirebaseプロジェクトID>
```
- これが `lib/firebase_options.dart`（現在プレースホルダ）を実値で上書きし、iOSに `GoogleService-Info.plist` を追加します。
- Firebase コンソールで **Authentication のメール/Google/Apple** を有効化（Phase 1 の `docs/app-backend-SETUP.md` 参照）。

### 3. iOS 側の設定
- **Sign in with Apple**：Xcode → Signing & Capabilities → 「Sign in with Apple」を追加。Apple Developer で App ID に該当 Capability を付与。
- **Google Sign-In**：`GoogleService-Info.plist` の `REVERSED_CLIENT_ID` を `ios/Runner/Info.plist` の URL Types に追加。
- **カメラ/写真の権限**：`ios/Runner/Info.plist` に説明文を追加：
  ```xml
  <key>NSCameraUsageDescription</key>
  <string>領収書を撮影してデータ化するために使用します。</string>
  <key>NSPhotoLibraryUsageDescription</key>
  <string>保存済みの領収書写真を読み取るために使用します。</string>
  ```

### 4. 実行
```bash
# ローカルWebに向ける場合（任意）
flutter run --dart-define=API_BASE_URL=http://localhost:3000
# 既定は https://aidevelope.jp
flutter run
```

## Apple IAP（サブスク）
- App Store Connect で **自動更新サブスク**を2つ作成し、プロダクトIDを `lib/config.dart` に合わせる：
  - 月額 `jp.aidevelope.receiptraku.monthly`（¥580）
  - 年額 `jp.aidevelope.receiptraku.yearly`（¥3,800）
- **Apple小規模事業者プログラム（15%）** に登録。
- ⚠️ **エンタイトルメント確定はサーバー側が必須**（未実装・要追加）：
  クライアント（`lib/services/iap_service.dart`）は購入を開始・完了させるところまで。
  **`plan="paid"` の確定は、App Store Server Notifications V2 を受けるバックエンド**
  （Next の `/api/apple/notifications` か Cloud Function）でレシート検証し、
  `users/{uid}.plan` を更新する必要があります（Stripe Webhook と同じ集約先）。
  これは次の実装項目です。

## App Store 提出（App Privacy 申告の要点）
- **収集して端末に紐づかない/しない**：領収書画像は Anthropic(Claude API) に解析のため送信するが**保存しない**。
- **収集してアカウントに保存**：抽出後の構造化データ（日付・金額・支払先・勘定科目・登録番号・税率・消費税額）とメールアドレス（認証）。
- プライバシーポリシー/利用規約リンク：アプリ内「設定」から `aidevelope.jp/privacy`・`/terms` を開く。
- サブスクは Apple IAP で提供（外部決済導線は貼らない）。

## 構成
```
lib/
  main.dart / app.dart          … 起動・認証ゲート（ログイン / ゲスト / ホーム）
  config.dart                   … APIベースURL・IAPプロダクトID・無料枠
  firebase_options.dart         … flutterfire で生成（現在プレースホルダ）
  models/receipt.dart           … 抽出データ（API⇔Firestore 変換）
  services/                     … auth / usage / extract_api / receipts_repo / iap
  widgets/receipt_form.dart     … 領収書1件の編集フォーム（要確認ハイライト）
  screens/                      … auth / home(撮影) / result(確認) / receipts(一覧) / settings
```

## 未実装（次の項目）
- Apple IAP のサーバー側エンタイトルメント確定（ASN V2 → `plan="paid"`）。
- Android のストア設定（Google Play Billing 側の対応）。
