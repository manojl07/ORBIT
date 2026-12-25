import React from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Heart, MessageCircle, UserPlus, CheckCheck, LoaderCircle, ArrowLeft, } from "lucide-react";

import useNotifications from "../hooks/useNotification.js";
import useUnreadNotificationCount from "../hooks/useUnreadNotificationCount.js";
import useMarkNotificationAsRead from "../hooks/useMarkNotificationAsRead.js";
import useMarkAllNotificationsAsRead from "../hooks/useMarkAllNotificationRead.js";

const Notifications = () => {
  const navigate = useNavigate();

  // Fetch notifications
  const { data: notificationData, isLoading, isError, error, } = useNotifications(1, 30);

  // Unread count
  const { data: unreadData } = useUnreadNotificationCount();

  // Mutations
  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();

  const notifications = notificationData?.notifications ?? [];
  const unreadCount = unreadData?.unreadCount ?? 0;

  // Notification message
  const getNotificationMessage = (notification) => {
    switch (notification.type) {
      case "like": return "liked your post";

      case "comment": return `commented: "${notification.comment?.content ?? "your post"}"`;

      case "follow": return "started following you";

      default: return "interacted with you";
    }
  };

  // Notification icon
  const getNotificationIcon = (type) => {
    switch (type) {
      case "like": return <Heart size={15} className="fill-red-500 text-red-500" />;

      case "comment": return <MessageCircle size={15} className="text-blue-400" />;

      case "follow": return <UserPlus size={15} className="text-purple-400" />;

      default: return <Bell size={15} className="text-zinc-400" />;
    }
  };

  // Relative time
  const getRelativeTime = (date) => {
    const timestamp = new Date(date).getTime();

    if (!Number.isFinite(timestamp)) return "";

    const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;

    return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", });
  };

  // Group notifications by date
  const getDateGroup = (date) => {
    const notificationDate = new Date(date);
    const today = new Date();

    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    if (notificationDate >= startOfToday) return "Today";
    if (notificationDate >= startOfYesterday) return "Yesterday";

    return "Earlier";
  };

  const groupedNotifications = notifications.reduce((groups, notification) => {
    const group = getDateGroup(notification.createdAt);

    if (!groups[group]) groups[group] = [];

    groups[group].push(notification);

    return groups;
  }, {});

  // Notification click
  const handleNotificationClick = (notification) => {
    if (!notification.readAt) {
      markAsReadMutation.mutate(notification._id);
    }

    if (notification.type === "follow") {
      const actorId = notification.actor?._id;

      if (actorId) {
        navigate(`/profile/${actorId}`);
      }

      return;
    }

    if (notification.type === "like" || notification.type === "comment") {
      const postId = notification.post?._id;

      if (postId) {
        navigate(`/posts/${postId}`);
      }
    }
  };

  // Mark all as read
  const handleMarkAllAsRead = () => {
    if (unreadCount === 0 || markAllAsReadMutation.isPending) return
    markAllAsReadMutation.mutate();
  };

  return (
    <main className="min-h-[calc(100dvh-64px)] bg-black px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-3xl">

        {/* PAGE HEADER */}

        <div className="mb-6 flex items-center gap-3">
          <button type="button" onClick={() => navigate(-1)} aria-label="Go back"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-900 hover:text-white">
            <ArrowLeft size={20} />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Activity</h1>
          </div>

          <button type="button" onClick={handleMarkAllAsRead} disabled={unreadCount === 0 || markAllAsReadMutation.isPending}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-sm">
            {markAllAsReadMutation.isPending ? (<LoaderCircle size={16} className="animate-spin" />) : (<CheckCheck size={16} />)}
            <span className="hidden sm:inline">Mark all as read</span><span className="sm:hidden">Read all</span>
          </button>
        </div>

        {/* ACTIVITY SUMMARY */}

        <div className="mb-5 flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-white">Your notifications</p>

            <p className="mt-1 text-xs text-zinc-500">{unreadCount > 0 ? `${unreadCount} unread notifications` : "You're all caught up"}</p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900">
            <Bell size={19} className="text-zinc-300" />
          </div>
        </div>

        {/* LOADING */}

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <LoaderCircle size={28} className="animate-spin text-zinc-500" />
            <p className="mt-3 text-sm text-zinc-500">Loading activity...</p>
          </div>
        )}

        {/* ERROR */}

        {isError && (
          <div className="rounded-xl border border-red-900/40 bg-red-950/20 px-5 py-10 text-center">
            <p className="text-sm font-medium text-white">Couldn't load notifications</p>
            <p className="mt-2 text-xs text-zinc-500">{error?.response?.data?.message || "Something went wrong. Please try again."}</p>
          </div>
        )}

        {/* EMPTY STATE */}

        {!isLoading && !isError && notifications.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 px-5 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-900">
              <Bell size={28} className="text-zinc-500" />
            </div>

            <h2 className="mt-5 text-base font-semibold text-white">No activity yet</h2>

            <p className="mt-2 max-w-xs text-sm leading-6 text-zinc-500">When someone likes your posts, comments or follows you, you'll see their activity here.
            </p>
          </div>
        )}

        {/* NOTIFICATION GROUPS */}

        {!isLoading && !isError && (
          <div className="space-y-6">
            {["Today", "Yesterday", "Earlier"].map((group) => {
              const groupNotifications = groupedNotifications[group];

              if (!groupNotifications?.length) return null;

              return (
                <section key={group}>
                  <h2 className="mb-3 px-1 text-sm font-semibold text-white">{group}</h2>

                  <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
                    {groupNotifications.map((notification) => {
                      const isUnread = !notification.readAt;

                      return (
                        <button key={notification._id} type="button" onClick={() => handleNotificationClick(notification)}
                          className={`flex w-full items-center gap-3 border-b border-zinc-800/70 px-3 py-4 text-left transition-colors :border-b-0
                            hover:bg-zinc-900/80 sm:px-4 ${isUnread ? "bg-zinc-900/40" : ""}`} >
                          {/* ACTOR AVATAR */}

                          <div className="relative shrink-0">
                            <img src={notification.actor?.profileImg} alt={notification.actor?.username || "User"}
                              className="h-11 w-11 rounded-full object-cover ring-1 ring-zinc-700 sm:h-12 sm:w-12" />

                            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-zinc-950 bg-zinc-900">
                              {getNotificationIcon(notification.type)}
                            </span>
                          </div>

                          {/* MESSAGE */}

                          <div className="min-w-0 flex-1">
                            <p className="text-sm leading-5 text-zinc-300">
                              <span className="font-semibold text-white">{notification.actor?.username || "Someone"}</span>{" "}
                              {getNotificationMessage(notification)}
                            </p>

                            <p className="mt-1 text-xs text-zinc-500">{getRelativeTime(notification.createdAt)}</p>
                          </div>

                          {/* POST THUMBNAIL */}

                          {(notification.type === "like" || notification.type === "comment") && notification.post?.imageUrl && (
                            <img src={notification.post.imageUrl} alt="Post preview" className="h-12 w-12 shrink-0 rounded-md border border-zinc-800 object-cover sm:h-14 sm:w-14" />
                          )}

                          {/* UNREAD INDICATOR */}

                          {isUnread && (
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
};

export default Notifications;
