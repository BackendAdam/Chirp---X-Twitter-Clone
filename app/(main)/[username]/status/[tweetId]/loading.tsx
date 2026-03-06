export default function TweetDetailLoading() {
  return (
    <div>
      {/* Header */}
      <div className="sticky top-0 z-10 h-[53px] bg-bg-primary/80 backdrop-blur-md border-b border-border-default flex items-center gap-4 px-4">
        <div className="animate-shimmer h-5 w-5 rounded-full" />
        <div className="animate-shimmer h-6 w-16 rounded" />
      </div>
      {/* Tweet detail skeleton */}
      <div className="px-4 pt-3 space-y-3">
        <div className="flex items-center gap-3">
          <div className="animate-shimmer h-10 w-10 rounded-full shrink-0" />
          <div className="space-y-1.5">
            <div className="animate-shimmer h-4 w-28 rounded" />
            <div className="animate-shimmer h-3.5 w-20 rounded" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          <div className="animate-shimmer h-6 w-full rounded" />
          <div className="animate-shimmer h-6 w-3/4 rounded" />
        </div>
        <div className="animate-shimmer h-4 w-40 rounded mt-3" />
        <div className="border-t border-border-default pt-3 flex gap-6">
          <div className="animate-shimmer h-4 w-16 rounded" />
          <div className="animate-shimmer h-4 w-16 rounded" />
          <div className="animate-shimmer h-4 w-16 rounded" />
        </div>
      </div>
    </div>
  );
}
