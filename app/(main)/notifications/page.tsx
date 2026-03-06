import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/header";
import { NotificationsFeed } from "@/components/notification/notifications-feed";
import { getNotifications } from "@/actions/notification";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  const allResult = await getNotifications(undefined, "all");

  return (
    <div>
      <Header title="Notifications" />
      <NotificationsFeed
        initialAll={allResult.data}
        initialAllCursor={allResult.nextCursor}
        initialAllHasMore={allResult.hasMore}
        currentUserId={authUser?.id}
      />
    </div>
  );
}
