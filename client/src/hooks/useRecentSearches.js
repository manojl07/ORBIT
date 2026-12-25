import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "orbit-recent-searches";
const MAX_RECENT_SEARCHES = 10;

const useRecentSearches = () => {
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recentSearches));
  }, [recentSearches]);

  const addRecentSearch = useCallback((user) => {
    if (!user?.id || !user?.username) return;

    setRecentSearches((previous) => {
      const updated = [
        user,
        ...previous.filter((item) => String(item.id) !== String(user.id)),
      ];

      return updated.slice(0, MAX_RECENT_SEARCHES);
    });
  }, []);

  const removeRecentSearch = useCallback((userId) => {
    setRecentSearches((previous) => previous.filter((user) => String(user.id) !== String(userId)));
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  return { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches, };
};

export default useRecentSearches;
