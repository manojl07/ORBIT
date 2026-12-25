import { Fragment, useState } from "react";
import { MoreHorizontal, Pencil, Settings, Bookmark, } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import FollowersModal from "../social/FollowersModal";
import FollowingModal from "../social/FollowingModal";
import FollowButton from "../social/FollowButton";
import VerifiedBadge from "../ui/VerifiedBadge";

import { getOrCreateDirectConversation } from "../../api/chat.api";
import toast from "react-hot-toast";

const ProfileHeader = ({ user, isOwnProfile, onEditProfile }) => {
  const [followersOpen, setFollowersOpen] = useState(false);
  const [followingOpen, setFollowingOpen] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);

  const navigate = useNavigate();

  const handleMessage = async () => {
    if (!user?.canMessage || isCreatingConversation) return;

    try {
      setIsCreatingConversation(true);

      const conversation = await getOrCreateDirectConversation(user.id);

      navigate(`/messages/${conversation._id}`);
    } catch (error) {
      console.error("Failed to open conversation:", error);
      toast.error(error.response?.data?.message || "Unable to open conversation");
    } finally {
      setIsCreatingConversation(false);
    }
  };

  const handleNavigate = () => {
    setFollowersOpen(false);
    setFollowingOpen(false);
  };

  const mutualFriends = user.mutualFriends;

  return (
    <>
      <section className="w-full">
        <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">

          {/* PROFILE TOP SECTION */}

          <div className="grid min-w-0 grid-cols-[76px_minmax(0,1fr)] gap-x-3 gap-y-4 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-x-8 lg:grid-cols-[144px_minmax(0,1fr)] lg:gap-x-12">

            {/* AVATAR */}

            <div className="relative h-19 w-19 shrink-0 sm:h-28 sm:w-28 lg:h-36 lg:w-36">
              <div className="absolute inset-0 rounded-full bg-linear-to-tr from-zinc-700 via-zinc-500 to-zinc-800 p-0.5">
                <img
                  src={user.profileImg}
                  alt={user.username}
                  className="h-full w-full rounded-full border-4 border-black object-cover"
                />
              </div>
            </div>

            {/* USERNAME + STATS */}

            <div className="min-w-0 pt-1">

              {/* USERNAME */}

              <div className="flex min-w-0 items-center justify-between gap-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-2xl lg:text-3xl">
                    {user.username}
                  </h1>

                  {user.isVerified && <VerifiedBadge size={18} />}
                </div>

                <button
                  type="button"
                  aria-label="More profile options"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
                >
                  <MoreHorizontal size={20} />
                </button>
              </div>

              {/* PROFILE STATISTICS */}

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 sm:mt-4 sm:gap-x-6 lg:gap-x-8">

                <ProfileStat
                  value={user.postsCount}
                  label="posts"
                />

                <button
                  type="button"
                  onClick={() => setFollowersOpen(true)}
                  className="shrink-0 transition hover:opacity-70"
                >
                  <ProfileStat
                    value={user.followersCount}
                    label="followers"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setFollowingOpen(true)}
                  className="shrink-0 transition hover:opacity-70"
                >
                  <ProfileStat
                    value={user.followingCount}
                    label="following"
                  />
                </button>

              </div>

              {/* DESKTOP ACTIONS */}

              <div className="mt-5 hidden items-center gap-3 sm:flex">
                <ProfileActions
                  isOwnProfile={isOwnProfile}
                  onEditProfile={onEditProfile}
                  user={user}
                  onMessage={handleMessage}
                  isCreatingConversation={isCreatingConversation}
                />
              </div>
            </div>

            {/* BIO — FULL WIDTH ON MOBILE */}

            {user.bio && (
              <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
                <p className="max-w-xl whitespace-pre-wrap wrap-break-word text-sm leading-5 text-zinc-300 sm:text-base sm:leading-6">
                  {user.bio}
                </p>
              </div>
            )}

            {/* MUTUAL CONNECTIONS */}

            {!isOwnProfile && mutualFriends?.count > 0 && (
              <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
                <MutualFriends mutualFriends={mutualFriends} />
              </div>
            )}

            {/* MOBILE ACTIONS */}

            <div className="col-span-2 min-w-0 sm:hidden">

              {isOwnProfile ? (
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_36px] gap-1.5">

                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="
          flex h-9 min-w-0 items-center justify-center gap-1
          rounded-lg bg-zinc-800 px-1.5
          text-xs font-semibold text-white
          transition hover:bg-zinc-700 active:scale-[0.98]
        "
                  >
                    <Pencil size={14} />
                    <span>Edit profile</span>
                  </button>

                  <Link
                    to="/saved"
                    className="
          flex h-9 min-w-0 items-center justify-center gap-1
          rounded-lg bg-zinc-800 px-1.5
          text-xs font-semibold text-white
          transition hover:bg-zinc-700 active:scale-[0.98]
        "
                  >
                    <Bookmark size={14} />
                    <span>Saved</span>
                  </Link>

                  <button
                    type="button"
                    aria-label="Settings"
                    className="
          flex h-9 w-9 items-center justify-center
          rounded-lg text-zinc-300 transition hover:bg-zinc-900
        "
                  >
                    <Settings size={18} />
                  </button>

                </div>
              ) : (
                <div className="flex w-full items-center gap-3">

                  <FollowButton user={user} />

                  {user.canMessage && (
                    <button
                      type="button"
                      onClick={handleMessage}
                      disabled={isCreatingConversation}
                      className="flex h-9 min-w-31 items-center justify-center rounded-lg bg-zinc-800 px-5 text-xs font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50" >
                      {isCreatingConversation ? "Opening..." : "Message"}
                    </button>
                  )}

                </div>
              )}

            </div>

          </div>
        </div>
      </section>

      {/* FOLLOWERS MODAL */}
      <FollowersModal isOpen={followersOpen} onClose={() => setFollowersOpen(false)} onNavigate={handleNavigate} userId={user.id} />

      {/* FOLLOWING MODAL */}
      <FollowingModal isOpen={followingOpen} onClose={() => setFollowingOpen(false)} onNavigate={handleNavigate} userId={user.id} />
    </>
  );
};

/* =============================================
   PROFILE STAT
============================================= */

const ProfileStat = ({ value, label }) => (
  <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
    <span className="text-xs font-semibold text-white sm:text-base">
      {value ?? 0}
    </span>

    <span className="text-xs text-zinc-400 sm:text-base">
      {label}
    </span>
  </div>
);

/* =============================================
   MUTUAL CONNECTIONS
============================================= */

const MutualFriends = ({ mutualFriends }) => {
  const users = mutualFriends?.users ?? [];
  const count = mutualFriends?.count ?? 0;

  if (!count || !users.length) return null;

  const displayedUsers = users.slice(0, 2);
  const remainingCount = Math.max(0, count - displayedUsers.length);

  return (
    <div
      className="flex min-w-0 items-center gap-2"
      aria-label={`${count} mutual connections`}
    >
      <div className="flex shrink-0 items-center pl-0.5">
        {users.slice(0, 3).map((friend, index) => (
          <Link
            key={friend.id}
            to={`/profile/${friend.id}`}
            aria-label={`View ${friend.username}'s profile`}
            title={friend.username}
            className={`
              relative block h-7 w-7 rounded-full
              focus-visible:outline-2 focus-visible:outline-blue-500
              ${index > 0 ? "-ml-2" : ""}
            `}
          >
            <img
              src={friend.profileImg}
              alt={friend.username}
              className="h-full w-full rounded-full border-2 border-black object-cover transition-opacity hover:opacity-75"
            />
          </Link>
        ))}
      </div>

      <p className="min-w-0 text-xs leading-5 text-zinc-400 sm:text-sm">
        <span>Followed by </span>

        {displayedUsers.map((friend, index) => (
          <Fragment key={friend.id}>
            {index > 0 && " and "}

            <Link
              to={`/profile/${friend.id}`}
              title={`View ${friend.username}'s profile`}
              className="font-semibold text-zinc-200 hover:text-white hover:underline"
            >
              {friend.username}
            </Link>
          </Fragment>
        ))}

        {remainingCount > 0 && <span> + {remainingCount} more</span>}
      </p>
    </div>
  );
};

/* =============================================
   PROFILE ACTIONS
============================================= */

const ProfileActions = ({
  isOwnProfile,
  onEditProfile,
  user,
  onMessage,
  isCreatingConversation,
}) => {
  if (isOwnProfile) {
    return (
      <>
        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700"
        >
          <Pencil size={16} />
          Edit profile
        </button>

        <Link
          to="/saved"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700"
        >
          <Bookmark size={16} />
          Saved
        </Link>

        <button
          type="button"
          aria-label="Settings"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-300 transition hover:bg-zinc-900 hover:text-white"
        >
          <Settings size={20} />
        </button>
      </>
    );
  }

  return (
    <>
      <FollowButton user={user} />

      {user.canMessage && (
        <button
          type="button"
          onClick={onMessage}
          disabled={isCreatingConversation}
          className="rounded-lg bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isCreatingConversation ? "Opening..." : "Message"}
        </button>
      )}
    </>
  );
};

export default ProfileHeader;
