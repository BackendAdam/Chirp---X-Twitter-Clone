"use client";

import { useState, useCallback } from "react";
import { UserCard } from "./user-card";
import { EmptyState } from "@/components/ui/empty-state";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { getFollowers, getFollowing } from "@/actions/follow";
import type { UserCard as UserCardType } from "@/types";

type FollowUserCard = UserCardType & { isFollowing: boolean };

interface FollowersListProps {
  userId: string;
  initialData: FollowUserCard[];
  initialCursor: string | null;
  initialHasMore: boolean;
  currentUserId: string | null;
  type: "followers" | "following";
}

export function FollowersList({
  userId,
  initialData,
  initialCursor,
  initialHasMore,
  currentUserId,
  type,
}: FollowersListProps) {
  const [users, setUsers] = useState<FollowUserCard[]>(initialData);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore || !cursor) return;
    setIsLoading(true);
    try {
      const fetchFn = type === "followers" ? getFollowers : getFollowing;
      const result = await fetchFn(userId, cursor);
      setUsers((prev) => [...prev, ...result.data]);
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Failed to load more:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, hasMore, cursor, userId, type]);

  const sentinelRef = useInfiniteScroll({
    fetchMore: loadMore,
    hasMore,
    loading: isLoading,
  });

  if (users.length === 0 && !isLoading) {
    return (
      <EmptyState
        title={type === "followers" ? "Looking for followers?" : "Not following anyone yet"}
        description={
          type === "followers"
            ? "When someone follows this account, they'll show up here."
            : "When this account follows someone, they'll show up here."
        }
      />
    );
  }

  return (
    <div>
      {users.map((user) => (
        <UserCard
          key={user.id}
          user={user}
          currentUserId={currentUserId}
        />
      ))}
      {isLoading && (
        <div className="flex justify-center py-4">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {hasMore && <div ref={sentinelRef} className="h-px" />}
    </div>
  );
}
