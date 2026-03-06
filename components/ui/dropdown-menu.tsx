"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

interface DropdownItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onClick: () => void;
}

interface DropdownDivider {
  divider: true;
}

type DropdownEntry = DropdownItem | DropdownDivider;

interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownEntry[];
  align?: "start" | "end";
  position?: "bottom" | "top";
  className?: string;
  ariaLabel?: string;
}

function isDivider(entry: DropdownEntry): entry is DropdownDivider {
  return "divider" in entry;
}

export function DropdownMenu({
  trigger,
  items,
  align = "end",
  position = "bottom",
  className,
  ariaLabel,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClick = (e: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        close();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const buttons = menuRef.current?.querySelectorAll<HTMLButtonElement>("button[role='menuitem']");
        if (!buttons || buttons.length === 0) return;
        const current = document.activeElement as HTMLElement;
        const idx = Array.from(buttons).indexOf(current as HTMLButtonElement);
        let next: number;
        if (e.key === "ArrowDown") {
          next = idx < buttons.length - 1 ? idx + 1 : 0;
        } else {
          next = idx > 0 ? idx - 1 : buttons.length - 1;
        }
        buttons[next].focus();
      }
    };

    // Focus first menu item when opened
    requestAnimationFrame(() => {
      const firstItem = menuRef.current?.querySelector<HTMLButtonElement>("button[role='menuitem']");
      firstItem?.focus();
    });

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, close]);

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="cursor-pointer"
      >
        {trigger}
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          className={cn(
            "absolute z-50 min-w-[200px] rounded-xl bg-bg-primary shadow-lg",
            "border border-border-default overflow-hidden",
            position === "top"
              ? "bottom-full mb-1 animate-[dropdownIn_150ms_ease-out] origin-bottom-left"
              : "top-full mt-1 animate-[dropdownIn_150ms_ease-out] origin-top-right",
            align === "end" ? "right-0" : "left-0"
          )}
          style={{
            boxShadow:
              "0 0 15px rgba(255,255,255,0.1), 0 0 3px rgba(255,255,255,0.05)",
          }}
        >
          {items.map((entry, i) => {
            if (isDivider(entry)) {
              return (
                <div
                  key={`divider-${i}`}
                  className="h-px bg-border-default"
                />
              );
            }

            return (
              <button
                key={i}
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  entry.onClick();
                  close();
                }}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3 text-sm text-left transition-colors cursor-pointer",
                  entry.danger
                    ? "text-danger hover:bg-danger/10"
                    : "text-text-primary hover:bg-bg-hover"
                )}
              >
                {entry.icon && (
                  <span className="shrink-0 w-5 h-5">{entry.icon}</span>
                )}
                <span className="font-bold">{entry.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type { DropdownMenuProps, DropdownItem, DropdownDivider, DropdownEntry };
