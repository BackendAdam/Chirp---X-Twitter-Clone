import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { getFollowing } from "@/actions/follow";
import { Header } from "@/components/layout/header";
import { FollowersList } from "@/components/user/followers-list";

interface FollowingPageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: FollowingPageProps) {
  const { username } = await params;
  return { title: `People @${username} follows` };
}

export default async function FollowingPage({ params }: FollowingPageProps) {
  const { username } = await params;

  const user = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true, displayName: true, username: true },
  });

  if (!user) notFound();

  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  const initialData = await getFollowing(user.id);

  return (
    <div>
      <Header
        title="Following"
        showBackButton
        subtitle={`@${user.username}`}
      />
      <FollowersList
        userId={user.id}
        initialData={initialData.data}
        initialCursor={initialData.nextCursor}
        initialHasMore={initialData.hasMore}
        currentUserId={authUser?.id ?? null}
        type="following"
      />
    </div>
  );
}
