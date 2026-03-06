"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useSupabase } from "@/components/providers/supabase-provider";
import type { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";

type RealtimeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

interface UseRealtimeOptions<T extends Record<string, unknown>> {
  /** Channel name — must be unique per subscription */
  channel: string;
  /** Postgres event type to listen for */
  event: RealtimeEvent;
  /** Schema (default: "public") */
  schema?: string;
  /** Table to listen on */
  table: string;
  /** Optional filter (e.g. "recipientId=eq.abc123") */
  filter?: string;
  /** Callback when a matching event arrives */
  onPayload: (payload: RealtimePostgresChangesPayload<T>) => void;
  /** Whether the subscription is enabled (default: true) */
  enabled?: boolean;
}

type SubscriptionStatus = "CONNECTING" | "SUBSCRIBED" | "CLOSED" | "ERROR";

export function useRealtime<T extends Record<string, unknown>>({
  channel: channelName,
  event,
  schema = "public",
  table,
  filter,
  onPayload,
  enabled = true,
}: UseRealtimeOptions<T>): SubscriptionStatus {
  const supabase = useSupabase();
  const [status, setStatus] = useState<SubscriptionStatus>("CLOSED");
  const channelRef = useRef<RealtimeChannel | null>(null);
  const onPayloadRef = useRef(onPayload);

  // Keep callback ref up to date without re-subscribing
  useEffect(() => {
    onPayloadRef.current = onPayload;
  }, [onPayload]);

  useEffect(() => {
    if (!enabled) {
      return;
    }


    // Build the channel subscription config
    const channelConfig: {
      event: RealtimeEvent;
      schema: string;
      table: string;
      filter?: string;
    } = { event, schema, table };

    if (filter) {
      channelConfig.filter = filter;
    }

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes" as never,
        channelConfig,
        (payload: RealtimePostgresChangesPayload<T>) => {
          onPayloadRef.current(payload);
        }
      )
      .subscribe((subscriptionStatus: string) => {
        if (subscriptionStatus === "SUBSCRIBED") {
          setStatus("SUBSCRIBED");
        } else if (subscriptionStatus === "CLOSED") {
          setStatus("CLOSED");
        } else if (subscriptionStatus === "CHANNEL_ERROR") {
          setStatus("ERROR");
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
    // Re-subscribe when these change
  }, [supabase, channelName, event, schema, table, filter, enabled]);

  // Derive status: if not enabled, always CLOSED
  return enabled ? status : "CLOSED";
}

/**
 * Hook to subscribe to new tweets from followed users.
 * Returns the count of new tweets since last clear.
 */
export function useRealtimeFeed(currentUserId: string | undefined) {
  const [newTweetCount, setNewTweetCount] = useState(0);

  const handleNewTweet = useCallback(
    (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
      const newRecord = payload.new as Record<string, unknown> | undefined;
      if (!newRecord) return;

      // Don't count own tweets
      if (newRecord.authorId === currentUserId) return;

      // Only count ORIGINAL tweets (not retweets/replies — those show elsewhere)
      if (newRecord.type && newRecord.type !== "ORIGINAL") return;

      setNewTweetCount((prev) => prev + 1);
    },
    [currentUserId]
  );

  const status = useRealtime({
    channel: `feed:${currentUserId}`,
    event: "INSERT",
    table: "Tweet",
    onPayload: handleNewTweet,
    enabled: !!currentUserId,
  });

  const clearCount = useCallback(() => {
    setNewTweetCount(0);
  }, []);

  return { newTweetCount, clearCount, status };
}

/**
 * Hook to subscribe to new notifications for the current user.
 */
export function useRealtimeNotifications(currentUserId: string | undefined) {
  const [newCount, setNewCount] = useState(0);

  const handleNewNotification = useCallback(
    (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
      const newRecord = payload.new as Record<string, unknown> | undefined;
      if (!newRecord) return;
      setNewCount((prev) => prev + 1);
    },
    []
  );

  const status = useRealtime({
    channel: `notifications:${currentUserId}`,
    event: "INSERT",
    table: "Notification",
    filter: `recipientId=eq.${currentUserId}`,
    onPayload: handleNewNotification,
    enabled: !!currentUserId,
  });

  const clearCount = useCallback(() => {
    setNewCount(0);
  }, []);

  return { newCount, clearCount, status };
}

/**
 * Hook to subscribe to engagement count updates on a specific tweet.
 */
export function useRealtimeTweetCounts(tweetId: string | undefined) {
  const [counts, setCounts] = useState<{
    likesCount?: number;
    retweetsCount?: number;
    repliesCount?: number;
    bookmarksCount?: number;
    quotesCount?: number;
  } | null>(null);

  const handleUpdate = useCallback(
    (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
      const updated = payload.new as Record<string, unknown> | undefined;
      if (!updated) return;
      setCounts({
        likesCount: updated.likesCount as number | undefined,
        retweetsCount: updated.retweetsCount as number | undefined,
        repliesCount: updated.repliesCount as number | undefined,
        bookmarksCount: updated.bookmarksCount as number | undefined,
        quotesCount: updated.quotesCount as number | undefined,
      });
    },
    []
  );

  const status = useRealtime({
    channel: `tweet:${tweetId}`,
    event: "UPDATE",
    table: "Tweet",
    filter: `id=eq.${tweetId}`,
    onPayload: handleUpdate,
    enabled: !!tweetId,
  });

  return { counts, status };
}
