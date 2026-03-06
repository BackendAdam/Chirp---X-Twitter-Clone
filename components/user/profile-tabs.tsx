"use client";

import { useState, useCallback } from "react";
import { Tabs } from "@/components/ui/tabs";
import { FeedList } from "@/components/feed/feed-list";
import { useToast } from "@/components/providers/toast-provider";
import { getUserTweets } from "@/actions/user";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

type ProfileTab = "tweets" | "replies" | "likes" | "media";

const tabEmptyMessages: Record<ProfileTab, { title: string; description: string }> = {
  tweets: { title: "No posts yet", description: "When they post, their posts will show up here." },
  replies: { title: "No replies yet", description: "When they reply to a post, it will show up here." },
  likes: { title: "No likes yet", description: "When they like a post, it will show up here." },
  media: { title: "No media yet", description: "Photos and videos they share will show up here." },
};

const tabs = [
  { id: "tweets", label: "Posts" },
  { id: "replies", label: "Replies" },
  { id: "likes", label: "Likes" },
  { id: "media", label: "Media" },
];

interface ProfileTabsProps {
  userId: string;
  initialTab: ProfileTab;
  initialTweets: TweetWithAuthor[];
  initialCursor: string | null;
  initialHasMore: boolean;
  currentUser?: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  } | null;
}

export function ProfileTabs({
  userId,
  initialTab,
  initialTweets,
  initialCursor,
  initialHasMore,
  currentUser,
}: ProfileTabsProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [tabData, setTabData] = useState<
    Record<string, { tweets: TweetWithAuthor[]; cursor: string | null; hasMore: boolean; loaded: boolean }>
  >({
    [initialTab]: {
      tweets: initialTweets,
      cursor: initialCursor,
      hasMore: initialHasMore,
      loaded: true,
    },
  });

  const handleTabChange = useCallback(async (tabId: string) => {
    const tab = tabId as ProfileTab;
    setActiveTab(tab);

    if (tabData[tab]?.loaded) return;

    try {
      const result = await getUserTweets(userId, tab);
      setTabData((prev) => ({
        ...prev,
        [tab]: {
          tweets: result.data,
          cursor: result.nextCursor,
          hasMore: result.hasMore,
          loaded: true,
        },
      }));
    } catch {
      toast("Failed to load posts", "error");
    }
  }, [userId, tabData, toast]);

  const fetchMore = useCallback(
    async (cursor?: string): Promise<CursorPaginationResponse<TweetWithAuthor>> => {
      return getUserTweets(userId, activeTab, cursor);
    },
    [userId, activeTab]
  );

  const current = tabData[activeTab];

  return (
    <div>
      <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
      {current?.loaded ? (
        <FeedList
          key={activeTab}
          initialTweets={current.tweets}
          initialCursor={current.cursor}
          initialHasMore={current.hasMore}
          fetchMore={fetchMore}
          type="user"
          currentUser={currentUser}
          emptyTitle={tabEmptyMessages[activeTab].title}
          emptyDescription={tabEmptyMessages[activeTab].description}
        />
      ) : (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
