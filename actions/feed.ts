"use server";

import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getInteractionState } from "@/actions/tweet";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

const PAGE_SIZE = 20;

const authorSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  isVerified: true,
  followersCount: true,
  followingCount: true,
} as const;

const tweetSelect = {
  id: true,
  authorId: true,
  content: true,
  type: true,
  parentTweetId: true,
  retweetOfId: true,
  quoteTweetId: true,
  mediaUrls: true,
  likesCount: true,
  retweetsCount: true,
  repliesCount: true,
  quotesCount: true,
  bookmarksCount: true,
  isDeleted: true,
  createdAt: true,
  author: { select: authorSelect },
  // Include the referenced tweet for retweets and quotes
  retweetOf: {
    select: {
      id: true,
      authorId: true,
      content: true,
      type: true,
      parentTweetId: true,
      retweetOfId: true,
      quoteTweetId: true,
      mediaUrls: true,
      likesCount: true,
      retweetsCount: true,
      repliesCount: true,
      quotesCount: true,
      bookmarksCount: true,
      isDeleted: true,
      createdAt: true,
      author: { select: authorSelect },
    },
  },
  quoteTweet: {
    select: {
      id: true,
      authorId: true,
      content: true,
      type: true,
      parentTweetId: true,
      retweetOfId: true,
      quoteTweetId: true,
      mediaUrls: true,
      likesCount: true,
      retweetsCount: true,
      repliesCount: true,
      quotesCount: true,
      bookmarksCount: true,
      isDeleted: true,
      createdAt: true,
      author: { select: authorSelect },
    },
  },
} as const;

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
}

function buildCursorWhere(cursor?: string): Record<string, unknown> | undefined {
  if (!cursor) return undefined;
  // Cursor format: "createdAt|id"
  const [createdAtStr, id] = cursor.split("|");
  const createdAt = new Date(createdAtStr);
  return {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt, id: { lt: id } },
    ],
  };
}

function makeCursor(tweet: { createdAt: Date; id: string }): string {
  return `${tweet.createdAt.toISOString()}|${tweet.id}`;
}

type FeedTweet = Awaited<ReturnType<typeof prisma.tweet.findMany<{ select: typeof tweetSelect }>>>[number];

const defaultInteraction = { isLiked: false, isRetweeted: false, isBookmarked: false };

function enrichFeedTweets(
  tweets: FeedTweet[],
  interactionMap: Map<string, { isLiked: boolean; isRetweeted: boolean; isBookmarked: boolean }>
): TweetWithAuthor[] {
  return tweets.map((tweet) => {
    const state = interactionMap.get(tweet.id) ?? defaultInteraction;

    // Enrich nested retweetOf with its own interaction state
    let retweetOf = tweet.retweetOf;
    if (retweetOf) {
      const rtState = interactionMap.get(retweetOf.id) ?? defaultInteraction;
      retweetOf = { ...retweetOf, ...rtState } as typeof retweetOf;
    }

    // Enrich nested quoteTweet with its own interaction state
    let quoteTweet = tweet.quoteTweet;
    if (quoteTweet) {
      const qtState = interactionMap.get(quoteTweet.id) ?? defaultInteraction;
      quoteTweet = { ...quoteTweet, ...qtState } as typeof quoteTweet;
    }

    return {
      ...tweet,
      ...state,
      retweetOf,
      quoteTweet,
    } as unknown as TweetWithAuthor;
  });
}

// ─── getHomeFeed ────────────────────────────────────────────────

export async function getHomeFeed(
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  const userId = await getCurrentUserId();

  // Get IDs of users the current user follows
  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });
  const followingIds = following.map((f) => f.followingId);

  // Include self + following
  const authorIds = [userId, ...followingIds];

  const cursorWhere = buildCursorWhere(cursor);

  const tweets = await prisma.tweet.findMany({
    where: {
      authorId: { in: authorIds },
      type: { in: ["TWEET", "RETWEET", "QUOTE"] },
      isDeleted: false,
      ...cursorWhere,
    },
    select: tweetSelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1, // fetch one extra to check hasMore
  });

  const hasMore = tweets.length > PAGE_SIZE;
  const page = hasMore ? tweets.slice(0, PAGE_SIZE) : tweets;

  // Collect all tweet IDs including referenced tweets for interaction state
  const allIds = new Set<string>();
  for (const tweet of page) {
    allIds.add(tweet.id);
    if (tweet.retweetOf) allIds.add(tweet.retweetOf.id);
    if (tweet.quoteTweet) allIds.add(tweet.quoteTweet.id);
  }

  const interactionMap = await getInteractionState([...allIds], userId);
  const enriched = enrichFeedTweets(page, interactionMap);

  return {
    data: enriched,
    nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}

// ─── getExploreFeed ─────────────────────────────────────────────

export async function getExploreFeed(
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  let userId: string | null = null;
  try {
    userId = await getCurrentUserId();
  } catch {
    // Not authenticated — still allow explore
  }

  const cursorWhere = buildCursorWhere(cursor);

  const tweets = await prisma.tweet.findMany({
    where: {
      type: { in: ["TWEET", "RETWEET", "QUOTE"] },
      isDeleted: false,
      ...cursorWhere,
    },
    select: tweetSelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = tweets.length > PAGE_SIZE;
  const page = hasMore ? tweets.slice(0, PAGE_SIZE) : tweets;

  if (userId) {
    const allIds = new Set<string>();
    for (const tweet of page) {
      allIds.add(tweet.id);
      if (tweet.retweetOf) allIds.add(tweet.retweetOf.id);
      if (tweet.quoteTweet) allIds.add(tweet.quoteTweet.id);
    }

    const interactionMap = await getInteractionState([...allIds], userId);
    const enriched = enrichFeedTweets(page, interactionMap);

    return {
      data: enriched,
      nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
      hasMore,
    };
  }

  const defaultState = { isLiked: false, isRetweeted: false, isBookmarked: false };
  const withDefaults = page.map((t) => ({
    ...t,
    ...defaultState,
  })) as unknown as TweetWithAuthor[];

  return {
    data: withDefaults,
    nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}
