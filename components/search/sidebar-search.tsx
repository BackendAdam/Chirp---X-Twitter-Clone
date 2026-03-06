"use client";

import { useRouter } from "next/navigation";
import { useState, useCallback } from "react";
import { Search } from "lucide-react";

export function SidebarSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = query.trim();
      if (trimmed) {
        router.push(`/search?q=${encodeURIComponent(trimmed)}`);
        setQuery("");
      }
    },
    [query, router]
  );

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center gap-3 bg-bg-secondary rounded-full px-4 py-2.5 focus-within:bg-bg-primary focus-within:ring-1 focus-within:ring-accent transition-all">
        <Search size={18} className="text-text-secondary shrink-0" />
        <input
          type="text"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-transparent text-[15px] text-text-primary placeholder:text-text-secondary outline-none w-full"
        />
      </div>
    </form>
  );
}
