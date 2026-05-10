"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { listDocuments, deleteDocument } from "@/lib/api";
import type { Document } from "@/lib/types";
import { DocumentUploader } from "@/components/DocumentUploader";
import { StatusBadge } from "@/components/StatusBadge";

export default function NotebooksPage() {
  const router = useRouter();
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoOpenId, setAutoOpenId] = useState<string | null>(null);
  const autoOpenTriggered = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await listDocuments();
      setDocs(data ?? []);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const needsPoll = docs.some((d) => d.status === "pending" || d.status === "indexing");
    if (!needsPoll) return;
    const t = setInterval(load, 500);
    return () => clearInterval(t);
  }, [docs, load]);

  useEffect(() => {
    if (!autoOpenId || autoOpenTriggered.current) return;
    const doc = docs.find((d) => d.id === autoOpenId);
    if (doc?.status === "ready") {
      autoOpenTriggered.current = true;
      router.push(`/notebooks/${doc.id}`);
    }
  }, [docs, autoOpenId, router]);

  const handleUploaded = (doc: Document) => {
    autoOpenTriggered.current = false;
    setAutoOpenId(doc.id);
    setDocs((prev) => {
      const existing = prev.find((d) => d.id === doc.id);
      return existing ? prev : [doc, ...prev];
    });
    setTimeout(load, 300);
    setTimeout(load, 800);
    setTimeout(load, 1500);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this document and all its sessions?")) return;
    setDocs((prev) => prev.filter((d) => d.id !== id));
    deleteDocument(id).catch(() => {});
  };

  const formatDate = (ms: number) => {
    const d = new Date(ms);
    if (isNaN(d.getTime())) return "—";
    return d.toISOString().slice(0, 10);
  };

  const inFlight = autoOpenId ? docs.find((d) => d.id === autoOpenId) : null;
  const inFlightActive =
    inFlight && (inFlight.status === "pending" || inFlight.status === "indexing");

  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10).replace(/-/g, ".")} / ${now.toLocaleTimeString("en-GB", { hour12: false })}`;

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-10 w-full">
      {/* Log entry header */}
      <header className="mb-8 line-up">
        <div className="flex items-center justify-between border-b-2 border-rule pb-2 text-[10px] font-mono uppercase tracking-[0.22em] text-jet-mute">
          <span>{stamp}</span>
          <span>doc-archive · cwd: /notebooks</span>
        </div>

        <div className="grid grid-cols-12 gap-6 mt-6 items-end">
          <div className="col-span-12 md:col-span-8">
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-signal mb-2">
              § 01 — archive index
            </p>
            <h1 className="display text-[64px] md:text-[88px] leading-[0.9] font-light text-jet">
              the archive<span className="text-signal">.</span>
            </h1>
            <p className="font-mono text-[12px] text-jet-soft mt-3 max-w-md">
              every uploaded document is chunked, embedded, and indexed into a private vector store.
              ask questions in natural language; answers are grounded in retrieved passages.
            </p>
          </div>

          <div className="col-span-12 md:col-span-4 border border-rule p-4 font-mono text-[11px]">
            <div className="flex justify-between border-b border-rule-low pb-1.5 mb-1.5">
              <span className="text-jet-mute uppercase tracking-[0.18em]">documents</span>
              <span className="tabular-nums">{docs.length.toString().padStart(3, "0")}</span>
            </div>
            <div className="flex justify-between border-b border-rule-low pb-1.5 mb-1.5">
              <span className="text-jet-mute uppercase tracking-[0.18em]">indexed</span>
              <span className="tabular-nums">
                {docs.filter((d) => d.status === "ready").length.toString().padStart(3, "0")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-jet-mute uppercase tracking-[0.18em]">processing</span>
              <span className="tabular-nums text-signal">
                {docs.filter((d) => d.status === "indexing" || d.status === "pending").length
                  .toString()
                  .padStart(3, "0")}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Uploader */}
      <div className="line-up" style={{ animationDelay: "60ms" }}>
        <DocumentUploader onUploaded={handleUploaded} />
      </div>

      {/* In-flight banner */}
      {inFlightActive && (
        <div className="mt-4 border border-signal bg-signal/5 px-4 py-3 flex items-center gap-4 line-up font-mono">
          <span className="text-signal text-[11px] uppercase tracking-[0.22em]">
            <span className="bracket-spin" /> ingesting
          </span>
          <div className="flex-1 text-[12px] text-jet truncate">
            {(inFlight!.name ?? "manuscript").replace(/\.[^.]+$/, "")}
          </div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-jet-mute">
            chunk · embed · upsert · auto-open
          </span>
        </div>
      )}

      {/* Documents table */}
      <section className="mt-12">
        <div className="flex items-end justify-between border-b border-rule pb-2 mb-0">
          <h2 className="text-[11px] font-mono uppercase tracking-[0.22em] text-jet">
            § 02 — catalogue · {docs.length.toString().padStart(3, "0")} entries
          </h2>
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-jet-mute">
            click [ready] to open
          </span>
        </div>

        {/* Column headers */}
        <div className="hidden md:grid grid-cols-12 gap-4 px-2 py-1.5 border-b border-rule-low text-[10px] font-mono uppercase tracking-[0.2em] text-jet-mute">
          <span className="col-span-1">id</span>
          <span className="col-span-5">title</span>
          <span className="col-span-2">type</span>
          <span className="col-span-2">date</span>
          <span className="col-span-2 text-right">status / act</span>
        </div>

        {loading && (
          <p className="px-2 py-6 text-[11px] font-mono uppercase tracking-[0.22em] text-jet-mute">
            <span className="bracket-spin" /> reading index…
          </p>
        )}
        {!loading && docs.length === 0 && (
          <p className="px-2 py-10 text-[11px] font-mono uppercase tracking-[0.22em] text-jet-mute">
            // catalogue empty · drop a document above to begin
          </p>
        )}

        <ul>
          {docs.map((doc, i) => {
            const ready = doc.status === "ready";
            return (
              <li
                key={doc.id ?? `idx-${i}`}
                className="group grid grid-cols-12 gap-4 px-2 py-3 border-b border-rule-low items-baseline hover:bg-bone-deep transition-colors line-up"
                style={{ animationDelay: `${80 + i * 30}ms` }}
              >
                <span className="col-span-2 md:col-span-1 font-mono text-[11px] text-jet-mute tabular-nums">
                  [{(i + 1).toString().padStart(3, "0")}]
                </span>

                <div className="col-span-10 md:col-span-5 min-w-0">
                  {ready ? (
                    <Link href={`/notebooks/${doc.id}`} className="block">
                      <span className="font-mono text-[14px] text-jet truncate group-hover:text-signal transition-colors block">
                        {(doc.name ?? "untitled").replace(/\.[^.]+$/, "")}
                      </span>
                    </Link>
                  ) : (
                    <span className="font-mono text-[14px] text-jet-soft truncate block">
                      {(doc.name ?? "untitled").replace(/\.[^.]+$/, "")}
                    </span>
                  )}
                  {doc.error_msg && (
                    <p className="text-[10px] text-signal font-mono uppercase tracking-[0.18em] mt-1">
                      ! {doc.error_msg}
                    </p>
                  )}
                </div>

                <span className="col-span-4 md:col-span-2 font-mono text-[10px] uppercase tracking-[0.2em] text-jet-mute">
                  {doc.mime_type?.split("/")[1] ?? "doc"}
                </span>

                <span className="col-span-4 md:col-span-2 font-mono text-[10px] text-jet-mute tabular-nums">
                  {formatDate(doc.created_at)}
                </span>

                <div className="col-span-4 md:col-span-2 flex items-center justify-end gap-2">
                  <StatusBadge status={doc.status} />
                  {ready && (
                    <Link
                      href={`/notebooks/${doc.id}`}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-jet hover:text-signal"
                    >
                      open →
                    </Link>
                  )}
                  {doc.id && (
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-jet-mute hover:text-signal opacity-0 group-hover:opacity-100 transition-opacity"
                      title="delete"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
