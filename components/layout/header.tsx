"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

interface HeaderProps {
  title: string;
  showBackButton?: boolean;
  subtitle?: string;
  rightElement?: ReactNode;
}

export function Header({
  title,
  showBackButton = false,
  subtitle,
  rightElement,
}: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 h-[53px] px-4 bg-bg-primary/80 backdrop-blur-md">
      {showBackButton && (
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="flex items-center justify-center w-11 h-11 rounded-full hover:bg-bg-hover transition-colors duration-200 -ml-2 cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
      )}
      <div className="flex flex-col min-w-0">
        <h1 className="text-xl font-bold text-text-primary truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13px] text-text-secondary truncate">{subtitle}</p>
        )}
      </div>
      {rightElement && <div className="ml-auto">{rightElement}</div>}
    </header>
  );
}

export type { HeaderProps };
