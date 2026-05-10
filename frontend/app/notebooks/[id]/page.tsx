"use client";
import { use, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  getDocument, listSessions, getSession, createSession, deleteSession,
} from "@/lib/api";
import type { Document, Session, Message, Chunk } from "@/lib/types";
import { ChatPanel } from "@/components/ChatPanel";
import { ChunkViewer } from "@/components/ChunkViewer";
import { StatusBadge } from "@/components/StatusBadge";

export default function NotebookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: docId } = use(params);

  const [doc, setDoc] = useState<Document | null>(null);
  const [chunkCount, setChunkCount] = useState(0);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<Message[]>([]);
  const [activeChunks, setActiveChunks] = useState<Chunk[]>([]);
  const [selectedChunkId, setSelectedChunkId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const loadDoc = useCallback(async () => {
    const data = await getDocument(docId);
    setDoc(data.document);
    setChunkCount(data.chunk_count);
  }, [docId]);

  const loadSessions = useCallback(async () => {
    const data = await listSessions(docId);
    setSessions(data ?? []);
  }, [docId]);

  useEffect(() => {
    Promise.all([loadDoc(), loadSessions()]).finally(() => setLoading(false));
  }, [loadDoc, loadSessions]);

  const activateSession = useCallback(async (sid: string) => {
    setActiveSessionId(sid);
    setActiveChunks([]);
    setSelectedChunkId(null);
    setSourcesOpen(false);
    const data = await getSession(sid);
    setActiveMessages(data.messages ?? []);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!activeSessionId && sessions.length > 0) {
      activateSession(sessions[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, sessions]);

  const handleNewSession = async () => {
    const sess = await createSession(docId);
    setSessions((prev) => [sess, ...prev]);
    await activateSession(sess.id);
  };

  const handleDeleteSession = async (sid: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sid));
    if (activeSessionId === sid) {
      setActiveSessionId(null);
      setActiveMessages([]);
    }
    deleteSession(sid).catch(() => {});
  };

  const handleChunksChange = useCallback((chunks: Chunk[]) => {
    setActiveChunks(chunks);
    setSelectedChunkId(null);
    setSourcesOpen(true);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center flex-1 font-mono text-[11px] uppercase tracking-[0.22em] text-jet-mute">
        <span className="bracket-spin" /> opening volume…
      </div>
    );
  }
  if (!doc) {
    return (
      <div className="p-12 font-mono text-[12px] uppercase tracking-[0.2em] text-signal">
        ! document not found · <Link href="/notebooks" className="underline">return to archive</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* === Sessions sidebar === */}
      <aside
        className={`shrink-0 border-r border-rule bg-bone flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? "w-10" : "w-64"
        }`}
      >
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="border-b border-rule h-10 flex items-center justify-center text-jet hover:bg-jet hover:text-bone transition-colors text-[11px] font-mono uppercase tracking-[0.18em]"
          aria-label="Toggle sidebar"
        >
          {sidebarCollapsed ? "[+]" : "[−] sessions"}
        </button>

        {!sidebarCollapsed && (
          <>
            {/* Doc card */}
            <div className="p-3 border-b border-rule font-mono">
              <Link
                href="/notebooks"
                className="text-[10px] uppercase tracking-[0.22em] text-jet-mute hover:text-signal transition-colors"
              >
                ← archive
              </Link>
              <h2 className="text-[13px] text-jet mt-2 leading-snug line-clamp-2">
                {(doc.name ?? "untitled").replace(/\.[^.]+$/, "")}
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <StatusBadge status={doc.status} />
                <span className="text-[10px] uppercase tracking-[0.18em] text-jet-mute tabular-nums">
                  {chunkCount.toString().padStart(3, "0")} chunks
                </span>
              </div>
            </div>

            <button
              onClick={handleNewSession}
              className="m-3 px-3 py-2 border border-rule font-mono text-[11px] uppercase tracking-[0.22em] text-jet hover:bg-jet hover:text-bone transition-colors flex items-center justify-between"
            >
              <span>+ new session</span>
              <span className="text-jet-mute group-hover:text-bone-deep">↵</span>
            </button>

            {/* Sessions list */}
            <div className="flex-1 overflow-y-auto px-2 pb-3">
              {sessions.length === 0 && (
                <p className="px-2 py-3 text-[10px] uppercase tracking-[0.2em] font-mono text-jet-mute">
                  // no sessions
                </p>
              )}
              {sessions.map((sess, i) => (
                <div
                  key={sess.id}
                  onClick={() => activateSession(sess.id)}
                  className={`group flex items-center justify-between px-2 py-2 cursor-pointer font-mono transition-colors ${
                    activeSessionId === sess.id
                      ? "bg-jet text-bone"
                      : "hover:bg-bone-deep text-jet-soft"
                  }`}
                >
                  <span className="flex items-baseline gap-2 min-w-0">
                    <span className={`text-[10px] tabular-nums ${activeSessionId === sess.id ? "text-signal-low" : "text-jet-mute"}`}>
                      {(i + 1).toString().padStart(2, "0")}
                    </span>
                    <span className="text-[12px] truncate">{sess.title}</span>
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteSession(sess.id); }}
                    className={`ml-2 shrink-0 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity ${
                      activeSessionId === sess.id ? "text-bone hover:text-signal-low" : "text-jet-mute hover:text-signal"
                    }`}
                    aria-label="Delete session"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </aside>

      {/* === Main panel === */}
      <div className="flex-1 flex flex-col min-w-0 bg-bone">
        {activeSessionId ? (
          <>
            {/* Top status bar */}
            <div className="border-b border-rule px-6 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em]">
              <span className="text-jet-mute">
                session: <span className="text-jet">{activeSessionId.slice(0, 8)}</span>
              </span>
              {activeChunks.length > 0 ? (
                <button
                  onClick={() => setSourcesOpen(!sourcesOpen)}
                  className={`transition-colors ${sourcesOpen ? "text-signal" : "text-jet hover:text-signal"}`}
                >
                  {sourcesOpen ? "[hide]" : "[show]"} passages · {activeChunks.length}
                </button>
              ) : (
                <span className="text-jet-mute">passages · awaiting query</span>
              )}
            </div>
            <ChatPanel
              key={activeSessionId}
              sessionId={activeSessionId}
              documentName={(doc.name ?? "Untitled").replace(/\.[^.]+$/, "")}
              initialMessages={activeMessages}
              onChunksChange={handleChunksChange}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center px-6 font-mono">
            <p className="text-[10px] uppercase tracking-[0.22em] text-jet-mute mb-3">
              // no active session
            </p>
            <h2 className="display text-3xl text-jet mb-6">
              start a new dialogue<span className="text-signal">.</span>
            </h2>
            <button
              onClick={handleNewSession}
              className="px-5 py-2 bg-jet text-bone hover:bg-signal transition-colors text-[11px] uppercase tracking-[0.22em]"
            >
              + open session
            </button>
          </div>
        )}
      </div>

      {/* === Passages drawer === */}
      <aside
        className={`shrink-0 border-l border-rule bg-bone transition-all duration-200 overflow-hidden ${
          sourcesOpen && activeChunks.length > 0 ? "w-80" : "w-0"
        }`}
      >
        <div className="w-80 h-full flex flex-col">
          <div className="border-b border-rule px-3 h-10 flex items-center justify-between shrink-0 text-[10px] font-mono uppercase tracking-[0.22em]">
            <span className="text-jet">retrieved passages</span>
            <button
              onClick={() => setSourcesOpen(false)}
              className="text-jet-mute hover:text-signal"
              aria-label="Close passages"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ChunkViewer
              chunks={activeChunks}
              selectedChunkId={selectedChunkId}
              onSelect={setSelectedChunkId}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
