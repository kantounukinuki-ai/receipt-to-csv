# 領収書抽出 モデル比較ベンチマーク

Opus 4.8 / Sonnet 4.6 / Haiku 4.5 を **完全に同一の条件**（同じ画像・システムプロンプト・JSONスキーマ）で走らせ、
項目別の正答率と 1 スキャンあたりのコスト（$/scan）を比較する。目的は「**実用精度を保てる最も安いモデル**」の選定。

システムプロンプトとスキーマは本番実装 `src/app/api/extract/route.ts` を写経している。
**route.ts を変更したら run-benchmark.mjs 内の SYSTEM_PROMPT / RECEIPT_SCHEMA も同期すること。**

## 手順

### 1. テスト画像を用意（人手・重要）
`scripts/model-benchmark/images/` に領収書画像を **10〜20枚** 置く（.jpg / .jpeg / .png / .webp）。
バリエーションを持たせる：レシート型／手書き／感熱紙のかすれ／インボイス番号(T+13桁)入り／
軽減税率(8%)混在／高額／複数店舗／画質の粗いもの、など実運用で来そうなパターン。

### 2. 正解データ（ground truth）を作る（人手・重要）
`ground-truth.example.json` を `ground-truth.json` にコピーし、各画像について人が目視で正解を記入する。

```
キー   = images/ 内のファイル名（例 "receipt-01.jpg"）
値     = { date, amount, payee, account, registrationNumber, taxRate, taxAmount }
```

- `date`: `YYYY-MM-DD`（和暦は西暦へ）
- `amount`: 税込総額の整数（円）
- `taxRate`: `"10%" / "8%" / "10%・8%" / "対象外" / ""`
- 登録番号・消費税額が無い領収書は `""` / `0`
- `account`（勘定科目）はAIの推測なので **参考値**（重み低め）

### 3. 実行（※実際のAPI課金が発生）
```bash
node scripts/model-benchmark/run-benchmark.mjs
```
- `ANTHROPIC_API_KEY` は `.env.local` から自動読込。
- 画像枚数 × 3モデル回のAPI呼び出しが走る（例: 15枚 → 45回）。
- 標準出力に進捗＋比較表、`results.json` に全明細（各モデルの抽出結果・トークン・$）を保存。

## 採点方式（重み付け）

| 項目 | 重み | 一致判定 |
|---|---|---|
| 金額 `amount` | **致命的** | 整数の完全一致 |
| 日付 `date` | **致命的** | 正規化後の完全一致 |
| 支払先 `payee` | 重要 | 空白除去・全角半角正規化後の一致 |
| 登録番号 `registrationNumber` | 重要 | 正規化後の完全一致 |
| 税率 `taxRate` | 重要 | 完全一致 |
| 消費税額 `taxAmount` | 重要 | 整数の完全一致 |
| 勘定科目 `account` | 参考 | 完全一致（AIの推測なので許容度高） |

## 判定基準
致命的項目（金額・日付）の正答率が **Opus 比 -2%以内かつ絶対値で高水準** を満たす中で、
最も安いモデルを採用。落ちるなら Sonnet、それも落ちるなら Opus 継続。

## 料金（USD / 1M tokens・claude-api 準拠）
| モデル | 入力 | 出力 |
|---|---|---|
| Opus 4.8 | $5 | $25 |
| Sonnet 4.6 | $3 | $15 |
| Haiku 4.5 | $1 | $5 |

$/scan は各レスポンスの実 `usage`（画像トークンを含む実測値）から算出する。

> 注: 1画像に複数領収書が写っている場合は先頭1件のみ採点する（`results.json` に `_multi` として枚数を記録）。
> 純粋なモデル比較のため、1画像=1領収書の画像を推奨。
