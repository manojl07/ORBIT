
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import usePostById from "../hooks/usePostById";
import { queryKeys } from "../constants/queryKey";

import PostActions from "../components/post/PostActions";
import PostMenu from "../components/post/PostMenu";
import DeletePostDialog from "../components/post/DeletePostDialog";

import CommentList from "../components/comment/CommentList";
import CommentInput from "../components/comment/CommentInput";

import useProfileNavigation from "../hooks/useProfileNavigation";

const PostDetail = () => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { postId } = useParams();
  const navigate = useNavigate();
  const goToProfile = useProfileNavigation();

  const { data, isLoading, isError, error } = usePostById(postId);

  const post = data?.data;

  // LOADING

  if (isLoading) {
    return (
      <main className="flex min-h-[calc(100dvh-64px)] items-center justify-center bg-black">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-white" />
      </main>
    );
  }

  // ERROR

  if (isError || !post) {
    return (
      <main className="flex min-h-[calc(100dvh-64px)] flex-col items-center justify-center bg-black px-4">
        <p className="font-semibold text-white">
          Unable to load this post
        </p>

        <p className="mt-2 text-sm text-zinc-500">
          {error?.response?.data?.message || "Post not found"}
        </p>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-5 text-sm text-white transition hover:text-zinc-400"
        >
          Go back
        </button>
      </main>
    );
  }

  const postIdValue = post._id ?? post.id;

  const handleClose = () => navigate(-1);

  const formattedDate = new Date(post.createdAt).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );

  return (
    <>
      <main className="flex min-h-[calc(100dvh-64px)] items-center justify-center bg-black p-2 sm:p-4">
        <div className="mx-auto w-full max-w-6xl">

          {/* MAIN POST CONTAINER */}

          <div
            className="
              grid w-full overflow-hidden
              rounded-lg border border-zinc-800 bg-zinc-950

              md:h-[min(680px,calc(100dvh-100px))]
              md:min-h-120
              md:grid-cols-[minmax(0,1.35fr)_minmax(280px,1fr)]

              lg:h-[min(780px,calc(100dvh-96px))]
              lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]
            "
          >

            {/* IMAGE */}

            <div
              className="
                flex min-h-0 w-full items-center justify-center
                overflow-hidden bg-black

                md:h-full
                md:min-w-0
              "
            >
              <img
                src={post.imageUrl}
                alt={post.caption || "Post"}
                draggable={false}
                className="
                  block h-auto w-full
                  max-h-[65dvh]
                  select-none object-contain

                  md:h-full
                  md:max-h-full
                  md:w-full
                "
              />
            </div>

            {/* POST DETAILS */}

            <div
              className="
                flex min-h-105 min-w-0 flex-col
                bg-zinc-950

                md:h-full
                md:min-h-0
                md:max-h-full
              "
            >

              {/* HEADER + CAPTION */}

              <div className="flex shrink-0 items-start gap-2 border-b border-zinc-800 px-3 py-2.5">

                <button
                  type="button"
                  onClick={() =>
                    goToProfile(post.user?._id ?? post.user?.id)
                  }
                  className="flex min-w-0 flex-1 items-start gap-2 text-left"
                >
                  <img
                    src={post.user?.profileImg}
                    alt={post.user?.username || "User"}
                    className="h-8 w-8 shrink-0 rounded-full object-cover"
                  />

                  <div className="min-w-0">
                    <p className="text-xs leading-5 text-zinc-300">
                      <span className="mr-1.5 font-semibold text-white">
                        {post.user?.username}
                      </span>

                      {post.caption}
                    </p>

                    <p className="mt-1 text-[9px] uppercase tracking-wider text-zinc-600">
                      {formattedDate}
                    </p>
                  </div>
                </button>

                {/* SAVE, MORE, CLOSE */}

                <div className="flex shrink-0 items-center gap-0.5">
                  <PostMenu
                    post={post}
                    onDeleteClick={() => setShowDeleteDialog(true)}
                  />

                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close post"
                    className="
                      flex h-8 w-8 items-center justify-center
                      rounded-full text-zinc-400
                      transition hover:bg-zinc-800 hover:text-white
                    "
                  >
                    <span className="text-xl leading-none">×</span>
                  </button>
                </div>
              </div>

              {/* COMMENTS */}

              <div className="instagram-scroll min-h-0 flex-1 overflow-y-auto">
                <CommentList
                  postId={postIdValue}
                  queryKey={queryKeys.comments(postIdValue)}
                />
              </div>

              {/* LIKE / COMMENT ACTIONS */}

              <div className="shrink-0 border-t border-zinc-800 px-3 py-2">
                <PostActions
                  post={post}
                  queryKey={["post", postId]}
                />
              </div>

              {/* LIKE COUNT */}

              <div className="shrink-0 px-3 pb-2">
                <p className="text-xs font-semibold text-white">
                  {post.likesCount ?? 0}{" "}
                  {post.likesCount === 1 ? "like" : "likes"}
                </p>
              </div>

              {/* COMMENT INPUT */}

              <div className="shrink-0 border-t border-zinc-800">
                <CommentInput
                  postId={postIdValue}
                  queryKey={queryKeys.comments(postIdValue)}
                />
              </div>

            </div>
          </div>
        </div>
      </main>

      {/* DELETE CONFIRMATION */}

      <DeletePostDialog
        isOpen={showDeleteDialog}
        post={post}
        onClose={() => setShowDeleteDialog(false)}
        onDeleted={() => {
          setShowDeleteDialog(false);
          handleClose();
        }}
      />
    </>
  );
};

export default PostDetail;
