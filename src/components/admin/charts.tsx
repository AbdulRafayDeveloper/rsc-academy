"use client";
/** Recharts wrappers for admin dashboards (loaded lazily via next/dynamic). */
import * as React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

const axis = { stroke: "#5B5F7A", fontSize: 12, tickLine: false, axisLine: false } as const;
const tooltipStyle = { borderRadius: 10, border: "1px solid #E4E3F0", fontSize: 13 };

export function RevenueArea({ data, height = 240 }: { data: { week: string; revenue: number }[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={`Revenue by week: ${data.map((d) => `${d.week} £${d.revenue}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3D3BBE" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#3D3BBE" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#E4E3F0" />
          <XAxis dataKey="week" {...axis} />
          <YAxis {...axis} tickFormatter={(v) => `£${v}`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`£${Number(v).toFixed(2)}`, "Revenue"]} />
          <Area type="monotone" dataKey="revenue" stroke="#3D3BBE" strokeWidth={2.5} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MultiLine({
  data,
  lines,
  height = 220,
  label,
}: {
  data: object[];
  lines: { key: string; name: string; color: string }[];
  height?: number;
  label: string;
}) {
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E4E3F0" />
          <XAxis dataKey="week" {...axis} />
          <YAxis {...axis} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {lines.map((l) => (
            <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={2.5} dot={{ r: 3 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBars({
  data,
  xKey,
  yKey,
  name,
  color = "#3D3BBE",
  height = 220,
  money,
  label,
}: {
  data: object[];
  xKey: string;
  yKey: string;
  name: string;
  color?: string;
  height?: number;
  money?: boolean;
  label: string;
}) {
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E4E3F0" />
          <XAxis dataKey={xKey} {...axis} />
          <YAxis {...axis} allowDecimals={false} tickFormatter={money ? (v) => `£${v}` : undefined} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [money ? `£${Number(v).toFixed(2)}` : String(v), name]} />
          <Bar dataKey={yKey} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default RevenueArea;
