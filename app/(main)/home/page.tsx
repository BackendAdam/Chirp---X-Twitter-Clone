import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/header";
import { HomeFeed } from "@/components/feed/home-feed";
import { getHomeFeed } from "@/actions/feed";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  let currentUser = null;
  if (authUser) {
    currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
  }

  // Fetch initial feed data
  let initialData = { data: [], nextCursor: null, hasMore: false } as Awaited<ReturnType<typeof getHomeFeed>>;
  try {
    initialData = await getHomeFeed();
  } catch {
    // Not authenticated or no data — show empty state
  }

  return (
    <div>
      <Header title="Home" />
      <HomeFeed currentUser={currentUser} initialData={initialData} />
    </div>
  );
}
