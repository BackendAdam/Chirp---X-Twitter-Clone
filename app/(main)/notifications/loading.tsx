function NotificationSkeleton() {
  return (
    <div className="flex gap-3 px-4 py-3 border-b border-border-default">
      <div className="animate-shimmer h-8 w-8 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="animate-shimmer h-4 w-32 rounded" />
        <div className="animate-shimmer h-4 w-full rounded" />
      </div>
    </div>
  );
}

export default function NotificationsLoading() {
  return (
    <div>
      <div className="sticky top-0 z-10 h-[53px] bg-bg-primary/80 backdrop-blur-md border-b border-border-default flex items-center px-4">
        <div className="animate-shimmer h-6 w-32 rounded" />
      </div>
      <div className="flex w-full border-b border-border-default">
        <div className="flex-1 py-4 flex justify-center"><div className="animate-shimmer h-4 w-8 rounded" /></div>
        <div className="flex-1 py-4 flex justify-center"><div className="animate-shimmer h-4 w-16 rounded" /></div>
      </div>
      {Array.from({ length: 6 }, (_, i) => (
        <NotificationSkeleton key={i} />
      ))}
    </div>
  );
}
