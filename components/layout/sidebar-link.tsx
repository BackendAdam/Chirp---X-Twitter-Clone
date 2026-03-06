"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface SidebarLinkProps {
  href: string;
  icon: LucideIcon;
  activeIcon: LucideIcon;
  label: string;
  badge?: number;
}

export function SidebarLink({
  href,
  icon: Icon,
  activeIcon: ActiveIcon,
  label,
  badge,
}: SidebarLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      aria-label={badge && badge > 0 ? `${label}, ${badge} unread` : label}
      className="group flex items-center w-fit"
    >
      <div
        className={cn(
          "flex items-center gap-5 rounded-full px-3 py-3 transition-colors duration-200",
          "group-hover:bg-bg-hover desktop:pr-6"
        )}
      >
        <div className="relative">
          {isActive ? (
            <ActiveIcon size={26} strokeWidth={2.5} />
          ) : (
            <Icon size={26} strokeWidth={2} />
          )}
          {badge !== undefined && badge > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-accent text-white text-[11px] font-bold px-1 border-2 border-bg-primary" aria-hidden="true">
              {badge > 99 ? "99+" : badge}
            </span>
          )}
        </div>
        <span
          className={cn(
            "text-xl hidden desktop:inline",
            isActive ? "font-bold" : "font-normal"
          )}
        >
          {label}
        </span>
      </div>
    </Link>
  );
}

export type { SidebarLinkProps };
