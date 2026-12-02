"use client";

import { useEffect, useState } from "react";

const API_URL = "/api/proxy";

interface Account {
  account_id: string;
  name: string;
  type: string;
  subtype: string | null;
  mask: string | null;
  institution_name: string;
  hidden: boolean;
}

interface Props {
  onClose: () => void;
  onChanged: () => void;
}

export default function AccountSettings({ onClose, onChanged }: Props) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/accounts/all`)
      .then((r) => r.json())
      .then((d) => setAccounts(d.accounts ?? []))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(account_id: string, hidden: boolean) {
    setToggling(account_id);
    await fetch(`${API_URL}/accounts/${account_id}/hidden`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden }),
    });
    setAccounts((prev) =>
      prev.map((a) => (a.account_id === account_id ? { ...a, hidden } : a))
    );
    setToggling(null);
    onChanged();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Sheet */}
      <div className="relative z-10 w-full max-w-lg bg-[#1A1A1A] border border-border rounded-t-2xl sm:rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="text-base font-semibold text-text-primary">Account Settings</h2>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary transition-colors">
            <i className="fi fi-rr-cross text-sm" style={{ lineHeight: 1 }} />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-border animate-pulse" />
              ))}
            </div>
          ) : (
            <div>
              {accounts.map((a, i) => (
                <div
                  key={a.account_id}
                  className={`flex items-center gap-4 px-5 py-3.5 ${i < accounts.length - 1 ? "border-b border-border" : ""}`}
                >
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${a.hidden ? "text-text-secondary" : "text-text-primary"}`}>
                      {a.name}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {a.institution_name}{a.mask ? ` ··${a.mask}` : ""} · {a.subtype ?? a.type}
                    </p>
                  </div>

                  {/* Toggle */}
                  <button
                    disabled={toggling === a.account_id}
                    onClick={() => toggle(a.account_id, !a.hidden)}
                    className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 overflow-hidden disabled:opacity-50 ${
                      a.hidden ? "bg-border" : "bg-accent"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${
                        a.hidden ? "left-0.5" : "left-[22px]"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-border">
          <p className="text-xs text-text-secondary">Toggle off to hide an account from your dashboard.</p>
        </div>
      </div>
    </div>
  );
}
