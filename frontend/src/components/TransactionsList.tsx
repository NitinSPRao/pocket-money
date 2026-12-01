"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const PAGE_SIZE = 20;

interface Transaction {
  transaction_id: string;
  account_id: string;
  account_name: string;
  institution_name: string;
  name: string;
  amount: number;
  date: string;
  category: string | null;
  pending: boolean;
}

interface TransactionsListProps {
  syncKey: number;
}

export default function TransactionsList({ syncKey }: TransactionsListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(0);
  }, [syncKey]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/transactions?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`)
      .then((r) => r.json())
      .then((d) => {
        setTransactions(d.transactions ?? []);
        setTotal(d.total ?? 0);
      })
      .finally(() => setLoading(false));
  }, [page, syncKey]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (loading) {
    return (
      <div className="space-y-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 rounded-lg bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 border border-dashed border-border rounded-lg">
        <p className="text-sm text-text-secondary">No transactions yet. Hit "Sync now" below.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        {transactions.map((tx) => {
          const isDebit = tx.amount > 0;
          const formatted = new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
          }).format(Math.abs(tx.amount));

          return (
            <div
              key={tx.transaction_id}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface border border-border"
            >
              <div className="flex flex-col min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">{tx.name}</p>
                <p className="text-xs text-text-secondary truncate">
                  {tx.date} · {tx.category ?? tx.account_name}
                  {tx.pending && <span className="ml-1">(pending)</span>}
                </p>
              </div>
              <span className={`tabular-nums text-sm font-medium ml-4 shrink-0 ${isDebit ? "text-negative" : "text-accent"}`}>
                {isDebit ? "-" : "+"}{formatted}
              </span>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <button
            onClick={() => setPage((p) => p - 1)}
            disabled={page === 0}
            className="text-xs text-text-secondary disabled:opacity-30 hover:text-text-primary transition-colors"
          >
            ← Prev
          </button>
          <span className="text-xs text-text-secondary tabular-nums">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages - 1}
            className="text-xs text-text-secondary disabled:opacity-30 hover:text-text-primary transition-colors"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
