"use client";

import { useCallback } from "react";
import { FeedList } from "./feed-list";
import { getBookmarks } from "@/actions/engagement";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

interface BookmarksFeedProps {
  initialData: CursorPaginationResponse<TweetWithAuthor>;
  currentUser: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export function BookmarksFeed({ initialData, currentUser }: BookmarksFeedProps) {
  const fetchMore = useCallback(
    async (cursor?: string): Promise<CursorPaginationResponse<TweetWithAuthor>> => {
      return getBookmarks(cursor);
    },
    []
  );

  return (
    <FeedList
      initialTweets={initialData.data}
      initialCursor={initialData.nextCursor}
      initialHasMore={initialData.hasMore}
      fetchMore={fetchMore}
      type="bookmarks"
      currentUser={currentUser}
    />
  );
}
