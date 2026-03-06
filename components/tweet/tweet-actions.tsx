"use client";

import { useCallback } from "react";
import { MessageCircle, Repeat2, Heart, Bookmark, Quote } from "lucide-react";
import { cn, formatCount } from "@/lib/utils";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/providers/toast-provider";
import { useOptimisticAction } from "@/hooks/use-optimistic-action";
import { toggleLike, toggleRetweet, toggleBookmark } from "@/actions/engagement";

interface TweetActionsProps {
  tweetId: string;
  repliesCount: number;
  retweetsCount: number;
  likesCount: number;
  isLiked: boolean;
  isRetweeted: boolean;
  isBookmarked: boolean;
  onReply?: () => void;
  onQuote?: () => void;
  variant?: "feed" | "detail";
}

interface LikeState {
  isLiked: boolean;
  likesCount: number;
}

interface RetweetState {
  isRetweeted: boolean;
  retweetsCount: number;
}

interface BookmarkState {
  isBookmarked: boolean;
}

export function TweetActions({
  tweetId,
  repliesCount,
  retweetsCount,
  likesCount,
  isLiked,
  isRetweeted,
  isBookmarked,
  onReply,
  onQuote,
  variant = "feed",
}: TweetActionsProps) {
  const { toast } = useToast();

  const handleError = useCallback(
    (msg: string) => toast(msg, "error"),
    [toast]
  );

  // Like
  const like = useOptimisticAction<LikeState, { liked: boolean; likesCount: number }>({
    initialState: { isLiked, likesCount },
    action: () => toggleLike(tweetId),
    optimisticUpdate: (prev) => ({
      isLiked: !prev.isLiked,
      likesCount: prev.isLiked ? prev.likesCount - 1 : prev.likesCount + 1,
    }),
    onSuccess: (result) => ({
      isLiked: result.liked,
      likesCount: result.likesCount,
    }),
    onError: handleError,
  });

  // Retweet
  const retweet = useOptimisticAction<RetweetState, { retweeted: boolean; retweetsCount: number }>({
    initialState: { isRetweeted, retweetsCount },
    action: () => toggleRetweet(tweetId),
    optimisticUpdate: (prev) => ({
      isRetweeted: !prev.isRetweeted,
      retweetsCount: prev.isRetweeted ? prev.retweetsCount - 1 : prev.retweetsCount + 1,
    }),
    onSuccess: (result) => ({
      isRetweeted: result.retweeted,
      retweetsCount: result.retweetsCount,
    }),
    onError: handleError,
  });

  // Bookmark
  const bookmark = useOptimisticAction<BookmarkState, { bookmarked: boolean; bookmarksCount: number }>({
    initialState: { isBookmarked },
    action: () => toggleBookmark(tweetId),
    optimisticUpdate: (prev) => ({ isBookmarked: !prev.isBookmarked }),
    onSuccess: (result) => ({ isBookmarked: result.bookmarked }),
    onError: handleError,
  });

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    like.execute();
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    bookmark.execute();
  };

  const handleReplyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onReply?.();
  };

  const retweetDropdownItems = [
    {
      label: retweet.state.isRetweeted ? "Undo Repost" : "Repost",
      icon: <Repeat2 className="h-5 w-5" />,
      onClick: () => retweet.execute(),
    },
    ...(onQuote
      ? [
          {
            label: "Quote",
            icon: <Quote className="h-5 w-5" />,
            onClick: () => onQuote(),
          },
        ]
      : []),
  ];

  return (
    <div className={cn(
      "flex items-center",
      variant === "detail"
        ? "justify-around w-full"
        : "justify-between max-w-[425px] -ml-2 mt-0.5"
    )}>
      {/* Reply */}
      <button
        onClick={handleReplyClick}
        className="group flex items-center gap-1 cursor-pointer min-h-[44px] min-w-[44px] justify-center"
        aria-label="Reply"
      >
        <div className={cn(
          "flex items-center justify-center rounded-full transition-colors group-hover:bg-accent/10",
          variant === "detail" ? "h-[38px] w-[38px]" : "h-[34px] w-[34px] tablet:h-[38px] tablet:w-[38px]"
        )}>
          <MessageCircle className={cn(
            "transition-colors group-hover:text-accent",
            variant === "detail" ? "h-[22px] w-[22px] text-text-secondary" : "h-[18px] w-[18px] text-text-secondary"
          )} />
        </div>
        {variant === "feed" && repliesCount > 0 && (
          <span className="text-xs text-text-secondary transition-colors group-hover:text-accent">
            {formatCount(repliesCount)}
          </span>
        )}
      </button>

      {/* Retweet dropdown */}
      <DropdownMenu
        ariaLabel="Repost"
        trigger={
          <div className="group flex items-center gap-1 min-h-[44px] min-w-[44px] justify-center">
            <div className={cn(
              "flex items-center justify-center rounded-full transition-colors group-hover:bg-retweet/10",
              variant === "detail" ? "h-[38px] w-[38px]" : "h-[34px] w-[34px] tablet:h-[38px] tablet:w-[38px]"
            )}>
              <Repeat2
                className={cn(
                  "transition-colors group-hover:text-retweet",
                  variant === "detail" ? "h-[22px] w-[22px]" : "h-[18px] w-[18px]",
                  retweet.state.isRetweeted ? "text-retweet" : "text-text-secondary"
                )}
              />
            </div>
            {variant === "feed" && retweet.state.retweetsCount > 0 && (
              <span
                className={cn(
                  "text-xs transition-colors group-hover:text-retweet",
                  retweet.state.isRetweeted ? "text-retweet" : "text-text-secondary"
                )}
              >
                {formatCount(retweet.state.retweetsCount)}
              </span>
            )}
          </div>
        }
        items={retweetDropdownItems}
        align="start"
      />

      {/* Like */}
      <button
        onClick={handleLikeClick}
        className="group flex items-center gap-1 cursor-pointer min-h-[44px] min-w-[44px] justify-center"
        aria-label="Like"
      >
        <div className={cn(
          "flex items-center justify-center rounded-full transition-colors group-hover:bg-like/10",
          variant === "detail" ? "h-[38px] w-[38px]" : "h-[34px] w-[34px] tablet:h-[38px] tablet:w-[38px]"
        )}>
          <Heart
            className={cn(
              "transition-all group-hover:text-like",
              variant === "detail" ? "h-[22px] w-[22px]" : "h-[18px] w-[18px]",
              like.state.isLiked ? "text-like fill-like" : "text-text-secondary",
              like.state.isLiked && !like.isPending && "animate-[likeScale_300ms_ease-in-out]"
            )}
          />
        </div>
        {variant === "feed" && like.state.likesCount > 0 && (
          <span
            className={cn(
              "text-xs transition-colors group-hover:text-like",
              like.state.isLiked ? "text-like" : "text-text-secondary"
            )}
          >
            {formatCount(like.state.likesCount)}
          </span>
        )}
      </button>

      {/* Bookmark */}
      <button
        onClick={handleBookmarkClick}
        className="group flex items-center gap-1 cursor-pointer min-h-[44px] min-w-[44px] justify-center"
        aria-label="Bookmark"
      >
        <div className={cn(
          "flex items-center justify-center rounded-full transition-colors group-hover:bg-accent/10",
          variant === "detail" ? "h-[38px] w-[38px]" : "h-[34px] w-[34px] tablet:h-[38px] tablet:w-[38px]"
        )}>
          <Bookmark
            className={cn(
              "transition-colors group-hover:text-accent",
              variant === "detail" ? "h-[22px] w-[22px]" : "h-[18px] w-[18px]",
              bookmark.state.isBookmarked ? "text-accent fill-accent" : "text-text-secondary"
            )}
          />
        </div>
      </button>
    </div>
  );
}
