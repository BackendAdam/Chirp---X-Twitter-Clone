import { FeedSkeleton } from "@/components/feed/feed-skeleton";

export default function ExploreLoading() {
  return (
    <div>
      <div className="sticky top-0 z-10 h-[53px] bg-bg-primary/80 backdrop-blur-md border-b border-border-default flex items-center px-4">
        <div className="animate-shimmer h-11 flex-1 rounded-full" />
      </div>
      <FeedSkeleton count={5} />
    </div>
  );
}
