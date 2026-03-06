"use client";

import { useState } from "react";
import Image from "next/image";
import { cn, getInitials } from "@/lib/utils";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

interface AvatarProps {
  src?: string | null;
  alt: string;
  size?: AvatarSize;
  className?: string;
}

const sizeMap: Record<AvatarSize, number> = {
  xs: 20,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 68,
  "2xl": 134,
};

const sizeClasses: Record<AvatarSize, string> = {
  xs: "h-5 w-5 text-[8px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-[68px] w-[68px] text-xl",
  "2xl": "h-[134px] w-[134px] text-3xl",
};

export function Avatar({ src, alt, size = "md", className }: AvatarProps) {
  const [error, setError] = useState(false);
  const hasBorder = size === "xl" || size === "2xl";
  const dimension = sizeMap[size];

  if (!src || error) {
    return (
      <div
        className={cn(
          "rounded-full flex items-center justify-center bg-accent font-bold text-white shrink-0",
          sizeClasses[size],
          hasBorder && "border-[3px] border-bg-primary",
          className
        )}
      >
        {getInitials(alt)}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={dimension}
      height={dimension}
      onError={() => setError(true)}
      className={cn(
        "rounded-full object-cover shrink-0",
        sizeClasses[size],
        hasBorder && "border-[3px] border-bg-primary",
        className
      )}
    />
  );
}

export type { AvatarProps, AvatarSize };
