"use server";

import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { NotificationWithActor, CursorPaginationResponse } from "@/types";

const PAGE_SIZE = 20;

async function getCurrentUserId(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user.id;
}

export async function getNotifications(
  cursor?: string,
  filter?: "all" | "mentions"
): Promise<CursorPaginationResponse<NotificationWithActor>> {
  const userId = await getCurrentUserId();

  const mentionTypes = ["MENTION", "REPLY"] as const;

  let cursorDate: Date | undefined;
  let cursorId: string | undefined;
  if (cursor) {
    const [iso, id] = cursor.split("|");
    cursorDate = new Date(iso);
    cursorId = id;
  }

  const notifications = await prisma.notification.findMany({
    where: {
      recipientId: userId,
      ...(filter === "mentions" && {
        type: { in: [...mentionTypes] },
      }),
      ...(cursorDate &&
        cursorId && {
          OR: [
            { createdAt: { lt: cursorDate } },
            { createdAt: cursorDate, id: { lt: cursorId } },
          ],
        }),
    },
    include: {
      actor: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          isVerified: true,
          followersCount: true,
          followingCount: true,
        },
      },
      tweet: {
        include: {
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              bio: true,
              isVerified: true,
              followersCount: true,
              followingCount: true,
            },
          },
        },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
  });

  const hasMore = notifications.length > PAGE_SIZE;
  const data = hasMore ? notifications.slice(0, PAGE_SIZE) : notifications;

  const lastItem = data[data.length - 1];
  const nextCursor = lastItem
    ? `${lastItem.createdAt.toISOString()}|${lastItem.id}`
    : null;

  // Map to NotificationWithActor shape
  const mapped: NotificationWithActor[] = data.map((n) => ({
    id: n.id,
    recipientId: n.recipientId,
    actorId: n.actorId,
    type: n.type,
    tweetId: n.tweetId,
    read: n.read,
    createdAt: n.createdAt,
    actor: n.actor,
    tweet: n.tweet
      ? {
          id: n.tweet.id,
          authorId: n.tweet.authorId,
          content: n.tweet.content,
          type: n.tweet.type,
          parentTweetId: n.tweet.parentTweetId,
          retweetOfId: n.tweet.retweetOfId,
          quoteTweetId: n.tweet.quoteTweetId,
          mediaUrls: n.tweet.mediaUrls,
          likesCount: n.tweet.likesCount,
          retweetsCount: n.tweet.retweetsCount,
          repliesCount: n.tweet.repliesCount,
          quotesCount: n.tweet.quotesCount,
          bookmarksCount: n.tweet.bookmarksCount,
          isDeleted: n.tweet.isDeleted,
          createdAt: n.tweet.createdAt,
          author: n.tweet.author,
          isLiked: false,
          isRetweeted: false,
          isBookmarked: false,
        }
      : undefined,
  }));

  return { data: mapped, nextCursor: hasMore ? nextCursor : null, hasMore };
}

export async function markAsRead(notificationIds: string[]): Promise<void> {
  const userId = await getCurrentUserId();
  await prisma.notification.updateMany({
    where: {
      id: { in: notificationIds },
      recipientId: userId,
    },
    data: { read: true },
  });
  revalidatePath("/", "layout");
}

export async function markAllAsRead(): Promise<void> {
  const userId = await getCurrentUserId();
  await prisma.notification.updateMany({
    where: {
      recipientId: userId,
      read: false,
    },
    data: { read: true },
  });
  revalidatePath("/", "layout");
}

export async function getUnreadCount(): Promise<{ count: number }> {
  const userId = await getCurrentUserId();
  const count = await prisma.notification.count({
    where: {
      recipientId: userId,
      read: false,
    },
  });
  return { count };
}
