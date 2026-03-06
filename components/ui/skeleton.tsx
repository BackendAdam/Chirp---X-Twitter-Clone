import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "circle" | "card";
}

function SkeletonBase({ className }: { className?: string }) {
  return <div className={cn("animate-shimmer rounded", className)} />;
}

function SkeletonCard() {
  return (
    <div className="flex gap-3 p-4 border-b border-border-default">
      <SkeletonBase className="h-10 w-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-3">
        <div className="flex gap-2">
          <SkeletonBase className="h-4 w-24" />
          <SkeletonBase className="h-4 w-16" />
        </div>
        <SkeletonBase className="h-4 w-full" />
        <SkeletonBase className="h-4 w-3/4" />
        <div className="flex gap-12 pt-2">
          <SkeletonBase className="h-4 w-8" />
          <SkeletonBase className="h-4 w-8" />
          <SkeletonBase className="h-4 w-8" />
          <SkeletonBase className="h-4 w-8" />
        </div>
      </div>
    </div>
  );
}

export function Skeleton({ className, variant = "text" }: SkeletonProps) {
  if (variant === "circle") {
    return <SkeletonBase className={cn("h-10 w-10 rounded-full", className)} />;
  }

  if (variant === "card") {
    return <SkeletonCard />;
  }

  return <SkeletonBase className={cn("h-4 w-full", className)} />;
}

export type { SkeletonProps };
