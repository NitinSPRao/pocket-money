"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import AccountsList from "@/components/AccountsList";
import PlaidLink from "@/components/PlaidLink";
import TransactionsList from "@/components/TransactionsList";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [syncKey, setSyncKey] = useState(0);
  const [hasAccounts, setHasAccounts] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);
  const onEmpty = useCallback(() => setHasAccounts(false), []);
  const onHasAccounts = useCallback(() => setHasAccounts(true), []);

  const syncTransactions = useCallback(async () => {
    setSyncing(true);
    try {
      await fetch(`${API_URL}/transactions/sync`, { method: "POST" });
      setSyncKey((k) => k + 1);
    } finally {
      setSyncing(false);
    }
  }, []);

  return (
    <main className="flex flex-1 flex-col items-center px-6 py-12 gap-8">
      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-lg">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Pocket Money" width={32} height={32} className="rounded-md" priority />
          <span className="text-lg font-black italic text-accent tracking-tight">POCKET MONEY</span>
        </div>
        <div className="flex items-center gap-2">
          {hasAccounts && (
            <button
              onClick={syncTransactions}
              disabled={syncing}
              className="px-4 py-2 text-sm font-medium text-text-primary border border-border rounded-lg disabled:opacity-40 hover:bg-surface transition-colors"
            >
              {syncing ? "Syncing…" : "Sync Transactions"}
            </button>
          )}
          {/* Single PlaidLink instance — always mounted, avoids double script load */}
          <PlaidLink onSuccess={refresh} />
        </div>
      </div>

      {/* Accounts section */}
      <div className="w-full max-w-lg flex flex-col gap-4">
        <h2 className="text-sm font-medium text-text-secondary uppercase tracking-widest">
          Accounts
        </h2>

        <AccountsList
          refreshKey={refreshKey}
          onEmpty={onEmpty}
          onHasAccounts={onHasAccounts}
        />

        {!hasAccounts && (
          <div className="flex flex-col items-center gap-2 py-16 border border-dashed border-border rounded-lg">
            <p className="text-sm text-text-secondary">No accounts linked yet.</p>
            <p className="text-xs text-text-secondary">Use "Connect Account" above to get started.</p>
          </div>
        )}
      </div>

      {/* Transactions section */}
      {hasAccounts && (
        <div className="w-full max-w-lg flex flex-col gap-4">
          <h2 className="text-sm font-medium text-text-secondary uppercase tracking-widest">
            Transactions
          </h2>
          <TransactionsList syncKey={syncKey} />
        </div>
      )}
    </main>
  );
}
