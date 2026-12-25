
import React, { useEffect } from "react";

import CommentList from "./CommentList";
import CommentInput from "./CommentInput";

const CommentModal = ({ isOpen, onClose, post }) => {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !post) return null;

  const postId = post._id ?? post.id;

  const commentsQueryKey = ["comments", postId];

  return (
    <div
      className="
        fixed inset-0 z-200
        flex items-center justify-center
        bg-black/70 backdrop-blur-sm
        p-3 sm:p-4
      "
      onClick={onClose}
    >
      {/* MODAL */}

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="comments-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="
          flex min-h-0
          w-full
          max-w-[min(28rem,calc(100vw-1.5rem))]
          max-h-[calc(100dvh-1.5rem)]
          flex-col
          overflow-hidden
          rounded-xl sm:rounded-2xl
          border border-zinc-800
          bg-zinc-950
          shadow-2xl
        "
      >
        {/* HEADER */}

        <div
          className="
            flex shrink-0 items-center justify-between
            border-b border-zinc-800
            px-3 py-2.5
            sm:px-4 sm:py-3
          "
        >
          <h2
            id="comments-modal-title"
            className="text-sm font-semibold text-white sm:text-base"
          >
            Comments
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="
              flex h-8 w-8 items-center justify-center
              rounded-full text-zinc-400
              transition hover:bg-zinc-800 hover:text-white
            "
          >
            <span className="text-xl leading-none">×</span>
          </button>
        </div>

        {/* COMMENT LIST */}

        <div
          className="
            instagram-scroll
            min-h-0 min-w-0
            flex-1 overflow-x-hidden overflow-y-auto
            overscroll-contain
          "
        >
          <CommentList
            postId={postId}
            queryKey={commentsQueryKey}
          />
        </div>

        {/* COMMENT INPUT */}

        <div
          className="
            w-full min-w-0 shrink-0
            overflow-hidden
            border-t border-zinc-800
            *:min-w-0
            **:max-w-full
          "
        >
          <CommentInput
            postId={postId}
            queryKey={commentsQueryKey}
          />
        </div>
      </div>
    </div>
  );
};

export default CommentModal;
