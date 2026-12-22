
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import useInfiniteFeed from "../hooks/useInfiniteFeed";

import PostCard from "../components/post/PostCard";
import FeedEndTrigger from "../components/feed/FeedEndTrigger";
import SkeletonCard from "../components/ui/SkeletonCard";
import FeedPostSkeleton from "../components/ui/FeedPostSkeleton";
import FeedEndState from "../components/feed/FeedEndState";

const Feed = () => {
  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteFeed();

  const location = useLocation();
  const navigate = useNavigate();

  const targetPostId = location.state?.targetPostId;

  const [highlightedPostId, setHighlightedPostId] = useState(null);

  // Merge all loaded pages
  const posts =
    data?.pages?.flatMap((page) => page?.data?.posts ?? []) ?? [];

  // Notification navigation
  useEffect(() => {
    if (!targetPostId || isLoading || isError) return;

    const targetPost = posts.find(
      (post) =>
        String(post._id ?? post.id) === String(targetPostId)
    );

    // Target post found
    if (targetPost) {
      const element = document.getElementById(
        `post-${targetPostId}`
      );

      if (!element) return;

      // Immediately position the target post
      element.scrollIntoView({
        behavior: "instant",
        block: "start",
      });

      setHighlightedPostId(String(targetPostId));

      const timer = setTimeout(() => {
        setHighlightedPostId(null);
      }, 2500);

      navigate("/", {
        replace: true,
        state: null,
      });

      return () => clearTimeout(timer);
    }

    // Target post isn't loaded yet
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }

    // No more pages and target wasn't found
    if (!hasNextPage && !isFetchingNextPage) {
      console.warn(
        "Notification target post was not found in the feed:",
        targetPostId
      );

      navigate("/", {
        replace: true,
        state: null,
      });
    }
  }, [
    targetPostId,
    posts,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    navigate,
  ]);

  // INITIAL LOADING
  if (isLoading) {
    return (
      <div className="min-h-dvh w-full bg-black text-white">
        <main className="mx-auto w-full max-w-2xl space-y-4 bg-black py-0 sm:px-4 sm:py-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </main>
      </div>
    );
  }

  // ERROR
  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black px-4">
        <div className="text-center">
          <p className="font-semibold text-white">
            Failed to load feed
          </p>

          <p className="mt-1 text-sm text-zinc-500">
            {error?.response?.data?.message ||
              error?.message ||
              "Something went wrong"}
          </p>
        </div>
      </div>
    );
  }

  // EMPTY FEED
  if (posts.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black px-4">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-white">
            Your feed is empty
          </h2>

          <p className="mt-2 text-sm text-zinc-500">
            Create your first post and start your journey on Orbit.
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-black">
      <div className="mx-auto w-full max-w-xl">
        <div className="space-y-5 px-3 py-4 sm:px-4 sm:py-6">

          {posts.map((post) => {
            const postId = String(post._id ?? post.id);

            return (
              <div
                key={postId}
                className={`rounded-2xl transition-all duration-500 ${
                  highlightedPostId === postId
                    ? "ring-2 ring-blue-500 ring-offset-4 ring-offset-black"
                    : ""
                }`}
              >
                <PostCard post={post} />
              </div>
            );
          })}

          {hasNextPage && (
            <FeedEndTrigger
              fetchNextPage={fetchNextPage}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
            />
          )}

          {isFetchingNextPage && (
            <>
              <FeedPostSkeleton />
              <FeedPostSkeleton />
            </>
          )}

          {!hasNextPage && posts.length > 0 && !isFetchingNextPage && (
            <FeedEndState />
          )}

        </div>
      </div>
    </main>
  );
};

export default Feed;
