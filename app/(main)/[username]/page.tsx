import { notFound } from "next/navigation";
import { getProfile, getUserTweets } from "@/actions/user";
import { Header } from "@/components/layout/header";
import { ProfileHeader } from "@/components/user/profile-header";
import { ProfileTabs } from "@/components/user/profile-tabs";
import { formatCount } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps) {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return { title: "Profile not found" };
  return {
    title: `${profile.displayName} (@${profile.username})`,
  };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const profile = await getProfile(username);

  if (!profile) notFound();

  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  let currentUser = null;
  if (authUser) {
    currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
  }

  const initialTweets = await getUserTweets(profile.id, "tweets");

  return (
    <div>
      <Header
        title={profile.displayName}
        showBackButton
        subtitle={`${formatCount(profile.tweetsCount)} posts`}
      />
      <ProfileHeader profile={profile} />
      <ProfileTabs
        userId={profile.id}
        initialTab="tweets"
        initialTweets={initialTweets.data}
        initialCursor={initialTweets.nextCursor}
        initialHasMore={initialTweets.hasMore}
        currentUser={currentUser}
      />
    </div>
  );
}
