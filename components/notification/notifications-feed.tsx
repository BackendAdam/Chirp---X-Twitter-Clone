"use client";

import { useState, useEffect, useCallback } from "react";
import { NotificationTabs } from "./notification-tabs";
import { NotificationList } from "./notification-list";
import { getNotifications } from "@/actions/notification";
import { useRealtime } from "@/hooks/use-realtime";
import type { NotificationWithActor } from "@/types";


interface NotificationsFeedProps {
  initialAll: NotificationWithActor[];
  initialAllCursor: string | null;
  initialAllHasMore: boolean;
  currentUserId?: string;
}

export function NotificationsFeed({
  initialAll,
  initialAllCursor,
  initialAllHasMore,
  currentUserId,
}: NotificationsFeedProps) {
  const [activeTab, setActiveTab] = useState<"all" | "mentions">("all");
  const [realtimeNotifications, setRealtimeNotifications] = useState<NotificationWithActor[]>([]);

  // Mentions data loaded on demand
  const [mentionsData, setMentionsData] = useState<{
    data: NotificationWithActor[];
    cursor: string | null;
    hasMore: boolean;
  } | null>(null);
  const [mentionsLoading, setMentionsLoading] = useState(false);

  // Real-time: prepend new notifications when on this page
  const handleRealtimeNotification = useCallback(
    async () => {
      // Fetch fresh first page to get hydrated notifications with actor data
      try {
        const result = await getNotifications(undefined, "all");
        if (result.data.length > 0) {
          setRealtimeNotifications((prev) => {
            const existingIds = new Set([
              ...initialAll.map((n) => n.id),
              ...prev.map((n) => n.id),
            ]);
            const fresh = result.data.filter((n) => !existingIds.has(n.id));
            return fresh.length > 0 ? [...fresh, ...prev] : prev;
          });
        }
      } catch {
        // Ignore fetch errors
      }
    },
    [initialAll]
  );

  useRealtime({
    channel: `notifications-page:${currentUserId}`,
    event: "INSERT",
    table: "Notification",
    filter: `recipientId=eq.${currentUserId}`,
    onPayload: handleRealtimeNotification,
    enabled: !!currentUserId,
  });

  const loadMentions = useCallback(async () => {
    if (mentionsData || mentionsLoading) return;
    setMentionsLoading(true);
    try {
      const result = await getNotifications(undefined, "mentions");
      setMentionsData({
        data: result.data,
        cursor: result.nextCursor,
        hasMore: result.hasMore,
      });
    } catch (error) {
      console.error("Failed to load mentions:", error);
    } finally {
      setMentionsLoading(false);
    }
  }, [mentionsData, mentionsLoading]);

  useEffect(() => {
    if (activeTab === "mentions" && !mentionsData) {
      loadMentions();
    }
  }, [activeTab, mentionsData, loadMentions]);

  // Combine realtime + initial data for the "all" tab
  const allNotifications = [...realtimeNotifications, ...initialAll];

  return (
    <div>
      <NotificationTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === "all" && (
        <NotificationList
          initialData={allNotifications}
          initialCursor={initialAllCursor}
          initialHasMore={initialAllHasMore}
          filter="all"
        />
      )}

      {activeTab === "mentions" && mentionsData && (
        <NotificationList
          initialData={mentionsData.data}
          initialCursor={mentionsData.cursor}
          initialHasMore={mentionsData.hasMore}
          filter="mentions"
        />
      )}

      {activeTab === "mentions" && !mentionsData && mentionsLoading && (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
