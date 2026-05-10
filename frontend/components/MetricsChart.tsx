"use client";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import type { DayMetrics } from "@/lib/types";

interface Props {
  data: DayMetrics[];
}

const JET = "#0a0a0a";
const SIGNAL = "#c8341e";
const MUTE = "#6e6e6e";
const RULE = "#b8b1a1";

export function MetricsChart({ data }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 border border-dashed border-rule">
        <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-jet-mute">
          // no telemetry on file
        </p>
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 10, right: 16, bottom: 5, left: 0 }}>
        <CartesianGrid stroke={RULE} strokeDasharray="1 3" vertical={false} />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 10, fontFamily: "var(--font-mono-stack)", fill: MUTE, letterSpacing: "0.05em" }}
          axisLine={{ stroke: JET }}
          tickLine={{ stroke: JET }}
        />
        <YAxis
          domain={[0, 1]}
          tick={{ fontSize: 10, fontFamily: "var(--font-mono-stack)", fill: MUTE }}
          axisLine={{ stroke: JET }}
          tickLine={{ stroke: JET }}
        />
        <Tooltip
          contentStyle={{
            background: JET,
            border: `1px solid ${SIGNAL}`,
            borderRadius: 0,
            color: "#f2efe9",
            fontFamily: "var(--font-mono-stack)",
            fontSize: 11,
            padding: "6px 8px",
          }}
          itemStyle={{ color: "#f2efe9" }}
          labelStyle={{ color: SIGNAL, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: 4 }}
          formatter={(v) => (typeof v === "number" ? v.toFixed(3) : v)}
        />
        <Legend
          iconType="plainline"
          wrapperStyle={{
            fontFamily: "var(--font-mono-stack)",
            fontSize: 10,
            color: JET,
            textTransform: "uppercase",
            letterSpacing: "0.18em",
            paddingTop: 8,
          }}
        />
        <Line type="linear" dataKey="avg_mrr"    name="mrr"      stroke={JET}    strokeWidth={1} dot={{ r: 2, fill: JET }} activeDot={{ r: 3 }} />
        <Line type="linear" dataKey="avg_recall" name="recall@k" stroke={SIGNAL} strokeWidth={1.5} dot={{ r: 2, fill: SIGNAL }} activeDot={{ r: 3 }} />
        <Line type="linear" dataKey="avg_ndcg"   name="ndcg"     stroke={JET}    strokeWidth={1} strokeDasharray="3 3" dot={false} />
        <Line type="linear" dataKey="avg_score"  name="μ score"  stroke={MUTE}   strokeWidth={1} strokeDasharray="1 3" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
