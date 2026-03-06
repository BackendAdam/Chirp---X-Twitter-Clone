# Twitter Clone — CLAUDE.md

## Project Overview
Full-stack Twitter/X clone. Real-time social media platform with tweets, follows,
likes, retweets, notifications, and DMs.

## Tech Stack
- Next.js 16 (App Router) + TypeScript (strict mode)
- Supabase (Postgres, Auth, Realtime, Storage)
- Prisma 7 ORM (with `@prisma/adapter-pg` + `pg` driver)
- Tailwind CSS v4
- Deployed on Vercel

## Code Conventions
- Use functional components with hooks only
- Use server components by default; add 'use client' only when needed
- All data fetching via server actions or route handlers
- Use Zod for all input validation
- Every new feature must include basic tests
- Use ES modules, never CommonJS
- File naming: kebab-case for files, PascalCase for components
- Keep components under 150 lines; extract sub-components when larger
- After each task is finished, build the application, run the server (npm run start) and use playwright MCP to view UI components and verify that all features were correctly created.

## Commands
- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run lint` — lint with ESLint
- `npx prisma db push` — push schema changes
- `npx prisma generate` — regenerate Prisma client
- `npx prisma studio` — visual DB browser

## Architecture
- `/app` — Next.js App Router pages and layouts
- `/components` — Reusable UI components
- `/components/ui` — Base design system (buttons, inputs, modals)
- `/lib` — Utilities, Supabase client, Prisma client
- `/actions` — Server actions for data mutations
- `/types` — Shared TypeScript types
- `/prisma` — Schema and migrations

## Design Guidelines
- Match Twitter/X's current design language exactly
- Dark mode as default, light mode toggle
- Sidebar navigation on left (desktop), bottom nav (mobile)
- Feed as infinite scroll with optimistic updates
- Blue (#1D9BF0) as primary accent color

## Common Mistakes to Avoid
- Don't use `any` type — always define proper interfaces
- Don't fetch data in client components when server components work
- Don't skip loading/error states
- Don't hardcode user IDs — always use session
- Don't forget to handle empty states (no tweets, no followers, etc.)

## Prisma 7 Gotchas
- Prisma 7 no longer allows `url` in the schema `datasource` block — connection URL goes in `prisma.config.ts`
- `PrismaClient` requires a database adapter at construction time: use `@prisma/adapter-pg` with `pg.Pool`
- After changing the schema, always run `npx prisma generate` before building
- The `prisma.config.ts` file loads `.env.local` for the DATABASE_URL
- **PgBouncer vs Direct URL**: `DATABASE_URL` (port 6543) goes through PgBouncer and can hang with prepared statements. `DIRECT_URL` (port 5432) is the direct connection. `lib/prisma.ts` and `prisma.config.ts` both prefer `DIRECT_URL` when available.

## Auth Gotchas
- Supabase requires email confirmation by default — `signUp()` creates unconfirmed users who can't sign in
- Registration uses `admin.createUser({ email_confirm: true })` via the service role client to auto-confirm
- After admin user creation, must call `signInWithPassword()` on the regular client to set the session cookie
- The main layout (`app/(main)/layout.tsx`) fetches the real user session — no mock user
- Sign-out is available via dropdown menu on the sidebar user chip
- OAuth callback at `/auth/callback` checks for existing Prisma user row — new OAuth users go to `/complete-profile`

## Next.js 16 Notes
- The `middleware.ts` convention shows a deprecation warning ("use proxy instead") — non-blocking but will need migration eventually
- Tailwind v4 uses `@import "tailwindcss"` + `@config` directive in CSS instead of the old `@tailwind` directives

## Responsive Breakpoints
- Mobile: < 768px (sidebar hidden, bottom nav visible)
- Tablet: 768–1279px (icon-only sidebar 68px, no right sidebar)
- Desktop: >= 1280px (full sidebar 275px + right sidebar 350px)

## Tweet System Patterns
- **Cursor pagination**: format `"${createdAt.toISOString()}|${id}"` for stable ordering
- **Batch interaction state**: single query checks likes/retweets/bookmarks across multiple tweets
- **Denormalized counts**: `repliesCount`, `retweetsCount`, `likesCount`, `quotesCount`, `bookmarksCount` on Tweet model — must increment/decrement in transactions when creating/deleting
- **Soft delete**: `isDeleted` flag, not hard delete — preserves referential integrity
- **Optimistic updates**: new tweets prepended to feed client-side before revalidation
- **Content parsing**: regex-based @mentions, #hashtags, URLs in both `tweet-card.tsx` and `tweet-detail.tsx`
- **Thread view**: walks up to 20 ancestors via `parentTweetId` chain, shows connecting thread line
- **CharCounter thresholds**: yellow at 260+ chars (remaining <= 20), red at 280+ (remaining <= 0)
- **Server components for pages, client components for interactivity**: pages fetch initial data, pass to client feed/thread components
- Don't use `Math.random()` or `Date.now()` in server components — causes hydration mismatches

## Engagement System Patterns
- **`actions/engagement.ts`**: toggleLike, toggleRetweet, toggleBookmark — all use transactions to keep denormalized counts in sync
- **Optimistic hook**: `hooks/use-optimistic-action.ts` — saves pre-update state for rollback on error
- **Retweet interaction state**: `enrichFeedTweets` in `actions/feed.ts` must enrich nested `retweetOf` and `quoteTweet` objects with their own interaction state from the interaction map
- **currentUserId threading**: all pages must select `id` in currentUser and pass it through to FeedList → TweetCard for delete authorization
- **Delete authorization**: tweet-card only shows ··· Delete for own tweets (`isOwnTweet` check uses `currentUserId`)
- **revalidatePath**: engagement/tweet actions use `revalidatePath("/", "layout")` for broad cache invalidation across all routes
- **Quote tweets**: type="QUOTE" with `quoteTweetId` — compose modal embeds preview of quoted tweet
- **Bookmarks page**: `/bookmarks` with cursor pagination, uses `getBookmarks()` action