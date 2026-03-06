"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getInteractionState } from "@/actions/tweet";
import type { TweetWithAuthor, CursorPaginationResponse } from "@/types";

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
}

// ─── toggleLike ──────────────────────────────────────────────────

interface ToggleLikeResult {
  liked: boolean;
  likesCount: number;
}

export async function toggleLike(
  tweetId: string
): Promise<{ error?: string; data?: ToggleLikeResult }> {
  let userId: string;
  try {
    userId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  const existing = await prisma.like.findUnique({
    where: { userId_tweetId: { userId, tweetId } },
  });

  if (existing) {
    // Unlike
    const tweet = await prisma.$transaction(async (tx) => {
      await tx.like.delete({
        where: { userId_tweetId: { userId, tweetId } },
      });
      return tx.tweet.update({
        where: { id: tweetId },
        data: { likesCount: { decrement: 1 } },
        select: { likesCount: true },
      });
    });

    revalidatePath("/", "layout");
    return { data: { liked: false, likesCount: tweet.likesCount } };
  }

  // Like
  const tweet = await prisma.$transaction(async (tx) => {
    await tx.like.create({
      data: { userId, tweetId },
    });
    const updated = await tx.tweet.update({
      where: { id: tweetId },
      data: { likesCount: { increment: 1 } },
      select: { likesCount: true, authorId: true },
    });

    // Notification (don't notify self)
    if (updated.authorId !== userId) {
      await tx.notification.create({
        data: {
          recipientId: updated.authorId,
          actorId: userId,
          type: "LIKE",
          tweetId,
        },
      });
    }

    return updated;
  });

  revalidatePath("/", "layout");
  return { data: { liked: true, likesCount: tweet.likesCount } };
}

// ─── toggleRetweet ───────────────────────────────────────────────

interface ToggleRetweetResult {
  retweeted: boolean;
  retweetsCount: number;
}

export async function toggleRetweet(
  tweetId: string
): Promise<{ error?: string; data?: ToggleRetweetResult }> {
  let userId: string;
  try {
    userId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  // Check if user already retweeted
  const existingRetweet = await prisma.tweet.findFirst({
    where: {
      authorId: userId,
      retweetOfId: tweetId,
      type: "RETWEET",
      isDeleted: false,
    },
    select: { id: true },
  });

  if (existingRetweet) {
    // Undo retweet
    const original = await prisma.$transaction(async (tx) => {
      await tx.tweet.delete({
        where: { id: existingRetweet.id },
      });
      return tx.tweet.update({
        where: { id: tweetId },
        data: { retweetsCount: { decrement: 1 } },
        select: { retweetsCount: true },
      });
    });

    revalidatePath("/", "layout");
    return { data: { retweeted: false, retweetsCount: original.retweetsCount } };
  }

  // Create retweet
  const original = await prisma.$transaction(async (tx) => {
    await tx.tweet.create({
      data: {
        authorId: userId,
        type: "RETWEET",
        retweetOfId: tweetId,
        content: null,
      },
    });
    const updated = await tx.tweet.update({
      where: { id: tweetId },
      data: { retweetsCount: { increment: 1 } },
      select: { retweetsCount: true, authorId: true },
    });

    // Notification (don't notify self)
    if (updated.authorId !== userId) {
      await tx.notification.create({
        data: {
          recipientId: updated.authorId,
          actorId: userId,
          type: "RETWEET",
          tweetId,
        },
      });
    }

    return updated;
  });

  revalidatePath("/", "layout");
  return { data: { retweeted: true, retweetsCount: original.retweetsCount } };
}

// ─── toggleBookmark ──────────────────────────────────────────────

interface ToggleBookmarkResult {
  bookmarked: boolean;
  bookmarksCount: number;
}

export async function toggleBookmark(
  tweetId: string
): Promise<{ error?: string; data?: ToggleBookmarkResult }> {
  let userId: string;
  try {
    userId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  const existing = await prisma.bookmark.findUnique({
    where: { userId_tweetId: { userId, tweetId } },
  });

  if (existing) {
    // Unbookmark
    const tweet = await prisma.$transaction(async (tx) => {
      await tx.bookmark.delete({
        where: { userId_tweetId: { userId, tweetId } },
      });
      return tx.tweet.update({
        where: { id: tweetId },
        data: { bookmarksCount: { decrement: 1 } },
        select: { bookmarksCount: true },
      });
    });

    return { data: { bookmarked: false, bookmarksCount: tweet.bookmarksCount } };
  }

  // Bookmark (no notification — bookmarks are private)
  const tweet = await prisma.$transaction(async (tx) => {
    await tx.bookmark.create({
      data: { userId, tweetId },
    });
    return tx.tweet.update({
      where: { id: tweetId },
      data: { bookmarksCount: { increment: 1 } },
      select: { bookmarksCount: true },
    });
  });

  return { data: { bookmarked: true, bookmarksCount: tweet.bookmarksCount } };
}

// ─── getBookmarks ───────────────────────────────────────────────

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

const bookmarkTweetSelect = {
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

export async function getBookmarks(
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  const userId = await getCurrentUserId();

  const cursorWhere: Record<string, unknown> = {};
  if (cursor) {
    const createdAt = new Date(cursor);
    cursorWhere.createdAt = { lt: createdAt };
  }

  const bookmarks = await prisma.bookmark.findMany({
    where: {
      userId,
      ...cursorWhere,
    },
    include: {
      tweet: {
        select: bookmarkTweetSelect,
      },
    },
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE + 1,
  });

  const hasMore = bookmarks.length > PAGE_SIZE;
  const page = hasMore ? bookmarks.slice(0, PAGE_SIZE) : bookmarks;

  // Filter out deleted tweets
  const tweets = page
    .map((b) => b.tweet)
    .filter((t) => !t.isDeleted);

  const allIds = new Set<string>();
  for (const tweet of tweets) {
    allIds.add(tweet.id);
    if (tweet.quoteTweet) allIds.add(tweet.quoteTweet.id);
  }

  const interactionMap = await getInteractionState([...allIds], userId);

  const enriched = tweets.map((tweet) => {
    const state = interactionMap.get(tweet.id) ?? {
      isLiked: false,
      isRetweeted: false,
      isBookmarked: false,
    };
    return { ...tweet, ...state } as unknown as TweetWithAuthor;
  });

  const lastBookmark = page[page.length - 1];
  const nextCursor = hasMore && lastBookmark
    ? lastBookmark.createdAt.toISOString()
    : null;

  return {
    data: enriched,
    nextCursor,
    hasMore,
  };
}
