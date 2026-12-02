"use client";

import { useEffect, useRef, useState } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, Tooltip,
} from "recharts";

const API_URL = "/api/proxy";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const p = (v: unknown) => parseFloat(String(v ?? 0)) || 0;

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const CAT_COLORS: Record<string, string> = {
  FOOD_AND_DRINK: "#F97316",
  TRAVEL: "#60A5FA",
  TRANSPORTATION: "#818CF8",
  GENERAL_MERCHANDISE: "#A78BFA",
  MEDICAL: "#F87171",
  ENTERTAINMENT: "#E879F9",
  PERSONAL_CARE: "#34D399",
  INCOME: "#4ADE80",
  TRANSFER_IN: "#4ADE80",
  TRANSFER_OUT: "#9A9A92",
  LOAN_PAYMENTS: "#FBBF24",
  GOVERNMENT_AND_NON_PROFIT: "#94A3B8",
  GENERAL_SERVICES: "#CBD5E1",
  Other: "#6B7280",
};

const CAT_ICONS: Record<string, string> = {
  FOOD_AND_DRINK: "fi-rr-utensils",
  TRAVEL: "fi-rr-plane-alt",
  TRANSPORTATION: "fi-rr-car",
  GENERAL_MERCHANDISE: "fi-rr-shopping-bag",
  MEDICAL: "fi-rr-heart",
  ENTERTAINMENT: "fi-rr-music",
  PERSONAL_CARE: "fi-rr-leaf",
  INCOME: "fi-rr-arrow-up",
  TRANSFER_IN: "fi-rr-arrow-up",
  TRANSFER_OUT: "fi-rr-arrows-repeat",
  LOAN_PAYMENTS: "fi-rr-dollar",
  GOVERNMENT_AND_NON_PROFIT: "fi-rr-landmark",
  GENERAL_SERVICES: "fi-rr-tools",
  Other: "fi-rr-receipt",
};

const CAT_LABELS: Record<string, string> = {
  FOOD_AND_DRINK: "Food & Drink",
  TRAVEL: "Travel",
  TRANSPORTATION: "Transportation",
  GENERAL_MERCHANDISE: "Shopping",
  MEDICAL: "Medical",
  ENTERTAINMENT: "Entertainment",
  PERSONAL_CARE: "Personal Care",
  INCOME: "Income",
  TRANSFER_IN: "Transfers In",
  TRANSFER_OUT: "Transfers Out",
  LOAN_PAYMENTS: "Loan Payments",
  GOVERNMENT_AND_NON_PROFIT: "Government",
  GENERAL_SERVICES: "Services",
  Other: "Other",
};

interface MonthData { year: number; month: number; spend: number; income: number }
interface Category { category: string; total: number; pct_of_spend: number }
interface DayData { date: string; cumulative: number }

// Semicircle gauge
function Gauge({ ratio }: { ratio: number }) {
  const r = 60;
  const cx = 80;
  const cy = 70;
  const startAngle = Math.PI;
  const endAngle = 0;
  const clamped = Math.min(ratio, 1.2);
  const angle = startAngle - clamped * Math.PI;
  const arcX = (a: number) => cx + r * Math.cos(a);
  const arcY = (a: number) => cy + r * Math.sin(a);

  const color = ratio > 1 ? "#FF5C5C" : ratio > 0.8 ? "#FBBF24" : "#CCFF00";

  const describeArc = (start: number, end: number) => {
    const x1 = arcX(start), y1 = arcY(start);
    const x2 = arcX(end), y2 = arcY(end);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 0 ${x2} ${y2}`;
  };

  const needleAngle = startAngle - clamped * Math.PI;
  const nx = cx + (r - 8) * Math.cos(needleAngle);
  const ny = cy + (r - 8) * Math.sin(needleAngle);

  return (
    <svg width={160} height={80} viewBox="0 0 160 80">
      <path d={describeArc(startAngle, endAngle)} stroke="#2A2A26" strokeWidth={8} fill="none" strokeLinecap="round" />
      {ratio > 0 && (
        <path d={describeArc(startAngle, angle)} stroke={color} strokeWidth={8} fill="none" strokeLinecap="round" />
      )}
      <circle cx={nx} cy={ny} r={5} fill={color} />
    </svg>
  );
}

export default function SpendingTab({ syncKey }: { syncKey: number }) {
  const now = new Date();
  const [selYear, setSelYear] = useState(now.getFullYear());
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [trend, setTrend] = useState<MonthData[]>([]);
  const [summary, setSummary] = useState<{ spend: number; income: number; categories: Category[] } | null>(null);
  const [daily, setDaily] = useState<DayData[]>([]);
  const [budgetTotal, setBudgetTotal] = useState(0);
  const chartRef = useRef<HTMLDivElement>(null);

  // Fetch trend (6 months income/spend)
  useEffect(() => {
    fetch(`${API_URL}/spending/trend`)
      .then((r) => r.json())
      .then((d) => setTrend((d.months ?? []).map((m: MonthData) => ({
        ...m, spend: p(m.spend), income: p(m.income),
      }))));
  }, [syncKey]);

  // Fetch summary for selected month
  useEffect(() => {
    fetch(`${API_URL}/spending/summary?year=${selYear}&month=${selMonth}`)
      .then((r) => r.json())
      .then((d) => setSummary({
        spend: p(d.spend_total),
        income: p(d.income_total),
        categories: (d.categories ?? []).map((c: Category) => ({ ...c, total: p(c.total) })),
      }));
  }, [selYear, selMonth, syncKey]);

  // Fetch daily cumulative
  useEffect(() => {
    fetch(`${API_URL}/spending/daily?year=${selYear}&month=${selMonth}`)
      .then((r) => r.json())
      .then((d) => setDaily((d.days ?? []).map((day: DayData) => ({ ...day, cumulative: p(day.cumulative) }))));
  }, [selYear, selMonth, syncKey]);

  // Fetch budgets for gauge
  useEffect(() => {
    fetch(`${API_URL}/spending/budgets`)
      .then((r) => r.json())
      .then((d) => {
        const total = (d.budgets ?? []).reduce((s: number, b: { monthly_limit: unknown }) => s + p(b.monthly_limit), 0);
        setBudgetTotal(total);
      });
  }, [syncKey]);

  // Scroll selected month into view
  useEffect(() => {
    if (!chartRef.current) return;
    const idx = trend.findIndex((m) => m.year === selYear && m.month === selMonth);
    if (idx >= 0) {
      const col = chartRef.current.children[idx] as HTMLElement;
      col?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [trend, selYear, selMonth]);

  const maxVal = Math.max(...trend.map((m) => Math.max(m.income, m.spend)), 1);
  const spendRatio = budgetTotal > 0 && summary ? summary.spend / budgetTotal : 0;
  const netIncome = summary ? summary.income - summary.spend : 0;
  const netPct = summary && summary.income > 0 ? Math.round((netIncome / summary.income) * 100) : 0;

  const spendCategories = summary?.categories.filter((c) => c.total > 0) ?? [];

  // Daily chart data with day-of-month label
  const dailyChart = daily.map((d) => ({
    day: parseInt(d.date.split("-")[2]),
    value: d.cumulative,
  }));

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-4">
      {/* Title */}
      <div className="text-center">
        <h1 className="text-base font-semibold text-text-primary">Spending</h1>
      </div>

      {/* Period selector */}
      <div className="flex gap-2 justify-center">
        {["Week", "Month", "Quarter", "Year"].map((p) => (
          <button
            key={p}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              p === "Month"
                ? "bg-text-primary text-canvas"
                : "bg-surface border border-border text-text-secondary"
            }`}
            disabled={p !== "Month"}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Monthly bar chart - scrollable */}
      <div className="flex flex-col gap-2">
        <div className="overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          <div ref={chartRef} className="flex gap-2 w-max px-1">
            {trend.map((m) => {
              const isSel = m.year === selYear && m.month === selMonth;
              const incH = Math.round((m.income / maxVal) * 80);
              const spH = Math.round((m.spend / maxVal) * 80);
              return (
                <button
                  key={`${m.year}-${m.month}`}
                  onClick={() => { setSelYear(m.year); setSelMonth(m.month); }}
                  className={`flex flex-col items-center gap-1.5 w-[72px] p-2 rounded-xl border transition-colors ${
                    isSel ? "border-text-primary bg-surface" : "border-transparent hover:border-border"
                  }`}
                >
                  <div className="flex items-end gap-1" style={{ height: 88 }}>
                    <div className="w-5 rounded-t-sm bg-[#4F87F5]" style={{ height: incH || 2 }} />
                    <div className="w-5 rounded-t-sm bg-[#4A4A44]" style={{ height: spH || 2 }} />
                  </div>
                  <span className={`text-xs ${isSel ? "text-text-primary font-medium" : "text-text-secondary"}`}>
                    {MONTH_NAMES[m.month - 1]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex gap-4 justify-center">
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#4F87F5]" /><span className="text-xs text-text-secondary">Income</span></div>
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#4A4A44]" /><span className="text-xs text-text-secondary">Total Spend</span></div>
        </div>
      </div>

      {/* Summary card */}
      {summary && (
        <div className="rounded-2xl bg-surface border border-border overflow-hidden">
          <div className="flex items-center gap-4 px-5 py-4 border-b border-border">
            <i className="fi fi-rr-money-check-alt text-xl text-text-secondary" style={{ lineHeight: 1 }} />
            <span className="flex-1 text-sm font-medium text-text-primary">Income</span>
            <span className="num text-sm text-text-primary">{fmt(summary.income)}</span>
          </div>
          <div className="flex items-center gap-4 px-5 py-4 border-b border-border">
            <i className="fi fi-rr-money-bill text-xl text-text-secondary" style={{ lineHeight: 1 }} />
            <span className="flex-1 text-sm font-medium text-text-primary">Total Spend</span>
            <span className="num text-sm text-text-primary">{fmt(summary.spend)}</span>
          </div>
          <div className="flex items-center gap-4 px-5 py-4">
            <span className="w-5 h-5 rounded-full border border-text-secondary flex items-center justify-center flex-shrink-0">
              <span className="text-[9px] text-text-secondary font-bold">=</span>
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium text-text-primary">Net Income</p>
              {summary.income > 0 && (
                <p className="text-xs text-text-secondary">{netPct}% left for savings &amp; debt</p>
              )}
            </div>
            <span className={`num text-sm font-semibold ${netIncome >= 0 ? "text-[#CCFF00]" : "text-[#FF5C5C]"}`}>
              {fmt(netIncome)}
            </span>
          </div>
        </div>
      )}

      {/* HOW DID YOU DO? */}
      {budgetTotal > 0 && summary && (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">How did you do?</span>
          <div className="rounded-2xl bg-surface border border-border p-5 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <Gauge ratio={spendRatio} />
              <div className="flex-1">
                <p className="text-sm text-text-primary leading-snug">
                  You spent{" "}
                  <span className={spendRatio <= 1 ? "text-[#CCFF00] font-semibold" : "text-[#FF5C5C] font-semibold"}>
                    {fmt(Math.abs(budgetTotal - summary.spend))}{" "}
                    {spendRatio <= 1 ? "under" : "over"}
                  </span>{" "}
                  your budget of {fmt(budgetTotal)} with a total of {fmt(summary.spend)}.
                </p>
              </div>
            </div>

            {/* Cumulative spend line */}
            {dailyChart.length > 0 && (
              <div style={{ height: 120 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="spGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F87F5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4F87F5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    {budgetTotal > 0 && (
                      <line x1="0%" y1={budgetTotal} x2="100%" y2={budgetTotal} stroke="#CCFF00" strokeDasharray="4 4" strokeWidth={1} />
                    )}
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#9A9A92" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#9A9A92" }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                    <Tooltip
                      contentStyle={{ background: "#1A1A1A", border: "1px solid #2A2A26", borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => [fmt(Number(v)), "Cumulative spend"]}
                      labelFormatter={(l) => `Day ${l}`}
                    />
                    <Area type="monotone" dataKey="value" stroke="#4F87F5" fill="url(#spGrad)" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Breakdown */}
      {spendCategories.length > 0 && (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Breakdown</span>

          {/* Donut */}
          <div className="relative" style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={spendCategories}
                  dataKey="total"
                  cx="50%"
                  cy="50%"
                  innerRadius={72}
                  outerRadius={95}
                  paddingAngle={2}
                  startAngle={90}
                  endAngle={-270}
                >
                  {spendCategories.map((c) => (
                    <Cell key={c.category} fill={CAT_COLORS[c.category] ?? "#6B7280"} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-text-secondary">
                {MONTH_NAMES[selMonth - 1]} spend
              </span>
              <span className="num text-2xl text-text-primary font-semibold">
                {summary ? fmt(summary.spend) : "—"}
              </span>
            </div>
          </div>

          {/* Category list */}
          <div className="rounded-2xl bg-surface border border-border overflow-hidden">
            {spendCategories.map((c, i) => (
              <div
                key={c.category}
                className={`flex items-center gap-4 px-5 py-3.5 ${i < spendCategories.length - 1 ? "border-b border-border" : ""}`}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: (CAT_COLORS[c.category] ?? "#6B7280") + "22" }}
                >
                  <i
                    className={`fi ${CAT_ICONS[c.category] ?? "fi-rr-receipt"} text-sm`}
                    style={{ color: CAT_COLORS[c.category] ?? "#6B7280", lineHeight: 1 }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary">
                    {CAT_LABELS[c.category] ?? c.category}
                  </p>
                  <p className="text-xs text-text-secondary">{c.pct_of_spend.toFixed(0)}% of spend</p>
                </div>
                <span className="num text-sm text-text-primary">{fmt(c.total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
