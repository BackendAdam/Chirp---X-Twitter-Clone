import { SearchInput } from "@/components/search/search-input";
import { SearchResults } from "@/components/search/search-results";
import { searchTweets, searchTweetsLatest, searchUsers } from "@/actions/search";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/ui/empty-state";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";

  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  let currentUser = null;
  if (authUser) {
    currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
  }

  // Show empty search page if no query
  if (!query) {
    return (
      <div>
        <div className="sticky top-0 z-10 bg-bg-primary/80 backdrop-blur-md px-4 py-2">
          <SearchInput />
        </div>
        <EmptyState
          title="Search Twitter"
          description="Search for tweets, people, or hashtags."
        />
      </div>
    );
  }

  // Fetch initial results for all tabs in parallel
  const [topResults, latestResults, peopleResultsRaw] = await Promise.all([
    searchTweets(query).catch(() => ({ data: [], nextCursor: null, hasMore: false } as Awaited<ReturnType<typeof searchTweets>>)),
    searchTweetsLatest(query).catch(() => ({ data: [], nextCursor: null, hasMore: false } as Awaited<ReturnType<typeof searchTweetsLatest>>)),
    searchUsers(query).catch(() => ({ data: [], nextCursor: null, hasMore: false } as Awaited<ReturnType<typeof searchUsers>>)),
  ]);

  // Enrich people results with isFollowing state
  let peopleResults: typeof peopleResultsRaw & { data: (typeof peopleResultsRaw.data[number] & { isFollowing: boolean })[] };

  if (currentUser && peopleResultsRaw.data.length > 0) {
    const userIds = peopleResultsRaw.data.map((u) => u.id);
    const following = await prisma.follow.findMany({
      where: {
        followerId: currentUser.id,
        followingId: { in: userIds },
      },
      select: { followingId: true },
    });
    const followingSet = new Set(following.map((f) => f.followingId));

    peopleResults = {
      ...peopleResultsRaw,
      data: peopleResultsRaw.data.map((u) => ({
        ...u,
        isFollowing: followingSet.has(u.id),
      })),
    };
  } else {
    peopleResults = {
      ...peopleResultsRaw,
      data: peopleResultsRaw.data.map((u) => ({ ...u, isFollowing: false })),
    };
  }

  return (
    <div>
      <div className="sticky top-0 z-10 bg-bg-primary/80 backdrop-blur-md px-4 py-2">
        <SearchInput initialQuery={query} />
      </div>
      <SearchResults
        query={query}
        initialTopResults={topResults}
        initialLatestResults={latestResults}
        initialPeopleResults={peopleResults}
        currentUser={currentUser}
      />
    </div>
  );
}
