"use client";

import { useRouter } from "next/navigation";
import { useState, useCallback } from "react";
import { Search, X } from "lucide-react";

interface SearchInputProps {
  initialQuery?: string;
}

export function SearchInput({ initialQuery = "" }: SearchInputProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = query.trim();
      if (trimmed) {
        router.push(`/search?q=${encodeURIComponent(trimmed)}`);
      }
    },
    [query, router]
  );

  const handleClear = useCallback(() => {
    setQuery("");
  }, []);

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div className="flex items-center gap-3 bg-bg-secondary rounded-full px-4 py-2.5 focus-within:bg-bg-primary focus-within:ring-1 focus-within:ring-accent transition-all">
        <Search size={18} className="text-text-secondary shrink-0" />
        <input
          type="text"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-transparent text-[15px] text-text-primary placeholder:text-text-secondary outline-none w-full"
          autoFocus
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center justify-center w-[22px] h-[22px] rounded-full bg-accent text-white shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </form>
  );
}
