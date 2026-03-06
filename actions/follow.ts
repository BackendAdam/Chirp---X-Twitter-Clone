"use server";

import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import type { UserCard, CursorPaginationResponse } from "@/types";

const PAGE_SIZE = 20;

const userCardSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  isVerified: true,
  followersCount: true,
  followingCount: true,
} as const;

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
}

// ─── toggleFollow ─────────────────────────────────────────────

export async function toggleFollow(
  userId: string
): Promise<{ error?: string; following?: boolean }> {
  let currentUserId: string;
  try {
    currentUserId = await getCurrentUserId();
  } catch {
    return { error: "Not authenticated" };
  }

  if (currentUserId === userId) {
    return { error: "Cannot follow yourself" };
  }

  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: currentUserId,
        followingId: userId,
      },
    },
  });

  if (existing) {
    // Unfollow
    await prisma.$transaction([
      prisma.follow.delete({
        where: {
          followerId_followingId: {
            followerId: currentUserId,
            followingId: userId,
          },
        },
      }),
      prisma.user.update({
        where: { id: currentUserId },
        data: { followingCount: { decrement: 1 } },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { followersCount: { decrement: 1 } },
      }),
    ]);
    return { following: false };
  }

  // Follow
  await prisma.$transaction([
    prisma.follow.create({
      data: {
        followerId: currentUserId,
        followingId: userId,
      },
    }),
    prisma.user.update({
      where: { id: currentUserId },
      data: { followingCount: { increment: 1 } },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { followersCount: { increment: 1 } },
    }),
    prisma.notification.create({
      data: {
        recipientId: userId,
        actorId: currentUserId,
        type: "FOLLOW",
      },
    }),
  ]);

  return { following: true };
}

// ─── getFollowers ─────────────────────────────────────────────

export type FollowUserCard = UserCard & { isFollowing: boolean };

export async function getFollowers(
  userId: string,
  cursor?: string
): Promise<CursorPaginationResponse<FollowUserCard>> {
  let currentUserId: string | null = null;
  try {
    currentUserId = await getCurrentUserId();
  } catch {
    // Not authenticated
  }

  let cursorWhere: Record<string, unknown> | undefined;
  if (cursor) {
    const [createdAtStr, id] = cursor.split("|");
    const createdAt = new Date(createdAtStr);
    cursorWhere = {
      OR: [
        { createdAt: { lt: createdAt } },
        { createdAt, followerId: { lt: id } },
      ],
    };
  }

  const follows = await prisma.follow.findMany({
    where: {
      followingId: userId,
      ...cursorWhere,
    },
    select: {
      createdAt: true,
      followerId: true,
      follower: { select: userCardSelect },
    },
    orderBy: [{ createdAt: "desc" }, { followerId: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = follows.length > PAGE_SIZE;
  const page = hasMore ? follows.slice(0, PAGE_SIZE) : follows;

  // Check which followers the current user follows
  let followingSet = new Set<string>();
  if (currentUserId) {
    const followerIds = page.map((f) => f.followerId);
    const currentFollowing = await prisma.follow.findMany({
      where: {
        followerId: currentUserId,
        followingId: { in: followerIds },
      },
      select: { followingId: true },
    });
    followingSet = new Set(currentFollowing.map((f) => f.followingId));
  }

  const data: FollowUserCard[] = page.map((f) => ({
    ...f.follower,
    isFollowing: followingSet.has(f.followerId),
  }));

  const last = page[page.length - 1];
  return {
    data,
    nextCursor: hasMore ? `${last.createdAt.toISOString()}|${last.followerId}` : null,
    hasMore,
  };
}

// ─── getFollowing ─────────────────────────────────────────────

export async function getFollowing(
  userId: string,
  cursor?: string
): Promise<CursorPaginationResponse<FollowUserCard>> {
  let currentUserId: string | null = null;
  try {
    currentUserId = await getCurrentUserId();
  } catch {
    // Not authenticated
  }

  let cursorWhere: Record<string, unknown> | undefined;
  if (cursor) {
    const [createdAtStr, id] = cursor.split("|");
    const createdAt = new Date(createdAtStr);
    cursorWhere = {
      OR: [
        { createdAt: { lt: createdAt } },
        { createdAt, followingId: { lt: id } },
      ],
    };
  }

  const follows = await prisma.follow.findMany({
    where: {
      followerId: userId,
      ...cursorWhere,
    },
    select: {
      createdAt: true,
      followingId: true,
      following: { select: userCardSelect },
    },
    orderBy: [{ createdAt: "desc" }, { followingId: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = follows.length > PAGE_SIZE;
  const page = hasMore ? follows.slice(0, PAGE_SIZE) : follows;

  // Check which of these users the current user follows
  let followingSet = new Set<string>();
  if (currentUserId) {
    const followingIds = page.map((f) => f.followingId);
    const currentFollowing = await prisma.follow.findMany({
      where: {
        followerId: currentUserId,
        followingId: { in: followingIds },
      },
      select: { followingId: true },
    });
    followingSet = new Set(currentFollowing.map((f) => f.followingId));
  }

  const data: FollowUserCard[] = page.map((f) => ({
    ...f.following,
    isFollowing: followingSet.has(f.followingId),
  }));

  const last = page[page.length - 1];
  return {
    data,
    nextCursor: hasMore ? `${last.createdAt.toISOString()}|${last.followingId}` : null,
    hasMore,
  };
}

// ─── getSuggestedUsers ────────────────────────────────────────

export async function getSuggestedUsers(): Promise<FollowUserCard[]> {
  let currentUserId: string;
  try {
    currentUserId = await getCurrentUserId();
  } catch {
    return [];
  }

  // Get IDs the current user already follows
  const following = await prisma.follow.findMany({
    where: { followerId: currentUserId },
    select: { followingId: true },
  });
  const followingIds = following.map((f) => f.followingId);

  const users = await prisma.user.findMany({
    where: {
      id: { notIn: [currentUserId, ...followingIds] },
    },
    select: userCardSelect,
    orderBy: { followersCount: "desc" },
    take: 3,
  });

  return users.map((u) => ({ ...u, isFollowing: false }));
}
