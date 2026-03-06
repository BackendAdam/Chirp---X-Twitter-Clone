import { FeedSkeleton } from "@/components/feed/feed-skeleton";

export default function SearchLoading() {
  return (
    <div>
      <div className="sticky top-0 z-10 bg-bg-primary/80 backdrop-blur-md border-b border-border-default">
        <div className="h-[53px] flex items-center px-4 gap-3">
          <div className="animate-shimmer h-11 flex-1 rounded-full" />
        </div>
        <div className="flex w-full border-b border-border-default">
          <div className="flex-1 py-4 flex justify-center"><div className="animate-shimmer h-4 w-8 rounded" /></div>
          <div className="flex-1 py-4 flex justify-center"><div className="animate-shimmer h-4 w-12 rounded" /></div>
          <div className="flex-1 py-4 flex justify-center"><div className="animate-shimmer h-4 w-12 rounded" /></div>
        </div>
      </div>
      <FeedSkeleton count={5} />
    </div>
  );
}
