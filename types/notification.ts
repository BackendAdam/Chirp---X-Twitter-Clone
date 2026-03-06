import type { NotificationType } from "@prisma/client";
import type { UserCard } from "./user";
import type { TweetWithAuthor } from "./tweet";

export interface NotificationWithActor {
  id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  tweetId: string | null;
  read: boolean;
  createdAt: Date;
  actor: UserCard;
  tweet?: TweetWithAuthor;
}
