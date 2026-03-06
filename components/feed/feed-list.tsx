"use client";

import { useState, useCallback, useEffect, useRef, memo } from "react";
import { TweetCard } from "@/components/tweet/tweet-card";
import { FeedSkeleton } from "./feed-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ComposeModal } from "@/components/tweet/compose-modal";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

type FeedType = "home" | "explore" | "user" | "search" | "bookmarks";

interface FeedListProps {
  initialTweets: TweetWithAuthor[];
  initialCursor: string | null;
  initialHasMore: boolean;
  fetchMore: (cursor?: string) => Promise<CursorPaginationResponse<TweetWithAuthor>>;
  type: FeedType;
  newTweets?: TweetWithAuthor[];
  currentUser?: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  } | null;
  onTweetDeleted?: (tweetId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

const MemoizedTweetCard = memo(TweetCard);

const emptyMessages: Record<FeedType, { title: string; description: string }> = {
  home: {
    title: "Welcome!",
    description: "Follow some people to see their posts here.",
  },
  explore: {
    title: "Nothing to explore yet",
    description: "Be the first to post something!",
  },
  user: {
    title: "No posts yet",
    description: "When they post, their posts will show up here.",
  },
  search: {
    title: "No results found",
    description: "Try searching for something else.",
  },
  bookmarks: {
    title: "Save posts for later",
    description: "Bookmark posts to easily find them again.",
  },
};

export function FeedList({
  initialTweets,
  initialCursor,
  initialHasMore,
  fetchMore,
  type,
  newTweets,
  currentUser,
  onTweetDeleted,
  emptyTitle,
  emptyDescription,
}: FeedListProps) {
  const [tweets, setTweets] = useState<TweetWithAuthor[]>(initialTweets);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);
  const prevNewTweetsLen = useRef(newTweets?.length ?? 0);

  // Quote modal state
  const [quoteTarget, setQuoteTarget] = useState<TweetWithAuthor | null>(null);

  // Prepend new tweets when the newTweets prop grows
  useEffect(() => {
    const currentLen = newTweets?.length ?? 0;
    if (currentLen > prevNewTweetsLen.current && newTweets) {
      const added = newTweets.slice(0, currentLen - prevNewTweetsLen.current);
      setTweets((prev) => [...added, ...prev]);
    }
    prevNewTweetsLen.current = currentLen;
  }, [newTweets]);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore || !cursor) return;
    setIsLoading(true);
    try {
      const result = await fetchMore(cursor);
      setTweets((prev) => [...prev, ...result.data]);
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Failed to fetch more tweets:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, hasMore, cursor, fetchMore]);

  const sentinelRef = useInfiniteScroll({
    fetchMore: loadMore,
    hasMore,
    loading: isLoading,
  });

  const handleTweetDeleted = useCallback((tweetId: string) => {
    setTweets((prev) => prev.filter((t) => t.id !== tweetId));
    onTweetDeleted?.(tweetId);
  }, [onTweetDeleted]);

  if (tweets.length === 0 && !isLoading) {
    const msg = emptyMessages[type];
    return <EmptyState title={emptyTitle ?? msg.title} description={emptyDescription ?? msg.description} />;
  }

  return (
    <div>
      {tweets.map((tweet) => {
        // For retweets, show the original tweet with "retweeted by" label
        if (tweet.type === "RETWEET" && tweet.retweetOfId) {
          const original = (tweet as unknown as Record<string, unknown>).retweetOf as TweetWithAuthor | undefined;
          if (original) {
            return (
              <MemoizedTweetCard
                key={tweet.id}
                tweet={{
                  ...original,
                  isLiked: original.isLiked ?? tweet.isLiked,
                  isRetweeted: original.isRetweeted ?? tweet.isRetweeted,
                  isBookmarked: original.isBookmarked ?? tweet.isBookmarked,
                }}
                retweetedBy={tweet.author.displayName}
                onQuote={currentUser ? setQuoteTarget : undefined}
                currentUserId={currentUser?.id}
                onDeleted={handleTweetDeleted}
              />
            );
          }
        }

        // For quotes, pass the quoted tweet
        const quotedTweet = tweet.quoteTweetId
          ? ((tweet as unknown as Record<string, unknown>).quoteTweet as TweetWithAuthor | undefined) ?? null
          : null;

        return (
          <MemoizedTweetCard
            key={tweet.id}
            tweet={tweet}
            quotedTweet={quotedTweet}
            onQuote={currentUser ? setQuoteTarget : undefined}
            currentUserId={currentUser?.id}
            onDeleted={handleTweetDeleted}
          />
        );
      })}

      {/* Loading skeleton for infinite scroll */}
      {isLoading && <FeedSkeleton count={3} />}

      {/* Sentinel element for intersection observer */}
      {hasMore && <div ref={sentinelRef} className="h-px" />}

      {/* Quote compose modal */}
      {currentUser && quoteTarget && (
        <ComposeModal
          open={!!quoteTarget}
          onClose={() => setQuoteTarget(null)}
          currentUser={currentUser}
          quoteTweet={quoteTarget}
        />
      )}
    </div>
  );
}

// Export prependTweet helper type for parent usage
export type { FeedListProps };
