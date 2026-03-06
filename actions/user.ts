"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { updateProfileSchema } from "@/lib/validators";
import { getInteractionState } from "@/actions/tweet";
import type { UserProfile, TweetWithAuthor, CursorPaginationResponse } from "@/types";

const PAGE_SIZE = 20;

const RESERVED_USERNAMES = [
  "home", "explore", "notifications", "messages", "bookmarks",
  "settings", "search", "login", "register", "admin", "api",
  "tweet", "profile", "about", "help", "terms", "privacy",
  "complete-profile", "auth",
];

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

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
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

// ─── getProfile ────────────────────────────────────────────────

export interface ProfileResponse extends UserProfile {
  isFollowing: boolean;
  isFollowedBy: boolean;
  isOwnProfile: boolean;
}

export async function getProfile(username: string): Promise<ProfileResponse | null> {
  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) return null;

  let currentUserId: string | null = null;
  try {
    currentUserId = await getCurrentUserId();
  } catch {
    // Not authenticated
  }

  let isFollowing = false;
  let isFollowedBy = false;
  const isOwnProfile = currentUserId === user.id;

  if (currentUserId && !isOwnProfile) {
    const [followingRow, followedByRow] = await Promise.all([
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: currentUserId, followingId: user.id } },
      }),
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: user.id, followingId: currentUserId } },
      }),
    ]);
    isFollowing = !!followingRow;
    isFollowedBy = !!followedByRow;
  }

  return {
    ...user,
    isFollowing,
    isFollowedBy,
    isOwnProfile,
  };
}

// ─── updateProfile ────────────────────────────────────────────

interface UpdateProfileResult {
  error?: string;
  data?: UserProfile;
}

export async function updateProfile(formData: FormData): Promise<UpdateProfileResult> {
  let userId: string;
  try {
    userId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  const raw = {
    displayName: formData.get("displayName") as string,
    bio: (formData.get("bio") as string) || undefined,
    location: (formData.get("location") as string) || undefined,
    website: (formData.get("website") as string) || undefined,
    birthDate: (formData.get("birthDate") as string) || undefined,
  };

  const parsed = updateProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const updateData: Record<string, unknown> = {
    displayName: parsed.data.displayName,
    bio: parsed.data.bio ?? null,
    location: parsed.data.location ?? null,
    website: parsed.data.website || null,
    birthDate: parsed.data.birthDate ? new Date(parsed.data.birthDate) : undefined,
  };

  // Handle avatar upload
  const avatarFile = formData.get("avatar") as File | null;
  if (avatarFile && avatarFile.size > 0) {
    const supabase = createServiceClient();
    const ext = avatarFile.name.split(".").pop();
    const filePath = `${userId}/avatar-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, avatarFile, { upsert: true });
    if (uploadError) {
      return { error: "Failed to upload avatar" };
    }
    const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(filePath);
    updateData.avatarUrl = publicUrl;
  }

  // Handle header upload
  const headerFile = formData.get("header") as File | null;
  if (headerFile && headerFile.size > 0) {
    const supabase = createServiceClient();
    const ext = headerFile.name.split(".").pop();
    const filePath = `${userId}/header-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("headers")
      .upload(filePath, headerFile, { upsert: true });
    if (uploadError) {
      return { error: "Failed to upload header" };
    }
    const { data: { publicUrl } } = supabase.storage.from("headers").getPublicUrl(filePath);
    updateData.headerUrl = publicUrl;
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "User not found" };

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  revalidatePath(`/${updated.username}`);

  return { data: updated };
}

// ─── getUserTweets ────────────────────────────────────────────

type ProfileTab = "tweets" | "replies" | "likes" | "media";

export async function getUserTweets(
  userId: string,
  tab: ProfileTab,
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  let currentUserId: string | null = null;
  try {
    currentUserId = await getCurrentUserId();
  } catch {
    // Not authenticated
  }

  const cursorWhere = buildCursorWhere(cursor);

  if (tab === "likes") {
    return getUserLikedTweets(userId, currentUserId, cursor);
  }

  const typeFilter =
    tab === "tweets"
      ? { in: ["TWEET" as const, "RETWEET" as const, "QUOTE" as const] }
      : tab === "replies"
        ? "REPLY" as const
        : undefined; // media

  const where: Record<string, unknown> = {
    authorId: userId,
    isDeleted: false,
    ...cursorWhere,
  };

  if (typeFilter) {
    where.type = typeFilter;
  }

  if (tab === "media") {
    where.mediaUrls = { isEmpty: false };
  }

  const tweets = await prisma.tweet.findMany({
    where,
    select: tweetSelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = tweets.length > PAGE_SIZE;
  const page = hasMore ? tweets.slice(0, PAGE_SIZE) : tweets;

  const allIds = new Set<string>();
  for (const tweet of page) {
    allIds.add(tweet.id);
    if (tweet.retweetOf) allIds.add(tweet.retweetOf.id);
    if (tweet.quoteTweet) allIds.add(tweet.quoteTweet.id);
  }

  if (currentUserId) {
    const interactionMap = await getInteractionState([...allIds], currentUserId);
    const enriched = page.map((tweet) => {
      const state = interactionMap.get(tweet.id) ?? {
        isLiked: false, isRetweeted: false, isBookmarked: false,
      };
      return { ...tweet, ...state } as unknown as TweetWithAuthor;
    });
    return {
      data: enriched,
      nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
      hasMore,
    };
  }

  const defaultState = { isLiked: false, isRetweeted: false, isBookmarked: false };
  const withDefaults = page.map((t) => ({ ...t, ...defaultState })) as unknown as TweetWithAuthor[];
  return {
    data: withDefaults,
    nextCursor: hasMore ? makeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}

async function getUserLikedTweets(
  userId: string,
  currentUserId: string | null,
  cursor?: string
): Promise<CursorPaginationResponse<TweetWithAuthor>> {
  // For likes, cursor is based on like.createdAt
  let likeCursorWhere: Record<string, unknown> | undefined;
  if (cursor) {
    const [createdAtStr, id] = cursor.split("|");
    const createdAt = new Date(createdAtStr);
    likeCursorWhere = {
      OR: [
        { createdAt: { lt: createdAt } },
        { createdAt, tweetId: { lt: id } },
      ],
    };
  }

  const likes = await prisma.like.findMany({
    where: {
      userId,
      tweet: { isDeleted: false },
      ...likeCursorWhere,
    },
    select: {
      createdAt: true,
      tweetId: true,
      tweet: { select: tweetSelect },
    },
    orderBy: [{ createdAt: "desc" }, { tweetId: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = likes.length > PAGE_SIZE;
  const page = hasMore ? likes.slice(0, PAGE_SIZE) : likes;
  const tweets = page.map((l) => l.tweet);

  const allIds = new Set<string>();
  for (const tweet of tweets) {
    allIds.add(tweet.id);
    if (tweet.retweetOf) allIds.add(tweet.retweetOf.id);
    if (tweet.quoteTweet) allIds.add(tweet.quoteTweet.id);
  }

  if (currentUserId) {
    const interactionMap = await getInteractionState([...allIds], currentUserId);
    const enriched = tweets.map((tweet) => {
      const state = interactionMap.get(tweet.id) ?? {
        isLiked: false, isRetweeted: false, isBookmarked: false,
      };
      return { ...tweet, ...state } as unknown as TweetWithAuthor;
    });
    const lastLike = page[page.length - 1];
    return {
      data: enriched,
      nextCursor: hasMore ? `${lastLike.createdAt.toISOString()}|${lastLike.tweetId}` : null,
      hasMore,
    };
  }

  const defaultState = { isLiked: false, isRetweeted: false, isBookmarked: false };
  const withDefaults = tweets.map((t) => ({ ...t, ...defaultState })) as unknown as TweetWithAuthor[];
  const lastLike = page[page.length - 1];
  return {
    data: withDefaults,
    nextCursor: hasMore ? `${lastLike.createdAt.toISOString()}|${lastLike.tweetId}` : null,
    hasMore,
  };
}

// ─── checkUsername ─────────────────────────────────────────────

export async function checkUsername(
  username: string
): Promise<{ available: boolean }> {
  const normalized = username.toLowerCase();

  if (RESERVED_USERNAMES.includes(normalized)) {
    return { available: false };
  }

  const existing = await prisma.user.findUnique({
    where: { username: normalized },
    select: { id: true },
  });

  return { available: !existing };
}
