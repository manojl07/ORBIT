import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getUserProfile } from "../api/user.api";
import { useAuth } from "../hooks/useAuth";
import ProfileHeader from "../components/profile/ProfileHeader";
import ProfilePostsGrid from "../components/profile/ProfilePostsGrid";
import EditProfileModal from "../components/profile/EditProfileModal";
import ProfileSkeleton from "../components/profile/ProfileSkeleton";
import useInfiniteUserPosts from "../hooks/useInfiniteUserPosts";
import FeedEndTrigger from "../components/feed/FeedEndTrigger";
import PostsEndState from '../components/post/PostsEndState'
import { useNavigate, useParams } from "react-router-dom";

const Profile = () => {

  const navigate = useNavigate();

  const { userId } = useParams();

  const { user, isAuthLoading } = useAuth();

  const [isEditOpen, setIsEditOpen] = useState(false);

  /*==================================================
  PROFILE ID
  ==================================================*/
  const profileId = userId || user?.id;

  /*==================================================
  USER PROFILE
  ==================================================*/
  const { data: profileData, isLoading: profileLoading, isError: profileError, } = useQuery({
    queryKey: ["user-profile", profileId,],
    queryFn: () => getUserProfile(profileId),
    enabled: !!profileId,
  });

  /*==================================================
  USER POSTS
  ==================================================*/
  const { data: postsData, isLoading: postsLoading, isError: postsError, fetchNextPage, hasNextPage, isFetchingNextPage, } = useInfiniteUserPosts(profileId);

  /*==================================================
  LOADING
  ==================================================*/
  if (isAuthLoading || profileLoading || postsLoading) {
    return <ProfileSkeleton />;
  }

  /*==================================================
  ERROR
  ==================================================*/
  if (profileError || !profileData?.data || postsError) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-zinc-400">
          Failed to load profile.
        </p>
      </div>
    );
  }

  const profileUser = profileData.data;

  const posts = postsData?.pages?.flatMap((page) => page?.data?.posts ?? []) ?? [];

  /*==================================================
  UI
  ==================================================*/
 
return (
  <div className="min-h-screen w-full overflow-x-clip bg-black">
    <div className="mx-auto w-full max-w-5xl px-0 sm:px-4 lg:px-6">

      {/* PROFILE HEADER */}
      <ProfileHeader
        user={profileUser}
        isOwnProfile={String(profileId) === String(user.id)}
        onEditProfile={() => setIsEditOpen(true)}
      />

      {/* POSTS */}
      <ProfilePostsGrid
        posts={posts}
        onPostClick={(post) => {
          const postId = post._id ?? post.id;

          navigate(`/posts/${postId}`, {
            state: {
              from: window.location.pathname,
            },
          });
        }}
      />

      {hasNextPage && (
        <FeedEndTrigger
          fetchNextPage={fetchNextPage}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
        />
      )}

      {isFetchingNextPage && (
        <p className="py-6 text-center text-zinc-500">
          Loading more posts...
        </p>
      )}

      {!hasNextPage && posts.length > 0 && <PostsEndState />}

      {/* EDIT PROFILE */}
      <EditProfileModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        user={profileUser}
      />

    </div>
  </div>
);

};

export default Profile;