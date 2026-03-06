"use client";

import { cn } from "@/lib/utils";

interface CharCounterProps {
  current: number;
  max: number;
  className?: string;
}

export function CharCounter({ current, max, className }: CharCounterProps) {
  const remaining = max - current;
  const progress = Math.min(current / max, 1);
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  let strokeColor = "var(--accent)";
  if (remaining <= 0) strokeColor = "var(--danger)";
  else if (remaining <= 20) strokeColor = "#FFD400";

  const showNumber = remaining <= 20;
  const size = showNumber ? 30 : 24;

  if (current === 0) return null;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-tertiary)"
          strokeWidth={2}
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-100"
        />
      </svg>
      {showNumber && (
        <span
          className={cn(
            "absolute text-xs font-medium",
            remaining < 0 ? "text-danger" : "text-text-secondary"
          )}
        >
          {remaining}
        </span>
      )}
    </div>
  );
}

export type { CharCounterProps };
