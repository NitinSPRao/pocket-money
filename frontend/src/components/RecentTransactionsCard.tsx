"use client";

import { useEffect, useRef, useState } from "react";

const API_URL = "/api/proxy";

// 30 categories
const CATEGORIES = [
  { key: "FOOD_AND_DRINK",      label: "Food & Drink",        icon: "fi-rr-utensils",       bg: "#2D1A0E", fg: "#F97316" },
  { key: "GROCERIES",           label: "Groceries",           icon: "fi-rr-shopping-cart",  bg: "#1A2D0E", fg: "#84CC16" },
  { key: "RESTAURANTS",         label: "Dining Out",          icon: "fi-rr-fork",           bg: "#2D1A0E", fg: "#F97316" },
  { key: "COFFEE",              label: "Coffee & Tea",        icon: "fi-rr-mug-hot",        bg: "#2D2010", fg: "#D97706" },
  { key: "TRAVEL",              label: "Travel",              icon: "fi-rr-plane-alt",      bg: "#0E1A2D", fg: "#60A5FA" },
  { key: "TRANSPORTATION",      label: "Transportation",      icon: "fi-rr-car",            bg: "#0E1A2D", fg: "#60A5FA" },
  { key: "RIDESHARE",           label: "Rideshare",           icon: "fi-rr-taxi",           bg: "#0E1A2D", fg: "#7DD3FC" },
  { key: "GAS",                 label: "Gas & Fuel",          icon: "fi-rr-gas-pump",       bg: "#2D1A0E", fg: "#FB923C" },
  { key: "PARKING",             label: "Parking",             icon: "fi-rr-parking",        bg: "#1A1A2D", fg: "#818CF8" },
  { key: "GENERAL_MERCHANDISE", label: "Shopping",            icon: "fi-rr-shopping-bag",   bg: "#1A0E2D", fg: "#A78BFA" },
  { key: "CLOTHING",            label: "Clothing",            icon: "fi-rr-shirt",          bg: "#2D0E2A", fg: "#E879F9" },
  { key: "ELECTRONICS",         label: "Electronics",         icon: "fi-rr-laptop",         bg: "#0E2A2D", fg: "#22D3EE" },
  { key: "HOME",                label: "Home & Garden",       icon: "fi-rr-home",           bg: "#1A2A0E", fg: "#86EFAC" },
  { key: "ENTERTAINMENT",       label: "Entertainment",       icon: "fi-rr-music",          bg: "#1A0E1A", fg: "#E879F9" },
  { key: "MOVIES",              label: "Movies & Music",      icon: "fi-rr-film",           bg: "#2D0E1A", fg: "#FB7185" },
  { key: "SPORTS",              label: "Sports & Rec",        icon: "fi-rr-dumbbell",       bg: "#0E2D1A", fg: "#34D399" },
  { key: "SUBSCRIPTIONS",       label: "Subscriptions",       icon: "fi-rr-calendar",       bg: "#1A1A0E", fg: "#FDE68A" },
  { key: "MEDICAL",             label: "Health & Medical",    icon: "fi-rr-heart",          bg: "#2D0E0E", fg: "#F87171" },
  { key: "PHARMACY",            label: "Pharmacy",            icon: "fi-rr-pills",          bg: "#2D0E0E", fg: "#FDA4AF" },
  { key: "FITNESS",             label: "Gym & Fitness",       icon: "fi-rr-dumbbell",       bg: "#0E2D1A", fg: "#4ADE80" },
  { key: "PERSONAL_CARE",       label: "Personal Care",       icon: "fi-rr-leaf",           bg: "#0E2D1A", fg: "#34D399" },
  { key: "EDUCATION",           label: "Education",           icon: "fi-rr-graduation-cap", bg: "#0E1A2D", fg: "#93C5FD" },
  { key: "CHILDCARE",           label: "Childcare",           icon: "fi-rr-baby",           bg: "#2D2A0E", fg: "#FCD34D" },
  { key: "PET",                 label: "Pet Care",            icon: "fi-rr-paw",            bg: "#2D1A0E", fg: "#FCA5A1" },
  { key: "UTILITIES",           label: "Utilities",           icon: "fi-rr-bolt",           bg: "#2D2A0E", fg: "#FCD34D" },
  { key: "INSURANCE",           label: "Insurance",           icon: "fi-rr-shield",         bg: "#0E1A2D", fg: "#7DD3FC" },
  { key: "INCOME",              label: "Income",              icon: "fi-rr-arrow-up",       bg: "#0E2D1A", fg: "#4ADE80" },
  { key: "TRANSFER_OUT",        label: "Transfer",            icon: "fi-rr-arrows-repeat",  bg: "#1A1A14", fg: "#9A9A92" },
  { key: "ATM",                 label: "ATM & Cash",          icon: "fi-rr-credit-card",    bg: "#1A1A1A", fg: "#9A9A92" },
  { key: "OTHER",               label: "Other",               icon: "fi-rr-receipt",        bg: "#1A1A1A", fg: "#9A9A92" },
] as const;

type CategoryKey = typeof CATEGORIES[number]["key"] | (string & {});

function getCat(key: string | null) {
  return CATEGORIES.find(c => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];
}

interface Transaction {
  transaction_id: string;
  name: string;
  amount: number | string;
  date: string;
  category: string | null;
  pending: boolean;
}

interface DateGroup {
  date: string;
  label: string;
  total: number;
  transactions: Transaction[];
}

function formatGroupDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function avatarColor(name: string) {
  const hues = [0, 25, 45, 160, 200, 230, 270, 300];
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff;
  const hue = hues[hash % hues.length];
  return `hsl(${hue} 60% 40%)`;
}

// --- CategoryPill ---
function CategoryPill({
  category,
  transactionId,
  onChange,
}: {
  category: string | null;
  transactionId: string;
  onChange: (id: string, cat: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [customCat, setCustomCat] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const cat = getCat(category);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function select(key: string) {
    onChange(transactionId, key);
    setOpen(false);
    setCreating(false);
  }

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-80"
        style={{ background: cat.bg, color: cat.fg }}
        aria-label={`Category: ${cat.label}. Click to change.`}
      >
        <i className={`fi ${cat.icon} text-[9px]`} style={{ lineHeight: 1 }} />
        {cat.label}
        <i className="fi fi-rr-angle-small-down text-[8px]" style={{ lineHeight: 1 }} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-44 rounded-xl bg-[#141414] border border-border shadow-2xl overflow-hidden">
          <div className="max-h-52 overflow-y-auto">
            {CATEGORIES.map(c => (
              <button
                key={c.key}
                onClick={() => select(c.key)}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs hover:bg-white/[0.05] transition-colors"
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: c.bg }}
                >
                  <i className={`fi ${c.icon} text-[9px]`} style={{ lineHeight: 1, color: c.fg }} />
                </span>
                <span className="text-text-primary">{c.label}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-border">
            {creating ? (
              <div className="flex items-center gap-1 px-2 py-1.5">
                <input
                  autoFocus
                  value={customCat}
                  onChange={e => setCustomCat(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && customCat.trim()) select(customCat.trim().toUpperCase());
                    if (e.key === "Escape") setCreating(false);
                  }}
                  placeholder="Category name…"
                  className="flex-1 bg-transparent text-xs text-text-primary outline-none placeholder:text-text-secondary"
                />
                <button
                  onClick={() => { if (customCat.trim()) select(customCat.trim().toUpperCase()); }}
                  className="text-[10px] text-accent font-medium"
                >
                  Save
                </button>
              </div>
            ) : (
              <button
                onClick={() => setCreating(true)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-text-secondary hover:bg-white/[0.05] transition-colors"
              >
                <i className="fi fi-rr-add text-[10px]" style={{ lineHeight: 1 }} />
                Create Category
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// --- EditableName ---
function EditableName({
  name,
  transactionId,
  onChange,
}: {
  name: string;
  transactionId: string;
  onChange: (id: string, name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  function save() {
    setEditing(false);
    if (draft.trim() && draft.trim() !== name) onChange(transactionId, draft.trim());
    else setDraft(name);
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        autoFocus
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") { setDraft(name); setEditing(false); } }}
        aria-label="Edit transaction name"
        className="w-full text-sm font-medium text-text-primary bg-transparent border-b border-accent outline-none truncate"
      />
    );
  }

  return (
    <button
      onClick={() => { setDraft(name); setEditing(true); }}
      className="text-sm font-medium text-text-primary truncate text-left hover:text-accent/80 transition-colors w-full"
      title="Edit transaction name"
    >
      {name}
    </button>
  );
}

// --- Main component ---
interface Props {
  syncKey: number;
  onViewAll: () => void;
}

export default function RecentTransactionsCard({ syncKey, onViewAll }: Props) {
  const [groups, setGroups] = useState<DateGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/transactions?limit=15&offset=0`)
      .then(r => r.json())
      .then(d => {
        const txs: Transaction[] = d.transactions ?? [];
        // Group by date
        const map = new Map<string, Transaction[]>();
        for (const tx of txs) {
          if (!map.has(tx.date)) map.set(tx.date, []);
          map.get(tx.date)!.push(tx);
        }
        const gs: DateGroup[] = [];
        for (const [date, transactions] of map) {
          const total = transactions.reduce((sum, tx) => {
            const a = parseFloat(String(tx.amount));
            return sum + (a > 0 ? a : 0);
          }, 0);
          gs.push({ date, label: formatGroupDate(date), total, transactions });
        }
        setGroups(gs);
      })
      .finally(() => setLoading(false));
  }, [syncKey]);

  async function handleNameChange(id: string, name: string) {
    // Optimistic update
    setGroups(gs => gs.map(g => ({
      ...g,
      transactions: g.transactions.map(tx => tx.transaction_id === id ? { ...tx, name } : tx),
    })));
    await fetch(`${API_URL}/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
  }

  async function handleCategoryChange(id: string, category: string) {
    setGroups(gs => gs.map(g => ({
      ...g,
      transactions: g.transactions.map(tx => tx.transaction_id === id ? { ...tx, category } : tx),
    })));
    await fetch(`${API_URL}/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category }),
    });
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-surface border border-border overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={`flex items-center gap-3 px-4 py-3 ${i < 4 ? "border-b border-border" : ""}`}>
            <div className="w-9 h-9 rounded-full bg-border animate-pulse flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-28 rounded bg-border animate-pulse" />
              <div className="h-2.5 w-20 rounded bg-border animate-pulse" />
            </div>
            <div className="h-3 w-14 rounded bg-border animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 border border-dashed border-border rounded-2xl">
        <p className="text-sm text-text-secondary">No recent transactions.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-surface border border-border overflow-hidden">
      {groups.map((group, gi) => (
        <div key={group.date}>
          {/* Date header */}
          <div className={`flex items-center justify-between px-4 py-2 ${gi > 0 ? "border-t border-border" : ""} bg-black/20`}>
            <span className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider">
              {group.label}
            </span>
            <span className="text-[10px] font-medium text-text-secondary num">
              ${group.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          {/* Transactions */}
          {group.transactions.map((tx, ti) => {
            const amount = parseFloat(String(tx.amount));
            const isCredit = amount < 0;
            const fmtAmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.abs(amount));
            const initials = tx.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
            const isLast = ti === group.transactions.length - 1;

            return (
              <div
                key={tx.transaction_id}
                className={`flex items-center gap-3 px-4 py-3 ${!isLast ? "border-b border-border/50" : ""}`}
              >
                {/* Letter avatar */}
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white"
                  style={{ background: avatarColor(tx.name) }}
                >
                  {initials || "?"}
                </div>

                {/* Name + category */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="min-w-0 flex-1">
                      <EditableName
                        name={tx.name}
                        transactionId={tx.transaction_id}
                        onChange={handleNameChange}
                      />
                    </div>
                    {tx.pending && (
                      <span className="text-[9px] font-medium text-[#FBBF24] bg-[#2D2A0E] rounded-full px-1.5 py-0.5 flex-shrink-0">
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5">
                    <CategoryPill
                      category={tx.category}
                      transactionId={tx.transaction_id}
                      onChange={handleCategoryChange}
                    />
                  </div>
                </div>

                {/* Amount + details */}
                <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                  <span
                    className="num text-sm font-medium"
                    style={{ color: isCredit ? "#4ADE80" : "#F5F5F0" }}
                  >
                    {isCredit ? "+" : "-"}{fmtAmt}
                  </span>
                  <button
                    aria-label="View transaction details"
                    className="text-text-secondary hover:text-text-primary transition-colors"
                  >
                    <i className="fi fi-rr-info text-[10px]" style={{ lineHeight: 1 }} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      {/* See All Transactions */}
      <button
        onClick={onViewAll}
        className="w-full py-3.5 text-sm font-medium text-text-secondary border-t border-border hover:bg-white/[0.03] hover:text-text-primary transition-colors flex items-center justify-center gap-1.5"
      >
        See All Transactions
        <i className="fi fi-rr-angle-right text-xs" style={{ lineHeight: 1 }} />
      </button>
    </div>
  );
}
