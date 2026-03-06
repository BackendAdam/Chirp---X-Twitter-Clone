"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";

interface Tab {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number } | null>(null);

  const updateIndicator = useCallback(() => {
    if (!containerRef.current) return;
    const activeBtn = containerRef.current.querySelector<HTMLButtonElement>(
      `[data-tab-id="${activeTab}"]`
    );
    if (activeBtn) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      // Measure the actual text content width for the indicator
      const textSpan = activeBtn.firstElementChild as HTMLElement | null;
      const textWidth = textSpan ? textSpan.getBoundingClientRect().width : btnRect.width * 0.5;
      const indicatorWidth = Math.min(textWidth + 8, btnRect.width);
      setIndicatorStyle({
        left: btnRect.left - containerRect.left + (btnRect.width - indicatorWidth) / 2,
        width: indicatorWidth,
      });
    }
  }, [activeTab]);

  useEffect(() => {
    updateIndicator();
  }, [updateIndicator]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex w-full border-b border-border-default relative",
        className
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            data-tab-id={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex-1 relative py-4 text-center text-[15px] transition-colors hover:bg-bg-hover cursor-pointer",
              isActive
                ? "font-bold text-text-primary"
                : "font-medium text-text-secondary"
            )}
          >
            <span>{tab.label}</span>
          </button>
        );
      })}
      {indicatorStyle && (
        <div
          className="absolute bottom-0 h-1 rounded-full bg-accent tab-indicator"
          style={{ left: indicatorStyle.left, width: indicatorStyle.width }}
        />
      )}
    </div>
  );
}

export type { TabsProps, Tab };
