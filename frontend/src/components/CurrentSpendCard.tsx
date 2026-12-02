"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";

const API_URL = "/api/proxy";

function fmtAmt(v: number) {
  if (v >= 1000) return `$${(v / 1000).toFixed(2).replace(/\.?0+$/, "")}k`;
  return `$${Math.round(v)}`;
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

interface DayEntry { date: string; cumulative: string }
interface DailyResp { year: number; month: number; days: DayEntry[] }
interface Pt { day: number; thisMonth: number | null; lastMonth: number | null }

export default function CurrentSpendCard({ syncKey }: { syncKey: number }) {
  const [loading, setLoading] = useState(true);
  const [mtd, setMtd] = useState(0);
  const [delta, setDelta] = useState(0);
  const [points, setPoints] = useState<Pt[]>([]);
  const todayDay = useMemo(() => new Date().getDate(), []);

  useEffect(() => {
    const now = new Date();
    const yr = now.getFullYear();
    const mo = now.getMonth() + 1;
    const day = now.getDate();
    const lmYr = mo === 1 ? yr - 1 : yr;
    const lm = mo === 1 ? 12 : mo - 1;

    Promise.all([
      fetch(`${API_URL}/spending/daily`).then(r => r.json() as Promise<DailyResp>),
      fetch(`${API_URL}/spending/daily?year=${lmYr}&month=${lm}`).then(r => r.json() as Promise<DailyResp>),
    ]).then(([tmData, lmData]) => {
      const tmMap = new Map<number, number>();
      for (const d of tmData.days) tmMap.set(+d.date.split("-")[2], parseFloat(d.cumulative));

      const lmMap = new Map<number, number>();
      for (const d of lmData.days) lmMap.set(+d.date.split("-")[2], parseFloat(d.cumulative));

      const lmLastDay = new Date(lmYr, lm, 0).getDate();

      let tmC = 0, lmC = 0;
      const pts: Pt[] = [];
      for (let d = 1; d <= 31; d++) {
        if (tmMap.has(d)) tmC = tmMap.get(d)!;
        if (lmMap.has(d)) lmC = lmMap.get(d)!;
        pts.push({
          day: d,
          thisMonth: d <= day ? tmC : null,
          lastMonth: d <= lmLastDay ? lmC : null,
        });
      }

      // Compare to same day last month for a fair delta
      let lmSameDay = 0;
      for (let d = 1; d <= Math.min(day, lmLastDay); d++) {
        if (lmMap.has(d)) lmSameDay = lmMap.get(d)!;
      }

      setMtd(tmC);
      setDelta(tmC - lmSameDay);
      setPoints(pts);
    }).finally(() => setLoading(false));
  }, [syncKey]);

  if (loading) return <div className="h-56 rounded-2xl bg-surface border border-border animate-pulse" />;

  const more = delta >= 0;
  const deltaColor = more ? "#FF5C5C" : "#4ADE80";
  const absD = Math.abs(delta);

  return (
    <div className="rounded-2xl bg-surface border border-border overflow-hidden pb-2">
      <div className="px-4 pt-4 pb-2">
        <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest mb-1">
          Current Spend
        </p>
        <p className="text-3xl text-text-primary num" style={{ fontWeight: 300 }}>
          ${mtd.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
        </p>
        <div className="flex items-center gap-1.5 mt-1">
          <i
            className={`fi ${more ? "fi-rr-arrow-trend-up" : "fi-rr-arrow-trend-down"} text-xs`}
            style={{ lineHeight: 1, color: deltaColor }}
          />
          <span className="text-xs" style={{ color: deltaColor }}>
            You&apos;ve spent ${absD.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} {more ? "more" : "less"} than last month
          </span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={168}>
        <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="cscTm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#CCFF00" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#CCFF00" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="cscLm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#9A9A92" stopOpacity={0.1} />
              <stop offset="95%" stopColor="#9A9A92" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#2A2A26" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="day"
            ticks={[1, 9, 16, 24, 31]}
            tickFormatter={(v) => ordinal(v as number)}
            tick={{ fill: "#9A9A92", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={fmtAmt}
            tick={{ fill: "#9A9A92", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            contentStyle={{
              background: "#1A1A1A",
              border: "1px solid #2A2A26",
              borderRadius: 8,
              fontSize: 12,
              color: "#F5F5F0",
            }}
            labelFormatter={(v) => ordinal(Number(v))}
            formatter={(v, name) => [
              `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              name === "thisMonth" ? "This Month" : "Last Month",
            ]}
          />
          <Legend
            iconType="circle"
            iconSize={6}
            wrapperStyle={{ fontSize: 11, paddingLeft: 12 }}
            formatter={(value) => (
              <span style={{ color: "#9A9A92" }}>
                {value === "thisMonth" ? "This Month" : "Last Month"}
              </span>
            )}
          />
          {/* Last Month — dashed gray */}
          <Area
            type="monotone"
            dataKey="lastMonth"
            stroke="#9A9A92"
            strokeWidth={1.5}
            fill="url(#cscLm)"
            dot={false}
            activeDot={false}
            connectNulls={false}
            strokeDasharray="4 2"
          />
          {/* This Month — lime with today ring */}
          <Area
            type="monotone"
            dataKey="thisMonth"
            stroke="#CCFF00"
            strokeWidth={2}
            fill="url(#cscTm)"
            connectNulls={false}
            dot={(props: any) => {
              const { cx, cy, payload, key } = props;
              if (payload.day !== todayDay || payload.thisMonth === null) return <g key={key} />;
              return (
                <g key={key}>
                  <circle cx={cx} cy={cy} r={8} fill="none" stroke="#CCFF00" strokeWidth={1.5} opacity={0.35} />
                  <circle cx={cx} cy={cy} r={4} fill="#CCFF00" />
                </g>
              );
            }}
            activeDot={{ r: 4, fill: "#CCFF00", stroke: "#1A1A1A", strokeWidth: 1 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
