import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { MainShell } from "@/components/layout/main-shell";
import { RightSidebar } from "@/components/layout/right-sidebar";
import { getUnreadCount } from "@/actions/notification";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect("/login");
  }

  const [currentUser, { count: unreadNotifications }] = await Promise.all([
    prisma.user.findUnique({
      where: { id: authUser.id },
      select: { username: true, displayName: true, avatarUrl: true },
    }),
    getUnreadCount(),
  ]);

  if (!currentUser) {
    // Auth user exists but no profile row — send to complete profile
    redirect("/complete-profile");
  }

  return (
    <MainShell
      currentUser={currentUser}
      currentUserId={authUser.id}
      rightSidebar={<RightSidebar />}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </MainShell>
  );
}
