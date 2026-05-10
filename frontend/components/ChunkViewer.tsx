"use client";
import type { Chunk } from "@/lib/types";

interface Props {
  chunks: Chunk[];
  selectedChunkId: string | null;
  onSelect: (id: string) => void;
}

export function ChunkViewer({ chunks, selectedChunkId, onSelect }: Props) {
  if (!chunks.length) {
    return (
      <div className="p-4">
        <p className="text-[11px] uppercase tracking-[0.18em] font-mono text-jet-mute">
          // no passages · ask a question to retrieve
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col font-mono">
      {chunks.map((chunk, i) => {
        const active = selectedChunkId === chunk.chunk_id;
        return (
          <button
            key={chunk.chunk_id}
            onClick={() => onSelect(chunk.chunk_id)}
            className={`text-left p-3 border-b border-rule-low last:border-0 transition-colors ${
              active ? "bg-jet text-bone" : "hover:bg-bone-deep"
            }`}
          >
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-[10px] uppercase tracking-[0.18em]">
                <span className={active ? "text-signal-low" : "text-signal"}>
                  [{(i + 1).toString().padStart(2, "0")}]
                </span>{" "}
                §{chunk.chunk_index.toString().padStart(3, "0")}
              </span>
              <span className={`text-[10px] tabular-nums ${active ? "text-bone" : "text-jet"}`}>
                {(chunk.score * 100).toFixed(1)}%
              </span>
            </div>
            <p className={`text-[12px] leading-snug line-clamp-4 ${active ? "text-bone" : "text-jet-soft"}`}>
              {chunk.text}
            </p>
            <p className={`text-[10px] mt-2 tabular-nums ${active ? "text-signal-low" : "text-jet-mute"}`}>
              char {chunk.start_char.toString().padStart(5, "0")} → {chunk.end_char.toString().padStart(5, "0")}
            </p>
          </button>
        );
      })}
    </div>
  );
}
