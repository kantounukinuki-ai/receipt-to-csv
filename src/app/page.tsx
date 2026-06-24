"use client";

import { useState } from "react";
import {
  ScanLine,
  Clock3,
  FileSpreadsheet,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UploadZone } from "@/components/upload-zone";
import { LoadingOverlay } from "@/components/loading-overlay";
import { ResultView } from "@/components/result-view";
import { prepareImageForUpload } from "@/lib/image";
import type { ReceiptRow } from "@/lib/types";

type Phase = "upload" | "loading" | "result" | "error";

export default function Home() {
  const [phase, setPhase] = useState<Phase>("upload");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rows, setRows] = useState<ReceiptRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 1枚ぶんの抽出。失敗時は例外を投げる。
  async function extractRowsFromFile(file: File): Promise<ReceiptRow[]> {
    // クライアント側でリサイズ＆JPEG正規化してから送信
    const { base64, mediaType } = await prepareImageForUpload(file);

    const res = await fetch("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: base64, mediaType }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error ?? "解析に失敗しました。");
    }

    const newRows: ReceiptRow[] = Array.isArray(data.rows) ? data.rows : [];
    if (newRows.length === 0) {
      throw new Error("領収書を読み取れませんでした。");
    }
    return newRows;
  }

  async function handleFilesSelected(files: File[]) {
    if (files.length === 0) return;

    // 直前のプレビューURLを解放し、1枚目をサムネ用に表示
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(files[0]));
    setError(null);
    setNotice(null);
    setProgress({ current: 0, total: files.length });
    setPhase("loading");

    // 1枚ずつ順番に解析（レート制限に優しく、進捗も出せる）
    const collected: ReceiptRow[] = [];
    const failures: string[] = [];

    for (let i = 0; i < files.length; i++) {
      setProgress({ current: i + 1, total: files.length });
      try {
        collected.push(...(await extractRowsFromFile(files[i])));
      } catch (e) {
        failures.push(files[i].name || `画像${i + 1}`);
        // 失敗しても残りの画像は続行
        console.warn("抽出失敗:", files[i].name, e);
      }
    }

    setProgress(null);

    // 1枚も読み取れなかった場合のみエラー画面へ
    if (collected.length === 0) {
      setError(
        files.length > 1
          ? `${files.length}枚すべて読み取れませんでした。明るく・全体が写るように撮り直してお試しください。`
          : "領収書を読み取れませんでした。明るく・全体が写るように撮り直してお試しください。",
      );
      setPhase("error");
      return;
    }

    // 既存の行に追記（複数枚ぶんをまとめて追加）
    setRows((prev) => [...prev, ...collected]);
    setNotice(
      failures.length > 0
        ? `${files.length}枚中 ${failures.length}枚は読み取れませんでした（${failures.join("、")}）。残りを追加しました。`
        : null,
    );
    setPhase("result");
  }

  function handleAddMore() {
    setError(null);
    setNotice(null);
    setPhase("upload");
  }

  function handleReset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setRows([]);
    setError(null);
    setNotice(null);
    setProgress(null);
    setPhase("upload");
  }

  const hasRows = rows.length > 0;

  return (
    <main className="flex-1">
      {/* ヘッダ */}
      <header className="border-b bg-card/50">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4 sm:px-6">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ScanLine className="size-5" />
          </div>
          <div>
            <p className="font-bold leading-tight">領収書らくらくCSV</p>
            <p className="text-xs text-muted-foreground">
              撮るだけでデータ化 → Excel対応CSV出力
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        {phase === "upload" && (
          <>
            {hasRows ? (
              <div className="mb-8 flex flex-col items-center gap-3 text-center">
                <h1 className="text-xl font-bold sm:text-2xl">
                  次の領収書を読み込む
                </h1>
                <p className="text-sm text-muted-foreground">
                  現在 <span className="font-semibold text-foreground">{rows.length}件</span> 読み込み済み。続けて撮影するとテーブルに追加されます。
                </p>
                <Button variant="ghost" size="sm" onClick={() => setPhase("result")}>
                  <ArrowLeft className="size-4" />
                  これまでの結果に戻る
                </Button>
              </div>
            ) : (
              <div className="mb-10 text-center">
                <h1 className="text-2xl font-bold sm:text-3xl">
                  領収書を、一瞬で経理データに。
                </h1>
                <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                  写真をアップロードするだけで、日付・金額・支払先・勘定科目をAIが自動で読み取り。
                  Excelで文字化けしないCSVに変換します。
                </p>
              </div>
            )}

            <UploadZone onFilesSelected={handleFilesSelected} />

            {!hasRows && (
              <div className="mx-auto mt-12 grid max-w-3xl gap-4 sm:grid-cols-3">
                <Step
                  icon={<ScanLine className="size-5" />}
                  title="① アップロード"
                  desc="領収書を撮影またはドラッグ＆ドロップ"
                />
                <Step
                  icon={<Clock3 className="size-5" />}
                  title="② AIが解析"
                  desc="数秒で項目を自動抽出。手直しもその場で"
                />
                <Step
                  icon={<FileSpreadsheet className="size-5" />}
                  title="③ CSV出力"
                  desc="BOM付きUTF-8でExcelにそのまま"
                />
              </div>
            )}
          </>
        )}

        {phase === "loading" && (
          <LoadingOverlay current={progress?.current} total={progress?.total} />
        )}

        {phase === "error" && (
          <div className="mx-auto max-w-md space-y-6 py-10 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-7" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">解析できませんでした</h2>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Button onClick={handleAddMore}>もう一度アップロードする</Button>
              {hasRows && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPhase("result")}
                >
                  <ArrowLeft className="size-4" />
                  これまでの結果に戻る（{rows.length}件）
                </Button>
              )}
            </div>
          </div>
        )}

        {phase === "result" && (
          <div className="space-y-6">
            {notice && (
              <div className="mx-auto flex max-w-5xl items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
            <ResultView
              rows={rows}
              setRows={setRows}
              previewUrl={previewUrl}
              onAddMore={handleAddMore}
              onReset={handleReset}
            />
          </div>
        )}
      </div>

      <footer className="mt-10 border-t py-6">
        <p className="text-center text-xs text-muted-foreground">
          ※ 本ページにはアフィリエイト広告（PR）を含みます。
        </p>
      </footer>
    </main>
  );
}

function Step({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 text-center">
      <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}
