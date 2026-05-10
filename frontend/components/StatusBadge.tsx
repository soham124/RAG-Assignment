export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: string }> = {
    pending:  { label: "QUEUED",   tone: "border-jet text-jet" },
    indexing: { label: "INDEXING", tone: "border-signal text-signal" },
    ready:    { label: "READY",    tone: "border-jet text-jet bg-jet/0" },
    failed:   { label: "FAILED",   tone: "border-signal text-bone bg-signal" },
  };
  const s = map[status] ?? map.pending;
  const showSpinner = status === "indexing";
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.2em] px-1.5 py-0.5 border ${s.tone}`}
    >
      {showSpinner && <span className="bracket-spin" />}
      <span>[{s.label}]</span>
    </span>
  );
}
