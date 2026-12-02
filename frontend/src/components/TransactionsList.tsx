"use client";

import { useEffect, useState } from "react";

const API_URL = "/api/proxy";
const PAGE_SIZE = 20;
const INITIAL_SHOW = 5;

interface Transaction {
  transaction_id: string;
  account_id: string;
  account_name: string;
  institution_name: string;
  name: string;
  amount: number | string;
  date: string;
  category: string | null;
  pending: boolean;
}

const CATEGORY_MAP: Record<string, { icon: string; bg: string; fg: string }> = {
  FOOD_AND_DRINK:          { icon: "fi-rr-utensils",       bg: "#2D1A0E", fg: "#F97316" },
  TRAVEL:                  { icon: "fi-rr-plane-alt",       bg: "#0E1A2D", fg: "#60A5FA" },
  TRANSPORTATION:          { icon: "fi-rr-car",             bg: "#0E1A2D", fg: "#60A5FA" },
  GENERAL_MERCHANDISE:     { icon: "fi-rr-shopping-bag",    bg: "#1A0E2D", fg: "#A78BFA" },
  MEDICAL:                 { icon: "fi-rr-heart",           bg: "#2D0E0E", fg: "#F87171" },
  ENTERTAINMENT:           { icon: "fi-rr-music",           bg: "#1A0E1A", fg: "#E879F9" },
  PERSONAL_CARE:           { icon: "fi-rr-leaf",            bg: "#0E2D1A", fg: "#34D399" },
  INCOME:                  { icon: "fi-rr-arrow-up",        bg: "#0E2D1A", fg: "#4ADE80" },
  TRANSFER_IN:             { icon: "fi-rr-arrow-up",        bg: "#0E2D1A", fg: "#4ADE80" },
  TRANSFER_OUT:            { icon: "fi-rr-arrows-repeat",   bg: "#1A1A14", fg: "#9A9A92" },
  LOAN_PAYMENTS:           { icon: "fi-rr-dollar",          bg: "#2D2A0E", fg: "#FBBF24" },
  GOVERNMENT_AND_NON_PROFIT: { icon: "fi-rr-landmark",     bg: "#1A1A1A", fg: "#9A9A92" },
  GENERAL_SERVICES:        { icon: "fi-rr-tools",           bg: "#1A1A1A", fg: "#9A9A92" },
};
const DEFAULT_CAT = { icon: "fi-rr-receipt", bg: "#1A1A1A", fg: "#9A9A92" };

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

interface TransactionsListProps {
  syncKey: number;
}

export default function TransactionsList({ syncKey }: TransactionsListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setPage(0);
    setExpanded(false);
  }, [syncKey]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/transactions?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`)
      .then((r) => r.json())
      .then((d) => {
        if (page === 0) {
          setTransactions(d.transactions ?? []);
        } else {
          setTransactions((prev) => [...prev, ...(d.transactions ?? [])]);
        }
        setTotal(d.total ?? 0);
      })
      .finally(() => setLoading(false));
  }, [page, syncKey]);

  if (loading && page === 0) {
    return (
      <div className="rounded-2xl bg-surface border border-border overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={`flex items-center gap-4 px-5 py-4 ${i < 4 ? "border-b border-border" : ""}`}>
            <div className="w-10 h-10 rounded-full bg-border animate-pulse flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-32 rounded bg-border animate-pulse" />
              <div className="h-3 w-24 rounded bg-border animate-pulse" />
            </div>
            <div className="h-3.5 w-16 rounded bg-border animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 border border-dashed border-border rounded-2xl">
        <p className="text-sm text-text-secondary">No transactions yet. Hit "Sync now" below.</p>
      </div>
    );
  }

  const visible = expanded ? transactions : transactions.slice(0, INITIAL_SHOW);
  const hasMore = transactions.length < total;
  const canExpand = !expanded && transactions.length > INITIAL_SHOW;

  return (
    <div className="rounded-2xl bg-surface border border-border overflow-hidden">
      {visible.map((tx, i) => {
        const cat = CATEGORY_MAP[tx.category ?? ""] ?? DEFAULT_CAT;
        const amount = parseFloat(String(tx.amount));
        const isCredit = amount < 0;
        const fmtAmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.abs(amount));
        const isLast = i === visible.length - 1 && !canExpand && !hasMore;

        return (
          <div
            key={tx.transaction_id}
            className={`flex items-center gap-4 px-5 py-3.5 ${!isLast ? "border-b border-border" : ""}`}
          >
            {/* Category circle */}
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: cat.bg }}
            >
              <i className={`fi ${cat.icon} text-sm`} style={{ color: cat.fg, lineHeight: 1 }} />
            </div>

            {/* Name + date */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">{tx.name}</p>
              <p className="text-xs text-text-secondary">
                {formatDate(tx.date)}{tx.pending ? " · Pending" : ""}
              </p>
            </div>

            {/* Amount */}
            <span className={`num text-sm shrink-0 ${isCredit ? "text-[#4ADE80]" : "text-text-primary"}`}>
              {isCredit ? "+" : ""}{fmtAmt}
            </span>
          </div>
        );
      })}

      {/* See more / Load more */}
      {(canExpand || (expanded && hasMore)) && (
        <button
          onClick={() => {
            if (canExpand) { setExpanded(true); }
            else { setPage((p) => p + 1); }
          }}
          disabled={loading}
          className="w-full py-4 text-sm font-medium text-text-primary border-t border-border hover:bg-white/[0.03] transition-colors disabled:opacity-40"
        >
          {loading ? "Loading…" : canExpand ? "See more" : "Load more"}
        </button>
      )}
    </div>
  );
}
