
import React from "react";

import useProfileNavigation from "../../hooks/useProfileNavigation";

const SearchItem = ({ user, onSelect, onUserSelect, }) => {
  const goToProfile = useProfileNavigation();

  const handleClick = () => {
    onUserSelect?.(user);
    onSelect?.();
    goToProfile(user.id);
  };

  return (
    <button type="button" onClick={handleClick}
      className="flex w-full items-center gap-2.5 border-b border-zinc-800/60 px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-zinc-800 active:bg-zinc-800" >
      <img src={user.profileImg} alt={user.username}
        className="h-9 w-9 shrink-0 rounded-full border border-zinc-700 object-cover sm:h-10 sm:w-10" />

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white sm:text-base">{user.username}</p>
      </div>
    </button>
  );
};

export default SearchItem;
