import React from "react";
import { Clock3, X } from "lucide-react";

import SearchItem from "./SearchItem";

const RecentSearches = ({ users, onRemove, onClear, onSelect, onUserSelect, }) => {
  if (!users.length) return null;

  return (
    <div className="absolute left-0 right-0 top-full z-[120] mt-2 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/95 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">

      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Clock3 size={15} className="text-zinc-500" />
          <span className="text-xs font-semibold text-zinc-300">Recent searches</span>
        </div>

        <button type="button" onClick={onClear} className="text-xs font-medium text-zinc-500 transition hover:text-white">Clear all</button>
      </div>

      <div className="max-h-[min(420px,calc(100dvh-230px))] overflow-y-auto">
        {users.map((user) => (
          <div key={user.id} className="group relative">
            <SearchItem user={user} onSelect={onSelect} onUserSelect={onUserSelect} />

            <button type="button" onClick={() => onRemove(user.id)} aria-label={`Remove ${user.username} from recent searches`}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-800 hover:text-white">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentSearches;
