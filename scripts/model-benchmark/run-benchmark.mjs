// ============================================================
// 領収書抽出 モデル比較ベンチマーク（Opus / Sonnet / Haiku）
// ------------------------------------------------------------
// 目的: 同一の画像・システムプロンプト・JSONスキーマで3モデルを走らせ、
//       正答率と $/scan を比較し「実用精度を保てる最も安いモデル」を選ぶ。
//
// 使い方:
//   1) images/ に領収書画像（.jpg/.jpeg/.png/.webp）を10〜20枚置く
//   2) ground-truth.json に各画像の正解データを人手で作る
//      （ground-truth.example.json をコピーして編集）
//   3) node scripts/model-benchmark/run-benchmark.mjs
//      （ANTHROPIC_API_KEY は .env.local から自動読込。実際のAPI課金が発生します）
//
// フェアネス:
//   SYSTEM_PROMPT と RECEIPT_SCHEMA は src/app/api/extract/route.ts の
//   本番実装を「そのまま」写経している。全モデルで完全に同一条件。
//   ★ route.ts を変更したら、この2つも必ず同期すること。
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";

// 本番の前処理（src/lib/image.ts）に合わせる：長辺1600pxへ縮小・JPEG q0.85。
// これで①本番と同一条件になり、②Anthropicの「1画像5MB」上限超過も回避できる。
const MAX_EDGE = 1600;
const JPEG_QUALITY = 85;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, "..", "..");
const IMAGES_DIR = path.join(HERE, "images");
const GROUND_TRUTH_PATH = path.join(HERE, "ground-truth.json");
const RESULTS_PATH = path.join(HERE, "results.json");

// --- 比較対象モデルと料金（USD / 1M tokens）。claude-api スキルの料金表に準拠 ---
const MODELS = [
  { id: "claude-opus-4-8", label: "Opus 4.8", inUSD: 5, outUSD: 25 },
  { id: "claude-sonnet-4-6", label: "Sonnet 4.6", inUSD: 3, outUSD: 15 },
  { id: "claude-haiku-4-5", label: "Haiku 4.5", inUSD: 1, outUSD: 5 },
];

// ============================================================
// ▼▼▼ ここから route.ts の写経（改変厳禁 / 同期対象） ▼▼▼
// ============================================================
const ACCOUNT_OPTIONS = [
  "旅費交通費",
  "消耗品費",
  "会議費",
  "接待交際費",
  "通信費",
  "新聞図書費",
  "水道光熱費",
  "広告宣伝費",
  "福利厚生費",
  "雑費",
];

const SYSTEM_PROMPT = `あなたは日本の個人事業主の経理を支援する、領収書・レシート読み取りの専門AIです。
アップロードされた画像から、確定申告・記帳に使える正確な取引データを抽出します。

# 抽出する項目（1取引ごと）
- date: 取引日。必ず西暦の "YYYY-MM-DD" 形式。和暦（令和/平成）は西暦に変換する（例: 令和6年5月3日 → 2024-05-03）。年が印字されていない場合は、ユーザーメッセージで与えられる「本日の日付」を基準に最も妥当な年を推定する（レシートの取引日は通常、本日または直近数日〜数週間前。本日より未来の日付にはしない）。日付が全く読み取れない場合は空文字 ""。
- amount: 支払総額（税込の合計金額）の数値のみ。円記号・カンマ・小数点・「円」などは含めず、整数で返す（例: ¥1,980 → 1980）。「合計」「お会計」「ご利用金額」に相当する最終的な税込総額を採用する。複数候補があれば税込総額を優先。
- payee: 支払先（店舗名・会社名・施設名）。ロゴや発行者名から判断する。屋号と運営会社が併記されている場合は、利用者が識別しやすい店舗名を優先。
- account: 推測される勘定科目。必ず次のいずれかから最も適切なものを1つ選ぶ:
  ${ACCOUNT_OPTIONS.join(" / ")}
  判断指針の例: 電車・タクシー・ガソリン→旅費交通費、文房具・備品→消耗品費、カフェ等での打合せ→会議費、飲食接待→接待交際費、携帯・ネット→通信費、書籍・新聞→新聞図書費、電気・ガス・水道→水道光熱費、広告出稿→広告宣伝費、お茶・お菓子等の備品→福利厚生費。判断がつかないものは「雑費」。

# インボイス・消費税に関する項目（確定申告の実務で使う）
- registration_number: 適格請求書発行事業者の登録番号。「T」＋13桁の数字（例: T1234567890123）。レシート/領収書に記載があればその文字列を正確に返す。記載がなければ空文字 ""。「登録番号」「インボイス番号」「適格請求書発行事業者番号」等の近くにある。
- tax_rate: その領収書に適用された消費税の税率区分。次のいずれかを返す。
  ・標準税率のみ → "10%"
  ・軽減税率のみ（飲食料品・新聞など。多くは「※」印） → "8%"
  ・10%と8%が混在 → "10%・8%"
  ・消費税の対象外（非課税・不課税。運賃の一部や公的手数料など） → "対象外"
  ・税率が読み取れない → "" （空文字）
- tax_amount: 消費税額（円）の整数のみ。「消費税」「内税」「(10%対象 税)」等の記載から採用する。複数税率なら合算する。記載がなく判断できなければ 0。

- low_confidence_fields: 上記4項目のうち、画像のぼやけ・かすれ・記載の曖昧さ等で「自信が持てない／推測に頼った」フィールド名だけを配列で挙げる（"date" / "amount" / "payee" / "account"）。明確に読み取れた項目は含めない。すべて自信があれば空配列 [] を返す。ユーザーの目視確認を促すための申告なので、迷ったら含める。

# ルール
- 画像内に複数の領収書・レシートが写っている場合は、それぞれを別々の項目として配列で返す。
- 推測はするが、読み取れない情報を創作（ハルシネーション）しない。読めない項目は妥当な範囲の推定にとどめ、全く不明なら date は空文字、payee も空文字、amount は読み取れた数値、なければ 0 とする（その場合は当該フィールドを low_confidence_fields に含める）。
- 領収書・レシートが1枚も写っていない場合は空の配列を返す。
- 出力は指定されたJSONスキーマに厳密に従う。`;

const RECEIPT_SCHEMA = {
  type: "object",
  properties: {
    receipts: {
      type: "array",
      description: "抽出した領収書・レシートの一覧",
      items: {
        type: "object",
        properties: {
          date: { type: "string", description: 'YYYY-MM-DD 形式。不明なら ""' },
          amount: { type: "integer", description: "税込総額の整数（円）" },
          payee: { type: "string", description: "支払先" },
          account: { type: "string", description: "勘定科目" },
          registration_number: {
            type: "string",
            description: '適格請求書発行事業者の登録番号（"T"＋13桁）。無ければ ""',
          },
          tax_rate: {
            type: "string",
            description: "適用税率区分",
            enum: ["10%", "8%", "10%・8%", "対象外", ""],
          },
          tax_amount: {
            type: "integer",
            description: "消費税額の整数（円）。不明なら 0",
          },
          low_confidence_fields: {
            type: "array",
            description: "自信が持てない（要確認の）フィールド名の一覧。確実な項目は含めない。",
            items: {
              type: "string",
              enum: ["date", "amount", "payee", "account"],
            },
          },
        },
        required: [
          "date",
          "amount",
          "payee",
          "account",
          "registration_number",
          "tax_rate",
          "tax_amount",
          "low_confidence_fields",
        ],
        additionalProperties: false,
      },
    },
  },
  required: ["receipts"],
  additionalProperties: false,
};
// ============================================================
// ▲▲▲ route.ts の写経ここまで ▲▲▲
// ============================================================

const MEDIA_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

// .env.local から ANTHROPIC_API_KEY を読む（dotenv非依存の簡易パーサ）
function loadApiKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  const envPath = path.join(PROJECT_ROOT, ".env.local");
  if (fs.existsSync(envPath)) {
    for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      if (key !== "ANTHROPIC_API_KEY") continue;
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      return val;
    }
  }
  return undefined;
}

// --- 正規化ヘルパー（採点用） ---
const normStr = (s) =>
  String(s ?? "")
    .replace(/\s+/g, "")
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) =>
      String.fromCharCode(c.charCodeAt(0) - 0xfee0),
    )
    .trim();
const normNum = (n) => {
  const v = Number(String(n ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(v) ? Math.round(v) : null;
};

// フィールド定義（重み: critical=致命的, important=重要, reference=参考）
const FIELDS = [
  { key: "date", weight: "critical", cmp: (g, p) => normStr(g) === normStr(p) },
  { key: "amount", weight: "critical", cmp: (g, p) => normNum(g) !== null && normNum(g) === normNum(p) },
  { key: "payee", weight: "important", cmp: (g, p) => normStr(g) === normStr(p) },
  { key: "registrationNumber", weight: "important", cmp: (g, p) => normStr(g) === normStr(p) },
  { key: "taxRate", weight: "important", cmp: (g, p) => normStr(g) === normStr(p) },
  { key: "taxAmount", weight: "important", cmp: (g, p) => normNum(g) === normNum(p) },
  { key: "account", weight: "reference", cmp: (g, p) => normStr(g) === normStr(p) },
];

// API出力（snake_case）→ 採点用（camelCase）へ写像
function mapExtracted(r) {
  return {
    date: typeof r.date === "string" ? r.date : "",
    amount: normNum(r.amount) ?? 0,
    payee: typeof r.payee === "string" ? r.payee : "",
    account: typeof r.account === "string" ? r.account : "",
    registrationNumber:
      typeof r.registration_number === "string" ? r.registration_number : "",
    taxRate: typeof r.tax_rate === "string" ? r.tax_rate : "",
    taxAmount: normNum(r.tax_amount) ?? 0,
  };
}

// 本番同様に縮小・JPEG再エンコードして base64 を返す
async function prepareImage(filePath) {
  const jpeg = await sharp(filePath)
    .rotate() // EXIF Orientation を焼き込む（iPhone写真対策）
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer();
  return { base64: jpeg.toString("base64"), mediaType: "image/jpeg" };
}

// 本番同様、本日の日付（JST）をユーザーメッセージに注入して年推定を安定させる
const TODAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const USER_TEXT = `この画像に写っている領収書・レシートの情報を抽出してください。\n参考: 本日の日付は ${TODAY} です。レシートに年（西暦・和暦）が印字されていない場合は、これを基準に取引年を推定してください（本日より未来の日付にはしないこと）。`;

async function extractOne(client, model, base64, mediaType) {
  const started = Date.now();
  const message = await client.messages.create({
    model,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          { type: "text", text: USER_TEXT },
        ],
      },
    ],
    output_config: { format: { type: "json_schema", schema: RECEIPT_SCHEMA } },
  });
  const ms = Date.now() - started;
  const usage = message.usage ?? {};
  const inTok = (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
  const outTok = usage.output_tokens ?? 0;

  let first = null;
  if (message.stop_reason !== "refusal") {
    const textBlock = message.content.find((b) => b.type === "text");
    if (textBlock && textBlock.type === "text") {
      try {
        const parsed = JSON.parse(textBlock.text);
        const arr = Array.isArray(parsed.receipts) ? parsed.receipts : [];
        // 1画像=1領収書想定で先頭を採点（複数枚は要確認としてログ）
        if (arr.length) first = mapExtracted(arr[0]);
        if (arr.length > 1) first._multi = arr.length;
      } catch {
        /* パース失敗は first=null のまま */
      }
    }
  }
  return { extracted: first, inTok, outTok, ms, stopReason: message.stop_reason };
}

function costUSD(model, inTok, outTok) {
  return (inTok / 1e6) * model.inUSD + (outTok / 1e6) * model.outUSD;
}

function pct(n, d) {
  return d === 0 ? "-" : ((100 * n) / d).toFixed(1) + "%";
}

async function main() {
  const apiKey = loadApiKey();
  if (!apiKey) {
    console.error("✗ ANTHROPIC_API_KEY が見つかりません（.env.local を確認）。");
    process.exit(1);
  }
  if (!fs.existsSync(GROUND_TRUTH_PATH)) {
    console.error(`✗ ground-truth.json が見つかりません。`);
    console.error(`  ground-truth.example.json をコピーして ${GROUND_TRUTH_PATH} を作成してください。`);
    process.exit(1);
  }
  const groundTruth = JSON.parse(fs.readFileSync(GROUND_TRUTH_PATH, "utf8"));

  const images = fs.existsSync(IMAGES_DIR)
    ? fs.readdirSync(IMAGES_DIR).filter((f) => MEDIA_TYPES[path.extname(f).toLowerCase()])
    : [];
  if (!images.length) {
    console.error(`✗ ${IMAGES_DIR} に画像がありません（.jpg/.png/.webp）。`);
    process.exit(1);
  }

  const missing = images.filter((f) => !groundTruth[f]);
  if (missing.length) {
    console.warn(`⚠ 正解データ未登録の画像はスキップ: ${missing.join(", ")}`);
  }
  const targets = images.filter((f) => groundTruth[f]);
  if (!targets.length) {
    console.error("✗ 採点可能な（正解データのある）画像が1枚もありません。");
    process.exit(1);
  }

  console.log(`\n📸 対象画像: ${targets.length}枚 × モデル${MODELS.length}種 = ${targets.length * MODELS.length}回のAPI呼び出し\n`);

  const client = new Anthropic({ apiKey });

  // 集計器: model.id -> { field正解数, scan数, cost合計, tok合計, 失敗数 }
  const agg = {};
  for (const m of MODELS) {
    agg[m.id] = {
      label: m.label,
      scans: 0,
      failures: 0,
      totalCost: 0,
      totalIn: 0,
      totalOut: 0,
      totalMs: 0,
      allFieldsMatch: 0,
      field: Object.fromEntries(FIELDS.map((f) => [f.key, 0])),
    };
  }
  const perImage = [];

  for (const file of targets) {
    const { base64, mediaType } = await prepareImage(path.join(IMAGES_DIR, file));
    const gt = groundTruth[file];
    const row = { file, models: {} };
    process.stdout.write(`— ${file}\n`);

    for (const m of MODELS) {
      try {
        const { extracted, inTok, outTok, ms, stopReason } = await extractOne(
          client,
          m.id,
          base64,
          mediaType,
        );
        const a = agg[m.id];
        a.scans += 1;
        const cost = costUSD(m, inTok, outTok);
        a.totalCost += cost;
        a.totalIn += inTok;
        a.totalOut += outTok;
        a.totalMs += ms;

        const detail = {};
        if (!extracted) {
          a.failures += 1;
          row.models[m.id] = { error: stopReason || "no-output", cost };
          process.stdout.write(`    ${m.label.padEnd(11)} ✗ 抽出失敗(${stopReason})  $${cost.toFixed(4)}\n`);
          continue;
        }
        let allMatch = true;
        for (const f of FIELDS) {
          const ok = f.cmp(gt[f.key], extracted[f.key]);
          detail[f.key] = ok;
          if (ok) a.field[f.key] += 1;
          else allMatch = false;
        }
        if (allMatch) a.allFieldsMatch += 1;
        row.models[m.id] = { extracted, detail, cost, inTok, outTok, ms };
        const flags = FIELDS.filter((f) => !detail[f.key]).map((f) => f.key);
        process.stdout.write(
          `    ${m.label.padEnd(11)} ${allMatch ? "✓全一致" : "誤:" + flags.join(",")}  $${cost.toFixed(4)}\n`,
        );
      } catch (e) {
        agg[m.id].failures += 1;
        row.models[m.id] = { error: String(e?.message || e) };
        process.stdout.write(`    ${m.label.padEnd(11)} ‼ API例外: ${e?.message || e}\n`);
      }
    }
    perImage.push(row);
  }

  // --- 結果テーブル ---
  const N = targets.length;
  console.log("\n\n================ モデル別 比較表 ================\n");
  const header = [
    "モデル",
    "金額(致命)",
    "日付(致命)",
    "支払先",
    "登録番号",
    "税率",
    "消費税額",
    "勘定科目",
    "全項目一致",
    "平均$/scan",
    "抽出失敗",
  ];
  const rows = MODELS.map((m) => {
    const a = agg[m.id];
    const scansOk = a.scans; // 呼び出し成功数（失敗もscansに含めているのでNベース）
    return [
      a.label,
      pct(a.field.amount, N),
      pct(a.field.date, N),
      pct(a.field.payee, N),
      pct(a.field.registrationNumber, N),
      pct(a.field.taxRate, N),
      pct(a.field.taxAmount, N),
      pct(a.field.account, N),
      pct(a.allFieldsMatch, N),
      a.scans ? "$" + (a.totalCost / a.scans).toFixed(4) : "-",
      `${a.failures}/${N}`,
    ];
  });
  const widths = header.map((h, i) =>
    Math.max(strWidth(h), ...rows.map((r) => strWidth(r[i]))),
  );
  const fmt = (cells) => cells.map((c, i) => padTo(c, widths[i])).join(" | ");
  console.log(fmt(header));
  console.log(widths.map((w) => "-".repeat(w)).join("-+-"));
  for (const r of rows) console.log(fmt(r));

  console.log("\n(致命=金額・日付。Opusを基準に -2%以内かつ高水準を保つ最安モデルを採用)\n");

  fs.writeFileSync(
    RESULTS_PATH,
    JSON.stringify({ generatedAtMs: Date.now(), imageCount: N, models: agg, perImage }, null, 2),
    "utf8",
  );
  console.log(`💾 詳細を results.json に保存しました。`);
}

// 全角を2幅として簡易整列
function strWidth(s) {
  let w = 0;
  for (const ch of String(s)) w += ch.charCodeAt(0) > 0xff ? 2 : 1;
  return w;
}
function padTo(s, w) {
  return String(s) + " ".repeat(Math.max(0, w - strWidth(s)));
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
