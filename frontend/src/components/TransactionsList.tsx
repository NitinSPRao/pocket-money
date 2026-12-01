"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/transactions`)
      .then((r) => r.json())
      .then((d) => setTransactions(d.transactions ?? []))
      .finally(() => setLoading(false));
  }, [syncKey]);

  if (loading) {
    return (
      <div className="w-full max-w-lg space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-lg bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 border border-dashed border-border rounded-lg">
        <p className="text-sm text-text-secondary">No transactions yet.</p>
        <p className="text-xs text-text-secondary">Click "Sync Transactions" to fetch your history.</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg space-y-1">
      {transactions.map((tx) => {
        const isDebit = tx.amount > 0;
        const formatted = new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
        }).format(Math.abs(tx.amount));

        return (
          <div
            key={tx.transaction_id}
            className="flex items-center justify-between px-4 py-3 rounded-lg bg-surface border border-border"
          >
            <div className="flex flex-col min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">{tx.name}</p>
              <p className="text-xs text-text-secondary">
                {tx.date} · {tx.category ?? tx.account_name}
                {tx.pending && <span className="ml-1 text-text-secondary">(pending)</span>}
              </p>
            </div>
            <span
              className={`tabular text-sm font-medium ml-4 shrink-0 ${
                isDebit ? "text-negative" : "text-accent"
              }`}
            >
              {isDebit ? "-" : "+"}{formatted}
            </span>
          </div>
        );
      })}
    </div>
  );
}
