"use client";
import { useEffect, useState } from "react";
import { getGlobalMetrics } from "@/lib/api";
import type { DayMetrics } from "@/lib/types";
import { MetricsChart } from "@/components/MetricsChart";

export default function GlobalMetricsPage() {
  const [data, setData] = useState<DayMetrics[]>([]);

  useEffect(() => {
    getGlobalMetrics().then(setData).catch(() => {});
  }, []);

  const total = data.reduce((s, d) => s + d.query_count, 0);
  const avgMRR = data.length ? data.reduce((s, d) => s + d.avg_mrr, 0) / data.length : 0;
  const avgRecall = data.length ? data.reduce((s, d) => s + d.avg_recall, 0) / data.length : 0;
  const avgNDCG = data.length ? data.reduce((s, d) => s + d.avg_ndcg, 0) / data.length : 0;
  const avgScore = data.length ? data.reduce((s, d) => s + d.avg_score, 0) / data.length : 0;

  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10).replace(/-/g, ".")} / ${now.toLocaleTimeString("en-GB", { hour12: false })}`;

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-10 w-full">
      <header className="mb-8 line-up">
        <div className="flex items-center justify-between border-b-2 border-rule pb-2 text-[10px] font-mono uppercase tracking-[0.22em] text-jet-mute">
          <span>{stamp}</span>
          <span>retrieval-telemetry · cwd: /metrics</span>
        </div>

        <div className="grid grid-cols-12 gap-6 mt-6 items-end">
          <div className="col-span-12 md:col-span-7">
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-signal mb-2">
              § 02 — telemetry
            </p>
            <h1 className="display text-[64px] md:text-[88px] leading-[0.9] font-light text-jet">
              telemetry<span className="text-signal">.</span>
            </h1>
            <p className="font-mono text-[12px] text-jet-soft mt-3 max-w-md">
              every query is logged with score statistics, latency, and retrieval count.
              charts aggregate per-day. lower latency is better; higher score is better.
            </p>
          </div>

          <div className="col-span-12 md:col-span-5 grid grid-cols-2 gap-px bg-rule">
            <Cell label="total queries" value={total.toString().padStart(4, "0")} />
            <Cell label="μ score" value={avgScore.toFixed(3)} accent />
            <Cell label="μ mrr" value={avgMRR.toFixed(3)} />
            <Cell label="μ recall@k" value={avgRecall.toFixed(3)} accent />
            <Cell label="μ ndcg" value={avgNDCG.toFixed(3)} />
            <Cell label="days" value={data.length.toString().padStart(3, "0")} accent />
          </div>
        </div>
      </header>

      {/* Chart panel */}
      <section className="border border-rule bg-bone p-5 lg:p-6 mb-8 line-up" style={{ animationDelay: "60ms" }}>
        <div className="flex items-baseline justify-between border-b border-rule-low pb-2 mb-4">
          <h2 className="text-[11px] font-mono uppercase tracking-[0.22em] text-jet">
            § 02.01 — retrieval over time
          </h2>
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-jet-mute">
            daily aggregate · y ∈ [0, 1]
          </span>
        </div>
        <MetricsChart data={data} />
      </section>

      {/* Ledger */}
      {data.length > 0 && (
        <section className="line-up" style={{ animationDelay: "120ms" }}>
          <div className="flex items-end justify-between border-b border-rule pb-2 mb-0">
            <h2 className="text-[11px] font-mono uppercase tracking-[0.22em] text-jet">
              § 02.02 — daily ledger
            </h2>
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-jet-mute">
              {data.length.toString().padStart(3, "0")} entries
            </span>
          </div>
          <table className="w-full text-[12px] font-mono">
            <thead>
              <tr className="border-b border-rule-low text-[10px] uppercase tracking-[0.22em] text-jet-mute">
                {["day", "queries", "mrr", "recall@k", "ndcg", "μ score"].map((h, i) => (
                  <th key={h} className={`px-3 py-2 text-left font-normal ${i > 0 ? "tabular-nums text-right" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-rule-low last:border-0 hover:bg-bone-deep transition-colors"
                >
                  <td className="px-3 py-2 text-jet">{row.day}</td>
                  <td className="px-3 py-2 text-right text-jet tabular-nums">{row.query_count}</td>
                  <td className="px-3 py-2 text-right text-jet tabular-nums">{row.avg_mrr.toFixed(3)}</td>
                  <td className="px-3 py-2 text-right text-signal tabular-nums">{row.avg_recall.toFixed(3)}</td>
                  <td className="px-3 py-2 text-right text-jet tabular-nums">{row.avg_ndcg.toFixed(3)}</td>
                  <td className="px-3 py-2 text-right text-jet tabular-nums">{row.avg_score.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function Cell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`p-3 ${accent ? "bg-jet text-bone" : "bg-bone text-jet"}`}>
      <p className={`text-[10px] uppercase tracking-[0.22em] ${accent ? "text-signal-low" : "text-jet-mute"} mb-1.5`}>
        {label}
      </p>
      <p className="font-mono text-2xl tabular-nums">{value}</p>
    </div>
  );
}
