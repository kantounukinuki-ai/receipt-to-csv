// ============================================================
// 「経理作業の痛み」を抽出データから数値化するユーティリティ。
// ------------------------------------------------------------
// 結果画面（CTA②）で“自分ごとの損失（時間）”として提示し、
// クラウド会計ソフトへの誘導CVRを高めるのが狙い。
// 一般論ではなく、ユーザー自身の枚数から逆算した数字を見せる。
// ============================================================

/** 領収書1枚を手入力する想定時間（分）。撮影・仕分け・転記の平均的な目安。 */
export const MINUTES_PER_RECEIPT = 3;

export type PainEstimate = {
  /** 今回アップロードした枚数 */
  count: number;
  /** 今回ぶんの想定作業時間（分） */
  minutes: number;
  /** 毎月同程度と仮定した年間枚数 */
  annualReceipts: number;
  /** 年間の想定作業時間（時間・小数1桁） */
  annualHours: number;
};

/** 枚数から作業時間の痛みを見積もる。 */
export function estimatePain(count: number): PainEstimate {
  const minutes = count * MINUTES_PER_RECEIPT;
  const annualReceipts = count * 12;
  const annualHours = Math.round(((annualReceipts * MINUTES_PER_RECEIPT) / 60) * 10) / 10;
  return { count, minutes, annualReceipts, annualHours };
}
