export default function ProfileLoading() {
  return (
    <div>
      {/* Header */}
      <div className="sticky top-0 z-10 h-[53px] bg-bg-primary/80 backdrop-blur-md border-b border-border-default flex items-center gap-4 px-4">
        <div className="animate-shimmer h-6 w-32 rounded" />
      </div>
      {/* Banner */}
      <div className="w-full animate-shimmer" style={{ aspectRatio: "3/1" }} />
      {/* Avatar + buttons row */}
      <div className="relative px-4">
        <div className="absolute -top-[34px] tablet:-top-[68px]">
          <div className="animate-shimmer h-[68px] w-[68px] tablet:h-[134px] tablet:w-[134px] rounded-full border-4 border-bg-primary" />
        </div>
        <div className="flex justify-end pt-3 pb-3 min-h-[36px] tablet:min-h-[68px]">
          <div className="animate-shimmer h-9 w-[110px] rounded-full" />
        </div>
      </div>
      {/* Profile info */}
      <div className="px-4 pb-4 space-y-3">
        <div className="animate-shimmer h-6 w-40 rounded" />
        <div className="animate-shimmer h-4 w-24 rounded" />
        <div className="animate-shimmer h-4 w-full rounded" />
        <div className="flex gap-4">
          <div className="animate-shimmer h-4 w-24 rounded" />
          <div className="animate-shimmer h-4 w-24 rounded" />
        </div>
      </div>
      {/* Tabs */}
      <div className="flex w-full border-b border-border-default">
        {["Posts", "Replies", "Likes", "Media"].map((t) => (
          <div key={t} className="flex-1 py-4 flex justify-center">
            <div className="animate-shimmer h-4 w-12 rounded" />
          </div>
        ))}
      </div>
      {/* Tweet skeletons */}
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex gap-3 p-4 border-b border-border-default">
          <div className="animate-shimmer h-10 w-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="flex gap-2">
              <div className="animate-shimmer h-4 w-24 rounded" />
              <div className="animate-shimmer h-4 w-16 rounded" />
            </div>
            <div className="animate-shimmer h-4 w-full rounded" />
            <div className="animate-shimmer h-4 w-3/4 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
