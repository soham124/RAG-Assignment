"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { getDocumentMetrics, getDocument } from "@/lib/api";
import type { DayMetrics, Document } from "@/lib/types";
import { MetricsChart } from "@/components/MetricsChart";

export default function DocumentMetricsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [doc, setDoc] = useState<Document | null>(null);
  const [data, setData] = useState<DayMetrics[]>([]);

  useEffect(() => {
    getDocument(id).then((d) => setDoc(d.document)).catch(() => {});
    getDocumentMetrics(id).then(setData).catch(() => {});
  }, [id]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-10 w-full">
      <header className="mb-8 line-up">
        <div className="flex items-center justify-between border-b-2 border-rule pb-2 text-[10px] font-mono uppercase tracking-[0.22em] text-jet-mute">
          <Link href={`/notebooks/${id}`} className="hover:text-signal transition-colors">
            ← return to document
          </Link>
          <span>doc-id: {id.slice(0, 8)}</span>
        </div>

        <div className="mt-6">
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-signal mb-2">
            § per-document telemetry
          </p>
          <h1 className="display text-4xl lg:text-6xl text-jet leading-tight">
            {doc?.name ? doc.name.replace(/\.[^.]+$/, "") : id}
            <span className="text-signal">.</span>
          </h1>
          <p className="font-mono text-[12px] text-jet-soft mt-3 max-w-md">
            retrieval quality, measured per query, aggregated daily.
          </p>
        </div>
      </header>

      <section className="border border-rule bg-bone p-5 lg:p-6 mb-8 line-up" style={{ animationDelay: "60ms" }}>
        <div className="flex items-baseline justify-between border-b border-rule-low pb-2 mb-4">
          <h2 className="text-[11px] font-mono uppercase tracking-[0.22em] text-jet">
            mrr · recall@k · ndcg · μ score
          </h2>
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-jet-mute">
            daily aggregate
          </span>
        </div>
        <MetricsChart data={data} />
      </section>

      {data.length > 0 && (
        <section className="line-up" style={{ animationDelay: "120ms" }}>
          <div className="flex items-end justify-between border-b border-rule pb-2">
            <h2 className="text-[11px] font-mono uppercase tracking-[0.22em] text-jet">
              ledger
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
                <tr key={i} className="border-b border-rule-low last:border-0 hover:bg-bone-deep transition-colors">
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
