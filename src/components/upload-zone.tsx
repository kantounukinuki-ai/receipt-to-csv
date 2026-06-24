"use client";

import { useRef, useState } from "react";
import { ImageUp, Camera, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  onFileSelected: (file: File, previewUrl: string) => void;
};

export function UploadZone({ onFileSelected }: Props) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("画像ファイル（JPG / PNG / HEIC など）をアップロードしてください。");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    onFileSelected(file, previewUrl);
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
          handleFile(e.dataTransfer.files?.[0]);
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
            または、タップして写真を選択（スマホ撮影もOK）
          </p>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
            <Camera className="size-3.5" /> JPG / PNG / HEIC
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
            <ShieldCheck className="size-3.5" /> 1枚ずつアップロード
          </span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        ※ アップロードした画像はデータ化のためだけに使用します。
      </p>
    </div>
  );
}
