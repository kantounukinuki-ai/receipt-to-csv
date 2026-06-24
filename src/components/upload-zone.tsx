"use client";

import { useRef, useState } from "react";
import { ImageUp, Camera, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  /** 選択／ドロップされた画像ファイル（複数可）をまとめて渡す */
  onFilesSelected: (files: File[]) => void;
};

export function UploadZone({ onFilesSelected }: Props) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  function handleFiles(fileList: FileList | null | undefined) {
    if (!fileList || fileList.length === 0) return;
    const all = Array.from(fileList);
    const images = all.filter((f) => f.type.startsWith("image/"));

    if (images.length === 0) {
      alert("画像ファイル（JPG / PNG / HEIC など）をアップロードしてください。");
      return;
    }
    if (images.length < all.length) {
      alert(`画像以外の ${all.length - images.length} 件はスキップしました。`);
    }
    onFilesSelected(images);
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-colors",
          dragging
            ? "border-primary bg-primary/5"
            : "border-border bg-card hover:border-primary/60 hover:bg-accent/40",
        )}
      >
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ImageUp className="size-8" />
        </div>
        <div>
          <p className="text-lg font-semibold">
            領収書をドラッグ＆ドロップ
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            または、タップして写真を選択（複数枚まとめてOK）
          </p>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
            <Camera className="size-3.5" /> JPG / PNG / HEIC
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
            <Layers className="size-3.5" /> 複数枚を一括アップロード
          </span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* モバイル向け：その場でカメラ撮影（1枚） */}
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent/40"
        >
          <Camera className="size-4" />
          カメラで撮影（1枚）
        </button>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        ※ アップロードした画像はデータ化のためだけに使用します。
      </p>
    </div>
  );
}
