"use client";

import Link from "next/link";
import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatRelativeTime } from "@/lib/utils";
import type { TweetWithAuthor } from "@/types";

interface QuotedTweetProps {
  tweet: TweetWithAuthor;
}

export function QuotedTweet({ tweet }: QuotedTweetProps) {
  return (
    <Link
      href={`/${tweet.author.username}/status/${tweet.id}`}
      onClick={(e) => e.stopPropagation()}
      className="mt-3 block rounded-2xl border border-border-default overflow-hidden hover:bg-bg-hover transition-colors"
    >
      <div className="px-3 py-3">
        {/* Header */}
        <div className="flex items-center gap-1 min-w-0">
          <Avatar
            src={tweet.author.avatarUrl}
            alt={tweet.author.displayName}
            size="xs"
          />
          <span className="text-[13px] font-bold text-text-primary truncate ml-1">
            {tweet.author.displayName}
          </span>
          {tweet.author.isVerified && (
            <BadgeCheck className="h-[14px] w-[14px] text-accent shrink-0 fill-accent stroke-bg-primary" />
          )}
          <span className="text-[13px] text-text-secondary truncate">
            @{tweet.author.username}
          </span>
          <span className="text-[13px] text-text-secondary shrink-0">·</span>
          <span className="text-[13px] text-text-secondary shrink-0">
            {formatRelativeTime(new Date(tweet.createdAt))}
          </span>
        </div>

        {/* Content */}
        {tweet.content && (
          <p className="text-[15px] text-text-primary mt-1 line-clamp-3">
            {tweet.content}
          </p>
        )}
      </div>

      {/* Thumbnail */}
      {tweet.mediaUrls.length > 0 && (
        <div className="relative h-[150px] border-t border-border-default">
          <Image
            src={tweet.mediaUrls[0]}
            alt="Media thumbnail"
            fill
            className="object-cover"
          />
        </div>
      )}
    </Link>
  );
}
