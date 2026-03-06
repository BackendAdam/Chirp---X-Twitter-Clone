"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, UserCircle, Lock, Palette } from "lucide-react";
import { cn } from "@/lib/utils";

const settingsLinks = [
  { href: "/settings/profile", label: "Profile", icon: UserCircle },
  { href: "/settings/account", label: "Account", icon: Lock },
  { href: "/settings/display", label: "Display", icon: Palette },
] as const;

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col">
      {settingsLinks.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-200",
              isActive
                ? "bg-bg-secondary border-r-2 border-accent"
                : "hover:bg-bg-hover"
            )}
          >
            <div className="flex items-center gap-3">
              <Icon size={20} className="text-text-secondary" />
              <span
                className={cn(
                  "text-[15px]",
                  isActive ? "font-bold text-text-primary" : "text-text-primary"
                )}
              >
                {label}
              </span>
            </div>
            <ChevronRight size={18} className="text-text-secondary" />
          </Link>
        );
      })}
    </nav>
  );
}
