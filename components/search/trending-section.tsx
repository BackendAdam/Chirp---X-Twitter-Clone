"use client";

import Link from "next/link";
import type { TrendingHashtag } from "@/actions/trending";

interface TrendingSectionProps {
  hashtags: TrendingHashtag[];
  showHeader?: boolean;
  showMore?: boolean;
}

function formatCount(count: number): string {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toString();
}

export function TrendingSection({ hashtags, showHeader = true, showMore = false }: TrendingSectionProps) {
  if (hashtags.length === 0) return null;

  return (
    <div>
      {showHeader && (
        <h2 className="text-xl font-bold px-4 py-3 text-text-primary">Trends for you</h2>
      )}
      {hashtags.map((hashtag, index) => (
        <Link
          key={hashtag.id}
          href={`/search?q=${encodeURIComponent("#" + hashtag.name)}`}
          className="block px-4 py-3 hover:bg-bg-hover transition-colors duration-200"
        >
          <p className="text-[13px] text-text-secondary">
            {index + 1} &middot; Trending
          </p>
          <p className="text-[15px] font-bold text-text-primary">
            #{hashtag.name}
          </p>
          <p className="text-[13px] text-text-secondary">
            {formatCount(hashtag.tweetCount)} posts
          </p>
        </Link>
      ))}
      {showMore && (
        <Link
          href="/explore"
          className="block px-4 py-3 hover:bg-bg-hover transition-colors duration-200"
        >
          <span className="text-[15px] text-accent">Show more</span>
        </Link>
      )}
    </div>
  );
}
