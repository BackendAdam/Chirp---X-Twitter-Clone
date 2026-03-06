"use client";

import { cn } from "@/lib/utils";

interface NotificationTabsProps {
  activeTab: "all" | "mentions";
  onTabChange: (tab: "all" | "mentions") => void;
}

const tabs = [
  { key: "all" as const, label: "All" },
  { key: "mentions" as const, label: "Mentions" },
];

export function NotificationTabs({
  activeTab,
  onTabChange,
}: NotificationTabsProps) {
  return (
    <div className="flex border-b border-border-default">
      {tabs.map(({ key, label }) => (
        <button
          key={key}
          onClick={() => onTabChange(key)}
          className={cn(
            "flex-1 py-4 text-[15px] font-medium text-center relative",
            "hover:bg-bg-hover transition-colors duration-200 cursor-pointer",
            activeTab === key
              ? "text-text-primary font-bold"
              : "text-text-secondary"
          )}
        >
          {label}
          {activeTab === key && (
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-accent" />
          )}
        </button>
      ))}
    </div>
  );
}
