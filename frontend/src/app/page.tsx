"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import AccountsList from "@/components/AccountsList";
import AccountSettings from "@/components/AccountSettings";
import BudgetList from "@/components/BudgetList";
import NetWorthCard from "@/components/NetWorthCard";
import PlaidLink from "@/components/PlaidLink";
import SpendingChart from "@/components/SpendingChart";
import TransactionsList from "@/components/TransactionsList";
import TrendChart from "@/components/TrendChart";

const API_URL = "/api/proxy";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [hasAccounts, setHasAccounts] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);
  const onEmpty = useCallback(() => setHasAccounts(false), []);
  const onHasAccounts = useCallback(() => setHasAccounts(true), []);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      await fetch(`${API_URL}/accounts/refresh-balances`, { method: "POST" });
      setRefreshKey((k) => k + 1);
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
        {/* Single PlaidLink instance — always mounted, avoids double script load */}
        <PlaidLink onSuccess={refresh} />
      </div>

      {/* Accounts section */}
      <div className="w-full max-w-lg flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-text-secondary uppercase tracking-widest">Accounts</h2>
          <button
            onClick={() => setShowSettings(true)}
            className="text-text-secondary hover:text-text-primary transition-colors"
            title="Account settings"
          >
            <i className="fi fi-rr-settings text-base" style={{ lineHeight: 1 }} />
          </button>
        </div>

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

      {/* Dashboard section */}
      {hasAccounts && (
        <div className="w-full max-w-lg flex flex-col gap-3">
          <h2 className="text-sm font-medium text-text-secondary uppercase tracking-widest">Overview</h2>
          <NetWorthCard syncKey={refreshKey} />
          <SpendingChart syncKey={refreshKey} />
          <TrendChart syncKey={refreshKey} />
          <BudgetList syncKey={refreshKey} />
        </div>
      )}

      {/* Transactions section */}
      {hasAccounts && (
        <div className="w-full max-w-lg flex flex-col gap-4">
          <h2 className="text-sm font-medium text-text-secondary uppercase tracking-widest">
            Transactions
          </h2>
          <TransactionsList syncKey={refreshKey} />
        </div>
      )}

      {hasAccounts && (
        <button
          onClick={sync}
          disabled={syncing}
          className="text-xs text-text-secondary disabled:opacity-40 hover:text-text-primary transition-colors pb-4"
        >
          {syncing ? "Syncing…" : "Sync now"}
        </button>
      )}

      {showSettings && (
        <AccountSettings
          onClose={() => setShowSettings(false)}
          onChanged={refresh}
        />
      )}
    </main>
  );
}
