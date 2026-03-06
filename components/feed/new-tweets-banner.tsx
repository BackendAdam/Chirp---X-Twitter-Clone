"use client";

import { useState, useCallback } from "react";

interface NewTweetsBannerProps {
  count: number;
  onShow: () => void;
}

export function NewTweetsBanner({ count, onShow }: NewTweetsBannerProps) {
  if (count <= 0) return null;

  return (
    <button
      onClick={onShow}
      className="w-full py-3 text-center text-accent text-[15px] font-medium border-b border-border-default hover:bg-bg-hover transition-colors cursor-pointer animate-[slideDown_200ms_ease-out]"
    >
      Show {count} new {count === 1 ? "post" : "posts"}
    </button>
  );
}

export function useNewTweetsBanner() {
  const [pendingTweets, setPendingTweets] = useState<unknown[]>([]);

  const addPendingTweet = useCallback((tweet: unknown) => {
    setPendingTweets((prev) => [tweet, ...prev]);
  }, []);

  const clearPending = useCallback(() => {
    const tweets = [...pendingTweets];
    setPendingTweets([]);
    return tweets;
  }, [pendingTweets]);

  return { pendingTweets, addPendingTweet, clearPending };
}
