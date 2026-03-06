"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { TweetMedia } from "./tweet-media";
import { QuotedTweet } from "./quoted-tweet";
import { TweetActions } from "./tweet-actions";
import { formatCount } from "@/lib/utils";
import type { TweetWithAuthor } from "@/types";

interface TweetDetailProps {
  tweet: TweetWithAuthor;
  quotedTweet?: TweetWithAuthor | null;
  onReply?: () => void;
}

function parseTweetContent(content: string): React.ReactNode[] {
  const regex = /(@\w+)|(#\w+)|(https?:\/\/[^\s]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }

    const [full] = match;
    const key = `${match.index}-${full}`;

    if (match[1]) {
      const username = full.slice(1);
      parts.push(
        <Link key={key} href={`/${username}`} className="text-accent hover:underline">
          {full}
        </Link>
      );
    } else if (match[2]) {
      const tag = full.slice(1);
      parts.push(
        <Link key={key} href={`/search?q=%23${tag}`} className="text-accent hover:underline">
          {full}
        </Link>
      );
    } else if (match[3]) {
      let display = full;
      try {
        const url = new URL(full);
        display = url.hostname + (url.pathname !== "/" ? url.pathname : "");
        if (display.length > 30) display = display.slice(0, 30) + "…";
      } catch {
        // keep full as display
      }
      parts.push(
        <a
          key={key}
          href={full}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          {display}
        </a>
      );
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }

  return parts;
}

function formatFullDate(date: Date): string {
  const d = new Date(date);
  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const dateStr = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${time} · ${dateStr}`;
}

export function TweetDetail({
  tweet,
  quotedTweet,
  onReply,
}: TweetDetailProps) {
  // Build engagement stats
  const stats: { count: number; label: string }[] = [];
  if (tweet.retweetsCount > 0) stats.push({ count: tweet.retweetsCount, label: "Reposts" });
  if (tweet.quotesCount > 0) stats.push({ count: tweet.quotesCount, label: "Quotes" });
  if (tweet.likesCount > 0) stats.push({ count: tweet.likesCount, label: "Likes" });
  if (tweet.bookmarksCount > 0) stats.push({ count: tweet.bookmarksCount, label: "Bookmarks" });

  return (
    <article className="px-4 pt-3 pb-0">
      {/* Author row */}
      <div className="flex items-center gap-3">
        <Link href={`/${tweet.author.username}`} className="shrink-0">
          <Avatar src={tweet.author.avatarUrl} alt={tweet.author.displayName} size="lg" />
        </Link>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1">
            <Link
              href={`/${tweet.author.username}`}
              className="font-bold text-[15px] text-text-primary truncate hover:underline"
            >
              {tweet.author.displayName}
            </Link>
            {tweet.author.isVerified && (
              <BadgeCheck className="h-[18px] w-[18px] text-accent shrink-0 fill-accent stroke-bg-primary" />
            )}
          </div>
          <Link
            href={`/${tweet.author.username}`}
            className="text-[15px] text-text-secondary truncate"
          >
            @{tweet.author.username}
          </Link>
        </div>
      </div>

      {/* Tweet content — larger text */}
      {tweet.content && (
        <div className="text-[23px] leading-[1.3125] text-text-primary whitespace-pre-wrap break-words mt-3">
          {parseTweetContent(tweet.content)}
        </div>
      )}

      {/* Media */}
      {tweet.mediaUrls.length > 0 && (
        <div className="mt-3">
          <TweetMedia mediaUrls={tweet.mediaUrls} />
        </div>
      )}

      {/* Quoted tweet */}
      {quotedTweet && (
        <div className="mt-3">
          <QuotedTweet tweet={quotedTweet} />
        </div>
      )}

      {/* Timestamp */}
      <div className="mt-4">
        <time
          className="text-[15px] text-text-secondary"
          dateTime={new Date(tweet.createdAt).toISOString()}
        >
          {formatFullDate(new Date(tweet.createdAt))}
        </time>
      </div>

      {/* Engagement stats bar */}
      {stats.length > 0 && (
        <div className="border-t border-border-default mt-3 pt-3">
          <div className="flex items-center gap-5 text-[14px]">
            {stats.map((stat) => (
              <span key={stat.label} className="flex items-center gap-1">
                <span className="font-bold text-text-primary">{formatCount(stat.count)}</span>
                <span className="text-text-secondary">{stat.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-border-default mt-3" />

      {/* Action bar — centered, no counts in detail view */}
      <div className="flex items-center justify-around py-1">
        <TweetActions
          tweetId={tweet.id}
          repliesCount={0}
          retweetsCount={0}
          likesCount={0}
          isLiked={tweet.isLiked}
          isRetweeted={tweet.isRetweeted}
          isBookmarked={tweet.isBookmarked}
          onReply={onReply}
          variant="detail"
        />
      </div>

      {/* Bottom divider */}
      <div className="border-t border-border-default" />
    </article>
  );
}
