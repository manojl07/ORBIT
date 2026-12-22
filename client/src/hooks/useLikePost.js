
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toggleLike } from "../api/post.api";

const getPostId = (post) =>
  String(post?._id ?? post?.id ?? "");

const updatePostInCache = (oldData, postId, updater) => {
  if (!oldData || typeof oldData !== "object") {
    return oldData;
  }

  // Infinite queries
  if (Array.isArray(oldData.pages)) {
    return {
      ...oldData,
      pages: oldData.pages.map((page) =>
        updatePostInCache(page, postId, updater)
      ),
    };
  }

  // API response containing a posts array
  if (Array.isArray(oldData.data?.posts)) {
    return {
      ...oldData,
      data: {
        ...oldData.data,
        posts: oldData.data.posts.map((post) =>
          getPostId(post) === postId ? updater(post) : post
        ),
      },
    };
  }

  // Individual post API response: { data: post }
  if (
    oldData.data &&
    typeof oldData.data === "object" &&
    getPostId(oldData.data) === postId
  ) {
    return {
      ...oldData,
      data: updater(oldData.data),
    };
  }

  // Direct posts array
  if (Array.isArray(oldData.posts)) {
    return {
      ...oldData,
      posts: oldData.posts.map((post) =>
        getPostId(post) === postId ? updater(post) : post
      ),
    };
  }

  // Direct individual post
  if (getPostId(oldData) === postId) {
    return updater(oldData);
  }

  return oldData;
};

const useLikePost = ({ post, queryKey }) => {
  const queryClient = useQueryClient();

  const postId = getPostId(post);

  const mutation = useMutation({
    mutationFn: () => {
      if (!postId) {
        throw new Error("Post ID is missing");
      }

      return toggleLike(postId);
    },

    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });

      const previousData = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, (oldData) =>
        updatePostInCache(oldData, postId, (cachedPost) => ({
          ...cachedPost,
          isLiked: !cachedPost.isLiked,
          likesCount: cachedPost.isLiked
            ? Math.max(0, (cachedPost.likesCount ?? 0) - 1)
            : (cachedPost.likesCount ?? 0) + 1,
        }))
      );

      return { previousData };
    },

    onError: (error, _variables, context) => {
      if (context?.previousData !== undefined) {
        queryClient.setQueryData(queryKey, context.previousData);
      }

      console.error("Like toggle failed:", error);
    },
  });

  return {
    toggleLike: mutation.mutate,
    isPending: mutation.isPending,
  };
};

export default useLikePost;
