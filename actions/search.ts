"use server";

import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getInteractionState } from "@/actions/tweet";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";
import type { UserCard } from "@/types";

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

async function getCurrentUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user.id;
  } catch {
    return null;
  }
}

function buildCursorWhere(cursor?: string): Record<string, unknown> | undefined {
  if (!cursor) return undefined;
  const [createdAtStr, id] = cursor.split("|");
  const createdAt = new Date(createdAtStr);
  return {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt, id: { lt: id } },
    ],
  };
}

function makeCursor(item: { createdAt: Date; id: string }): string {
  return `${item.createdAt.toISOString()}|${item.id}`;
}

const defaultInteraction = { isLiked: false, isRetweeted: false, isBookmarked: false };

type FeedTweet = Awaited<ReturnType<typeof prisma.tweet.findMany<{ select: typeof tweetSelect }>>>[number];

function enrichTweets(
  tweets: FeedTweet[],
  interactionMap: Map<string, { isLiked: boolean; isRetweeted: boolean; isBookmarked: boolean }>
): TweetWithAuthor[] {
  return tweets.map((tweet) => {
    const state = interactionMap.get(tweet.id) ?? defaultInteraction;

    let retweetOf = tweet.retweetOf;
    if (retweetOf) {
      const rtState = interactionMap.get(retweetOf.id) ?? defaultInteraction;
      retweetOf = { ...retweetOf, ...rtState } as typeof retweetOf;
    }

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

// ─── searchTweets ──────────────────────────────────────────────
// Full-text search on tweet content using tsvector

export async function searchTweets(
  query: string,
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  if (!query.trim()) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  const userId = await getCurrentUserId();

  // Convert query to tsquery format: split words and join with &
  const tsQuery = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[^\w#@]/g, ""))
    .filter(Boolean)
    .join(" & ");

  if (!tsQuery) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  // Use raw SQL to get matching tweet IDs with ts_rank ordering
  const cursorClause = cursor
    ? (() => {
        const [createdAtStr, id] = cursor.split("|");
        return { createdAt: new Date(createdAtStr), id };
      })()
    : null;

  // Build WHERE clause for cursor pagination
  let whereClause = `WHERE t.search_vector @@ to_tsquery('english', $1) AND t."isDeleted" = false`;
  const params: unknown[] = [tsQuery];

  if (cursorClause) {
    whereClause += ` AND (t."createdAt" < $2 OR (t."createdAt" = $2 AND t.id < $3))`;
    params.push(cursorClause.createdAt, cursorClause.id);
  }

  const limitParam = params.length + 1;
  params.push(PAGE_SIZE + 1);

  const matchingRows = await prisma.$queryRawUnsafe<{ id: string }[]>(
    `SELECT t.id FROM tweets t ${whereClause} ORDER BY ts_rank(t.search_vector, to_tsquery('english', $1)) DESC, t."createdAt" DESC, t.id DESC LIMIT $${limitParam}`,
    ...params
  );

  if (matchingRows.length === 0) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  const hasMore = matchingRows.length > PAGE_SIZE;
  const pageIds = hasMore ? matchingRows.slice(0, PAGE_SIZE) : matchingRows;
  const ids = pageIds.map((r) => r.id);

  // Fetch full tweet data with Prisma
  const tweets = await prisma.tweet.findMany({
    where: { id: { in: ids } },
    select: tweetSelect,
  });

  // Maintain the ranking order from the raw query
  const idOrder = new Map(ids.map((id, i) => [id, i]));
  tweets.sort((a, b) => (idOrder.get(a.id) ?? 0) - (idOrder.get(b.id) ?? 0));

  if (userId) {
    const allIds = new Set<string>();
    for (const tweet of tweets) {
      allIds.add(tweet.id);
      if (tweet.retweetOf) allIds.add(tweet.retweetOf.id);
      if (tweet.quoteTweet) allIds.add(tweet.quoteTweet.id);
    }

    const interactionMap = await getInteractionState([...allIds], userId);
    const enriched = enrichTweets(tweets, interactionMap);

    return {
      data: enriched,
      nextCursor: hasMore ? makeCursor(tweets[tweets.length - 1]) : null,
      hasMore,
    };
  }

  const withDefaults = tweets.map((t) => ({
    ...t,
    ...defaultInteraction,
  })) as unknown as TweetWithAuthor[];

  return {
    data: withDefaults,
    nextCursor: hasMore ? makeCursor(tweets[tweets.length - 1]) : null,
    hasMore,
  };
}

// ─── searchTweetsLatest ────────────────────────────────────────
// Same as searchTweets but ordered by recency instead of relevance

export async function searchTweetsLatest(
  query: string,
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  if (!query.trim()) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  const userId = await getCurrentUserId();

  const tsQuery = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[^\w#@]/g, ""))
    .filter(Boolean)
    .join(" & ");

  if (!tsQuery) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  const cursorWhere = buildCursorWhere(cursor);

  // Use Prisma with raw filter for tsvector match
  const matchingRows = await prisma.$queryRawUnsafe<{ id: string }[]>(
    `SELECT id FROM tweets WHERE search_vector @@ to_tsquery('english', $1) AND "isDeleted" = false ORDER BY "createdAt" DESC, id DESC LIMIT $2`,
    tsQuery,
    1000 // Get enough IDs to filter with cursor
  );

  if (matchingRows.length === 0) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  const matchingIds = matchingRows.map((r) => r.id);

  const tweets = await prisma.tweet.findMany({
    where: {
      id: { in: matchingIds },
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
    const enriched = enrichTweets(page, interactionMap);

    return {
      data: enriched,
      nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
      hasMore,
    };
  }

  const withDefaults = page.map((t) => ({
    ...t,
    ...defaultInteraction,
  })) as unknown as TweetWithAuthor[];

  return {
    data: withDefaults,
    nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}

// ─── searchUsers ───────────────────────────────────────────────
// Full-text search on username, displayName, and bio

export async function searchUsers(
  query: string,
  cursor?: string
): Promise<CursorPaginationResponse<UserCard>> {
  if (!query.trim()) {
    return { data: [], nextCursor: null, hasMore: false };
  }

  const tsQuery = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[^\w]/g, ""))
    .filter(Boolean)
    .join(" & ");

  if (!tsQuery) {
    // Fallback to ILIKE for short/symbol queries
    return searchUsersFallback(query, cursor);
  }

  const cursorWhere = buildCursorWhere(cursor);

  // Get matching user IDs via raw SQL
  const matchingRows = await prisma.$queryRawUnsafe<{ id: string }[]>(
    `SELECT id FROM users WHERE search_vector @@ to_tsquery('english', $1) ORDER BY "followersCount" DESC, "createdAt" DESC LIMIT $2`,
    tsQuery,
    1000
  );

  if (matchingRows.length === 0) {
    // Fallback to ILIKE
    return searchUsersFallback(query, cursor);
  }

  const matchingIds = matchingRows.map((r) => r.id);

  const users = await prisma.user.findMany({
    where: {
      id: { in: matchingIds },
      ...cursorWhere,
    },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      bio: true,
      isVerified: true,
      followersCount: true,
      followingCount: true,
      createdAt: true,
    },
    orderBy: [{ followersCount: "desc" }, { createdAt: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = users.length > PAGE_SIZE;
  const page = hasMore ? users.slice(0, PAGE_SIZE) : users;

  return {
    data: page,
    nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}

// Fallback search using ILIKE for short queries that tsvector doesn't handle well
async function searchUsersFallback(
  query: string,
  cursor?: string
): Promise<CursorPaginationResponse<UserCard>> {
  const cursorWhere = buildCursorWhere(cursor);

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { username: { contains: query.trim(), mode: "insensitive" } },
        { displayName: { contains: query.trim(), mode: "insensitive" } },
      ],
      ...cursorWhere,
    },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      bio: true,
      isVerified: true,
      followersCount: true,
      followingCount: true,
      createdAt: true,
    },
    orderBy: [{ followersCount: "desc" }, { createdAt: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = users.length > PAGE_SIZE;
  const page = hasMore ? users.slice(0, PAGE_SIZE) : users;

  return {
    data: page,
    nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}
