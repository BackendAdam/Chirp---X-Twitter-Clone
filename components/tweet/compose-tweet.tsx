"use client";

import {
  useState,
  useRef,
  useCallback,
  useTransition,
  type ChangeEvent,
} from "react";
import { Image as ImageIcon, Globe, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CharCounter } from "@/components/ui/char-counter";
import { useToast } from "@/components/providers/toast-provider";
import { createTweet } from "@/actions/tweet";
import {
  MAX_TWEET_LENGTH,
  MAX_IMAGES_PER_TWEET,
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_SIZE,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { QuotedTweet } from "./quoted-tweet";
import type { TweetWithAuthor } from "@/types";

interface ComposeUser {
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface ComposeTweetProps {
  currentUser: ComposeUser;
  onTweetPosted?: (tweet: TweetWithAuthor) => void;
  replyTo?: { id: string; authorUsername: string };
  quoteTweet?: TweetWithAuthor;
  autoFocus?: boolean;
  variant?: "inline" | "modal";
}

interface MediaPreview {
  id: string;
  file: File;
  url: string;
}

export function ComposeTweet({
  currentUser,
  onTweetPosted,
  replyTo,
  quoteTweet,
  autoFocus = false,
  variant = "inline",
}: ComposeTweetProps) {
  const [content, setContent] = useState("");
  const [media, setMedia] = useState<MediaPreview[]>([]);
  const [isFocused, setIsFocused] = useState(autoFocus);
  const [isPending, startTransition] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const isEmpty = content.trim().length === 0 && media.length === 0;
  const isOverLimit = content.length > MAX_TWEET_LENGTH;
  const canSubmit = !isEmpty && !isOverLimit && !isPending;

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    resizeTextarea();
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const remaining = MAX_IMAGES_PER_TWEET - media.length;
    const toAdd = files.slice(0, remaining);

    const valid: MediaPreview[] = [];
    for (const file of toAdd) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast("Unsupported file type", "error");
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast("Image must be under 5MB", "error");
        continue;
      }
      valid.push({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
      });
    }

    setMedia((prev) => [...prev, ...valid]);
    // Reset input so same file can be re-selected
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeMedia = (id: string) => {
    setMedia((prev) => {
      const item = prev.find((m) => m.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return prev.filter((m) => m.id !== id);
    });
  };

  const handleSubmit = () => {
    if (!canSubmit) return;

    startTransition(async () => {
      // Placeholder: in production, upload media to Supabase Storage first
      // For now, media URLs are object URLs (won't persist)
      const mediaUrls = media.map((m) => m.url);

      const result = await createTweet({
        content: content.trim() || undefined,
        mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
        parentTweetId: replyTo?.id,
        quoteTweetId: quoteTweet?.id,
      });

      if (result.error) {
        toast(result.error, "error");
        return;
      }

      // Clear form
      setContent("");
      setMedia([]);
      setIsFocused(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }

      toast("Your post was sent", "success");
      if (result.data) {
        onTweetPosted?.(result.data);
      }
    });
  };

  const mediaCount = media.length;
  const gridClass = cn(
    "mt-3 overflow-hidden rounded-2xl",
    mediaCount === 1 && "grid grid-cols-1",
    mediaCount === 2 && "grid grid-cols-2 gap-0.5",
    mediaCount === 3 && "grid grid-cols-2 grid-rows-2 gap-0.5",
    mediaCount === 4 && "grid grid-cols-2 grid-rows-2 gap-0.5"
  );

  return (
    <div
      className={cn(
        "px-4 pt-3 pb-2",
        variant === "inline" && "border-b border-border-default"
      )}
    >
      {/* Reply indicator */}
      {replyTo && (
        <div className="ml-[52px] mb-1 text-[13px] text-accent">
          Replying to <span className="hover:underline">@{replyTo.authorUsername}</span>
        </div>
      )}

      <div className="flex gap-3">
        {/* Avatar */}
        <div className="shrink-0 pt-1">
          <Avatar
            src={currentUser.avatarUrl}
            alt={currentUser.displayName}
            size="md"
          />
        </div>

        {/* Compose area */}
        <div className="flex-1 min-w-0">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            aria-label={replyTo ? "Post your reply" : "What is happening?!"}
            placeholder={replyTo ? "Post your reply" : "What is happening?!"}
            autoFocus={autoFocus}
            rows={1}
            className={cn(
              "w-full resize-none bg-transparent text-text-primary text-xl leading-[1.3125] outline-none placeholder:text-text-secondary",
              variant === "modal" ? "min-h-[120px]" : "min-h-[56px]"
            )}
          />

          {/* Media previews */}
          {media.length > 0 && (
            <div className={gridClass}>
              {media.map((m, i) => {
                const isFirstOf3 = mediaCount === 3 && i === 0;
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "relative overflow-hidden bg-bg-tertiary",
                      mediaCount === 1 && "max-h-[300px] aspect-[16/9]",
                      mediaCount === 2 && "aspect-square",
                      mediaCount === 3 &&
                        (isFirstOf3 ? "row-span-2 aspect-[1/2]" : "aspect-square"),
                      mediaCount === 4 && "aspect-square"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.url}
                      alt={`Upload ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeMedia(m.id)}
                      className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 hover:bg-black/85 transition-colors cursor-pointer"
                      aria-label="Remove image"
                    >
                      <X className="h-4 w-4 text-white" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quoted tweet preview */}
          {quoteTweet && (
            <QuotedTweet tweet={quoteTweet} />
          )}

          {/* "Everyone can reply" indicator */}
          {isFocused && variant === "inline" && (
            <div className="mt-3 pb-3 border-b border-border-default">
              <button
                type="button"
                className="flex items-center gap-1 text-accent text-[13px] font-bold hover:bg-accent/10 rounded-full px-3 py-0.5 -ml-3 transition-colors cursor-pointer"
              >
                <Globe className="h-4 w-4" />
                Everyone can reply
              </button>
            </div>
          )}

          {/* Bottom toolbar */}
          <div className="flex items-center justify-between mt-2">
            {/* Left actions */}
            <div className="flex items-center -ml-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={media.length >= MAX_IMAGES_PER_TWEET}
                className="flex h-9 w-9 items-center justify-center rounded-full text-accent hover:bg-accent/10 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-default"
                aria-label="Add images"
              >
                <ImageIcon className="h-5 w-5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            {/* Right: char counter + post button */}
            <div className="flex items-center gap-3">
              <CharCounter current={content.length} max={MAX_TWEET_LENGTH} />
              <Button
                onClick={handleSubmit}
                disabled={!canSubmit}
                loading={isPending}
                className="h-9 px-4"
              >
                {replyTo ? "Reply" : "Post"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
