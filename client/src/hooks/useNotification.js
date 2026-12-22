import { useQuery } from "@tanstack/react-query";
import { getNotifications } from "../api/notification.api";
import { queryKeys } from "../constants/queryKey";

const useNotifications = (page = 1, limit = 10) => {
  return useQuery({
    queryKey: queryKeys.notifications(page, limit),
    queryFn: () => getNotifications(page, limit),
    staleTime: 30 * 1000,
  });
};

export default useNotifications;