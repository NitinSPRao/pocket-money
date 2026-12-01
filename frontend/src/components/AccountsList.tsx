"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

interface Account {
  account_id: string;
  name: string;
  type: string;
  subtype: string | null;
  mask: string | null;
  institution_name: string;
}

interface AccountsListProps {
  refreshKey: number;
  onEmpty: () => void;
  onHasAccounts: () => void;
}

export default function AccountsList({ refreshKey, onEmpty, onHasAccounts }: AccountsListProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/accounts`)
      .then((r) => r.json())
      .then((d) => {
        const list: Account[] = d.accounts ?? [];
        setAccounts(list);
        if (list.length === 0) onEmpty();
        else onHasAccounts();
      })
      .finally(() => setLoading(false));
  }, [refreshKey, onEmpty, onHasAccounts]);

  if (loading) {
    return (
      <div className="w-full max-w-lg space-y-2">
        {[1, 2].map((i) => (
          <div key={i} className="h-16 rounded-lg bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  if (accounts.length === 0) return null;

  return (
    <div className="w-full max-w-lg space-y-2">
      {accounts.map((account) => (
        <div
          key={account.account_id}
          className="flex items-center justify-between px-4 py-3 rounded-lg bg-surface border border-border"
        >
          <div>
            <p className="text-sm font-medium text-text-primary">{account.name}</p>
            <p className="text-xs text-text-secondary">
              {account.institution_name} · {account.subtype ?? account.type}
            </p>
          </div>
          {account.mask && (
            <span className="text-sm tabular text-text-secondary">••{account.mask}</span>
          )}
        </div>
      ))}
    </div>
  );
}
