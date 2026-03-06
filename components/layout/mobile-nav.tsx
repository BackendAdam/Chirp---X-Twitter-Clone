"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, Search, Bell, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  username?: string;
  unreadNotifications?: number;
}

const items = [
  { href: "/home", icon: Home, label: "Home" },
  { href: "/explore", icon: Search, label: "Search" },
  { href: "/notifications", icon: Bell, label: "Notifications" },
] as const;

export function MobileNav({ username, unreadNotifications }: MobileNavProps) {
  const pathname = usePathname();

  return (
    <nav className="tablet:hidden fixed bottom-0 left-0 right-0 z-[100] h-[53px] bg-bg-primary border-t border-border-default flex items-center justify-around">
      {items.map(({ href, icon: Icon, label }) => {
        const isActive = pathname === href || pathname.startsWith(href + "/");
        const showBadge = label === "Notifications" && !!unreadNotifications && unreadNotifications > 0;
        return (
          <Link
            key={href}
            href={href}
            aria-label={showBadge ? `${label}, ${unreadNotifications} unread` : label}
            className={cn(
              "flex items-center justify-center w-full h-full relative",
              "transition-colors duration-200"
            )}
          >
            <div className="relative">
              <Icon
                size={26}
                strokeWidth={isActive ? 2.5 : 2}
                className={isActive ? "text-accent" : "text-text-primary"}
              />
              {showBadge && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-accent text-white text-[11px] font-bold px-1">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </div>
          </Link>
        );
      })}
      <Link
        href={username ? `/${username}` : "/home"}
        aria-label="Profile"
        className="flex items-center justify-center w-full h-full transition-colors duration-200"
      >
        <User
          size={26}
          strokeWidth={pathname.startsWith(`/${username}`) ? 2.5 : 2}
          className={
            username && pathname.startsWith(`/${username}`)
              ? "text-accent"
              : "text-text-primary"
          }
        />
      </Link>
    </nav>
  );
}
