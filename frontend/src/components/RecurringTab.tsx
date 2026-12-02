"use client";

import { useEffect, useState } from "react";

const API_URL = "/api/proxy";

type Frequency = "weekly" | "biweekly" | "monthly" | "quarterly" | "annual";

interface RecurringItem {
  name: string;
  category: string;
  last_amount: string;
  last_date: string;
  frequency: Frequency;
  next_expected: string;
  monthly_equivalent: string;
  occurrence_count: number;
}

const FREQ_LABEL: Record<Frequency, string> = {
  weekly:    "Weekly",
  biweekly:  "Every 2 Weeks",
  monthly:   "Monthly",
  quarterly: "Quarterly",
  annual:    "Annual",
};

const FREQ_ORDER: Frequency[] = ["monthly", "weekly", "biweekly", "annual", "quarterly"];

function avatarColor(name: string) {
  const hues = [0, 25, 45, 160, 200, 230, 270, 300];
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff;
  return `hsl(${hues[hash % hues.length]} 60% 40%)`;
}

function fmt(v: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v);
}

function formatNext(iso: string): { label: string; overdue: boolean } {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((date.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, overdue: true };
  if (diff === 0) return { label: "Today", overdue: false };
  if (diff === 1) return { label: "Tomorrow", overdue: false };
  if (diff <= 7) return { label: `In ${diff} days`, overdue: false };
  return {
    label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    overdue: false,
  };
}

function RecurringRow({ item, onDismiss }: { item: RecurringItem; onDismiss: (name: string) => void }) {
  const amount = parseFloat(item.last_amount);
  const initials = item.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const next = formatNext(item.next_expected);

  return (
    <div className="flex items-center gap-3 px-4 py-3.5 group">
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white"
        style={{ background: avatarColor(item.name) }}
      >
        {initials || "?"}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
        <span
          className="inline-block text-[10px] font-medium rounded-full px-1.5 py-0.5 mt-0.5"
          style={
            next.overdue
              ? { background: "#2D0E0E", color: "#FF5C5C" }
              : { background: "#1A1A14", color: "#9A9A92" }
          }
        >
          {next.overdue ? "" : "Next · "}{next.label}
        </span>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-right">
          <p className="text-sm font-medium text-text-primary num">{fmt(amount)}</p>
          <p className="text-[10px] text-text-secondary">{FREQ_LABEL[item.frequency]}</p>
        </div>
        <button
          onClick={() => onDismiss(item.name)}
          aria-label="Remove from recurring"
          className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-text-secondary hover:text-[#FF5C5C] transition-all"
        >
          <i className="fi fi-rr-cross-small text-base" style={{ lineHeight: 1 }} />
        </button>
      </div>
    </div>
  );
}

export default function RecurringTab() {
  const [items, setItems] = useState<RecurringItem[]>([]);
  const [totalMonthly, setTotalMonthly] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/spending/recurring`)
      .then(r => r.json())
      .then(d => {
        setItems(d.items ?? []);
        setTotalMonthly(parseFloat(d.total_monthly ?? "0"));
      })
      .finally(() => setLoading(false));
  }, []);

  async function dismiss(name: string) {
    // Optimistic remove
    setItems(prev => prev.filter(i => i.name !== name));
    await fetch(`${API_URL}/spending/recurring/dismiss`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
  }

  if (loading) {
    return (
      <div className="flex flex-col px-4 pt-5 pb-4 gap-4">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Recurring</span>
        <div className="h-24 rounded-2xl bg-surface border border-border animate-pulse" />
        <div className="h-48 rounded-2xl bg-surface border border-border animate-pulse" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col px-4 pt-5 pb-4 gap-4">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Recurring</span>
        <div className="flex flex-col items-center gap-2 py-16 border border-dashed border-border rounded-2xl">
          <i className="fi fi-rr-refresh text-2xl text-text-secondary" style={{ lineHeight: 1 }} />
          <p className="text-sm text-text-secondary">No recurring charges detected yet.</p>
          <p className="text-xs text-text-secondary">Needs a few months of transaction history.</p>
        </div>
      </div>
    );
  }

  const groups = FREQ_ORDER
    .map(freq => ({ freq, rows: items.filter(i => i.frequency === freq) }))
    .filter(g => g.rows.length > 0);

  return (
    <div className="flex flex-col px-4 pt-5 pb-4 gap-4">
      <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Recurring</span>

      {/* Monthly committed summary */}
      <div className="rounded-2xl bg-surface border border-border px-5 py-4">
        <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest mb-1">
          Monthly Committed
        </p>
        <p className="text-3xl num text-text-primary" style={{ fontWeight: 300 }}>
          {fmt(totalMonthly)}
        </p>
        <p className="text-xs text-text-secondary mt-1">
          {items.length} recurring charge{items.length !== 1 ? "s" : ""} detected
        </p>
      </div>

      {/* Grouped by frequency */}
      {groups.map(group => (
        <div key={group.freq} className="flex flex-col gap-2">
          <span className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest px-1">
            {FREQ_LABEL[group.freq]}
          </span>
          <div className="rounded-2xl bg-surface border border-border overflow-hidden divide-y divide-border/60">
            {group.rows.map((item, i) => (
              <RecurringRow key={`${item.name}-${i}`} item={item} onDismiss={dismiss} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
