"use client";

import Link from "next/link";
import { Heart, Repeat2, MessageCircle, Quote, UserPlus, AtSign } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatRelativeTime } from "@/lib/utils";
import type { NotificationWithActor } from "@/types";
import type { NotificationType } from "@prisma/client";

interface NotificationItemProps {
  notification: NotificationWithActor;
}

const iconConfig: Record<
  NotificationType,
  { icon: typeof Heart; color: string }
> = {
  LIKE: { icon: Heart, color: "text-like" },
  RETWEET: { icon: Repeat2, color: "text-retweet" },
  REPLY: { icon: MessageCircle, color: "text-accent" },
  QUOTE: { icon: Quote, color: "text-accent" },
  FOLLOW: { icon: UserPlus, color: "text-accent" },
  MENTION: { icon: AtSign, color: "text-accent" },
};

const actionText: Record<NotificationType, string> = {
  LIKE: "liked your post",
  RETWEET: "reposted your post",
  REPLY: "replied to your post",
  QUOTE: "quoted your post",
  FOLLOW: "followed you",
  MENTION: "mentioned you",
};

function getNotificationHref(notification: NotificationWithActor): string {
  if (notification.type === "FOLLOW") {
    return `/${notification.actor.username}`;
  }
  if (notification.tweetId) {
    return `/tweet/${notification.tweetId}`;
  }
  return "#";
}

function getPreviewText(notification: NotificationWithActor): string | null {
  if (notification.type === "FOLLOW") {
    return notification.actor.bio;
  }
  if (notification.tweet?.content) {
    return notification.tweet.content;
  }
  return null;
}

export function NotificationItem({ notification }: NotificationItemProps) {
  const config = iconConfig[notification.type];
  const Icon = config.icon;
  const href = getNotificationHref(notification);
  const preview = getPreviewText(notification);

  return (
    <Link
      href={href}
      className={`flex gap-3 px-4 py-3 border-b border-border-default hover:bg-bg-hover transition-colors duration-200 ${
        !notification.read ? "bg-accent/5" : ""
      }`}
    >
      {/* Icon column */}
      <div className="flex flex-col items-end pt-0.5 w-[40px] shrink-0">
        <Icon
          size={28}
          className={config.color}
          fill={notification.type === "LIKE" ? "currentColor" : "none"}
          strokeWidth={notification.type === "LIKE" ? 0 : 2}
        />
      </div>

      {/* Content column */}
      <div className="flex-1 min-w-0">
        {/* Actor avatar */}
        <div className="mb-1">
          <Avatar
            src={notification.actor.avatarUrl}
            alt={notification.actor.displayName}
            size="sm"
          />
        </div>

        {/* Action text */}
        <p className="text-[15px] text-text-primary">
          <span className="font-bold">{notification.actor.displayName}</span>{" "}
          <span className="text-text-secondary">
            {actionText[notification.type]}
          </span>
        </p>

        {/* Preview text */}
        {preview && (
          <p className="text-[15px] text-text-secondary mt-0.5 line-clamp-1">
            {preview}
          </p>
        )}
      </div>

      {/* Timestamp */}
      <div className="shrink-0 pt-0.5">
        <span className="text-[13px] text-text-secondary">
          {formatRelativeTime(new Date(notification.createdAt))}
        </span>
      </div>
    </Link>
  );
}
