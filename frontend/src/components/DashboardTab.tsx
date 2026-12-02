"use client";

import { useCallback, useState } from "react";
import AccountsList from "./AccountsList";
import AccountSettings from "./AccountSettings";
import CurrentSpendCard from "./CurrentSpendCard";
import NetWorthCard from "./NetWorthCard";
import PlaidLink from "./PlaidLink";
import RecentTransactionsCard from "./RecentTransactionsCard";
import Image from "next/image";

interface Props {
  syncKey: number;
  onRefresh: () => void;
  onViewTransactions: () => void;
}

export default function DashboardTab({ syncKey, onRefresh, onViewTransactions }: Props) {
  const [hasAccounts, setHasAccounts] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const onEmpty = useCallback(() => setHasAccounts(false), []);
  const onHasAccounts = useCallback(() => setHasAccounts(true), []);

  return (
    <div className="flex flex-col gap-4 px-4 pt-5 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="Pocket Money" width={28} height={28} className="rounded-md" priority />
          <span className="text-base font-black italic text-accent tracking-tight">POCKET MONEY</span>
        </div>
        <PlaidLink onSuccess={onRefresh} />
      </div>

      {/* Net Worth */}
      {hasAccounts && <NetWorthCard syncKey={syncKey} />}

      {/* Current Spend */}
      {hasAccounts && <CurrentSpendCard syncKey={syncKey} />}

      {/* Accounts */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Accounts</span>
          <button
            onClick={() => setShowSettings(true)}
            className="text-text-secondary hover:text-text-primary transition-colors"
          >
            <i className="fi fi-rr-settings text-sm" style={{ lineHeight: 1 }} />
          </button>
        </div>

        <AccountsList refreshKey={syncKey} onEmpty={onEmpty} onHasAccounts={onHasAccounts} />

        {!hasAccounts && (
          <div className="flex flex-col items-center gap-2 py-16 border border-dashed border-border rounded-2xl">
            <p className="text-sm text-text-secondary">No accounts linked yet.</p>
            <p className="text-xs text-text-secondary">Use "Connect Account" above to get started.</p>
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      {hasAccounts && (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest">Recent</span>
          <RecentTransactionsCard syncKey={syncKey} onViewAll={onViewTransactions} />
        </div>
      )}

      {showSettings && (
        <AccountSettings onClose={() => setShowSettings(false)} onChanged={onRefresh} />
      )}
    </div>
  );
}
