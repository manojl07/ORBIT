import { useInfiniteQuery } from "@tanstack/react-query";

import { searchUsers } from "../api/user.api";
import { queryKeys } from "../constants/queryKey";

const PAGE_SIZE = 12;

const useInfiniteSearchUsers = (query) => {
  const normalizedQuery = query?.trim() ?? "";

  return useInfiniteQuery({
    queryKey: queryKeys.searchUsers(normalizedQuery),

    queryFn: ({ pageParam = 1 }) =>
      searchUsers({
        query: normalizedQuery,
        page: pageParam,
        limit: PAGE_SIZE,
      }),

    initialPageParam: 1,

    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.data?.pagination;

      if (!pagination?.hasNextPage) {
        return undefined;
      }

      return pagination.page + 1;
    },

    enabled: normalizedQuery.length > 0,

    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export default useInfiniteSearchUsers;
