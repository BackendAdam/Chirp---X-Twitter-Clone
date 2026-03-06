import { Header } from "@/components/layout/header";
import { getExploreFeed } from "@/actions/feed";
import { getTrending } from "@/actions/trending";
import { ExploreFeed } from "@/components/feed/explore-feed";
import { TrendingSection } from "@/components/search/trending-section";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export default async function ExplorePage() {
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  let currentUser = null;
  if (authUser) {
    currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
  }

  const [initialData, trending] = await Promise.all([
    getExploreFeed().catch(() => ({ data: [], nextCursor: null, hasMore: false } as Awaited<ReturnType<typeof getExploreFeed>>)),
    getTrending().catch(() => []),
  ]);

  return (
    <div>
      <Header title="Explore" />
      {trending.length > 0 && (
        <TrendingSection hashtags={trending} />
      )}
      <ExploreFeed initialData={initialData} currentUser={currentUser} />
    </div>
  );
}
