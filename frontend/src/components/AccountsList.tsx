"use client";

import { useEffect, useState } from "react";

const API_URL = "/api/proxy";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

interface Account {
  account_id: string;
  name: string;
  type: string;
  subtype: string | null;
  mask: string | null;
  institution_name: string;
  balance_current: number | null;
  excluded_from_net_worth: boolean;
}

interface AccountsListProps {
  refreshKey: number;
  onEmpty: () => void;
  onHasAccounts: () => void;
}

function AccountGroup({
  label,
  total,
  accounts,
  totalColor,
}: {
  label: string;
  total: number;
  accounts: Account[];
  totalColor?: string;
}) {
  const [open, setOpen] = useState(true);

  if (accounts.length === 0) return null;

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-surface hover:bg-[#1f1f1b] transition-colors"
      >
        <span className="text-sm font-medium text-text-primary">{label}</span>
        <div className="flex items-center gap-3">
          <span className={`text-sm font-semibold tabular-nums ${totalColor ?? "text-text-primary"}`}>
            {fmt(total)}
          </span>
          <svg
            className={`w-4 h-4 text-text-secondary transition-transform ${open ? "rotate-180" : ""}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      {open && (
        <div className="divide-y divide-border border-t border-border">
          {accounts.map((a) => (
            <div key={a.account_id} className="flex items-center justify-between px-4 py-2.5 bg-[#141412]">
              <div>
                <p className="text-sm text-text-primary">{a.name}</p>
                <p className="text-xs text-text-secondary">
                  {a.institution_name}
                  {a.mask ? ` ··${a.mask}` : ""}
                  {a.excluded_from_net_worth ? " · excluded from net worth" : ""}
                </p>
              </div>
              <span className="text-sm tabular-nums text-text-primary">
                {a.balance_current != null ? fmt(parseFloat(String(a.balance_current))) : "—"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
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
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-12 rounded-lg bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  if (accounts.length === 0) return null;

  const bal = (a: Account) => parseFloat(String(a.balance_current ?? 0)) || 0;

  const checking = accounts.filter((a) => a.type === "depository" && a.subtype === "checking");
  const savings = accounts.filter(
    (a) => (a.type === "depository" && a.subtype === "savings") || a.subtype === "401k"
  );
  const credit = accounts.filter((a) => a.type === "credit");
  const investments = accounts.filter((a) => a.type === "investment" && a.subtype !== "401k");
  const other = accounts.filter(
    (a) => a.type !== "depository" && a.type !== "credit" && a.type !== "investment"
  );

  const checkingTotal = checking.reduce((s, a) => s + bal(a), 0);
  const savingsTotal = savings.reduce((s, a) => s + bal(a), 0);
  const creditTotal = credit.reduce((s, a) => s + bal(a), 0);
  const investmentsTotal = investments.reduce((s, a) => s + bal(a), 0);
  const netCash = checkingTotal - creditTotal;

  return (
    <div className="w-full max-w-lg space-y-2">
      {/* Net Cash summary */}
      <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#1a1a14] border border-[#CCFF00]/20">
        <span className="text-sm font-medium text-text-secondary">Net Cash</span>
        <span className={`text-base font-bold tabular-nums ${netCash >= 0 ? "text-[#CCFF00]" : "text-[#FF5C5C]"}`}>
          {fmt(netCash)}
        </span>
      </div>

      <AccountGroup label="Checking" total={checkingTotal} accounts={checking} />
      <AccountGroup label="Savings" total={savingsTotal} accounts={savings} />
      <AccountGroup
        label="Credit Cards"
        total={creditTotal}
        accounts={credit}
        totalColor="text-[#FF5C5C]"
      />
      <AccountGroup label="Investments" total={investmentsTotal} accounts={investments} />
      {other.length > 0 && (
        <AccountGroup label="Other" total={other.reduce((s, a) => s + bal(a), 0)} accounts={other} />
      )}
    </div>
  );
}
