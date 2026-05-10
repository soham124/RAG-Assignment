"use client";
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { sendQuery } from "@/lib/api";
import type { Chunk, Message } from "@/lib/types";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  chunks?: Chunk[];
  latency_ms?: number;
}

interface Props {
  sessionId: string;
  documentName: string;
  initialMessages: Message[];
  onChunksChange: (chunks: Chunk[]) => void;
}

export function ChatPanel({ sessionId, documentName, initialMessages, onChunksChange }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages.map((m) => ({ role: m.role, content: m.content }))
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  async function handleSend() {
    const query = input.trim();
    if (!query || loading) return;
    setInput("");
    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: query }]);
    setLoading(true);
    try {
      const res = await sendQuery(sessionId, query);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.answer,
          chunks: res.chunks,
          latency_ms: res.latency_ms,
        },
      ]);
      if (res.chunks?.length) onChunksChange(res.chunks);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Query failed");
    } finally {
      setLoading(false);
    }
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Thread */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[860px] mx-auto px-6 lg:px-10 py-10">
          {isEmpty ? (
            <EmptyState documentName={documentName} onPick={(s) => setInput(s)} />
          ) : (
            <div className="flex flex-col gap-12">
              {messages.map((msg, i) => (
                <div key={i}>
                  {msg.role === "user" ? (
                    <UserBlock content={msg.content} />
                  ) : (
                    <AssistantBlock
                      content={msg.content}
                      chunks={msg.chunks}
                      latency={msg.latency_ms}
                      onCite={() => msg.chunks && onChunksChange(msg.chunks)}
                    />
                  )}
                </div>
              ))}
              {loading && <ThinkingIndicator />}
              {error && (
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-signal">! {error}</p>
              )}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <div className="border-t border-rule bg-bone sticky bottom-0">
        <div className="max-w-[860px] mx-auto px-6 lg:px-10 py-3">
          <div className="flex items-start gap-3 font-mono">
            <span className="pt-3 text-signal text-[13px] select-none">{">"}</span>
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="type a query and press return…"
              disabled={loading}
              className="flex-1 resize-none bg-transparent py-2.5 text-[13px] text-jet placeholder:text-jet-mute focus:outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              aria-label="Send"
              className="mt-1.5 px-3 py-1.5 bg-jet text-bone hover:bg-signal disabled:opacity-30 disabled:cursor-not-allowed text-[10px] uppercase tracking-[0.22em] transition-colors"
            >
              transmit ↵
            </button>
          </div>
          <div className="flex items-center justify-between mt-1 text-[10px] font-mono uppercase tracking-[0.2em] text-jet-mute">
            <span>↵ send · ⇧↵ newline · esc clear</span>
            <span>{messages.length > 0 && `xch ${messages.length.toString().padStart(2, "0")}`}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ documentName, onPick }: { documentName: string; onPick: (s: string) => void }) {
  const prompts = [
    "What is the central argument of this document?",
    "Summarise the methodology in three sentences.",
    "Quote the most striking passage and explain why.",
  ];
  return (
    <div className="line-up py-10">
      <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-jet-mute mb-3">
        // session opened · awaiting first query
      </p>
      <h1 className="display text-4xl lg:text-5xl text-jet leading-tight mb-2 caret">
        {documentName}
      </h1>
      <p className="text-[12px] font-mono text-jet-soft max-w-md mb-10">
        retrieval-augmented dialogue. answers cite passages drawn from the document.
      </p>

      <div className="border-t border-rule pt-5">
        <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-jet-mute mb-3">
          suggested queries
        </p>
        <div className="flex flex-col">
          {prompts.map((s, i) => (
            <button
              key={s}
              onClick={() => onPick(s)}
              className="group flex items-baseline gap-3 py-2 border-b border-rule-low text-left hover:bg-bone-deep transition-colors"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-signal w-8 shrink-0">
                Q.{(i + 1).toString().padStart(2, "0")}
              </span>
              <span className="font-mono text-[13px] text-jet group-hover:text-signal transition-colors">
                {s}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function UserBlock({ content }: { content: string }) {
  return (
    <div className="flex flex-col gap-2 line-up">
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-signal">
          {"> query"}
        </span>
        <div className="flex-1 h-px bg-rule" />
      </div>
      <p className="font-mono text-[15px] text-jet leading-relaxed">{content}</p>
    </div>
  );
}

function AssistantBlock({
  content,
  chunks,
  latency,
  onCite,
}: {
  content: string;
  chunks?: Chunk[];
  latency?: number;
  onCite: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 line-up">
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-jet">
          {"// response"}
        </span>
        <div className="flex-1 h-px bg-rule" />
        {latency !== undefined && (
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-jet-mute tabular-nums">
            t={latency}ms
          </span>
        )}
      </div>

      <div className="prose-archive">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>

      {chunks && chunks.length > 0 && (
        <div className="mt-2 pt-3 border-t border-rule-low">
          <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-jet-mute mb-2">
            sources · {chunks.length.toString().padStart(2, "0")} passage{chunks.length > 1 ? "s" : ""}
          </p>
          <div className="flex flex-wrap gap-1">
            {chunks.map((c, i) => (
              <button
                key={c.chunk_id}
                onClick={onCite}
                className="font-mono text-[10px] uppercase tracking-[0.15em] px-1.5 py-0.5 border border-rule text-jet hover:bg-jet hover:text-bone transition-colors"
              >
                [{(i + 1).toString().padStart(2, "0")}] §{c.chunk_index} · {(c.score * 100).toFixed(0)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ThinkingIndicator() {
  return (
    <div className="flex flex-col gap-2 line-up">
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-signal">
          {"// retrieving"}
        </span>
        <div className="flex-1 h-px bg-rule" />
      </div>
      <p className="font-mono text-[12px] text-jet-mute uppercase tracking-[0.2em]">
        <span className="bracket-spin" /> embedding query · scanning index · ranking passages…
      </p>
    </div>
  );
}
