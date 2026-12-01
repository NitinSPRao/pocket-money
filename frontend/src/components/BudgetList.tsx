"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

interface Budget {
  category: string;
  monthly_limit: number;
  spent: number;
  remaining: number;
}

interface BudgetListProps {
  syncKey: number;
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function barColor(pct: number) {
  if (pct >= 100) return "bg-negative";
  if (pct >= 75) return "bg-yellow-400";
  return "bg-accent";
}

export default function BudgetList({ syncKey }: BudgetListProps) {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/spending/budgets`)
      .then((r) => r.json())
      .then((d) => setBudgets(d.budgets ?? []))
      .finally(() => setLoading(false));
  }, [syncKey]);

  if (loading || budgets.length === 0) return null;

  return (
    <div className="px-4 py-4 rounded-lg bg-surface border border-border">
      <p className="text-xs font-medium text-text-secondary uppercase tracking-widest mb-4">Budgets</p>
      <div className="space-y-3">
        {budgets.map((b) => {
          const pct = Math.min((b.spent / b.monthly_limit) * 100, 100);
          return (
            <div key={b.category}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-text-primary">{b.category}</span>
                <span className="tabular-nums text-text-secondary">
                  {fmt(b.spent)} / {fmt(b.monthly_limit)}
                  {b.remaining < 0 && (
                    <span className="text-negative ml-1">({fmt(Math.abs(b.remaining))} over)</span>
                  )}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${barColor(pct)}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
