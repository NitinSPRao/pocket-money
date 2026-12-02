"use client";

import { useEffect, useState } from "react";

const API_URL = "/api/proxy";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const bal = (b: number | string | null) =>
  b != null ? parseFloat(String(b)) : 0;

interface Account {
  account_id: string;
  name: string;
  type: string;
  subtype: string | null;
  mask: string | null;
  institution_name: string;
  balance_current: number | string | null;
  excluded_from_net_worth: boolean;
}

interface AccountsListProps {
  refreshKey: number;
  onEmpty: () => void;
  onHasAccounts: () => void;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`w-4 h-4 text-text-secondary transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function GroupRow({
  icon,
  label,
  total,
  accounts,
  amountColor,
  collapsible = true,
  infoTip,
}: {
  icon: string;
  label: string;
  total: number;
  accounts: Account[];
  amountColor?: string;
  collapsible?: boolean;
  infoTip?: string;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div>
      <div
        className={`flex items-center gap-4 px-5 py-4 ${collapsible ? "cursor-pointer hover:bg-white/[0.03] transition-colors" : ""}`}
        onClick={() => collapsible && setOpen((o) => !o)}
      >
        <i className={`fi ${icon} text-xl text-text-primary flex-shrink-0`} style={{ lineHeight: 1 }} />
        <span className="flex-1 text-base font-medium text-text-primary">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`num text-base ${amountColor ?? "text-text-primary"}`}>
            {fmt(total)}
          </span>
          {infoTip && (
            <span title={infoTip} className="w-5 h-5 rounded-full border border-text-secondary flex items-center justify-center cursor-help flex-shrink-0">
              <span className="text-[10px] text-text-secondary font-medium leading-none">i</span>
            </span>
          )}
          {collapsible && <Chevron open={open} />}
        </div>
      </div>

      {collapsible && open && accounts.length > 0 && (
        <div className="bg-[#111110] border-t border-border">
          {accounts.map((a) => (
            <div key={a.account_id} className="flex items-center justify-between px-5 py-3 border-b border-border/50 last:border-b-0">
              <div>
                <p className="text-sm text-text-primary">{a.name}</p>
                <p className="text-xs text-text-secondary">
                  {a.institution_name}{a.mask ? ` ··${a.mask}` : ""}
                  {a.excluded_from_net_worth ? " · excl. net worth" : ""}
                </p>
              </div>
              <span className="num text-sm text-text-primary">{fmt(bal(a.balance_current))}</span>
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
      <div className="w-full max-w-lg rounded-2xl bg-surface overflow-hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-border last:border-b-0">
            <div className="w-6 h-6 rounded bg-border animate-pulse flex-shrink-0" />
            <div className="flex-1 h-4 rounded bg-border animate-pulse" />
            <div className="w-20 h-4 rounded bg-border animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (accounts.length === 0) return null;

  const checking  = accounts.filter((a) => a.type === "depository" && a.subtype === "checking");
  const savings   = accounts.filter((a) => (a.type === "depository" && a.subtype === "savings") || a.subtype === "401k");
  const credit    = accounts.filter((a) => a.type === "credit");
  const investments = accounts.filter((a) => a.type === "investment" && a.subtype !== "401k");
  const other     = accounts.filter((a) => !checking.includes(a) && !savings.includes(a) && !credit.includes(a) && !investments.includes(a));

  const checkingTotal   = checking.reduce((s, a) => s + bal(a.balance_current), 0);
  const savingsTotal    = savings.reduce((s, a) => s + bal(a.balance_current), 0);
  const creditTotal     = credit.reduce((s, a) => s + bal(a.balance_current), 0);
  const investTotal     = investments.reduce((s, a) => s + bal(a.balance_current), 0);
  const netCash         = checkingTotal - creditTotal;

  const rows = [
    checking.length > 0 && { icon: "fi-br-bank", label: "Checking", total: checkingTotal, accounts: checking },
    credit.length > 0   && { icon: "fi-br-credit-card", label: "Card Balance", total: creditTotal, accounts: credit, amountColor: "text-text-primary" },
    (checking.length > 0 || credit.length > 0) && { icon: "fi-br-coins", label: "Net Cash", total: netCash, accounts: [], collapsible: false, amountColor: netCash >= 0 ? "text-[#CCFF00]" : "text-[#FF5C5C]", infoTip: "Checking minus credit card balances" },
    savings.length > 0  && { icon: "fi-br-piggy-bank", label: "Savings", total: savingsTotal, accounts: savings },
    investments.length > 0 && { icon: "fi-br-chart-mixed", label: "Investments", total: investTotal, accounts: investments },
    other.length > 0    && { icon: "fi-br-wallet", label: "Other", total: other.reduce((s, a) => s + bal(a.balance_current), 0), accounts: other },
  ].filter(Boolean) as Array<{
    icon: string; label: string; total: number; accounts: Account[];
    collapsible?: boolean; amountColor?: string; infoTip?: string;
  }>;

  return (
    <div className="w-full max-w-lg rounded-2xl bg-surface overflow-hidden border border-border">
      {rows.map((row, i) => (
        <div key={row.label} className={i < rows.length - 1 ? "border-b border-border" : ""}>
          <GroupRow {...row} collapsible={row.collapsible ?? true} />
        </div>
      ))}
    </div>
  );
}
