"use client";

import { useState, useCallback, useEffect } from "react";
import { Bell } from "lucide-react";
import { NotificationItem } from "./notification-item";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { getNotifications, markAsRead } from "@/actions/notification";
import type { NotificationWithActor, CursorPaginationResponse } from "@/types";

interface NotificationListProps {
  initialData: NotificationWithActor[];
  initialCursor: string | null;
  initialHasMore: boolean;
  filter: "all" | "mentions";
}

export function NotificationList({
  initialData,
  initialCursor,
  initialHasMore,
  filter,
}: NotificationListProps) {
  const [notifications, setNotifications] =
    useState<NotificationWithActor[]>(initialData);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);

  // Reset when filter or initial data changes
  useEffect(() => {
    setNotifications(initialData);
    setCursor(initialCursor);
    setHasMore(initialHasMore);
  }, [initialData, initialCursor, initialHasMore]);

  // Mark unread notifications as read on mount
  useEffect(() => {
    const unreadIds = notifications
      .filter((n) => !n.read)
      .map((n) => n.id);
    if (unreadIds.length > 0) {
      markAsRead(unreadIds);
      // Update local state
      setNotifications((prev) =>
        prev.map((n) => (unreadIds.includes(n.id) ? { ...n, read: true } : n))
      );
    }
    // Only on mount / filter change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore || !cursor) return;
    setIsLoading(true);
    try {
      const result: CursorPaginationResponse<NotificationWithActor> =
        await getNotifications(cursor, filter);
      // Mark newly loaded unread as read
      const unreadIds = result.data.filter((n) => !n.read).map((n) => n.id);
      if (unreadIds.length > 0) {
        markAsRead(unreadIds);
      }
      setNotifications((prev) => [
        ...prev,
        ...result.data.map((n) =>
          unreadIds.includes(n.id) ? { ...n, read: true } : n
        ),
      ]);
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Failed to fetch more notifications:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, hasMore, cursor, filter]);

  const sentinelRef = useInfiniteScroll({
    fetchMore: loadMore,
    hasMore,
    loading: isLoading,
  });

  if (notifications.length === 0 && !isLoading) {
    return (
      <EmptyState
        icon={<Bell size={36} />}
        title="Nothing to see here — yet"
        description={
          filter === "mentions"
            ? "When someone mentions you, it'll show up here."
            : "From likes to retweets and a whole lot more, this is where all the action happens."
        }
      />
    );
  }

  return (
    <div>
      {notifications.map((notification) => (
        <NotificationItem key={notification.id} notification={notification} />
      ))}

      {isLoading && (
        <div className="flex justify-center py-4">
          <Spinner size="md" />
        </div>
      )}

      {hasMore && <div ref={sentinelRef} className="h-px" />}
    </div>
  );
}
