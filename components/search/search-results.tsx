"use client";

import { useState, useCallback } from "react";
import { Tabs } from "@/components/ui/tabs";
import { FeedList } from "@/components/feed/feed-list";
import { UserCard } from "@/components/user/user-card";
import { FeedSkeleton } from "@/components/feed/feed-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { searchTweets, searchTweetsLatest, searchUsers } from "@/actions/search";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";
import type { UserCard as UserCardType } from "@/types";

const SEARCH_TABS = [
  { id: "top", label: "Top" },
  { id: "latest", label: "Latest" },
  { id: "people", label: "People" },
];

interface SearchResultsProps {
  query: string;
  initialTopResults: CursorPaginationResponse<TweetWithAuthor>;
  initialLatestResults: CursorPaginationResponse<TweetWithAuthor>;
  initialPeopleResults: CursorPaginationResponse<UserCardType & { isFollowing: boolean }>;
  currentUser: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  } | null;
}

export function SearchResults({
  query,
  initialTopResults,
  initialLatestResults,
  initialPeopleResults,
  currentUser,
}: SearchResultsProps) {
  const [activeTab, setActiveTab] = useState("top");

  const fetchMoreTop = useCallback(
    (cursor?: string) => searchTweets(query, cursor),
    [query]
  );

  const fetchMoreLatest = useCallback(
    (cursor?: string) => searchTweetsLatest(query, cursor),
    [query]
  );

  return (
    <div>
      <Tabs tabs={SEARCH_TABS} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "top" && (
        <FeedList
          initialTweets={initialTopResults.data}
          initialCursor={initialTopResults.nextCursor}
          initialHasMore={initialTopResults.hasMore}
          fetchMore={fetchMoreTop}
          type="search"
          currentUser={currentUser}
        />
      )}

      {activeTab === "latest" && (
        <FeedList
          initialTweets={initialLatestResults.data}
          initialCursor={initialLatestResults.nextCursor}
          initialHasMore={initialLatestResults.hasMore}
          fetchMore={fetchMoreLatest}
          type="search"
          currentUser={currentUser}
        />
      )}

      {activeTab === "people" && (
        <PeopleResults
          query={query}
          initialResults={initialPeopleResults}
          currentUserId={currentUser?.id ?? null}
        />
      )}
    </div>
  );
}

// ─── People tab with infinite scroll ───────────────────────────

interface PeopleResultsProps {
  query: string;
  initialResults: CursorPaginationResponse<UserCardType & { isFollowing: boolean }>;
  currentUserId: string | null;
}

function PeopleResults({ query, initialResults, currentUserId }: PeopleResultsProps) {
  const [users, setUsers] = useState(initialResults.data);
  const [cursor, setCursor] = useState(initialResults.nextCursor);
  const [hasMore, setHasMore] = useState(initialResults.hasMore);
  const [isLoading, setIsLoading] = useState(false);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore || !cursor) return;
    setIsLoading(true);
    try {
      const result = await searchUsers(query, cursor);
      // searchUsers returns UserCard without isFollowing, add default
      const withFollowing = result.data.map((u) => ({ ...u, isFollowing: false }));
      setUsers((prev) => [...prev, ...withFollowing]);
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Failed to load more users:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, hasMore, cursor, query]);

  const sentinelRef = useInfiniteScroll({
    fetchMore: loadMore,
    hasMore,
    loading: isLoading,
  });

  if (users.length === 0 && !isLoading) {
    return <EmptyState title="No people found" description="Try searching for something else." />;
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
      {isLoading && <FeedSkeleton count={3} />}
      {hasMore && <div ref={sentinelRef} className="h-px" />}
    </div>
  );
}
