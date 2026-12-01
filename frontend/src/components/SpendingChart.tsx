"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const COLORS = ["#CCFF00", "#A8D400", "#84AA00", "#608000", "#3C5600", "#182C00", "#9A9A92"];

interface Category {
  category: string;
  total: number;
  pct_of_spend: number;
}

interface SummaryData {
  year: number;
  month: number;
  spend_total: number;
  income_total: number;
  categories: Category[];
}

interface SpendingChartProps {
  syncKey: number;
}

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export default function SpendingChart({ syncKey }: SpendingChartProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/spending/summary?year=${year}&month=${month}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [year, month, syncKey]);

  function prevMonth() {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
    if (isCurrentMonth) return;
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
  }

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  const top6 = data?.categories.slice(0, 6) ?? [];
  const otherTotal = data?.categories.slice(6).reduce((s, c) => s + c.total, 0) ?? 0;
  const chartData = [
    ...top6,
    ...(otherTotal > 0 ? [{ category: "Other", total: otherTotal, pct_of_spend: 0 }] : []),
  ];

  return (
    <div className="px-4 py-4 rounded-lg bg-surface border border-border">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-medium text-text-secondary uppercase tracking-widest">Spending</p>
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <button onClick={prevMonth} className="px-2 py-1 hover:text-text-primary transition-colors">‹</button>
          <span className="tabular-nums">{MONTH_NAMES[month - 1]} {year}</span>
          <button onClick={nextMonth} disabled={isCurrentMonth} className="px-2 py-1 hover:text-text-primary transition-colors disabled:opacity-30">›</button>
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded bg-border animate-pulse" />
      ) : !data || data.categories.length === 0 ? (
        <p className="text-sm text-text-secondary text-center py-8">No transactions this month.</p>
      ) : (
        <div className="flex gap-4 items-center">
          {/* Donut */}
          <div className="w-40 h-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} dataKey="total" innerRadius="60%" outerRadius="80%" strokeWidth={0}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => fmt(Number(v))}
                  contentStyle={{ background: "#1A1A1A", border: "1px solid #2A2A26", borderRadius: 6, fontSize: 12 }}
                  itemStyle={{ color: "#F5F5F0" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend + totals */}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-xs text-text-secondary mb-3">
              <span>Spent <span className="text-negative font-medium tabular-nums">{fmt(data.spend_total)}</span></span>
              <span>Income <span className="text-accent font-medium tabular-nums">{fmt(data.income_total)}</span></span>
            </div>
            <div className="space-y-1">
              {chartData.map((c, i) => (
                <div key={c.category} className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-text-secondary truncate flex-1">{c.category}</span>
                  <span className="tabular-nums text-text-primary">{fmt(c.total)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
