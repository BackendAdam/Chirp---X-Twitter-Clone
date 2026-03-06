"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Repeat2, BadgeCheck, MoreHorizontal, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { TweetActions } from "./tweet-actions";
import { TweetMedia } from "./tweet-media";
import { QuotedTweet } from "./quoted-tweet";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/providers/toast-provider";
import { deleteTweet } from "@/actions/tweet";
import { formatRelativeTime } from "@/lib/utils";
import type { TweetWithAuthor } from "@/types";

interface TweetCardProps {
  tweet: TweetWithAuthor;
  retweetedBy?: string;
  quotedTweet?: TweetWithAuthor | null;
  onQuote?: (tweet: TweetWithAuthor) => void;
  currentUserId?: string;
  onDeleted?: (tweetId: string) => void;
}

function parseTweetContent(content: string): React.ReactNode[] {
  // Match @mentions, #hashtags, and URLs
  const regex = /(@\w+)|(#\w+)|(https?:\/\/[^\s]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    // Text before the match
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }

    const [full] = match;
    const key = `${match.index}-${full}`;

    if (match[1]) {
      // @mention
      const username = full.slice(1);
      parts.push(
        <Link
          key={key}
          href={`/${username}`}
          onClick={(e) => e.stopPropagation()}
          className="text-accent hover:underline"
        >
          {full}
        </Link>
      );
    } else if (match[2]) {
      // #hashtag
      const tag = full.slice(1);
      parts.push(
        <Link
          key={key}
          href={`/search?q=%23${tag}`}
          onClick={(e) => e.stopPropagation()}
          className="text-accent hover:underline"
        >
          {full}
        </Link>
      );
    } else if (match[3]) {
      // URL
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
          onClick={(e) => e.stopPropagation()}
          className="text-accent hover:underline"
        >
          {display}
        </a>
      );
    }

    lastIndex = match.index + full.length;
  }

  // Remaining text
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }

  return parts;
}

function DeletedTweetPlaceholder() {
  return (
    <div className="mt-3 rounded-2xl border border-border-default px-3 py-3">
      <p className="text-[15px] text-text-secondary">This post was deleted</p>
    </div>
  );
}

export function TweetCard({
  tweet,
  retweetedBy,
  quotedTweet,
  onQuote,
  currentUserId,
  onDeleted,
}: TweetCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, startDeleteTransition] = useTransition();

  const handleCardClick = () => {
    router.push(`/${tweet.author.username}/status/${tweet.id}`);
  };

  const handleReply = () => {
    router.push(`/${tweet.author.username}/status/${tweet.id}`);
  };

  const handleQuote = () => {
    onQuote?.(tweet);
  };

  const handleDelete = () => {
    startDeleteTransition(async () => {
      const result = await deleteTweet(tweet.id);
      if (result.error) {
        toast(result.error, "error");
      } else {
        toast("Your post was deleted", "success");
        onDeleted?.(tweet.id);
      }
      setShowDeleteConfirm(false);
    });
  };

  // Build more menu items
  const moreItems = [];

  // Check if this is the current user's tweet by checking author
  // We use authorId matching - the tweet has authorId field
  const isOwnTweet = currentUserId ? tweet.authorId === currentUserId : false;

  if (isOwnTweet) {
    moreItems.push({
      label: "Delete",
      icon: <Trash2 className="h-5 w-5" />,
      danger: true,
      onClick: () => setShowDeleteConfirm(true),
    });
  }

  // Check if quoted tweet was deleted
  const isQuotedTweetDeleted = quotedTweet?.isDeleted;

  return (
    <>
      <article
        onClick={handleCardClick}
        className="px-4 py-3 border-b border-border-default hover:bg-bg-hover transition-colors cursor-pointer"
      >
        {/* Retweet label */}
        {retweetedBy && (
          <div className="flex items-center gap-3 mb-1 pl-[52px]">
            <Repeat2 className="h-[14px] w-[14px] text-text-secondary -ml-[26px]" />
            <span className="text-[13px] font-bold text-text-secondary">
              {retweetedBy} retweeted
            </span>
          </div>
        )}

        <div className="flex gap-3">
          {/* Avatar */}
          <Link
            href={`/${tweet.author.username}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0"
          >
            <Avatar
              src={tweet.author.avatarUrl}
              alt={tweet.author.displayName}
              size="md"
            />
          </Link>

          {/* Content column */}
          <div className="min-w-0 flex-1">
            {/* Top row: name, username, timestamp, more menu */}
            <div className="flex items-center gap-1 min-w-0 text-[15px] leading-5">
              <Link
                href={`/${tweet.author.username}`}
                onClick={(e) => e.stopPropagation()}
                className="font-bold text-text-primary truncate hover:underline"
              >
                {tweet.author.displayName}
              </Link>
              {tweet.author.isVerified && (
                <BadgeCheck className="h-[18px] w-[18px] text-accent shrink-0 fill-accent stroke-bg-primary" />
              )}
              <span className="text-text-secondary truncate">
                @{tweet.author.username}
              </span>
              <span className="text-text-secondary shrink-0">·</span>
              <time
                className="text-text-secondary shrink-0 hover:underline"
                dateTime={new Date(tweet.createdAt).toISOString()}
              >
                {formatRelativeTime(new Date(tweet.createdAt))}
              </time>

              {/* More menu (three dots) */}
              <div className="ml-auto shrink-0" onClick={(e) => e.stopPropagation()}>
                <DropdownMenu
                  trigger={
                    <div className="flex h-[38px] w-[38px] items-center justify-center rounded-full hover:bg-accent/10 transition-colors -mr-2">
                      <MoreHorizontal className="h-[18px] w-[18px] text-text-secondary" />
                    </div>
                  }
                  items={moreItems}
                  align="end"
                  ariaLabel="More options"
                />
              </div>
            </div>

            {/* Tweet text */}
            {tweet.content && (
              <div className="text-[15px] leading-5 text-text-primary whitespace-pre-wrap break-words mt-0.5">
                {parseTweetContent(tweet.content)}
              </div>
            )}

            {/* Media */}
            {tweet.mediaUrls.length > 0 && (
              <TweetMedia mediaUrls={tweet.mediaUrls} />
            )}

            {/* Quoted tweet */}
            {quotedTweet && !isQuotedTweetDeleted && <QuotedTweet tweet={quotedTweet} />}
            {quotedTweet && isQuotedTweetDeleted && <DeletedTweetPlaceholder />}
            {tweet.quoteTweetId && !quotedTweet && <DeletedTweetPlaceholder />}

            {/* Actions */}
            <TweetActions
              tweetId={tweet.id}
              repliesCount={tweet.repliesCount}
              retweetsCount={tweet.retweetsCount}
              likesCount={tweet.likesCount}
              isLiked={tweet.isLiked}
              isRetweeted={tweet.isRetweeted}
              isBookmarked={tweet.isBookmarked}
              onReply={handleReply}
              onQuote={onQuote ? handleQuote : undefined}
            />
          </div>
        </div>
      </article>

      {/* Delete confirmation dialog */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay animate-[fadeIn_200ms_ease-out]"
          onClick={() => setShowDeleteConfirm(false)}
          onKeyDown={(e) => { if (e.key === "Escape") setShowDeleteConfirm(false); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="bg-bg-primary rounded-2xl p-8 max-w-[320px] w-full mx-4 animate-[modalIn_200ms_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-dialog-title" className="text-xl font-bold text-text-primary mb-2">Delete post?</h2>
            <p className="text-[15px] text-text-secondary mb-6">
              This can&apos;t be undone and it will be removed from your profile, the timeline of any accounts that follow you, and from search results.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="w-full py-3 rounded-full bg-danger text-white font-bold text-[15px] hover:bg-danger/90 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full py-3 rounded-full border border-border-default text-text-primary font-bold text-[15px] hover:bg-bg-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
