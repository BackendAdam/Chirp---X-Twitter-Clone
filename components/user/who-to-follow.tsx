import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { FollowButton } from "./follow-button";
import type { UserCard } from "@/types";

interface WhoToFollowProps {
  users: (UserCard & { isFollowing: boolean })[];
}

export function WhoToFollow({ users }: WhoToFollowProps) {
  if (users.length === 0) return null;

  return (
    <div className="bg-bg-secondary rounded-2xl overflow-hidden">
      <h2 className="text-xl font-bold px-4 py-3">Who to follow</h2>
      {users.map((user) => (
        <Link
          key={user.id}
          href={`/${user.username}`}
          className="flex items-center gap-3 px-4 py-3 hover:bg-bg-hover transition-colors duration-200"
        >
          <Avatar
            src={user.avatarUrl}
            alt={user.displayName}
            size="md"
          />
          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-[15px] font-bold text-text-primary truncate">
              {user.displayName}
            </span>
            <span className="text-[15px] text-text-secondary truncate">
              @{user.username}
            </span>
          </div>
          <FollowButton
            userId={user.id}
            initialIsFollowing={user.isFollowing}
            size="sm"
          />
        </Link>
      ))}
      <Link
        href="/explore"
        className="block px-4 py-3 hover:bg-bg-hover transition-colors duration-200"
      >
        <span className="text-[15px] text-accent">Show more</span>
      </Link>
    </div>
  );
}
