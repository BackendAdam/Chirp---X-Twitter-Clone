"use server";

import { prisma } from "@/lib/prisma";

export interface TrendingHashtag {
  id: string;
  name: string;
  tweetCount: number;
}

// In-memory cache for trending data
let trendingCache: { data: TrendingHashtag[]; expiresAt: number } | null = null;
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes

export async function getTrending(): Promise<TrendingHashtag[]> {
  // Return cached data if fresh
  if (trendingCache && Date.now() < trendingCache.expiresAt) {
    return trendingCache.data;
  }

  // Query top 10 hashtags by tweet count in last 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const trending = await prisma.$queryRaw<TrendingHashtag[]>`
    SELECT h.id, h.name, COUNT(th."tweetId")::int AS "tweetCount"
    FROM hashtags h
    INNER JOIN tweet_hashtags th ON th."hashtagId" = h.id
    INNER JOIN tweets t ON t.id = th."tweetId"
    WHERE t."createdAt" >= ${oneDayAgo}
      AND t."isDeleted" = false
    GROUP BY h.id, h.name
    ORDER BY "tweetCount" DESC
    LIMIT 10
  `;

  // If no recent trending, fall back to all-time top hashtags
  if (trending.length === 0) {
    const allTime = await prisma.hashtag.findMany({
      where: { tweetCount: { gt: 0 } },
      orderBy: { tweetCount: "desc" },
      take: 10,
      select: { id: true, name: true, tweetCount: true },
    });

    trendingCache = { data: allTime, expiresAt: Date.now() + CACHE_DURATION_MS };
    return allTime;
  }

  trendingCache = { data: trending, expiresAt: Date.now() + CACHE_DURATION_MS };
  return trending;
}
