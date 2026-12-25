
import React, { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { createComment } from "../../api/comment.api";
import { useAuth } from "../../hooks/useAuth";
import { queryKeys } from "../../constants/queryKey";

import ButtonSpinner from "../ui/ButtonSpinner";

const CommentInput = ({ postId, queryKey, onCommentCreated }) => {
  const [content, setContent] = useState("");

  const { user } = useAuth();
  const queryClient = useQueryClient();
  const submitLockRef = useRef(false);

  const createMutation = useMutation({
    mutationFn: createComment,

    onMutate: async (newComment) => {
      await queryClient.cancelQueries({ queryKey });

      const previousComments = queryClient.getQueryData(queryKey);

      const tempId = `temp-${Date.now()}-${Math.random()}`;

      const optimisticComment = {
        id: tempId,
        content: newComment.content,
        user: {
          id: user?.id ?? user?._id,
          username: user?.username,
          profileImg: user?.profileImg,
        },
        createdAt: new Date().toISOString(),
      };

      queryClient.setQueryData(queryKey, (oldData) => {
        if (!Array.isArray(oldData?.data)) return oldData;

        return {
          ...oldData,
          data: [optimisticComment, ...oldData.data],
        };
      });

      return { previousComments, tempId };
    },

    onSuccess: (response, _variables, context) => {
      setContent("");

      const createdComment = response?.data;

      queryClient.setQueryData(queryKey, (oldData) => {
        if (!Array.isArray(oldData?.data)) return oldData;

        const withoutTemporaryComment = oldData.data.filter(
          (comment) => String(comment.id) !== String(context?.tempId)
        );

        if (
          !createdComment?.id ||
          withoutTemporaryComment.some(
            (comment) => String(comment.id) === String(createdComment.id)
          )
        ) {
          return {
            ...oldData,
            data: withoutTemporaryComment,
          };
        }

        return {
          ...oldData,
          data: [createdComment, ...withoutTemporaryComment],
        };
      });

      onCommentCreated?.();
    },

    onError: (error, _variables, context) => {
      if (context?.previousComments !== undefined) {
        queryClient.setQueryData(queryKey, context.previousComments);
      }

      toast.error(
        error?.response?.data?.message || "Failed to post comment"
      );
    },

    onSettled: async () => {
      try {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey }),
          queryClient.invalidateQueries({ queryKey: queryKeys.feed }),
          queryClient.invalidateQueries({ queryKey: ["user-posts"] }),
          queryClient.invalidateQueries({ queryKey: ["commented-posts"] }),
        ]);
      } finally {
        submitLockRef.current = false;
      }
    },
  });

  const handleSubmit = () => {
    const trimmedContent = content.trim();

    if (
      !trimmedContent ||
      submitLockRef.current ||
      createMutation.isPending
    ) {
      return;
    }

    submitLockRef.current = true;

    createMutation.mutate({
      postId,
      content: trimmedContent,
    });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
      className="
        flex w-full min-w-0 items-center gap-2
        p-2 sm:gap-2.5 sm:p-3
      "
    >
      {/* INPUT */}

      <input
        type="text"
        value={content}
        disabled={createMutation.isPending}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Add a comment..."
        aria-label="Write a comment"
        className="
          h-9 min-w-0 flex-1
          rounded-lg bg-zinc-800
          px-2.5 text-xs text-white
          outline-none placeholder:text-zinc-400
          focus:ring-1 focus:ring-zinc-600
          disabled:opacity-60
          sm:h-11 sm:px-3 sm:text-sm
        "
      />

      {/* POST BUTTON */}

      <button
        type="submit"
        disabled={
          createMutation.isPending ||
          !content.trim()
        }
        className="
          flex h-9 w-[64px] shrink-0
          items-center justify-center gap-1
          rounded-lg bg-blue-600
          px-2 text-xs font-medium text-white
          transition hover:bg-blue-500
          disabled:cursor-not-allowed disabled:opacity-50
          sm:h-11 sm:w-[88px] sm:px-3 sm:text-sm
        "
      >
        {createMutation.isPending ? (
          <ButtonSpinner size={14} />
        ) : (
          "Post"
        )}
      </button>
    </form>
  );
};

export default CommentInput;
