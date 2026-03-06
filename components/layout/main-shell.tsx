"use client";

import { type ReactNode } from "react";
import { Feather } from "lucide-react";
import { Sidebar } from "./sidebar";
import { MobileNav } from "./mobile-nav";
import { ComposeModal, useComposeModal } from "@/components/tweet/compose-modal";
import { useRealtimeNotifications } from "@/hooks/use-realtime";

interface ShellUser {
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface MainShellProps {
  currentUser: ShellUser;
  currentUserId?: string;
  children: ReactNode;
  rightSidebar?: ReactNode;
  unreadNotifications?: number;
}

export function MainShell({
  currentUser,
  currentUserId,
  children,
  rightSidebar,
  unreadNotifications = 0,
}: MainShellProps) {
  const { isOpen, replyTo, quoteTweet, openCompose, closeCompose } = useComposeModal();

  // Real-time notification count updates
  const { newCount: realtimeNewNotifications } = useRealtimeNotifications(currentUserId);

  const totalUnread = unreadNotifications + realtimeNewNotifications;

  return (
    <div className="flex justify-center min-h-screen">
      {/* Left Sidebar */}
      <Sidebar currentUser={currentUser} onCompose={() => openCompose()} unreadNotifications={totalUnread} />

      {/* Spacer for fixed sidebar */}
      <div className="hidden tablet:block w-[68px] desktop:w-[275px] shrink-0" />

      {/* Center Column */}
      <main id="main-content" className="w-full max-w-[600px] min-h-screen border-x border-border-default">
        <div className="pb-[53px] tablet:pb-0">{children}</div>
      </main>

      {/* Spacer for fixed right sidebar */}
      <div className="hidden desktop:block w-[350px] shrink-0" />

      {/* Right Sidebar */}
      {rightSidebar}

      {/* Mobile Nav */}
      <MobileNav username={currentUser.username} unreadNotifications={totalUnread} />

      {/* Mobile FAB — compose button */}
      <button
        onClick={() => openCompose()}
        aria-label="New post"
        className="tablet:hidden fixed bottom-[69px] right-4 z-[99] flex h-14 w-14 items-center justify-center rounded-full bg-accent hover:bg-accent-hover shadow-lg transition-colors cursor-pointer active:scale-95"
      >
        <Feather size={24} className="text-white" />
      </button>

      {/* Compose Modal */}
      <ComposeModal
        open={isOpen}
        onClose={closeCompose}
        currentUser={currentUser}
        replyTo={replyTo}
        quoteTweet={quoteTweet}
      />
    </div>
  );
}
