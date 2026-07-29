import Anthropic from "@anthropic-ai/sdk";
import { ACCOUNT_OPTIONS, type ReceiptField } from "@/lib/types";
import {
  authenticateUid,
  checkUserQuota,
  consumeUserQuota,
  checkAnonQuota,
  consumeAnonQuota,
} from "@/lib/entitlements";

const VALID_FIELDS: ReceiptField[] = ["date", "amount", "payee", "account"];

export const runtime = "nodejs";
// 画像解析はそれなりに時間がかかるので余裕を持たせる（Vercel等での実行上限に応じて調整）
export const maxDuration = 60;

// モデル比較ベンチマーク（実レシート10枚×3モデル）で、Sonnet 4.6 は
// 致命項目（金額100%・日付）で Opus 4.8 と同精度、かつ約半額だったため既定に採用。
// 環境変数 ANTHROPIC_MODEL で上書き可能（精度最優先なら "claude-opus-4-8"、
// コスト最優先なら "claude-haiku-4-5"）。
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

// Anthropic Vision がサポートする画像形式
const SUPPORTED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

// ============================================================
// AI向けシステムプロンプト（領収書データ化の精度がCVRの前提）
// ============================================================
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

// 構造化出力スキーマ（JSONの妥当性をAPI側で保証）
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
} as const;

type ExtractedReceipt = {
  date: string;
  amount: number;
  payee: string;
  account: string;
  registration_number?: string;
  tax_rate?: string;
  tax_amount?: number;
  low_confidence_fields?: string[];
};

// 税率区分の正規化（想定外の値はそのまま通さず空にする）
const VALID_TAX_RATES = new Set(["10%", "8%", "10%・8%", "対象外", ""]);

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error:
          "サーバーに ANTHROPIC_API_KEY が設定されていません。.env.local を確認してください。",
      },
      { status: 500 },
    );
  }

  let body: { imageBase64?: string; mediaType?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "リクエストの形式が不正です。" }, { status: 400 });
  }

  const { imageBase64, mediaType } = body;
  if (!imageBase64 || !mediaType) {
    return Response.json(
      { error: "画像データが含まれていません。" },
      { status: 400 },
    );
  }
  if (!SUPPORTED_MEDIA_TYPES.has(mediaType)) {
    return Response.json(
      {
        error:
          "対応していない画像形式です。JPEG / PNG / WebP の画像をアップロードしてください。",
      },
      { status: 415 },
    );
  }

  // ============================================================
  // 認証＋無料枠ゲート（★API原価の暴走を防ぐ生命線）
  //  - 認証ユーザー：free=15枚/月・paid=150枚/月（超過ならClaudeを呼ばない）
  //  - 未ログイン：IP×日で少数に抑制
  //  - Firebase未構成時は authenticateUid=null / checkAnonQuota=素通り となり既存挙動を維持
  //  - 消費（インクリメント）は抽出「成功後」のみ（下部で実施）
  // ============================================================
  let uid: string | null = null;
  let anonKey = "";
  try {
    uid = await authenticateUid(req);
    if (uid) {
      const q = await checkUserQuota(uid);
      if (!q.ok) {
        return Response.json(
          {
            error:
              q.plan === "paid"
                ? `今月のご利用が上限（${q.limit}枚）に達しました。フェアユースのため翌月まで少しお待ちください。`
                : `今月の無料枠（${q.limit}枚）を使い切りました。アップグレードすると月${150}枚までご利用いただけます。`,
            code: "quota_exceeded",
            plan: q.plan,
            limit: q.limit,
            used: q.used,
          },
          { status: 402 },
        );
      }
    } else {
      const a = await checkAnonQuota(req);
      if (!a.ok) {
        return Response.json(
          {
            error:
              "無料でお試しいただける回数の上限に達しました。ログインすると毎月15枚まで無料でご利用いただけます。",
            code: "anon_limit",
            limit: a.limit,
          },
          { status: 429 },
        );
      }
      anonKey = a.key;
    }
  } catch (gateError) {
    // ゲート基盤（Firebase/Firestore）の障害時は、原価暴走を避けるため一時停止（フェイルクローズ）。
    console.error("entitlement gate error:", gateError);
    return Response.json(
      { error: "ただいま混み合っています。少し時間をおいて再度お試しください。" },
      { status: 503 },
    );
  }

  const client = new Anthropic({ apiKey });

  // 年が印字されていないレシートの年推定を安定させるため、本日の日付（JST）を渡す。
  // Vercel実行環境はUTCなので、日付境界のズレを避けるため Asia/Tokyo で整形する（en-CA → YYYY-MM-DD）。
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType as
                  | "image/jpeg"
                  | "image/png"
                  | "image/gif"
                  | "image/webp",
                data: imageBase64,
              },
            },
            {
              type: "text",
              text: `この画像に写っている領収書・レシートの情報を抽出してください。\n参考: 本日の日付は ${today} です。レシートに年（西暦・和暦）が印字されていない場合は、これを基準に取引年を推定してください（本日より未来の日付にはしないこと）。`,
            },
          ],
        },
      ],
      // 構造化出力でJSONの妥当性を保証する
      output_config: {
        format: {
          type: "json_schema",
          schema: RECEIPT_SCHEMA,
        },
      },
    });

    // 安全性フィルタ等で拒否された場合
    if (message.stop_reason === "refusal") {
      return Response.json(
        { error: "この画像は解析できませんでした。別の画像でお試しください。" },
        { status: 422 },
      );
    }

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return Response.json(
        { error: "解析結果を取得できませんでした。もう一度お試しください。" },
        { status: 502 },
      );
    }

    let parsed: { receipts?: ExtractedReceipt[] };
    try {
      parsed = JSON.parse(textBlock.text);
    } catch {
      return Response.json(
        { error: "解析結果の形式が不正でした。もう一度お試しください。" },
        { status: 502 },
      );
    }

    const receipts = Array.isArray(parsed.receipts) ? parsed.receipts : [];

    // フロントのテーブル行に正規化（id付与・型の堅牢化）
    const rows = receipts.map((r, i) => ({
      id: `api-${Date.now()}-${i}`,
      date: typeof r.date === "string" ? r.date : "",
      amount: Number.isFinite(Number(r.amount)) ? Math.round(Number(r.amount)) : 0,
      payee: typeof r.payee === "string" ? r.payee : "",
      account: typeof r.account === "string" ? r.account : "",
      registrationNumber:
        typeof r.registration_number === "string" ? r.registration_number : "",
      taxRate:
        typeof r.tax_rate === "string" && VALID_TAX_RATES.has(r.tax_rate)
          ? r.tax_rate
          : "",
      taxAmount: Number.isFinite(Number(r.tax_amount))
        ? Math.max(0, Math.round(Number(r.tax_amount)))
        : 0,
      needsReview: Array.isArray(r.low_confidence_fields)
        ? (r.low_confidence_fields.filter((f): f is ReceiptField =>
            VALID_FIELDS.includes(f as ReceiptField),
          ))
        : [],
    }));

    // 抽出成功時のみ使用回数を加算（原価に対応する実消費だけを計上）。
    // 計上失敗は致命ではないため、結果は返しつつログのみ残す。
    try {
      if (uid) await consumeUserQuota(uid);
      else await consumeAnonQuota(anonKey);
    } catch (usageError) {
      console.error("usage increment failed:", usageError);
    }

    return Response.json({ rows });
  } catch (error) {
    // SDKの型付き例外でユーザー向けメッセージを出し分ける
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json(
        { error: "APIキーが無効です。ANTHROPIC_API_KEY を確認してください。" },
        { status: 401 },
      );
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json(
        { error: "アクセスが集中しています。少し時間をおいて再度お試しください。" },
        { status: 429 },
      );
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Anthropic API error:", error.status, error.message);
      return Response.json(
        { error: "AI解析中にエラーが発生しました。もう一度お試しください。" },
        { status: 502 },
      );
    }
    console.error("Unexpected error in /api/extract:", error);
    return Response.json(
      { error: "予期しないエラーが発生しました。もう一度お試しください。" },
      { status: 500 },
    );
  }
}
