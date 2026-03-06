# Twitter/X Clone — spec.md

> Source of truth for the full-stack Twitter/X clone. All implementation decisions
> reference this document.

---

## A. Database Schema (Prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

model User {
  id             String   @id @default(uuid()) @db.Uuid
  email          String   @unique
  username       String   @unique @db.VarChar(30)
  displayName    String   @db.VarChar(50)
  bio            String?  @db.VarChar(160)
  avatarUrl      String?
  headerUrl      String?
  location       String?  @db.VarChar(30)
  website        String?  @db.VarChar(100)
  birthDate      DateTime?
  isVerified     Boolean  @default(false)
  isPrivate      Boolean  @default(false)

  // Denormalized counts (maintained by DB triggers)
  followersCount Int @default(0)
  followingCount Int @default(0)
  tweetsCount    Int @default(0)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  tweets            Tweet[]
  likes             Like[]
  bookmarks         Bookmark[]
  followers         Follow[]       @relation("following") // users who follow this user
  following         Follow[]       @relation("follower")  // users this user follows
  notificationsReceived Notification[] @relation("recipient")
  notificationsActed    Notification[] @relation("actor")

  @@map("users")
}

enum TweetType {
  TWEET
  REPLY
  RETWEET   // See "Retweet Design Trade-off" note below
  QUOTE
}

model Tweet {
  id        String    @id @default(uuid()) @db.Uuid
  authorId  String    @db.Uuid
  content   String?   @db.VarChar(280)
  type      TweetType @default(TWEET)

  // Self-referential relations
  parentTweetId String? @db.Uuid
  retweetOfId   String? @db.Uuid
  quoteTweetId  String? @db.Uuid

  mediaUrls String[] @default([]) // max 4 enforced in application

  // Denormalized counts
  likesCount     Int @default(0)
  retweetsCount  Int @default(0)
  repliesCount   Int @default(0)
  quotesCount    Int @default(0)
  bookmarksCount Int @default(0)

  isDeleted Boolean  @default(false)
  createdAt DateTime @default(now())

  // Relations
  author       User    @relation(fields: [authorId], references: [id], onDelete: Cascade)
  parentTweet  Tweet?  @relation("replies", fields: [parentTweetId], references: [id], onDelete: SetNull)
  replies      Tweet[] @relation("replies")
  retweetOf    Tweet?  @relation("retweets", fields: [retweetOfId], references: [id], onDelete: SetNull)
  retweets     Tweet[] @relation("retweets")
  quoteTweet   Tweet?  @relation("quotes", fields: [quoteTweetId], references: [id], onDelete: SetNull)
  quotes       Tweet[] @relation("quotes")

  likes         Like[]
  bookmarks     Bookmark[]
  notifications Notification[]
  tweetHashtags TweetHashtag[]

  @@index([authorId, createdAt(sort: Desc)])
  @@index([parentTweetId])
  @@index([createdAt(sort: Desc)])
  @@map("tweets")
}

model Like {
  userId  String @db.Uuid
  tweetId String @db.Uuid

  createdAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  tweet Tweet @relation(fields: [tweetId], references: [id], onDelete: Cascade)

  @@id([userId, tweetId])
  @@index([tweetId])
  @@map("likes")
}

model Follow {
  followerId  String @db.Uuid
  followingId String @db.Uuid

  createdAt DateTime @default(now())

  follower  User @relation("follower", fields: [followerId], references: [id], onDelete: Cascade)
  following User @relation("following", fields: [followingId], references: [id], onDelete: Cascade)

  @@id([followerId, followingId])
  @@index([followingId])
  @@map("follows")
}

enum NotificationType {
  LIKE
  RETWEET
  QUOTE
  REPLY
  FOLLOW
  MENTION
}

model Notification {
  id          String           @id @default(uuid()) @db.Uuid
  recipientId String           @db.Uuid
  actorId     String           @db.Uuid
  type        NotificationType
  tweetId     String?          @db.Uuid
  read        Boolean          @default(false)

  createdAt DateTime @default(now())

  recipient User   @relation("recipient", fields: [recipientId], references: [id], onDelete: Cascade)
  actor     User   @relation("actor", fields: [actorId], references: [id], onDelete: Cascade)
  tweet     Tweet? @relation(fields: [tweetId], references: [id], onDelete: Cascade)

  @@index([recipientId, read, createdAt(sort: Desc)])
  @@map("notifications")
}

model Hashtag {
  id         String @id @default(uuid()) @db.Uuid
  name       String @unique // stored lowercase, no #
  tweetCount Int    @default(0)

  createdAt DateTime @default(now())

  tweetHashtags TweetHashtag[]

  @@map("hashtags")
}

model TweetHashtag {
  tweetId   String @db.Uuid
  hashtagId String @db.Uuid

  tweet   Tweet   @relation(fields: [tweetId], references: [id], onDelete: Cascade)
  hashtag Hashtag @relation(fields: [hashtagId], references: [id], onDelete: Cascade)

  @@id([tweetId, hashtagId])
  @@index([hashtagId])
  @@map("tweet_hashtags")
}

model Bookmark {
  userId  String @db.Uuid
  tweetId String @db.Uuid

  createdAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  tweet Tweet @relation(fields: [tweetId], references: [id], onDelete: Cascade)

  @@id([userId, tweetId])
  @@index([tweetId])
  @@map("bookmarks")
}
```

### Retweet Design Trade-off

The `RETWEET` tweet type is intentionally redundant with `retweetOfId`. A plain retweet
is a Tweet row with `type: RETWEET`, `retweetOfId` set, and `content: null`. An alternative
would be a separate `retweets` junction table (like `likes`), which avoids "ghost tweet" rows.

**We chose the Tweet-row approach because:**
- It gives retweets a `createdAt` timestamp that slots naturally into feed queries
- It lets us use a single `tweets` query for the home feed (no UNION with a retweets table)
- Quote tweets already require a Tweet row, so retweets follow the same pattern

**Trade-off to watch during implementation:**
- All feed/profile queries must handle `type: RETWEET` specially — render the `retweetOf` tweet content, not the retweet row itself
- Display "[@user retweeted]" header above the original tweet card
- The `retweetOf` tweet must be joined/included in every query that returns retweet rows

### Soft Delete Behavior

When a tweet has `isDeleted = true`:
- **All queries** returning tweets MUST include `WHERE isDeleted = false` (enforced at Prisma query level and RLS)
- **Replies to a deleted tweet**: remain visible, but the parent shows a placeholder: "This tweet was deleted"
- **Retweets of a deleted tweet**: the retweet row still exists but renders the "This tweet was deleted" placeholder
- **Quote tweets of a deleted tweet**: the quoted embed shows "This tweet was deleted", the quoting tweet's own content remains visible
- The `getTweet` and `getThread` actions must handle deleted parents by returning a `{ isDeleted: true }` stub instead of null

### Postgres Triggers (Supabase SQL)

Denormalized count triggers — one per action:

| Action          | Table affected | Counter column updated         |
|-----------------|----------------|--------------------------------|
| INSERT on likes | tweets         | `likesCount` +1                |
| DELETE on likes | tweets         | `likesCount` -1                |
| INSERT on follows | users        | follower `followingCount` +1, following `followersCount` +1 |
| DELETE on follows | users        | follower `followingCount` -1, following `followersCount` -1 |
| INSERT on tweets (type TWEET/QUOTE) | users | `tweetsCount` +1 |
| INSERT on tweets (type REPLY) | tweets (parent) | `repliesCount` +1 |
| INSERT on tweets (type RETWEET) | tweets (retweetOf) | `retweetsCount` +1 |
| INSERT on tweets (type QUOTE) | tweets (quoteTweet) | `quotesCount` +1 |
| DELETE on tweets | users + parent tweet | reverse of above |
| INSERT on bookmarks | tweets | `bookmarksCount` +1 |
| DELETE on bookmarks | tweets | `bookmarksCount` -1 |
| INSERT/DELETE on tweet_hashtags | hashtags | `tweetCount` +1/-1 |

### Row Level Security (RLS)

| Table          | SELECT                        | INSERT             | UPDATE          | DELETE           |
|----------------|-------------------------------|--------------------|-----------------|------------------|
| users          | Anyone (public profiles)      | Service role only  | Own row only    | Service role     |
| tweets         | Anyone (where !isDeleted)     | Authenticated      | Own tweet only  | Own tweet only   |
| likes          | Anyone                        | Authenticated      | —               | Own like only    |
| follows        | Anyone                        | Authenticated      | —               | Own follow only  |
| notifications  | Own notifications only        | Service role       | Own (mark read) | Service role     |
| bookmarks      | Own bookmarks only            | Authenticated      | —               | Own only         |
| hashtags       | Anyone                        | Service role       | Service role    | Service role     |
| tweet_hashtags | Anyone                        | Service role       | —               | Service role     |

### Full-Text Search

```sql
-- Add tsvector column to tweets
ALTER TABLE tweets ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce(content, ''))) STORED;

CREATE INDEX idx_tweets_search ON tweets USING GIN (search_vector);

-- Add tsvector column to users
ALTER TABLE users ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(username, '') || ' ' || coalesce(display_name, '') || ' ' || coalesce(bio, ''))
  ) STORED;

CREATE INDEX idx_users_search ON users USING GIN (search_vector);
```

---

## B. API Routes & Server Actions

### Authentication (Supabase Auth)

| Endpoint / Action             | Method | Description                                  |
|-------------------------------|--------|----------------------------------------------|
| `/auth/callback`              | GET    | OAuth callback handler, exchanges code        |
| `signUpWithEmail`             | action | Register with email + password               |
| `signInWithEmail`             | action | Login with email + password                  |
| `signInWithOAuth`             | action | Redirect to Google/GitHub OAuth              |
| `signOut`                     | action | Clear session                                |
| `completeProfile`             | action | Set username/displayName for new OAuth users |

### Users

| Action                  | Description                                       |
|-------------------------|---------------------------------------------------|
| `getProfile(username)`  | Public profile data + counts                      |
| `updateProfile(data)`   | Update own bio, avatar, header, location, website |
| `getFollowers(userId, cursor)` | Paginated follower list                     |
| `getFollowing(userId, cursor)` | Paginated following list                    |
| `getUserTweets(userId, cursor, tab)` | Tweets/replies/likes/media by user    |
| `checkUsername(username)` | Availability check, returns boolean              |

### Tweets

| Action                          | Description                                      |
|---------------------------------|--------------------------------------------------|
| `createTweet(content, mediaUrls?, parentTweetId?, quoteTweetId?)` | Create tweet/reply/quote |
| `deleteTweet(tweetId)`          | Soft-delete own tweet                            |
| `getTweet(tweetId)`             | Single tweet with author                         |
| `getThread(tweetId)`            | Tweet + ancestors + replies (nested)             |

### Feed

| Action                            | Description                              |
|-----------------------------------|------------------------------------------|
| `getHomeFeed(cursor)`             | Chronological tweets from followed users, cursor-paginated (20 per page) |
| `getExploreFeed(cursor)`          | Recent tweets from all users (discover)  |

### Engagement

| Action                              | Description                        |
|-------------------------------------|------------------------------------|
| `toggleLike(tweetId)`               | Like/unlike, returns new state     |
| `toggleRetweet(tweetId)`            | Retweet/unretweet                  |
| `toggleBookmark(tweetId)`           | Bookmark/unbookmark                |
| `getInteractionState(tweetIds[])`   | Batch check liked/retweeted/bookmarked for current user |

### Follow

| Action                              | Description                      |
|-------------------------------------|----------------------------------|
| `toggleFollow(userId)`              | Follow/unfollow, returns state   |
| `checkFollowStatus(userId)`         | Returns { following, followedBy } |

### Notifications

| Action                              | Description                            |
|-------------------------------------|----------------------------------------|
| `getNotifications(cursor, filter?)` | Paginated, filter: "all" or "mentions" |
| `markAsRead(notificationIds[])`     | Mark specific notifications as read    |
| `markAllAsRead()`                   | Mark all as read                       |
| `getUnreadCount()`                  | Number badge for nav                   |

### Search

| Action                            | Description                              |
|-----------------------------------|------------------------------------------|
| `searchTweets(query, cursor)`     | Full-text search on tweet content        |
| `searchUsers(query, cursor)`      | Full-text search on username/displayName/bio |

### Trending

| Action                  | Description                                        |
|-------------------------|----------------------------------------------------|
| `getTrending()`         | Top 10 hashtags by tweet count in last 24h, cached 5 min |

### Who to Follow

| Action                  | Description                                        |
|-------------------------|----------------------------------------------------|
| `getSuggestedUsers()`   | 3 random users the current user does not already follow, refreshed on each page load. Query: `SELECT * FROM users WHERE id != currentUserId AND id NOT IN (SELECT followingId FROM follows WHERE followerId = currentUserId) ORDER BY RANDOM() LIMIT 3` |

### Media

| Route                           | Method | Description                          |
|---------------------------------|--------|--------------------------------------|
| `/api/upload`                   | POST   | Upload image to Supabase Storage     |

Upload constraints:
- Max 4 images per tweet
- Max 5 MB per image
- Accepted: JPEG, PNG, GIF, WebP
- Avatar: resized to 400x400
- Header: resized to 1500x500

### Rate Limiting

Server actions and API routes must enforce rate limits to prevent abuse and accidental duplicate submissions:

| Action / Route      | Limit                  | Window   | Implementation           |
|---------------------|------------------------|----------|--------------------------|
| `createTweet`       | 1 request              | 3 sec    | In-memory (per userId)   |
| `toggleLike`        | 30 requests            | 1 min    | In-memory (per userId)   |
| `toggleRetweet`     | 30 requests            | 1 min    | In-memory (per userId)   |
| `toggleFollow`      | 20 requests            | 1 min    | In-memory (per userId)   |
| `toggleBookmark`    | 30 requests            | 1 min    | In-memory (per userId)   |
| `/api/upload`       | 10 requests            | 1 min    | In-memory (per userId)   |
| `signUpWithEmail`   | 3 requests             | 1 hour   | In-memory (per IP)       |
| `searchTweets`      | 30 requests            | 1 min    | In-memory (per userId)   |

Implementation: use a simple in-memory Map with sliding window counters in `lib/rate-limit.ts`.
Returns HTTP 429 with `Retry-After` header on limit exceeded.

### Cursor Pagination Convention

All paginated endpoints use cursor-based pagination with this signature:

```typescript
type CursorParams = {
  cursor?: { createdAt: string; id: string }; // tiebreaker: id as secondary sort
  limit?: number; // default 20, max 50
};

type CursorResponse<T> = {
  data: T[];
  nextCursor: { createdAt: string; id: string } | null;
};
```

Query pattern: `ORDER BY createdAt DESC, id DESC` with `WHERE (createdAt, id) < (cursor.createdAt, cursor.id)`.
The `id` tiebreaker prevents skipped/duplicated items when multiple rows share the same `createdAt` timestamp.

### Hashtag Extraction

Hashtags are extracted in the `createTweet` server action using regex `(?<!\w)#(\w+)` (matches `#tag` but not `email#tag`).
All within a single Prisma transaction:
1. Extract hashtag names from tweet content, normalize to lowercase
2. Upsert each into the `hashtags` table (create if new)
3. Create `tweet_hashtags` join rows linking the tweet to each hashtag
4. The DB trigger on `tweet_hashtags` increments `hashtag.tweetCount`

---

## C. UI Screens

### Auth Pages
- **`/login`** — Email/password form, OAuth buttons (Google, GitHub), link to register
- **`/register`** — Email/password/username form, OAuth buttons, link to login
- **`/complete-profile`** — Username + display name collection (OAuth users only)
- Layout: centered card, max-width 400px, app logo above

### Main Layout (authenticated)
Three-column layout on desktop:
- **Left sidebar** (275px): Logo, nav links (Home, Explore, Notifications, Bookmarks, Profile, More), Tweet button
- **Main content** (600px): Page content with top header bar
- **Right sidebar** (350px): Search bar, Trending section, Who to Follow suggestions

### Home (`/home`)
- Compose box at top (avatar + textarea + media button + tweet button)
- Infinite scroll feed (chronological, from followed users)
- Real-time "Show N new tweets" banner when new tweets arrive
- Empty state: "Follow some people to see tweets here"

### Tweet Detail (`/[username]/status/[tweetId]`)
- Full tweet with larger text
- Ancestor thread above (if reply)
- Reply compose box
- Replies below, sorted chronologically
- Engagement bar: replies, retweets, quotes, likes, bookmarks counts

### User Profile (`/[username]`)
- Header image (1500x500 area)
- Avatar (overlapping header), display name, @username, bio
- Location, website, join date, follower/following counts
- Tabs: Tweets | Replies | Likes | Media
- Each tab: infinite scroll list
- Edit profile button (own profile) / Follow button (others)
- Empty state per tab

### Followers/Following (`/[username]/followers`, `/[username]/following`)
- User list with follow/unfollow buttons
- Infinite scroll

### Compose Tweet Modal
- Triggered by Tweet button in sidebar or compose box
- Avatar + textarea (280 char limit)
- Character counter (circular progress, yellow at 260, red at 280)
- Media upload button (up to 4 images, preview grid)
- Tweet button (disabled when empty or over limit)

### Search (`/search?q=...`)
- Search input at top
- Tabs: Top | Latest | People
- Top: mixed tweets + users ranked by relevance
- Latest: tweets sorted by recency
- People: user cards

### Notifications (`/notifications`)
- Tabs: All | Mentions
- Notification items: icon + actor avatar + text + timestamp
- Types: "[user] liked your tweet", "[user] retweeted", "[user] followed you", "[user] replied", "[user] mentioned you"
- Unread items highlighted
- Mark all as read button

### Explore (`/explore`)
- Trending hashtags with tweet counts
- Category labels (optional)
- Explore feed below

### Bookmarks (`/bookmarks`)
- Saved tweets list, infinite scroll
- Empty state: "Save tweets for later"

### Settings
- **`/settings/profile`** — Edit avatar, header, display name, bio, location, website, birth date
- **`/settings/account`** — Email, password change
- **`/settings/display`** — Theme toggle (dark/light)

### Mobile (< 768px)
- Bottom navigation bar: Home, Search, Notifications, Profile
- No left/right sidebars
- Compose via floating action button (bottom-right)
- Full-screen compose modal

---

## D. Design System

### Color Palette

**Dark theme (default):**
```
--bg-primary:     #000000
--bg-secondary:   #16181C
--bg-tertiary:    #1D1F23
--bg-hover:       #080808
--border:         #2F3336
--text-primary:   #E7E9EA
--text-secondary: #71767B
--accent:         #1D9BF0
--accent-hover:   #1A8CD8
--like:           #F91880
--retweet:        #00BA7C
--danger:         #F4212E
--overlay:        rgba(91, 112, 131, 0.4)
```

**Light theme:**
```
--bg-primary:     #FFFFFF
--bg-secondary:   #F7F9F9
--bg-tertiary:    #EFF3F4
--bg-hover:       #F7F7F7
--border:         #EFF3F4
--text-primary:   #0F1419
--text-secondary: #536471
--accent:         #1D9BF0
--accent-hover:   #1A8CD8
--like:           #F91880
--retweet:        #00BA7C
--danger:         #F4212E
--overlay:        rgba(0, 0, 0, 0.4)
```

### Typography

System font stack:
```css
font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
```

Scale:
| Token    | Size  | Weight | Usage                    |
|----------|-------|--------|--------------------------|
| xs       | 13px  | 400    | Timestamps, metadata     |
| sm       | 14px  | 400    | Secondary text           |
| base     | 15px  | 400    | Body text, tweets        |
| lg       | 17px  | 700    | Section headers          |
| xl       | 20px  | 700    | Page titles              |
| 2xl      | 23px  | 700    | Tweet detail text        |
| 3xl      | 31px  | 800    | Hero/feature text        |

### Component Catalog

**Buttons:**
| Variant   | Background       | Text         | Border       | Usage              |
|-----------|------------------|--------------|--------------|--------------------|
| Primary   | `--accent`       | `#FFFFFF`    | none         | Tweet, Follow      |
| Secondary | transparent      | `--accent`   | `--accent`   | Edit Profile       |
| Danger    | `--danger`       | `#FFFFFF`    | none         | Delete, Unfollow   |
| Ghost     | transparent      | `--text-secondary` | none   | Icon buttons       |

All buttons: rounded-full, h-9 (36px) default, h-[52px] for primary CTA.

**Inputs:**
- Floating label pattern (label moves up on focus/filled)
- Border: `--border`, focus: `--accent`
- Rounded-md (4px)

**Avatars:**
| Size | Dimensions | Usage                  |
|------|------------|------------------------|
| xs   | 20x20      | Inline mentions        |
| sm   | 32x32      | Notifications          |
| md   | 40x40      | Tweet cards, nav       |
| lg   | 48x48      | User lists             |
| xl   | 68x68      | Profile (mobile)       |
| 2xl  | 134x134    | Profile (desktop)      |

All avatars: rounded-full, object-cover, border-2 on profile sizes.

**Tweet Card:**
- Padding: 16px
- Bottom border: 1px `--border`
- Hover: `--bg-hover` background
- Layout: avatar left (40px) + content right
- Content: name + @username + · + relative time, tweet text, media grid, action bar
- Action bar: reply, retweet, like, bookmark, share — spaced evenly
- **"More" menu** (three-dot `MoreHorizontal` icon, top-right of card):
  - Own tweets: Delete tweet, Pin to profile (future)
  - Other users' tweets: Follow/Unfollow @user, Mute @user, Report tweet
  - Implemented as a dropdown menu (`dropdown-menu.tsx`)

**Modals:**
- Centered overlay with `--overlay` backdrop
- Max-width: 600px, rounded-2xl
- Close button (X) top-left
- Animate: fade in + scale up

### Layout & Breakpoints

| Breakpoint | Width       | Layout                           |
|------------|-------------|----------------------------------|
| Mobile     | < 768px     | Single column, bottom nav        |
| Tablet     | 768-1279px  | Sidebar (icon-only) + main       |
| Desktop    | >= 1280px   | Full 3-column layout             |

Sidebar widths: 275px (desktop full), 68px (tablet icon-only).

### Icons
Use **lucide-react** for all icons. Key mappings:
- Home: `Home` / `House`
- Search: `Search`
- Notifications: `Bell`
- Bookmarks: `Bookmark`
- Profile: `User`
- Settings: `Settings`
- Tweet: `Feather`
- Like: `Heart`
- Retweet: `Repeat2`
- Reply: `MessageCircle`
- Share: `Share`
- More: `MoreHorizontal`
- Close: `X`
- Back: `ArrowLeft`
- Media: `Image`
- Verified: `BadgeCheck`

### Animations

| Animation         | Implementation                          | Duration |
|-------------------|-----------------------------------------|----------|
| Like heart        | Scale bounce (1 → 1.2 → 1) + fill red  | 300ms    |
| Modal open        | Fade in + translateY(20px → 0)          | 200ms    |
| Modal close       | Fade out + translateY(0 → 20px)         | 150ms    |
| Skeleton shimmer  | Linear gradient sweep left→right        | 1.5s loop |
| Optimistic toggle | Instant color change, revert on error   | 0ms      |
| Page transition   | Fade in                                 | 150ms    |
| New tweet banner  | Slide down from top                     | 200ms    |
| Toast             | Slide up from bottom + fade             | 200ms    |

---

## E. Real-time Features

### Supabase Realtime Channels

| Channel                  | Event      | Payload              | UI Update                        |
|--------------------------|------------|----------------------|----------------------------------|
| `feed:{userId}`          | INSERT     | New tweet            | "Show N new tweets" banner       |
| `notifications:{userId}` | INSERT    | New notification     | Badge count increment            |
| `tweet:{tweetId}`        | UPDATE     | Updated counts       | Refresh engagement counters      |

### Optimistic Updates

All engagement actions use `useOptimistic` for instant UI feedback:

```
toggleLike    → immediately flip heart color + increment/decrement count
toggleRetweet → immediately flip retweet color + increment/decrement count
toggleBookmark → immediately flip bookmark color + increment/decrement count
toggleFollow  → immediately swap Follow/Following button state + update counts
```

On server error: revert to previous state + show toast error.

### Toast Behavior

Managed by `toast-provider.tsx`:
- Auto-dismiss after 3 seconds
- Stack from bottom of viewport
- Max 3 visible at once (oldest dismissed when 4th arrives)
- Types: success (green), error (red), info (blue)

---

## F. File & Folder Structure

```
twitterclone/
├── app/
│   ├── layout.tsx                          # Root layout (providers, fonts, metadata)
│   ├── globals.css                         # Tailwind imports + CSS custom properties
│   ├── loading.tsx                         # Global loading skeleton
│   ├── error.tsx                           # Global error boundary
│   ├── not-found.tsx                       # 404 page
│   │                                       # NOTE: No app/page.tsx — middleware redirects / to /home or /login
│   │
│   ├── (auth)/                             # Auth group (centered card layout)
│   │   ├── layout.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   └── complete-profile/
│   │       └── page.tsx
│   │
│   ├── (main)/                             # Main app group (3-column layout)
│   │   ├── layout.tsx                      # Sidebar + main + right sidebar
│   │   ├── home/
│   │   │   └── page.tsx                    # Home feed
│   │   ├── explore/
│   │   │   └── page.tsx                    # Trending + explore feed
│   │   ├── search/
│   │   │   └── page.tsx                    # Search results (tabs: top/latest/people)
│   │   ├── notifications/
│   │   │   └── page.tsx                    # Notifications (tabs: all/mentions)
│   │   ├── bookmarks/
│   │   │   └── page.tsx                    # Bookmarks list
│   │   ├── settings/
│   │   │   ├── layout.tsx
│   │   │   ├── profile/
│   │   │   │   └── page.tsx
│   │   │   ├── account/
│   │   │   │   └── page.tsx
│   │   │   └── display/
│   │   │       └── page.tsx
│   │   └── [username]/                     # IMPORTANT: Dynamic catch-all — see "Reserved Slugs" note below
│   │       ├── page.tsx                    # User profile
│   │       ├── followers/
│   │       │   └── page.tsx
│   │       ├── following/
│   │       │   └── page.tsx
│   │       └── status/
│   │           └── [tweetId]/
│   │               └── page.tsx            # Tweet detail / thread
│   │
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts                    # Supabase OAuth callback
│   │
│   └── api/
│       └── upload/
│           └── route.ts                    # Media upload endpoint
│
├── actions/
│   ├── auth.ts                             # signUp, signIn, signOut, completeProfile
│   ├── tweet.ts                            # createTweet, deleteTweet, getTweet, getThread
│   ├── feed.ts                             # getHomeFeed, getExploreFeed
│   ├── user.ts                             # getProfile, updateProfile, checkUsername
│   ├── follow.ts                           # toggleFollow, checkFollowStatus, getFollowers, getFollowing
│   ├── engagement.ts                       # toggleLike, toggleRetweet, toggleBookmark, getInteractionState
│   ├── notification.ts                     # getNotifications, markAsRead, markAllAsRead, getUnreadCount
│   ├── search.ts                           # searchTweets, searchUsers
│   └── trending.ts                         # getTrending
│
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── textarea.tsx
│   │   ├── avatar.tsx
│   │   ├── modal.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── tabs.tsx
│   │   ├── skeleton.tsx
│   │   ├── toast.tsx
│   │   ├── spinner.tsx
│   │   ├── empty-state.tsx
│   │   └── char-counter.tsx
│   │
│   ├── layout/
│   │   ├── sidebar.tsx                     # Left sidebar navigation
│   │   ├── sidebar-link.tsx                # Individual nav link
│   │   ├── right-sidebar.tsx               # Right sidebar (trending + who to follow)
│   │   ├── mobile-nav.tsx                  # Bottom navigation (mobile)
│   │   ├── header.tsx                      # Top header bar per page
│   │   └── theme-provider.tsx              # Dark/light theme context
│   │
│   ├── tweet/
│   │   ├── tweet-card.tsx                  # Tweet in feed
│   │   ├── tweet-detail.tsx                # Expanded tweet view
│   │   ├── tweet-actions.tsx               # Reply/retweet/like/bookmark bar
│   │   ├── tweet-media.tsx                 # Media grid (1-4 images)
│   │   ├── compose-tweet.tsx               # Compose box (inline)
│   │   ├── compose-modal.tsx               # Compose modal
│   │   ├── tweet-thread.tsx                # Thread display (ancestors + replies)
│   │   ├── tweet-more-menu.tsx             # Three-dot dropdown (delete/follow/mute/report)
│   │   └── quoted-tweet.tsx                # Embedded quoted tweet
│   │
│   ├── feed/
│   │   ├── feed-list.tsx                   # Infinite scroll tweet list
│   │   ├── new-tweets-banner.tsx           # "Show N new tweets" banner
│   │   └── feed-skeleton.tsx               # Loading skeleton for feed
│   │
│   ├── user/
│   │   ├── profile-header.tsx              # Header image + avatar + info
│   │   ├── profile-tabs.tsx                # Tweets/Replies/Likes/Media tabs
│   │   ├── user-card.tsx                   # User in list (followers, search)
│   │   ├── follow-button.tsx               # Follow/Unfollow button
│   │   ├── edit-profile-modal.tsx          # Edit profile form modal
│   │   └── who-to-follow.tsx               # Suggested users widget (see algorithm below)
│   │
│   ├── notification/
│   │   ├── notification-item.tsx           # Single notification row
│   │   ├── notification-list.tsx           # Notification feed
│   │   └── notification-tabs.tsx           # All / Mentions filter tabs
│   │
│   ├── search/
│   │   ├── search-input.tsx                # Search bar
│   │   ├── search-results.tsx              # Combined results display
│   │   └── trending-list.tsx               # Trending hashtags list
│   │
│   ├── auth/
│   │   ├── login-form.tsx                  # Email + password login form
│   │   ├── register-form.tsx               # Registration form
│   │   ├── oauth-buttons.tsx               # Google + GitHub OAuth buttons
│   │   └── complete-profile-form.tsx       # Username setup form
│   │
│   └── providers/
│       ├── supabase-provider.tsx            # Supabase client context
│       ├── theme-provider.tsx               # Theme context + toggle
│       └── toast-provider.tsx               # Toast notification context
│
├── hooks/
│   ├── use-current-user.ts                 # Get authenticated user
│   ├── use-infinite-scroll.ts              # Intersection observer for pagination
│   ├── use-optimistic-action.ts            # Optimistic update helper
│   ├── use-realtime.ts                     # Supabase realtime subscription
│   └── use-media-upload.ts                 # File upload with preview
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                       # Browser Supabase client
│   │   ├── server.ts                       # Server Supabase client (cookies)
│   │   └── middleware.ts                   # Supabase auth middleware helper
│   ├── prisma.ts                           # Prisma client singleton
│   ├── rate-limit.ts                       # In-memory sliding window rate limiter
│   ├── validators.ts                       # Zod schemas (tweet, user, etc.)
│   ├── utils.ts                            # formatDate, cn(), etc.
│   └── constants.ts                        # MAX_TWEET_LENGTH, PAGE_SIZE, RESERVED_SLUGS, etc.
│
├── types/
│   ├── index.ts                            # Re-export all types
│   ├── user.ts                             # User, UserProfile, UserCard types
│   ├── tweet.ts                            # Tweet, TweetWithAuthor, Thread types
│   ├── notification.ts                     # Notification types
│   └── common.ts                           # CursorPagination, ApiResponse, etc.
│
├── prisma/
│   ├── schema.prisma                       # Prisma schema (from Section A)
│   └── migrations/                         # Auto-generated migrations
│
├── public/
│   ├── logo.svg                            # App logo
│   └── default-avatar.png                  # Default user avatar
│
├── __tests__/
│   ├── actions/
│   │   ├── tweet.test.ts
│   │   ├── feed.test.ts
│   │   ├── engagement.test.ts
│   │   └── follow.test.ts
│   ├── components/
│   │   ├── tweet-card.test.tsx
│   │   ├── compose-tweet.test.tsx
│   │   └── follow-button.test.tsx
│   └── lib/
│       └── validators.test.ts
│
├── middleware.ts                            # Next.js middleware (auth routing)
├── next.config.ts                          # Next.js config
├── tailwind.config.ts                      # Tailwind config (theme, colors)
├── tsconfig.json
├── package.json
├── .env.local                              # Environment variables (not committed)
├── .gitignore
├── CLAUDE.md
└── spec.md                                 # This file
```

### Reserved Slugs (`[username]` Route Guard)

The `[username]` dynamic segment at `app/(main)/[username]/` is a catch-all that will match
ANY path not handled by a sibling route. Since Next.js resolves static routes before dynamic ones,
`/home`, `/explore`, `/search`, `/notifications`, `/bookmarks`, and `/settings` are safe because
they are explicit folders alongside `[username]`. However, we must still guard against:

1. **Users registering reserved usernames** — the `checkUsername` action and `signUpWithEmail`/`completeProfile`
   must reject usernames that match reserved slugs.
2. **Reserved slug list** (defined in `lib/constants.ts`):
   ```
   home, explore, search, notifications, bookmarks, settings, auth, api,
   login, register, complete-profile, about, help, tos, privacy, admin
   ```
3. The `[username]/page.tsx` server component must call `getProfile(username)` and return `notFound()`
   if no user exists — this is the final safety net.

### next/image Remote Patterns

Supabase Storage URLs must be whitelisted in `next.config.ts` or all avatars and media will fail to load:

```typescript
// next.config.ts
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};
```

This must be configured in Phase 1 (Foundation).

---

## G. Auth Flow & Middleware

### Next.js Middleware (`middleware.ts`)

**Session Refresh (CRITICAL):** The middleware MUST call `supabase.auth.getUser()` on every
request to refresh the session token. Without this, Supabase Auth sessions expire silently
after the JWT lifetime (default 1 hour) and users get logged out unexpectedly. This is a
requirement for Supabase Auth with SSR — the `@supabase/ssr` package handles cookie
refresh automatically when `getUser()` is called in the middleware.

```
Root redirect:
  / → /home (if authenticated)
  / → /login (if unauthenticated)

Public routes (no auth required):
  /login, /register, /auth/callback

Semi-public routes (viewable without auth):
  /[username], /[username]/status/[tweetId]

Protected routes (redirect to /login if unauthenticated):
  /home, /notifications, /bookmarks, /settings/*, /complete-profile

Auth redirect (redirect to /home if already authenticated):
  /login, /register
```

### Email Registration Flow

1. User fills register form (email, password, username, displayName)
2. `signUpWithEmail` action:
   a. Validate with Zod
   b. Check username availability
   c. Call `supabase.auth.signUp()`
   d. Create user row in `users` table via service role
3. Supabase sends confirmation email
4. User clicks confirmation link → `/auth/callback` → redirect to `/home`

### OAuth Flow

1. User clicks "Continue with Google/GitHub"
2. `signInWithOAuth` redirects to provider
3. Provider redirects back to `/auth/callback`
4. Callback handler exchanges code for session
5. Check if user row exists in `users` table:
   - **Yes**: redirect to `/home`
   - **No**: redirect to `/complete-profile`
6. On `/complete-profile`, user sets username + display name
7. `completeProfile` action creates user row, redirects to `/`

---

## H. Performance Strategy

### Database
- **Cursor-based pagination** on all list endpoints using `createdAt` + `id` as cursor (no offset)
- **Denormalized counts** on tweets and users to avoid COUNT queries
- **GIN indexes** on tsvector columns for full-text search
- **Composite indexes** on foreign keys used in WHERE + ORDER BY
- **Connection pooling** via Supabase (PgBouncer on port 6543)

### Caching
- **Trending hashtags**: cached 5 minutes (ISR or in-memory cache)
- **User profiles**: cache-control `stale-while-revalidate` for public profiles
- **Home feed**: no cache (personalized, always fresh)
- **Static assets**: immutable cache headers via Next.js

### Client-Side
- **Optimistic updates** for all engagement actions (instant feedback)
- **Infinite scroll** with intersection observer (load 20 tweets per page)
- **Image lazy loading** via `next/image` with blur placeholder
- **Bundle splitting** via Next.js App Router (per-route chunks)

---

## I. Environment Variables

```env
# .env.local

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Database (Prisma)
DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## J. Implementation Order

### Phase 1: Foundation (Days 1-2)
- Initialize Next.js 15 project with TypeScript
- Configure Tailwind CSS with theme variables
- Set up Supabase project (database, auth, storage)
- Set up Prisma with schema, run initial migration
- Create Supabase clients (browser + server)
- Set up environment variables
- Configure `next.config.ts` with Supabase Storage remote image patterns
- Create base layout components (sidebar, right sidebar, mobile nav)

### Phase 2: Authentication (Days 3-4)
- Implement Next.js middleware for route protection
- Build login page + form
- Build register page + form
- Set up OAuth providers (Google, GitHub)
- Build OAuth callback handler
- Build complete-profile page for OAuth users
- Add `useCurrentUser` hook

### Phase 3: User Profiles (Days 4-5)
- Build profile page with header, avatar, info
- Implement profile tabs (tweets/replies/likes/media)
- Build edit profile modal
- Implement avatar + header image upload
- Build user card component

### Phase 4: Core Tweet System (Days 5-7)
- Build tweet card component
- Build compose tweet (inline + modal)
- Implement createTweet server action with hashtag extraction
- Implement deleteTweet (soft delete)
- Build media upload for tweets
- Build tweet media grid component
- Set up database triggers for denormalized counts

### Phase 5: Feed (Days 7-8)
- Implement home feed (cursor-paginated, chronological)
- Build infinite scroll with intersection observer
- Build feed loading skeleton
- Implement explore feed
- Add empty states

### Phase 6: Engagement (Days 8-10)
- Implement toggleLike with optimistic update
- Implement toggleRetweet with optimistic update
- Implement toggleBookmark with optimistic update
- Build tweet action bar with animations
- Implement batch interaction state check
- Build bookmarks page

### Phase 7: Follow System (Days 10-11)
- Implement toggleFollow with optimistic update
- Build follow button component
- Build followers/following pages
- Implement "Who to Follow" suggestions widget
- Update feed to filter by followed users

### Phase 8: Threads & Replies (Days 11-13)
- Build tweet detail page
- Implement getThread (ancestors + replies)
- Build thread display component
- Build reply compose
- Build quoted tweet embed

### Phase 9: Polish & Deploy (Days 13-16)
- Dark/light theme toggle
- Mobile responsive polish
- Error boundaries + loading states everywhere
- Write tests for critical paths
- Final QA pass + deploy to Vercel

---

### STRETCH GOALS (Phases 10-11)

> Phases 10-11 are stretch goals. A polished clone with tweets, feed, profiles, follows,
> engagement, threads, and bookmarks is far more impressive than one that has everything
> but nothing polished. Only proceed here after the core experience is solid.

### Phase 10: Notifications (stretch)
- Create notifications on engagement/follow/mention events
- Build notification items (per type)
- Build notifications page with tabs
- Implement mark as read
- Add unread count badge to nav

### Phase 11: Search, Trending & Real-time (stretch)
- Set up full-text search (tsvector + GIN index)
- Build search page with tabs
- Implement searchTweets + searchUsers
- Build trending hashtags widget
- Build explore page
- Cache trending results (5 min)
- Set up Supabase Realtime channels
- Implement "new tweets" banner on home feed
- Real-time notification badge updates
