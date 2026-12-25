import React, { useEffect, useRef } from "react";

import SearchItem from "./SearchItem";

const SearchDropdown = ({users,loading,  error,  isFetchingNextPage,hasNextPage,fetchNextPage,onClose,onUserSelect,}) => {
  const observerRef = useRef(null);

  const loadMoreRef = useRef(null);

  useEffect(() => {
    const element = loadMoreRef.current;

    if (!element || !hasNextPage || isFetchingNextPage || loading || error) {
      return;
    }

    observerRef.current?.disconnect();

    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      {
        root: element.parentElement,
        rootMargin: "100px",
        threshold: 0,
      }
    );

    observer.observe(element);
    observerRef.current = observer;

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, loading, error, fetchNextPage,]);

  return (
    <div className="absolute left-0 right-0 top-full z-120 mt-2 w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/95 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">

      {/* INITIAL LOADING */}
      {loading && (
        <div className="px-4 py-4 text-center text-sm text-zinc-400">Searching...</div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="px-4 py-5 text-center text-sm text-red-400">
          {error?.response?.data?.message || error?.message || "Something went wrong"}
        </div>
      )}

      {/* NO RESULTS */}
      {!loading && !error && users.length === 0 && (
        <div className="px-4 py-5 text-center text-sm text-zinc-500">No users found</div>
      )}

      {/* RESULTS */}
      {!loading && !error && users.length > 0 && (
        <div className="max-h-[min(420px,calc(100dvh-230px))] overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">

          {users.map((user) => (
            <SearchItem key={user.id} user={user} onSelect={onClose} onUserSelect={onUserSelect} />
          ))}

          {/* INFINITE SCROLL TRIGGER */}
          {hasNextPage && (
            <div ref={loadMoreRef} className="flex justify-center px-4 py-4" >
              {isFetchingNextPage && (<div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-700 border-t-white" />)}
            </div>
          )}

          {!hasNextPage && users.length > 0 && (<p className="py-3 text-center text-xs text-zinc-600">You've reached the end</p>)}
        </div>
      )}
    </div>
  );
};

export default SearchDropdown;
