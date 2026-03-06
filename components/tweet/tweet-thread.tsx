"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { TweetDetail } from "./tweet-detail";
import { TweetCard } from "./tweet-card";
import { ComposeTweet } from "./compose-tweet";
import { useRealtimeTweetCounts } from "@/hooks/use-realtime";
import { formatRelativeTime } from "@/lib/utils";
import type { TweetWithAuthor } from "@/types";

interface ComposeUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface TweetThreadProps {
  ancestors: TweetWithAuthor[];
  tweet: TweetWithAuthor;
  initialReplies: TweetWithAuthor[];
  currentUser: ComposeUser | null;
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
        <Link key={key} href={`/${username}`} onClick={(e) => e.stopPropagation()} className="text-accent hover:underline">
          {full}
        </Link>
      );
    } else if (match[2]) {
      const tag = full.slice(1);
      parts.push(
        <Link key={key} href={`/search?q=%23${tag}`} onClick={(e) => e.stopPropagation()} className="text-accent hover:underline">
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
        // keep full
      }
      parts.push(
        <a key={key} href={full} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-accent hover:underline">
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

function AncestorTweet({ tweet }: { tweet: TweetWithAuthor }) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/${tweet.author.username}/status/${tweet.id}`);
  };

  return (
    <div
      onClick={handleClick}
      className="px-4 pt-3 pb-0 hover:bg-bg-hover transition-colors cursor-pointer"
    >
      <div className="flex gap-3">
        {/* Avatar column with connecting line */}
        <div className="flex flex-col items-center shrink-0">
          <Link href={`/${tweet.author.username}`} onClick={(e) => e.stopPropagation()}>
            <Avatar src={tweet.author.avatarUrl} alt={tweet.author.displayName} size="md" />
          </Link>
          {/* Vertical connecting line */}
          <div className="w-[2px] flex-1 min-h-[12px] mt-1 bg-border-default" />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 pb-3">
          {/* Header row */}
          <div className="flex items-center gap-1 min-w-0 text-[15px] leading-5">
            <span className="font-bold text-text-primary truncate hover:underline">
              {tweet.author.displayName}
            </span>
            {tweet.author.isVerified && (
              <BadgeCheck className="h-[18px] w-[18px] text-accent shrink-0 fill-accent stroke-bg-primary" />
            )}
            <span className="text-text-secondary truncate">
              @{tweet.author.username}
            </span>
            <span className="text-text-secondary shrink-0">·</span>
            <time className="text-text-secondary shrink-0" dateTime={new Date(tweet.createdAt).toISOString()}>
              {formatRelativeTime(new Date(tweet.createdAt))}
            </time>
          </div>

          {/* Tweet text */}
          {tweet.content && (
            <div className="text-[15px] leading-5 text-text-primary whitespace-pre-wrap break-words mt-0.5">
              {parseTweetContent(tweet.content)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TweetThread({
  ancestors,
  tweet,
  initialReplies,
  currentUser,
}: TweetThreadProps) {
  const [replies, setReplies] = useState<TweetWithAuthor[]>(initialReplies);

  // Real-time engagement count updates for the main tweet
  const { counts: realtimeCounts } = useRealtimeTweetCounts(tweet.id);

  const liveTweet = useMemo<TweetWithAuthor>(() => {
    if (!realtimeCounts) return tweet;
    return {
      ...tweet,
      likesCount: realtimeCounts.likesCount ?? tweet.likesCount,
      retweetsCount: realtimeCounts.retweetsCount ?? tweet.retweetsCount,
      repliesCount: realtimeCounts.repliesCount ?? tweet.repliesCount,
      bookmarksCount: realtimeCounts.bookmarksCount ?? tweet.bookmarksCount,
      quotesCount: realtimeCounts.quotesCount ?? tweet.quotesCount,
    };
  }, [tweet, realtimeCounts]);

  const handleReplyPosted = useCallback((newReply: TweetWithAuthor) => {
    setReplies((prev) => [newReply, ...prev]);
  }, []);

  return (
    <div>
      {/* Ancestor chain */}
      {ancestors.map((ancestor) => (
        <AncestorTweet key={ancestor.id} tweet={ancestor} />
      ))}

      {/* Main tweet — expanded detail view */}
      <TweetDetail tweet={liveTweet} />

      {/* Reply compose */}
      {currentUser && (
        <div className="border-b border-border-default">
          <ComposeTweet
            currentUser={currentUser}
            replyTo={{ id: tweet.id, authorUsername: tweet.author.username }}
            onTweetPosted={handleReplyPosted}
            variant="inline"
          />
        </div>
      )}

      {/* Replies */}
      {replies.map((reply) => (
        <TweetCard key={reply.id} tweet={reply} currentUserId={currentUser?.id} />
      ))}
    </div>
  );
}
