"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TweetMediaProps {
  mediaUrls: string[];
}

export function TweetMedia({ mediaUrls }: TweetMediaProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const count = mediaUrls.length;

  useEffect(() => {
    if (viewerIndex === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewerIndex(null);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [viewerIndex]);

  if (count === 0) return null;

  const openViewer = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setViewerIndex(index);
  };

  const gridClass = cn(
    "mt-3 overflow-hidden rounded-2xl border border-border-default",
    count === 1 && "grid grid-cols-1",
    count === 2 && "grid grid-cols-2 gap-0.5",
    count === 3 && "grid grid-cols-2 grid-rows-2 gap-0.5",
    count === 4 && "grid grid-cols-2 grid-rows-2 gap-0.5"
  );

  return (
    <>
      <div className={gridClass}>
        {mediaUrls.map((url, i) => {
          const isFirstOf3 = count === 3 && i === 0;
          return (
            <button
              key={i}
              type="button"
              className={cn(
                "relative cursor-pointer overflow-hidden",
                count === 1 && "max-h-[510px] aspect-[16/9]",
                count === 2 && "aspect-square",
                count === 3 && (isFirstOf3 ? "row-span-2 aspect-[1/2]" : "aspect-square"),
                count === 4 && "aspect-square"
              )}
              onClick={(e) => openViewer(i, e)}
              aria-label={`View image ${i + 1}`}
            >
              <Image
                src={url}
                alt={`Tweet image ${i + 1}`}
                fill
                className="object-cover"
                sizes={count === 1 ? "100vw" : "50vw"}
              />
            </button>
          );
        })}
      </div>

      {viewerIndex !== null &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90"
            onClick={() => setViewerIndex(null)}
          >
            <button
              onClick={() => setViewerIndex(null)}
              className="absolute top-4 left-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 hover:bg-black/80 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="h-5 w-5 text-white" />
            </button>
            <Image
              src={mediaUrls[viewerIndex]}
              alt={`Media ${viewerIndex + 1}`}
              width={1200}
              height={900}
              className="max-h-[90vh] max-w-[90vw] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </>
  );
}
