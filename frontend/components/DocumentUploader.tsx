"use client";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { uploadDocument } from "@/lib/api";
import type { Document } from "@/lib/types";

interface Props {
  onUploaded: (doc: Document) => void;
}

export function DocumentUploader({ onUploaded }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    async (files: File[]) => {
      if (!files[0]) return;
      setError(null);
      setUploading(true);
      try {
        const doc = await uploadDocument(files[0]);
        onUploaded(doc);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [onUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"], "text/plain": [".txt"], "text/markdown": [".md"] },
    maxFiles: 1,
    disabled: uploading,
  });

  return (
    <div
      {...getRootProps()}
      className={`relative border border-rule bg-bone cur-crosshair select-none transition-colors ${
        isDragActive ? "bg-signal text-bone" : ""
      } ${uploading ? "opacity-70 cursor-wait" : ""}`}
    >
      <input {...getInputProps()} />

      {/* Top label bar */}
      <div className={`flex items-center justify-between border-b ${isDragActive ? "border-bone" : "border-rule"} px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] font-mono`}>
        <span>{">> intake / pdf · txt · md"}</span>
        <span>{uploading ? "uploading" : isDragActive ? "release" : "ready"}</span>
      </div>

      <div className="px-6 py-12 text-center font-mono">
        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.2em] text-signal">
              <span className="bracket-spin" /> indexing manuscript
            </span>
            <span className="text-[10px] text-jet-mute">chunking · embedding · upserting</span>
          </div>
        ) : isDragActive ? (
          <p className="text-2xl uppercase tracking-[0.05em]">// drop to ingest</p>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <p className="display text-3xl text-jet">
              drop a document here<span className="text-signal">.</span>
            </p>
            <p className="text-[11px] uppercase tracking-[0.22em] text-jet-mute">
              [click] to browse · max 1 file · pdf · txt · md
            </p>
          </div>
        )}

        {error && (
          <p className="mt-4 text-xs text-signal uppercase tracking-[0.18em]">! {error}</p>
        )}
      </div>

      {/* Bottom corner ticks (kept simple) */}
      <div className="absolute bottom-1 left-1 w-2 h-2 border-l border-b border-current" />
      <div className="absolute bottom-1 right-1 w-2 h-2 border-r border-b border-current" />
    </div>
  );
}
