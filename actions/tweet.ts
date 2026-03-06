"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { tweetSchema } from "@/lib/validators";
import type { TweetWithAuthor, ThreadResponse } from "@/types";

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
} as const;

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
}

/**
 * Batch-check likes, retweets, and bookmarks for multiple tweets.
 * Returns a map of tweetId -> { isLiked, isRetweeted, isBookmarked }.
 */
export async function getInteractionState(
  tweetIds: string[],
  userId: string
): Promise<Map<string, { isLiked: boolean; isRetweeted: boolean; isBookmarked: boolean }>> {
  if (tweetIds.length === 0) return new Map();

  const [likes, retweets, bookmarks] = await Promise.all([
    prisma.like.findMany({
      where: { userId, tweetId: { in: tweetIds } },
      select: { tweetId: true },
    }),
    prisma.tweet.findMany({
      where: { authorId: userId, retweetOfId: { in: tweetIds }, isDeleted: false },
      select: { retweetOfId: true },
    }),
    prisma.bookmark.findMany({
      where: { userId, tweetId: { in: tweetIds } },
      select: { tweetId: true },
    }),
  ]);

  const likedSet = new Set(likes.map((l) => l.tweetId));
  const retweetedSet = new Set(retweets.map((r) => r.retweetOfId!));
  const bookmarkedSet = new Set(bookmarks.map((b) => b.tweetId));

  const map = new Map<string, { isLiked: boolean; isRetweeted: boolean; isBookmarked: boolean }>();
  for (const id of tweetIds) {
    map.set(id, {
      isLiked: likedSet.has(id),
      isRetweeted: retweetedSet.has(id),
      isBookmarked: bookmarkedSet.has(id),
    });
  }
  return map;
}

function enrichTweets(
  tweets: Array<Record<string, unknown>>,
  interactionMap: Map<string, { isLiked: boolean; isRetweeted: boolean; isBookmarked: boolean }>
): TweetWithAuthor[] {
  return tweets.map((tweet) => {
    const state = interactionMap.get(tweet.id as string) ?? {
      isLiked: false,
      isRetweeted: false,
      isBookmarked: false,
    };
    return { ...tweet, ...state } as TweetWithAuthor;
  });
}

function extractHashtags(content: string): string[] {
  const matches = content.match(/(?<!\w)#(\w+)/g);
  if (!matches) return [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))];
}

function extractMentions(content: string): string[] {
  const matches = content.match(/(?<!\w)@(\w+)/g);
  if (!matches) return [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))];
}

// ─── createTweet ────────────────────────────────────────────────

interface CreateTweetInput {
  content?: string;
  mediaUrls?: string[];
  parentTweetId?: string;
  quoteTweetId?: string;
}

interface ActionResult<T = undefined> {
  error?: string;
  data?: T;
}

export async function createTweet(
  input: CreateTweetInput
): Promise<ActionResult<TweetWithAuthor>> {
  const parsed = tweetSchema.safeParse({
    content: input.content,
    mediaUrls: input.mediaUrls,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  let userId: string;
  try {
    userId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  const type = input.parentTweetId
    ? "REPLY"
    : input.quoteTweetId
      ? "QUOTE"
      : "TWEET";

  const hashtags = input.content ? extractHashtags(input.content) : [];
  const mentions = input.content ? extractMentions(input.content) : [];

  const tweet = await prisma.$transaction(async (tx) => {
    // 1. Create tweet
    const created = await tx.tweet.create({
      data: {
        authorId: userId,
        content: input.content ?? null,
        type,
        parentTweetId: input.parentTweetId ?? null,
        quoteTweetId: input.quoteTweetId ?? null,
        mediaUrls: input.mediaUrls ?? [],
      },
      select: tweetSelect,
    });

    // 2. Upsert hashtags + create join rows
    for (const tag of hashtags) {
      const hashtag = await tx.hashtag.upsert({
        where: { name: tag },
        create: { name: tag, tweetCount: 1 },
        update: { tweetCount: { increment: 1 } },
      });
      await tx.tweetHashtag.create({
        data: { tweetId: created.id, hashtagId: hashtag.id },
      });
    }

    // 3. Increment parent repliesCount + notification for replies
    if (type === "REPLY" && input.parentTweetId) {
      await tx.tweet.update({
        where: { id: input.parentTweetId },
        data: { repliesCount: { increment: 1 } },
      });
      const parent = await tx.tweet.findUnique({
        where: { id: input.parentTweetId },
        select: { authorId: true },
      });
      if (parent && parent.authorId !== userId) {
        await tx.notification.create({
          data: {
            recipientId: parent.authorId,
            actorId: userId,
            type: "REPLY",
            tweetId: created.id,
          },
        });
      }
    }

    // 4. Increment quoted tweet quotesCount + notification for quotes
    if (type === "QUOTE" && input.quoteTweetId) {
      await tx.tweet.update({
        where: { id: input.quoteTweetId },
        data: { quotesCount: { increment: 1 } },
      });
      const quoted = await tx.tweet.findUnique({
        where: { id: input.quoteTweetId },
        select: { authorId: true },
      });
      if (quoted && quoted.authorId !== userId) {
        await tx.notification.create({
          data: {
            recipientId: quoted.authorId,
            actorId: userId,
            type: "QUOTE",
            tweetId: created.id,
          },
        });
      }
    }

    // 5. Increment user tweetsCount for TWEET and QUOTE types
    if (type === "TWEET" || type === "QUOTE") {
      await tx.user.update({
        where: { id: userId },
        data: { tweetsCount: { increment: 1 } },
      });
    }

    // 6. Mention notifications
    if (mentions.length > 0) {
      const mentionedUsers = await tx.user.findMany({
        where: {
          username: { in: mentions, mode: "insensitive" },
          id: { not: userId },
        },
        select: { id: true },
      });
      for (const mentionedUser of mentionedUsers) {
        await tx.notification.create({
          data: {
            recipientId: mentionedUser.id,
            actorId: userId,
            type: "MENTION",
            tweetId: created.id,
          },
        });
      }
    }

    return created;
  });

  const enriched: TweetWithAuthor = {
    ...tweet,
    isLiked: false,
    isRetweeted: false,
    isBookmarked: false,
  };

  revalidatePath("/", "layout");

  return { data: enriched };
}

// ─── deleteTweet ────────────────────────────────────────────────

export async function deleteTweet(tweetId: string): Promise<ActionResult> {
  let userId: string;
  try {
    userId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  const tweet = await prisma.tweet.findUnique({
    where: { id: tweetId },
    select: { authorId: true, type: true, parentTweetId: true, quoteTweetId: true },
  });

  if (!tweet) return { error: "Tweet not found" };
  if (tweet.authorId !== userId) return { error: "Not authorized" };

  await prisma.$transaction(async (tx) => {
    await tx.tweet.update({
      where: { id: tweetId },
      data: { isDeleted: true },
    });

    // Decrement user tweetsCount for TWEET and QUOTE types
    if (tweet.type === "TWEET" || tweet.type === "QUOTE") {
      await tx.user.update({
        where: { id: userId },
        data: { tweetsCount: { decrement: 1 } },
      });
    }

    if (tweet.type === "REPLY" && tweet.parentTweetId) {
      await tx.tweet.update({
        where: { id: tweet.parentTweetId },
        data: { repliesCount: { decrement: 1 } },
      });
    }

    if (tweet.type === "QUOTE" && tweet.quoteTweetId) {
      await tx.tweet.update({
        where: { id: tweet.quoteTweetId },
        data: { quotesCount: { decrement: 1 } },
      });
    }
  });

  revalidatePath("/", "layout");

  return {};
}

// ─── getTweet ───────────────────────────────────────────────────

export async function getTweet(
  tweetId: string
): Promise<TweetWithAuthor | null> {
  const tweet = await prisma.tweet.findUnique({
    where: { id: tweetId },
    select: tweetSelect,
  });

  if (!tweet || tweet.isDeleted) return null;

  let userId: string | null = null;
  try {
    userId = await getCurrentUserId();
  } catch {
    // Not authenticated — return with default interaction state
  }

  if (userId) {
    const interactionMap = await getInteractionState([tweet.id], userId);
    return enrichTweets([tweet], interactionMap)[0];
  }

  return { ...tweet, isLiked: false, isRetweeted: false, isBookmarked: false };
}

// ─── getThread ──────────────────────────────────────────────────

export async function getThread(
  tweetId: string,
  cursor?: string
): Promise<ThreadResponse | null> {
  const tweet = await prisma.tweet.findUnique({
    where: { id: tweetId },
    select: tweetSelect,
  });

  if (!tweet || tweet.isDeleted) return null;

  // Walk up the ancestor chain (max 20)
  const ancestors: Array<typeof tweet> = [];
  let currentParentId = tweet.parentTweetId;
  while (currentParentId && ancestors.length < 20) {
    const parent = await prisma.tweet.findUnique({
      where: { id: currentParentId },
      select: tweetSelect,
    });
    if (!parent || parent.isDeleted) break;
    ancestors.unshift(parent);
    currentParentId = parent.parentTweetId;
  }

  // Get replies (cursor-paginated)
  const repliesWhere: Record<string, unknown> = {
    parentTweetId: tweetId,
    isDeleted: false,
  };

  if (cursor) {
    repliesWhere.createdAt = { gt: new Date(cursor) };
  }

  const replies = await prisma.tweet.findMany({
    where: repliesWhere,
    select: tweetSelect,
    orderBy: { createdAt: "asc" },
    take: PAGE_SIZE,
  });

  // Batch interaction state
  let userId: string | null = null;
  try {
    userId = await getCurrentUserId();
  } catch {
    // Not authenticated
  }

  const allTweets = [...ancestors, tweet, ...replies];
  const allIds = allTweets.map((t) => t.id);

  if (userId) {
    const interactionMap = await getInteractionState(allIds, userId);
    const enriched = enrichTweets(allTweets, interactionMap);
    const ancestorCount = ancestors.length;
    return {
      ancestors: enriched.slice(0, ancestorCount),
      tweet: enriched[ancestorCount],
      replies: enriched.slice(ancestorCount + 1),
    };
  }

  const defaultState = { isLiked: false, isRetweeted: false, isBookmarked: false };
  const withDefaults = allTweets.map((t) => ({ ...t, ...defaultState })) as TweetWithAuthor[];
  const ancestorCount = ancestors.length;
  return {
    ancestors: withDefaults.slice(0, ancestorCount),
    tweet: withDefaults[ancestorCount],
    replies: withDefaults.slice(ancestorCount + 1),
  };
}
