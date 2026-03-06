"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toggleFollow } from "@/actions/follow";
import { useToast } from "@/components/providers/toast-provider";
import { cn } from "@/lib/utils";

interface FollowButtonProps {
  userId: string;
  initialIsFollowing: boolean;
  className?: string;
  size?: "sm" | "default";
}

export function FollowButton({
  userId,
  initialIsFollowing,
  className,
  size = "default",
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isHovered, setIsHovered] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const { toast } = useToast();

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsPending(true);

    const prev = isFollowing;
    setIsFollowing(!prev);

    const result = await toggleFollow(userId);
    if (result.error) {
      setIsFollowing(prev);
      toast(result.error, "error");
    } else if (result.following !== undefined) {
      setIsFollowing(result.following);
    }
    setIsPending(false);
  };

  if (!isFollowing) {
    return (
      <Button
        size={size}
        variant="primary"
        onClick={handleClick}
        disabled={isPending}
        className={cn(
          "bg-text-primary text-bg-primary hover:bg-text-primary/90 min-w-[100px]",
          className
        )}
      >
        Follow
      </Button>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-bold transition-colors duration-150 cursor-pointer select-none min-w-[110px] border",
        size === "sm" ? "h-8 px-4 text-sm" : "h-9 px-4 text-sm",
        isHovered
          ? "border-danger/40 bg-danger/10 text-danger"
          : "border-border-default bg-transparent text-text-primary",
        className
      )}
    >
      {isHovered ? "Unfollow" : "Following"}
    </button>
  );
}
