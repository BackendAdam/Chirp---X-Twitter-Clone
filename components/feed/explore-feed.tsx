"use client";

import { useCallback } from "react";
import { FeedList } from "./feed-list";
import { getExploreFeed } from "@/actions/feed";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

interface ExploreFeedProps {
  initialData: CursorPaginationResponse<TweetWithAuthor>;
  currentUser?: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  } | null;
}

export function ExploreFeed({ initialData, currentUser }: ExploreFeedProps) {
  const fetchMore = useCallback(
    async (cursor?: string): Promise<CursorPaginationResponse<TweetWithAuthor>> => {
      return getExploreFeed(cursor);
    },
    []
  );

  return (
    <FeedList
      initialTweets={initialData.data}
      initialCursor={initialData.nextCursor}
      initialHasMore={initialData.hasMore}
      fetchMore={fetchMore}
      type="explore"
      currentUser={currentUser}
    />
  );
}
