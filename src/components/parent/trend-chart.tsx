"use client";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface TrendPoint {
  date: string;
  pct: number;
  title: string;
}

/** Mock history trend (M9.2). Lazy-loaded by pages via next/dynamic. */
export default function TrendChart({ points, passMark = 60 }: { points: TrendPoint[]; passMark?: number }) {
  const data = points.map((p) => ({
    ...p,
    label: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(p.date)),
  }));
  return (
    <div className="h-64 w-full" role="img" aria-label={`Score trend: ${points.map((p) => `${p.pct}%`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid stroke="#e4e3f0" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#5B5F7A", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: "#5B5F7A", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
          <ReferenceLine y={passMark} stroke="#F5A524" strokeDasharray="4 4" label={{ value: `${passMark}%`, fill: "#8A5200", fontSize: 11, position: "insideTopRight" }} />
          <Tooltip
            formatter={(v) => [`${v}%`, "Score"]}
            labelFormatter={(_, p) => (p?.[0]?.payload as TrendPoint | undefined)?.title ?? ""}
            contentStyle={{ borderRadius: 12, border: "1px solid #e4e3f0" }}
          />
          <Line type="monotone" dataKey="pct" stroke="#3D3BBE" strokeWidth={3} dot={{ r: 5, fill: "#FF7A59", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 7 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
