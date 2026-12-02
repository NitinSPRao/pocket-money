"use client";

export type Tab = "dashboard" | "recurring" | "spending" | "transactions" | "more";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "dashboard",    label: "Dashboard",     icon: "fi-rr-apps" },
  { id: "recurring",   label: "Recurring",     icon: "fi-rr-calendar-clock" },
  { id: "spending",    label: "Spending",      icon: "fi-rr-money-bill" },
  { id: "transactions",label: "Transactions",  icon: "fi-rr-search" },
  { id: "more",        label: "More",          icon: "fi-rr-menu-burger" },
];

export default function BottomNav({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
}) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#111110] border-t border-border z-40">
      <div className="max-w-[430px] mx-auto flex items-stretch h-16">
        {TABS.map((t) => {
          const isActive = t.id === active;
          return (
            <button
              key={t.id}
              onClick={() => onChange(t.id)}
              className="flex-1 flex flex-col items-center justify-center gap-1 relative"
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-text-primary rounded-full" />
              )}
              <i
                className={`fi ${t.icon} text-lg`}
                style={{
                  lineHeight: 1,
                  color: isActive ? "#F5F5F0" : "#9A9A92",
                }}
              />
              <span
                className="text-[10px] tracking-tight"
                style={{
                  color: isActive ? "#F5F5F0" : "#9A9A92",
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
