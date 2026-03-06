import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { getThread, getTweet } from "@/actions/tweet";
import { Header } from "@/components/layout/header";
import { TweetThread } from "@/components/tweet/tweet-thread";

interface PageProps {
  params: Promise<{ username: string; tweetId: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  try {
    const { tweetId } = await params;
    const tweet = await getTweet(tweetId);

    if (!tweet) {
      return { title: "Post not found" };
    }

    const contentPreview = tweet.content
      ? tweet.content.length > 100
        ? tweet.content.slice(0, 100) + "…"
        : tweet.content
      : "Post";

    return {
      title: `${tweet.author.displayName} on Twitter Clone: "${contentPreview}"`,
    };
  } catch {
    return { title: "Post" };
  }
}

export default async function TweetDetailPage({ params }: PageProps) {
  const { tweetId } = await params;

  const thread = await getThread(tweetId);
  if (!thread) {
    notFound();
  }

  // Get current user for compose box
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  let currentUser: { id: string; username: string; displayName: string; avatarUrl: string | null } | null = null;
  if (authUser) {
    currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
    });
  }

  return (
    <>
      <Header title="Post" showBackButton />
      <TweetThread
        ancestors={thread.ancestors}
        tweet={thread.tweet}
        initialReplies={thread.replies}
        currentUser={currentUser}
      />
    </>
  );
}
