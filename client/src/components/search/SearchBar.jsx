import React, { useEffect, useRef, useState } from "react";

import useDebounce from "../../hooks/useDebounce";
import useInfiniteSearchUsers from "../../hooks/useInfiniteSearchUser";

import { Search, X } from "lucide-react";

import SearchDropdown from "./SearchDropdown";

import useRecentSearches from "../../hooks/useRecentSearches";
import RecentSearches from "./RecentSearches";

const SearchBar = ({ autoFocus = false, onClosePanel }) => {
  const wrappedRef = useRef(null);

  const [query, setQuery] = useState("");

  const debouncedQuery = useDebounce(query);

  const { data, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage, } = useInfiniteSearchUsers(debouncedQuery);

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Merge all fetched pages.
  const users = data?.pages?.flatMap((page) => page?.data?.users ?? []) ?? [];

  const closeSearch = () => {
    setQuery("");
    setIsSearchFocused(false);
    onClosePanel?.();
  };
  const { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches, } = useRecentSearches();

  useEffect(() => {
    const handleClick = (event) => {
      if (wrappedRef.current && !wrappedRef.current.contains(event.target)) {
        closeSearch();
      }
    };

    const handleEsc = (event) => {
      if (event.key === "Escape") {
        closeSearch();
      }
    };

    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleEsc);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <div ref={wrappedRef} className="relative w-full max-w-none md:max-w-sm">
      {/* SEARCH INPUT */}
      <div className="relative flex w-full items-center gap-2 rounded-xl border border-white/5 bg-zinc-900 px-3 py-2">
        <Search size={18} className="shrink-0 text-zinc-500" />

        <input
          autoFocus={autoFocus}
          value={query}
          onFocus={() => setIsSearchFocused(true)}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent pr-8 text-sm text-white outline-none placeholder:text-zinc-500"
          placeholder="Search username..."
        />

        {(query || onClosePanel) && (
          <button
            type="button"
            onClick={closeSearch}
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-zinc-400 transition hover:bg-white/10 hover:text-white active:scale-90"
            aria-label="Clear search"
          >
            <X size={17} />
          </button>
        )}
      </div>

      {/* RECENT SEARCHES */}
      {isSearchFocused && !query.trim() && recentSearches.length > 0 && (
        <RecentSearches
          users={recentSearches}
          onRemove={removeRecentSearch}
          onClear={clearRecentSearches}
          onSelect={closeSearch}
          onUserSelect={addRecentSearch}
        />
      )}

      {/* SEARCH RESULTS */}
      {query.trim() && (
        <SearchDropdown onUserSelect={addRecentSearch} users={users} loading={isLoading} error={isError ? error : null} isFetchingNextPage={isFetchingNextPage} hasNextPage={hasNextPage} fetchNextPage={fetchNextPage} onClose={closeSearch} />
      )}
    </div>
  );
};

export default SearchBar;
