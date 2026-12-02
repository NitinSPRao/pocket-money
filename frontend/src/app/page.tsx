"use client";

import { useCallback, useState } from "react";
import BottomNav, { type Tab } from "@/components/BottomNav";
import DashboardTab from "@/components/DashboardTab";
import RecurringTab from "@/components/RecurringTab";
import SpendingTab from "@/components/SpendingTab";
import TransactionsTab from "@/components/TransactionsTab";
import MoreTab from "@/components/MoreTab";

export default function Home() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [syncKey, setSyncKey] = useState(0);
  const refresh = useCallback(() => setSyncKey((k) => k + 1), []);

  return (
    <div className="min-h-screen bg-canvas">
      <main className="mx-auto w-full max-w-[430px] pb-20 min-h-screen">
        {tab === "dashboard"    && <DashboardTab syncKey={syncKey} onRefresh={refresh} onViewTransactions={() => setTab("transactions")} />}
        {tab === "recurring"   && <RecurringTab />}
        {tab === "spending"    && <SpendingTab syncKey={syncKey} />}
        {tab === "transactions"&& <TransactionsTab syncKey={syncKey} />}
        {tab === "more"        && <MoreTab onRefresh={refresh} />}
      </main>
      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
