import { FeedSkeleton } from "@/components/feed/feed-skeleton";

export default function HomeLoading() {
  return (
    <div>
      <div className="sticky top-0 z-10 h-[53px] bg-bg-primary/80 backdrop-blur-md border-b border-border-default" />
      <FeedSkeleton count={5} />
    </div>
  );
}
