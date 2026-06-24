// アップロード画像をAnthropic Vision APIに渡せる形へ正規化する（クライアント側）。
// - 長辺を最大1600pxに縮小（トークン削減＆413回避）
// - canvas経由でJPEGに再エンコード（iPhoneのHEICもSafariがデコードできれば吸収）
// - 失敗時は元ファイルをそのまま送るフォールバック

const SUPPORTED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.85;

export type PreparedImage = {
  base64: string;
  mediaType: string;
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // "data:image/jpeg;base64,XXXX" の XXXX 部分だけを取り出す
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function prepareImageForUpload(file: File): Promise<PreparedImage> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas context unavailable");
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    if (!blob) throw new Error("canvas encode failed");

    return { base64: await blobToBase64(blob), mediaType: "image/jpeg" };
  } catch {
    // フォールバック：再エンコードできなければ元データを送る
    const base64 = await blobToBase64(file);
    const mediaType = SUPPORTED_MEDIA_TYPES.has(file.type)
      ? file.type
      : "image/jpeg";
    return { base64, mediaType };
  }
}
