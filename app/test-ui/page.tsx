"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { CharCounter } from "@/components/ui/char-counter";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/providers/toast-provider";
import { Heart, MoreHorizontal, Trash2, UserPlus, Search } from "lucide-react";
import { TweetCard } from "@/components/tweet";
import { ComposeTweet } from "@/components/tweet/compose-tweet";
import { ComposeModal } from "@/components/tweet/compose-modal";
import type { TweetWithAuthor } from "@/types";
import type { TweetType } from "@prisma/client";

export default function TestUIPage() {
  const [inputVal, setInputVal] = useState("");
  const [textareaVal, setTextareaVal] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("tweets");
  const [loading, setLoading] = useState(false);
  const [composeModalOpen, setComposeModalOpen] = useState(false);
  const { toast } = useToast();

  const mockUser = {
    username: "testuser",
    displayName: "Test User",
    avatarUrl: null,
  };

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary p-8 max-w-2xl mx-auto space-y-12">
      <h1 className="text-3xl font-extrabold">UI Component Library Test</h1>

      {/* Buttons */}
      <section>
        <h2 className="text-xl font-bold mb-4">Buttons</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" size="sm">Small</Button>
          <Button variant="primary" size="lg">Large CTA</Button>
          <Button variant="primary" loading={loading} onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 2000);
          }}>Loading</Button>
          <Button variant="primary" disabled>Disabled</Button>
        </div>
      </section>

      {/* Avatars */}
      <section>
        <h2 className="text-xl font-bold mb-4">Avatars</h2>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="text-center">
            <Avatar alt="John Doe" size="xs" />
            <p className="text-xs mt-1">xs</p>
          </div>
          <div className="text-center">
            <Avatar alt="John Doe" size="sm" />
            <p className="text-xs mt-1">sm</p>
          </div>
          <div className="text-center">
            <Avatar alt="Jane Smith" size="md" />
            <p className="text-xs mt-1">md</p>
          </div>
          <div className="text-center">
            <Avatar alt="Bob Wilson" size="lg" />
            <p className="text-xs mt-1">lg</p>
          </div>
          <div className="text-center">
            <Avatar alt="Alice Cooper" size="xl" />
            <p className="text-xs mt-1">xl</p>
          </div>
          <div className="text-center">
            <Avatar alt="Test User" size="2xl" />
            <p className="text-xs mt-1">2xl</p>
          </div>
        </div>
      </section>

      {/* Input */}
      <section>
        <h2 className="text-xl font-bold mb-4">Input</h2>
        <div className="space-y-4 max-w-sm">
          <Input label="Username" value={inputVal} onChange={(e) => setInputVal(e.target.value)} />
          <Input label="Email" value="test@example.com" onChange={() => {}} />
          <Input label="Password" error="Password is too short" value="abc" onChange={() => {}} />
        </div>
      </section>

      {/* Textarea */}
      <section>
        <h2 className="text-xl font-bold mb-4">Textarea</h2>
        <div className="max-w-sm">
          <Textarea
            label="What's happening?"
            value={textareaVal}
            onChange={(e) => setTextareaVal(e.target.value)}
            maxLength={280}
            showCounter
          />
        </div>
      </section>

      {/* Char Counter */}
      <section>
        <h2 className="text-xl font-bold mb-4">Character Counter</h2>
        <div className="flex gap-6 items-center">
          <div className="text-center">
            <CharCounter current={100} max={280} />
            <p className="text-xs mt-1">Normal</p>
          </div>
          <div className="text-center">
            <CharCounter current={265} max={280} />
            <p className="text-xs mt-1">Warning</p>
          </div>
          <div className="text-center">
            <CharCounter current={280} max={280} />
            <p className="text-xs mt-1">Limit</p>
          </div>
          <div className="text-center">
            <CharCounter current={285} max={280} />
            <p className="text-xs mt-1">Over</p>
          </div>
        </div>
      </section>

      {/* Spinner */}
      <section>
        <h2 className="text-xl font-bold mb-4">Spinner</h2>
        <div className="flex gap-6 items-center">
          <Spinner size="sm" />
          <Spinner size="md" />
          <Spinner size="lg" />
        </div>
      </section>

      {/* Skeleton */}
      <section>
        <h2 className="text-xl font-bold mb-4">Skeleton</h2>
        <div className="space-y-4">
          <div className="flex gap-3 items-center">
            <Skeleton variant="circle" />
            <Skeleton variant="text" className="w-48" />
          </div>
          <Skeleton variant="card" />
        </div>
      </section>

      {/* Tabs */}
      <section>
        <h2 className="text-xl font-bold mb-4">Tabs</h2>
        <Tabs
          tabs={[
            { id: "tweets", label: "Tweets" },
            { id: "replies", label: "Replies" },
            { id: "likes", label: "Likes" },
            { id: "media", label: "Media" },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
        <p className="mt-3 text-sm text-text-secondary">Active: {activeTab}</p>
      </section>

      {/* Empty State */}
      <section>
        <h2 className="text-xl font-bold mb-4">Empty State</h2>
        <EmptyState
          icon={<Search className="h-10 w-10" />}
          title="No results found"
          description="Try searching for something else or check your spelling."
          actionLabel="Clear search"
          onAction={() => toast("Search cleared", "info")}
        />
      </section>

      {/* Dropdown Menu */}
      <section>
        <h2 className="text-xl font-bold mb-4">Dropdown Menu</h2>
        <DropdownMenu
          trigger={
            <div className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-bg-tertiary">
              <MoreHorizontal className="h-5 w-5 text-text-secondary" />
            </div>
          }
          items={[
            { label: "Follow @user", icon: <UserPlus className="h-5 w-5" />, onClick: () => toast("Followed!", "success") },
            { label: "Like tweet", icon: <Heart className="h-5 w-5" />, onClick: () => toast("Liked!", "success") },
            { divider: true },
            { label: "Delete tweet", icon: <Trash2 className="h-5 w-5" />, danger: true, onClick: () => toast("Deleted!", "error") },
          ]}
        />
      </section>

      {/* Modal */}
      <section>
        <h2 className="text-xl font-bold mb-4">Modal</h2>
        <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
        <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
          <div className="p-6 pt-14">
            <h3 className="text-xl font-bold mb-4">Modal Title</h3>
            <p className="text-text-secondary mb-6">This is a modal dialog with focus trap, escape to close, and overlay click to close.</p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button onClick={() => setModalOpen(false)}>Confirm</Button>
            </div>
          </div>
        </Modal>
      </section>

      {/* Toast */}
      <section>
        <h2 className="text-xl font-bold mb-4">Toast Notifications</h2>
        <div className="flex gap-3">
          <Button variant="primary" onClick={() => toast("Tweet posted!", "success")}>Success Toast</Button>
          <Button variant="danger" onClick={() => toast("Something went wrong", "error")}>Error Toast</Button>
          <Button variant="secondary" onClick={() => toast("New notification", "info")}>Info Toast</Button>
        </div>
      </section>

      {/* Compose Tweet (Inline) */}
      <section>
        <h2 className="text-xl font-bold mb-4">Compose Tweet (Inline)</h2>
        <div className="border border-border-default rounded-2xl overflow-hidden">
          <ComposeTweet currentUser={mockUser} />
        </div>
      </section>

      {/* Compose Tweet (Reply variant) */}
      <section>
        <h2 className="text-xl font-bold mb-4">Compose Tweet (Reply)</h2>
        <div className="border border-border-default rounded-2xl overflow-hidden">
          <ComposeTweet
            currentUser={mockUser}
            replyTo={{ id: "123", authorUsername: "elonmusk" }}
          />
        </div>
      </section>

      {/* Compose Modal */}
      <section>
        <h2 className="text-xl font-bold mb-4">Compose Modal</h2>
        <Button onClick={() => setComposeModalOpen(true)}>Open Compose Modal</Button>
        <ComposeModal
          open={composeModalOpen}
          onClose={() => setComposeModalOpen(false)}
          currentUser={mockUser}
        />
      </section>

      {/* Tweet Cards */}
      <section>
        <h2 className="text-xl font-bold mb-4">Tweet Cards</h2>
        <div className="border border-border-default rounded-2xl overflow-hidden">
          <TweetCard
            tweet={{
              id: "1",
              authorId: "user1",
              content: "Just shipped a new feature! 🚀 Check it out at https://example.com/feature\n\ncc @johndoe @janedoe #buildinpublic #nextjs",
              type: "TWEET" as TweetType,
              parentTweetId: null,
              retweetOfId: null,
              quoteTweetId: null,
              mediaUrls: [],
              likesCount: 142,
              retweetsCount: 38,
              repliesCount: 12,
              quotesCount: 5,
              bookmarksCount: 23,
              isDeleted: false,
              createdAt: new Date("2026-03-05T10:00:00Z"),
              author: {
                id: "user1",
                username: "elonmusk",
                displayName: "Elon Musk",
                avatarUrl: null,
                bio: "CEO of X",
                isVerified: true,
                followersCount: 170000000,
                followingCount: 400,
              },
              isLiked: false,
              isRetweeted: false,
              isBookmarked: false,
            } satisfies TweetWithAuthor}
          />
          <TweetCard
            tweet={{
              id: "2",
              authorId: "user2",
              content: "This is a tweet with an active like and retweet state. The heart should be filled pink and the retweet icon green.",
              type: "TWEET" as TweetType,
              parentTweetId: null,
              retweetOfId: null,
              quoteTweetId: null,
              mediaUrls: [],
              likesCount: 2431,
              retweetsCount: 891,
              repliesCount: 67,
              quotesCount: 12,
              bookmarksCount: 150,
              isDeleted: false,
              createdAt: new Date("2026-03-05T08:00:00Z"),
              author: {
                id: "user2",
                username: "sarah_codes",
                displayName: "Sarah Chen",
                avatarUrl: null,
                bio: "Full-stack dev",
                isVerified: false,
                followersCount: 5200,
                followingCount: 320,
              },
              isLiked: true,
              isRetweeted: true,
              isBookmarked: true,
            } satisfies TweetWithAuthor}
          />
          <TweetCard
            tweet={{
              id: "3",
              authorId: "user3",
              content: "Original tweet being retweeted 🔄",
              type: "TWEET" as TweetType,
              parentTweetId: null,
              retweetOfId: null,
              quoteTweetId: null,
              mediaUrls: [],
              likesCount: 55,
              retweetsCount: 11,
              repliesCount: 3,
              quotesCount: 0,
              bookmarksCount: 8,
              isDeleted: false,
              createdAt: new Date("2026-03-05T03:00:00Z"),
              author: {
                id: "user3",
                username: "techguru",
                displayName: "Tech Guru With A Very Long Display Name That Truncates",
                avatarUrl: null,
                bio: null,
                isVerified: true,
                followersCount: 50000,
                followingCount: 1200,
              },
              isLiked: false,
              isRetweeted: false,
              isBookmarked: false,
            } satisfies TweetWithAuthor}
            retweetedBy="Sarah Chen"
          />
        </div>
      </section>
    </div>
  );
}
