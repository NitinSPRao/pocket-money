"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

interface NetWorthCardProps {
  syncKey: number;
}

export default function NetWorthCard({ syncKey }: NetWorthCardProps) {
  const [netWorth, setNetWorth] = useState<number | null>(undefined as unknown as number | null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/spending/net-worth`)
      .then((r) => r.json())
      .then((d) => setNetWorth(d.net_worth ?? null))
      .finally(() => setLoading(false));
  }, [syncKey]);

  const formatted =
    netWorth != null
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(netWorth)
      : "—";

  return (
    <div className="px-4 py-4 rounded-lg bg-surface border border-border">
      <p className="text-xs font-medium text-text-secondary uppercase tracking-widest mb-1">Net Worth</p>
      {loading ? (
        <div className="h-8 w-32 rounded bg-border animate-pulse" />
      ) : (
        <p className="text-3xl font-black tabular-nums text-text-primary">{formatted}</p>
      )}
    </div>
  );
}
