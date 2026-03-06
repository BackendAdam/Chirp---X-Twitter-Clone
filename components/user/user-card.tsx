"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { FollowButton } from "./follow-button";
import type { UserCard as UserCardType } from "@/types";

interface UserCardProps {
  user: UserCardType & { isFollowing: boolean };
  showFollowButton?: boolean;
  currentUserId?: string | null;
}

export function UserCard({ user, showFollowButton = true, currentUserId }: UserCardProps) {
  const isOwnProfile = currentUserId === user.id;

  return (
    <Link
      href={`/${user.username}`}
      className="flex items-start gap-3 px-4 py-3 hover:bg-bg-hover transition-colors duration-200"
    >
      <Avatar
        src={user.avatarUrl}
        alt={user.displayName}
        size="lg"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[15px] font-bold text-text-primary truncate">
                {user.displayName}
              </span>
              {user.isVerified && (
                <svg viewBox="0 0 22 22" className="w-[18px] h-[18px] text-accent fill-current shrink-0">
                  <path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.855-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.69-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.636.433 1.221.878 1.69.47.446 1.055.752 1.69.883.635.13 1.294.083 1.902-.144.271.592.706 1.092 1.246 1.448s1.18.556 1.823.57c.646-.015 1.277-.213 1.82-.57s.97-.856 1.24-1.448c.61.227 1.27.277 1.907.144.635-.131 1.22-.437 1.69-.882.445-.47.749-1.055.878-1.691.13-.634.08-1.29-.144-1.896.587-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z" />
                </svg>
              )}
            </div>
            <p className="text-[15px] text-text-secondary truncate">
              @{user.username}
            </p>
          </div>
          {showFollowButton && !isOwnProfile && (
            <div className="shrink-0">
              <FollowButton
                userId={user.id}
                initialIsFollowing={user.isFollowing}
                size="sm"
              />
            </div>
          )}
        </div>
        {user.bio && (
          <p className="text-[15px] text-text-primary mt-1 line-clamp-2">
            {user.bio}
          </p>
        )}
      </div>
    </Link>
  );
}
