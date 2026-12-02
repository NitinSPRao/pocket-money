"use client";

import TransactionsList from "./TransactionsList";

interface Props { syncKey: number }

export default function TransactionsTab({ syncKey }: Props) {
  return (
    <div className="flex flex-col gap-4 px-4 pt-5 pb-4">
      <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Transactions</span>
      <TransactionsList syncKey={syncKey} />
    </div>
  );
}
