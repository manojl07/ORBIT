import useFollow from "../../hooks/useFollow";

const FollowButton = ({ user }) => {
  const { isFollowing, toggleFollow, isPending } = useFollow(user);

  const buttonStyle = isPending
    ? isFollowing
      ? "bg-red-900 text-red-100"
      : "bg-zinc-700 text-white"
    : isFollowing
      ? "bg-green-900/50 text-green-300 hover:bg-red-500/15 hover:text-red-300"
      : "bg-zinc-800 text-white hover:bg-zinc-700";

  return (
    <button
      type="button" onClick={toggleFollow} disabled={isPending}
      aria-label={isPending
          ? isFollowing ? "Unfollowing user" : "Following user"
          : isFollowing ? "Unfollow user" : "Follow user"
      }
      className={`group relative inline-flex h-9 min-w-[110px] items-center justify-center rounded-lg px-4 text-xs font-semibold transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-80 sm:h-10 sm:min-w-[120px] sm:text-sm ${buttonStyle}`} >
      {isPending ? (isFollowing ? "Unfollowing..." : "Following...") : isFollowing ? (
        <>
          <span className="group-hover:hidden">Following</span>
          <span className="hidden group-hover:inline">Unfollow</span>
        </>
      ) : ("Follow")}
    </button>
  );
};

export default FollowButton;
