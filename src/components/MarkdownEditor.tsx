"use client";

import dynamic from "next/dynamic";
import { useState, useCallback } from "react";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

interface Props {
  value: string;
  onChange: (val: string) => void;
  height?: number;
  placeholder?: string;
}

export default function MarkdownEditor({ value, onChange, height = 300, placeholder }: Props) {
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = useCallback(async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", "images");
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url ?? data.path ?? null;
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      const files = e.dataTransfer?.files;
      if (!files?.length) return;
      const file = files[0];
      if (!file.type.startsWith("image/")) return;
      e.preventDefault();
      setUploading(true);
      const url = await handleImageUpload(file);
      setUploading(false);
      if (url) {
        onChange(value + `\n![image](${url})\n`);
      }
    },
    [value, onChange, handleImageUpload]
  );

  const handlePaste = useCallback(
    async (e: React.ClipboardEvent<HTMLDivElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (!file) continue;
          setUploading(true);
          const url = await handleImageUpload(file);
          setUploading(false);
          if (url) {
            onChange(value + `\n![image](${url})\n`);
          }
          break;
        }
      }
    },
    [value, onChange, handleImageUpload]
  );

  return (
    <div onDrop={handleDrop} onPaste={handlePaste} onDragOver={(e) => e.preventDefault()} data-color-mode="light">
      <MDEditor
        value={value}
        onChange={(v) => onChange(v || "")}
        height={height}
        textareaProps={{ placeholder }}
        preview="edit"
      />
      {uploading && (
        <p className="mt-1 text-xs text-indigo-600 animate-pulse">图片上传中...</p>
      )}
      <p className="mt-1 text-xs text-gray-400">支持 Markdown 语法，可拖拽/粘贴图片</p>
    </div>
  );
}
