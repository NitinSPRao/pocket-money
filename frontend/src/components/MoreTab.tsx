"use client";

import { useState } from "react";
import AccountSettings from "./AccountSettings";

const API_URL = "/api/proxy";

interface Props { onRefresh: () => void }

export default function MoreTab({ onRefresh }: Props) {
  const [syncing, setSyncing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  async function sync() {
    setSyncing(true);
    try {
      await fetch(`${API_URL}/accounts/refresh-balances`, { method: "POST" });
      onRefresh();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-col px-4 pt-5 pb-4">
      <span className="text-xs font-semibold text-text-secondary uppercase tracking-widest mb-4">More</span>

      <div className="rounded-2xl bg-surface border border-border overflow-hidden">
        <button
          onClick={() => setShowSettings(true)}
          className="w-full flex items-center gap-4 px-5 py-4 border-b border-border hover:bg-white/[0.03] transition-colors"
        >
          <i className="fi fi-rr-settings text-lg text-text-secondary" style={{ lineHeight: 1 }} />
          <span className="flex-1 text-left text-sm font-medium text-text-primary">Account Settings</span>
          <i className="fi fi-rr-angle-right text-sm text-text-secondary" style={{ lineHeight: 1 }} />
        </button>

        <button
          onClick={sync}
          disabled={syncing}
          className="w-full flex items-center gap-4 px-5 py-4 hover:bg-white/[0.03] transition-colors disabled:opacity-40"
        >
          <i className="fi fi-rr-refresh text-lg text-text-secondary" style={{ lineHeight: 1 }} />
          <span className="flex-1 text-left text-sm font-medium text-text-primary">
            {syncing ? "Syncing…" : "Sync Now"}
          </span>
        </button>
      </div>

      {showSettings && (
        <AccountSettings onClose={() => setShowSettings(false)} onChanged={onRefresh} />
      )}
    </div>
  );
}
