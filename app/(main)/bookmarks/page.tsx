import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/header";
import { BookmarksFeed } from "@/components/feed/bookmarks-feed";
import { getBookmarks } from "@/actions/engagement";

export default async function BookmarksPage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect("/login");
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { id: true, username: true, displayName: true, avatarUrl: true },
  });

  if (!currentUser) {
    redirect("/complete-profile");
  }

  const initialData = await getBookmarks();

  return (
    <div>
      <Header title="Bookmarks" subtitle={`@${currentUser.username}`} />
      <BookmarksFeed initialData={initialData} currentUser={currentUser} />
    </div>
  );
}
