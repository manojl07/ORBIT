
import { useQuery } from "@tanstack/react-query";
import { getPostById } from "../api/post.api";

const usePostById = (postId) => {
  return useQuery({
    queryKey: ["post", postId],
    queryFn: () => getPostById(postId),
    enabled: Boolean(postId),
    staleTime: 1000 * 60 * 2,
  });
};

export default usePostById;
