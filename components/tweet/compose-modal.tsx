"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { ComposeTweet } from "./compose-tweet";
import type { TweetWithAuthor } from "@/types";

interface ComposeUser {
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface ComposeModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: ComposeUser;
  replyTo?: { id: string; authorUsername: string };
  quoteTweet?: TweetWithAuthor;
}

export function ComposeModal({
  open,
  onClose,
  currentUser,
  replyTo,
  quoteTweet,
}: ComposeModalProps) {
  const handleTweetPosted = () => {
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose}>
      <div className="pt-14 px-1 pb-2">
        {/* Drafts link placeholder */}
        <button
          type="button"
          className="absolute top-3 right-4 text-accent text-[15px] font-bold hover:underline cursor-pointer"
        >
          Drafts
        </button>

        <ComposeTweet
          currentUser={currentUser}
          onTweetPosted={handleTweetPosted}
          replyTo={replyTo}
          quoteTweet={quoteTweet}
          autoFocus
          variant="modal"
        />
      </div>
    </Modal>
  );
}

// Re-export a hook for managing compose modal state
export function useComposeModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<
    { id: string; authorUsername: string } | undefined
  >();
  const [quoteTweet, setQuoteTweet] = useState<TweetWithAuthor | undefined>();

  const openCompose = (reply?: { id: string; authorUsername: string }) => {
    setReplyTo(reply);
    setQuoteTweet(undefined);
    setIsOpen(true);
  };

  const openQuote = (tweet: TweetWithAuthor) => {
    setReplyTo(undefined);
    setQuoteTweet(tweet);
    setIsOpen(true);
  };

  const closeCompose = () => {
    setIsOpen(false);
    setReplyTo(undefined);
    setQuoteTweet(undefined);
  };

  return { isOpen, replyTo, quoteTweet, openCompose, openQuote, closeCompose };
}
