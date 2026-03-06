"use client";

import {
  Home,
  Search,
  Bell,
  Bookmark,
  User,
  Feather,
  MoreHorizontal,
  LogOut,
  Settings,
  Sun,
  Moon,
} from "lucide-react";
import Link from "next/link";
import { SidebarLink } from "./sidebar-link";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { signOut } from "@/actions/auth";
import { useTheme } from "@/components/providers/theme-provider";

interface SidebarUser {
  username: string;
  displayName: string;
  avatarUrl?: string | null;
}

interface SidebarProps {
  currentUser?: SidebarUser | null;
  onCompose?: () => void;
  unreadNotifications?: number;
}

// Filled icon variants for active state
function HomeFilled(props: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const { size = 26, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}>
      <path d="M12 1.696L.622 8.807l1.06 1.696L3 9.679V19.5A2.5 2.5 0 005.5 22h13a2.5 2.5 0 002.5-2.5V9.679l1.318.824 1.06-1.696L12 1.696zM12 16.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z" />
    </svg>
  );
}

function SearchFilled(props: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const { size = 26, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}>
      <path d="M10.25 3.75a6.5 6.5 0 100 13 6.5 6.5 0 000-13zm-8.5 6.5a8.5 8.5 0 1115.176 5.262l4.531 4.53-1.414 1.415-4.531-4.531A8.5 8.5 0 011.75 10.25z" />
    </svg>
  );
}

function BellFilled(props: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const { size = 26, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}>
      <path d="M11.996 2c-4.062 0-7.49 3.021-7.999 7.051L2.866 18H7.1c.463 2.282 2.481 4 4.9 4s4.437-1.718 4.9-4h4.236l-1.143-8.958C19.48 5.017 16.054 2 11.996 2zM9.171 18h5.658c-.412 1.165-1.523 2-2.829 2s-2.417-.835-2.829-2z" />
    </svg>
  );
}

function BookmarkFilled(props: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const { size = 26, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}>
      <path d="M4 4.5A2.5 2.5 0 016.5 2h11A2.5 2.5 0 0120 4.5v18.44l-8-5.71-8 5.71V4.5z" />
    </svg>
  );
}

function UserFilled(props: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const { size = 26, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}>
      <path d="M7.501 19.917L7.471 21H.472l.029-1.027c.184-6.618 3.736-8.977 7.497-8.977.963 0 1.95.18 2.88.545-1.023 1.265-1.655 2.833-1.855 4.676-.198 1.823.023 3.58.478 4.7zm5.497-4.917a5 5 0 100-10 5 5 0 000 10z" />
    </svg>
  );
}

function SettingsFilled(props: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const { size = 26, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}>
      <path d="M10.54 1.75h2.92l1.57 2.36c.11.17.32.25.53.21l2.53-.59 2.17 2.17-.58 2.54c-.04.2.04.41.21.53l2.36 1.57v2.92l-2.36 1.57c-.17.12-.25.33-.21.53l.58 2.54-2.17 2.17-2.53-.59c-.21-.04-.42.04-.53.21l-1.57 2.36h-2.92l-1.58-2.36c-.11-.17-.32-.25-.52-.21l-2.54.59-2.17-2.17.59-2.54c.04-.2-.04-.41-.21-.53L1.75 13.46v-2.92l2.36-1.57c.17-.12.25-.33.21-.53l-.59-2.54L5.9 3.73l2.54.59c.2.04.41-.04.52-.21l1.58-2.36zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
    </svg>
  );
}

export function Sidebar({ currentUser, onCompose, unreadNotifications }: SidebarProps) {
  const profileHref = currentUser ? `/${currentUser.username}` : "/home";
  const { theme, toggleTheme } = useTheme();

  return (
    <aside className="hidden tablet:flex fixed top-0 left-0 h-screen z-[100] flex-col items-end">
      <div className="flex flex-col h-full w-[68px] desktop:w-[275px] px-2 desktop:px-3 py-1">
        {/* Logo */}
        <div className="flex items-center h-[53px] px-3">
          <Link href="/home" className="rounded-full p-3 hover:bg-bg-hover transition-colors duration-200">
            <svg viewBox="0 0 24 24" className="h-[26px] w-[26px] text-text-primary fill-current" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-0.5 mt-0.5">
          <SidebarLink href="/home" icon={Home} activeIcon={HomeFilled as never} label="Home" />
          <SidebarLink href="/explore" icon={Search} activeIcon={SearchFilled as never} label="Explore" />
          <SidebarLink href="/notifications" icon={Bell} activeIcon={BellFilled as never} label="Notifications" badge={unreadNotifications} />
          <SidebarLink href="/bookmarks" icon={Bookmark} activeIcon={BookmarkFilled as never} label="Bookmarks" />
          <SidebarLink href={profileHref} icon={User} activeIcon={UserFilled as never} label="Profile" />
          <SidebarLink href="/settings" icon={Settings} activeIcon={SettingsFilled as never} label="Settings" />
        </nav>

        {/* Theme Toggle */}
        <div className="mt-0.5">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="group flex items-center w-fit cursor-pointer"
          >
            <div className="flex items-center gap-5 rounded-full px-3 py-3 transition-colors duration-200 group-hover:bg-bg-hover desktop:pr-6">
              {theme === "dark" ? (
                <Sun size={26} className="text-text-primary" />
              ) : (
                <Moon size={26} className="text-text-primary" />
              )}
              <span className="hidden desktop:inline text-xl text-text-primary">
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </span>
            </div>
          </button>
        </div>

        {/* Post Button */}
        <div className="mt-4 px-1">
          <Button
            size="lg"
            className="hidden desktop:flex w-full text-[17px]"
            onClick={onCompose}
          >
            Post
          </Button>
          <button
            onClick={onCompose}
            aria-label="New post"
            className="desktop:hidden flex items-center justify-center w-[50px] h-[50px] rounded-full bg-accent hover:bg-accent-hover transition-colors duration-200 cursor-pointer"
          >
            <Feather size={24} className="text-white" />
          </button>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* User Account Chip */}
        {currentUser && (
          <DropdownMenu
            align="start"
            className="w-full"
            position="top"
            items={[
              {
                label: `Log out @${currentUser.username}`,
                icon: <LogOut size={18} />,
                onClick: () => signOut(),
              },
            ]}
            trigger={
              <div className="flex items-center gap-3 rounded-full p-3 mb-3 hover:bg-bg-hover transition-colors duration-200 cursor-pointer w-full">
                <Avatar
                  src={currentUser.avatarUrl}
                  alt={currentUser.displayName}
                  size="md"
                />
                <div className="hidden desktop:flex flex-col items-start flex-1 min-w-0">
                  <span className="text-[15px] font-bold text-text-primary truncate max-w-full">
                    {currentUser.displayName}
                  </span>
                  <span className="text-[15px] text-text-secondary truncate max-w-full">
                    @{currentUser.username}
                  </span>
                </div>
                <MoreHorizontal size={18} className="hidden desktop:block text-text-primary shrink-0" />
              </div>
            }
          />
        )}
      </div>
    </aside>
  );
}
