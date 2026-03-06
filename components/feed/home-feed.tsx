"use client";

import { useState, useCallback } from "react";
import { ComposeTweet } from "@/components/tweet/compose-tweet";
import { FeedList } from "./feed-list";
import { NewTweetsBanner } from "./new-tweets-banner";
import { getHomeFeed } from "@/actions/feed";
import { useRealtimeFeed } from "@/hooks/use-realtime";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

interface HomeFeedProps {
  currentUser: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  } | null;
  initialData: CursorPaginationResponse<TweetWithAuthor>;
}

export function HomeFeed({ currentUser, initialData }: HomeFeedProps) {
  const [newTweets, setNewTweets] = useState<TweetWithAuthor[]>([]);
  const [feedKey, setFeedKey] = useState(0);
  const [feedData, setFeedData] = useState(initialData);

  // Real-time new tweets from followed users
  const { newTweetCount, clearCount } = useRealtimeFeed(currentUser?.id);

  const handleTweetPosted = useCallback((tweet: TweetWithAuthor) => {
    setNewTweets((prev) => [tweet, ...prev]);
  }, []);

  const handleShowNewTweets = useCallback(async () => {
    // Fetch fresh feed data to include the new tweets
    try {
      const freshData = await getHomeFeed();
      setFeedData(freshData);
      setNewTweets([]);
      setFeedKey((prev) => prev + 1);
    } catch {
      // Fallback: just clear the count
    }
    clearCount();
  }, [clearCount]);

  const fetchMore = useCallback(
    async (cursor?: string): Promise<CursorPaginationResponse<TweetWithAuthor>> => {
      return getHomeFeed(cursor);
    },
    []
  );

  return (
    <>
      {currentUser && (
        <ComposeTweet
          currentUser={currentUser}
          onTweetPosted={handleTweetPosted}
        />
      )}
      <NewTweetsBanner count={newTweetCount} onShow={handleShowNewTweets} />
      <FeedList
        key={feedKey}
        initialTweets={feedData.data}
        initialCursor={feedData.nextCursor}
        initialHasMore={feedData.hasMore}
        fetchMore={fetchMore}
        type="home"
        newTweets={newTweets}
        currentUser={currentUser}
      />
    </>
  );
}
