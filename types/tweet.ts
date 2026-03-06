import type { TweetType } from "@prisma/client";
import type { UserCard } from "./user";

export interface TweetWithAuthor {
  id: string;
  authorId: string;
  content: string | null;
  type: TweetType;
  parentTweetId: string | null;
  retweetOfId: string | null;
  quoteTweetId: string | null;
  mediaUrls: string[];
  likesCount: number;
  retweetsCount: number;
  repliesCount: number;
  quotesCount: number;
  bookmarksCount: number;
  isDeleted: boolean;
  createdAt: Date;
  author: UserCard;
  isLiked: boolean;
  isRetweeted: boolean;
  isBookmarked: boolean;
}

export interface ThreadResponse {
  ancestors: TweetWithAuthor[];
  tweet: TweetWithAuthor;
  replies: TweetWithAuthor[];
}
