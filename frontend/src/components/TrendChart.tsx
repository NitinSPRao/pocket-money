"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

interface MonthRow {
  year: number;
  month: number;
  spend: number;
  income: number;
}

interface TrendChartProps {
  syncKey: number;
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export default function TrendChart({ syncKey }: TrendChartProps) {
  const [months, setMonths] = useState<MonthRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/spending/trend`)
      .then((r) => r.json())
      .then((d) => setMonths(d.months ?? []))
      .finally(() => setLoading(false));
  }, [syncKey]);

  const chartData = months.map((m) => ({
    name: MONTH_NAMES[m.month - 1],
    Spend: Number(m.spend),
    Income: Number(m.income),
  }));

  return (
    <div className="px-4 py-4 rounded-lg bg-surface border border-border">
      <p className="text-xs font-medium text-text-secondary uppercase tracking-widest mb-4">6-Month Trend</p>
      {loading ? (
        <div className="h-40 rounded bg-border animate-pulse" />
      ) : chartData.length === 0 ? (
        <p className="text-sm text-text-secondary text-center py-8">No trend data yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={chartData} barCategoryGap="30%">
            <XAxis dataKey="name" tick={{ fill: "#9A9A92", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#9A9A92", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={40} />
            <Tooltip
              formatter={(v) => fmt(Number(v))}
              contentStyle={{ background: "#1A1A1A", border: "1px solid #2A2A26", borderRadius: 6, fontSize: 12 }}
              itemStyle={{ color: "#F5F5F0" }}
            />
            <Legend wrapperStyle={{ fontSize: 11, color: "#9A9A92" }} />
            <Bar dataKey="Spend" fill="#FF5C5C" radius={[3, 3, 0, 0]} />
            <Bar dataKey="Income" fill="#CCFF00" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
