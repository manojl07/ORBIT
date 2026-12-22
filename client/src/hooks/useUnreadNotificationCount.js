import { useQuery } from "@tanstack/react-query";
import { getUnreadNotificationCount } from "../api/notification.api";
import { queryKeys } from "../constants/queryKey";

const useUnreadNotificationCount = () => {
  return useQuery({
    queryKey: queryKeys.unreadNotificationCount,
    queryFn: getUnreadNotificationCount,
    staleTime: 30 * 1000,
  });
};

export default useUnreadNotificationCount;