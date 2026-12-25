import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Plus, User, LogOut, MessageCircle, Bell, CheckCheck, } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import useLogout from "../hooks/useLogout.js";
import SearchBar from "../components/search/SearchBar";
import OrbitBrand from "../components/ui/OrbitBrand.jsx";
import useNotifications from "../hooks/useNotification.js";
import useUnreadNotificationCount from "../hooks/useUnreadNotificationCount";
import useMarkNotificationAsRead from "../hooks/useMarkNotificationAsRead";
import useMarkAllNotificationsAsRead from "../hooks/useMarkAllNotificationRead.js";
import useUnreadMessageCount from "../hooks/useUnreadMessageCount";

const Navbar = ({ onOpenModal, isVisible = true }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const { user } = useAuth();
  const { logout, isLoggingOut } = useLogout();

  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const menuRef = useRef(null);
  const notificationRef = useRef(null);

  const isMessagesActive = pathname.startsWith("/messages");
  const isNotificationsActive = pathname === "/notifications";

  // =========================================
  // NOTIFICATION QUERIES
  // =========================================

  const { data: notificationData, isLoading: notificationsLoading, } = useNotifications(1, 10);

  const { data: unreadData } = useUnreadNotificationCount();

  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();

  const notifications = notificationData?.notifications ?? [];
  const unreadCount = unreadData?.unreadCount ?? 0;

  const { unreadCount: unreadMessageCount } = useUnreadMessageCount();

  // =========================================
  // CLOSE MENUS ON OUTSIDE CLICK
  // =========================================

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }

      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Close dropdown if viewport changes to mobile
  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const handleViewportChange = (event) => {
      if (event.matches) {
        setNotificationsOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleViewportChange);

    return () => {
      mediaQuery.removeEventListener("change", handleViewportChange);
    };
  }, []);

  // =========================================
  // LOGOUT
  // =========================================

  const handleLogout = async () => {
    try {
      await logout();
      setOpen(false);
      setNotificationsOpen(false);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // =========================================
  // CREATE POST
  // =========================================

  const handleCreatePost = () => {
    setOpen(false);
    onOpenModal?.();
  };

  // =========================================
  // NOTIFICATION BELL
  // =========================================

  const handleNotificationBellClick = () => {
    setOpen(false);

    // Mobile: open the full Activity page
    if (window.matchMedia("(max-width: 767px)").matches) {
      setNotificationsOpen(false);
      navigate("/notifications");
      return;
    }

    // Desktop / Tablet: toggle dropdown
    setNotificationsOpen((prev) => !prev);
  };

  // =========================================
  // NOTIFICATION NAVIGATION
  // =========================================

  const handleNotificationClick = (notification) => {
    setNotificationsOpen(false);

    // Mark as read without blocking navigation
    if (!notification.readAt) {
      markAsReadMutation.mutate(notification._id);
    }

    // FOLLOW → ACTOR PROFILE
    if (notification.type === "follow") {
      const actorId = notification.actor?._id;

      if (!actorId) {
        console.error("Notification actor ID missing", notification);
        return;
      }

      navigate(`/profile/${actorId}`);
      return;
    }

    // LIKE / COMMENT → TARGET POST
    if (notification.type === "like" || notification.type === "comment") {
      const postId = notification.post?._id;

      if (!postId) {
        console.error("Notification post ID missing", notification);
        return;
      }

      navigate(`/posts/${postId}`);
    }
  };

  // =========================================
  // MARK ALL AS READ
  // =========================================

  const handleMarkAllAsRead = () => {
    if (unreadCount === 0 || markAllAsReadMutation.isPending) return;

    markAllAsReadMutation.mutate();
  };

  // =========================================
  // NOTIFICATION MESSAGE
  // =========================================

  const getNotificationMessage = (notification) => {
    switch (notification.type) {
      case "like": return "liked your post";

      case "comment": return `commented: "${notification.comment?.content ?? "your post"}"`;

      case "follow": return "started following you";

      default: return "interacted with you";
    }
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <nav className={`sticky top-0 z-100 w-full shrink-0 border-b border-zinc-800/70 bg-black transition-transform duration-300 ease-in-out will-change-transform ${isVisible ? "translate-y-0" : "-translate-y-full"}`} >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-17 sm:px-6 lg:px-8 md:grid md:grid-cols-3">

        {/* LEFT — ORBIT BRAND */}
        <div className="flex justify-start">
          <Link to="/" aria-label="ORBIT home" className="inline-flex items-center transition-transform duration-400 hover:scale-[1.05]" >
            <OrbitBrand />
          </Link>
        </div>

        {/* CENTER — SEARCH */}
        <div className="hidden w-full justify-center md:flex"><SearchBar /></div>

        {/* RIGHT — NAVIGATION ACTIONS */}
        <div className="flex items-center justify-end gap-2 sm:gap-4">

          {/* DESKTOP MESSAGES */}
          <Link to="/messages" aria-label="Messages" title={unreadMessageCount > 0 ? `${unreadMessageCount} unread messages` : "Messages"}
            className={`relative hidden h-10 w-10 items-center justify-center rounded-full transition-all duration-200 active:scale-90 md:flex ${isMessagesActive ? "bg-zinc-800 text-white" : "text-zinc-300 hover:bg-zinc-900 hover:text-white"}`}>
            <MessageCircle size={22} strokeWidth={2} />

            {unreadMessageCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-black">
                {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
              </span>
            )}
          </Link>

          {/* NOTIFICATIONS */}

          <div ref={notificationRef} className="relative hidden md:block">
            <button type="button" onClick={handleNotificationBellClick} aria-label="Notifications" aria-expanded={notificationsOpen}
              title="Notifications" className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 active:scale-90 ${notificationsOpen || isNotificationsActive ? "bg-zinc-800 text-white" : "text-zinc-300 hover:bg-zinc-900 hover:text-white"}`} >
              <Bell size={22} strokeWidth={2} />

              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4.25 min-w-4.25 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-black">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* NOTIFICATION DROPDOWN — DESKTOP / TABLET */}

            {notificationsOpen && (
              <div className="absolute right-0 top-full z-[9999] mt-3 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-[0_20px_60px_rgba(0,0,0,0.75)]" >

                {/* HEADER */}

                <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Notifications</h3>

                    <p className="mt-0.5 text-xs text-zinc-500">{unreadCount > 0 ? `${unreadCount} unread notifications` : "You're all caught up"}</p>
                  </div>

                  <button type="button" onClick={handleMarkAllAsRead} disabled={unreadCount === 0 || markAllAsReadMutation.isPending}
                    className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40">
                    <CheckCheck size={15} />Mark all read
                  </button>
                </div>

                {/* NOTIFICATION LIST */}

                <div className="notification-scrollbar max-h-[420px] overflow-y-auto">

                  {notificationsLoading ? (
                    <div className="flex justify-center py-10">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-white" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-5 py-12 text-center">
                      <Bell size={28} className="mx-auto mb-3 text-zinc-600" />

                      <p className="text-sm font-medium text-zinc-300">No notifications yet</p>

                      <p className="mt-1 text-xs text-zinc-500">When someone interacts with you, you'll see it here.</p>
                    </div>
                  ) : (
                    notifications.map((notification) => {
                      const isUnread = !notification.readAt;

                      return (
                        <button key={notification._id} type="button" onClick={() => handleNotificationClick(notification)}
                          className={`flex w-full items-start gap-3 border-b border-zinc-800/60 px-4 py-3 text-left transition-colors hover:bg-zinc-900/70 ${isUnread ? "bg-zinc-900/40" : ""}`} >
                          <img src={notification.actor?.profileImg} alt={notification.actor?.username || "User"} className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-zinc-700" />

                          <div className="min-w-0 flex-1">
                            <p className="text-sm leading-5 text-zinc-300">
                              <span className="font-semibold text-white">{notification.actor?.username || "Someone"}</span>{" "}{getNotificationMessage(notification)}
                            </p>

                            <p className="mt-1 text-[11px] text-zinc-500">{new Date(notification.createdAt).toLocaleDateString()}</p>
                          </div>

                          {isUnread && (
                            <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* FOOTER — VIEW ALL */}

                <div className="border-t border-zinc-800">
                  <button type="button" onClick={() => {
                    setNotificationsOpen(false);
                    navigate("/notifications");
                  }}
                    className="flex w-full items-center justify-center px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-900" >
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* CREATE POST */}

          <button type="button" onClick={handleCreatePost} aria-label="Create post" title="Create post"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition-all duration-200 hover:bg-zinc-900 hover:text-white active:scale-90 sm:h-10 sm:w-10">
            <Plus size={25} strokeWidth={2.2} />
          </button>

          {/* PROFILE MENU */}

          <div ref={menuRef} className="relative">
            <button type="button" onClick={(event) => {
              event.stopPropagation();
              setOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
              className="flex items-center gap-1.5 rounded-full p-1.5 transition-all duration-200 hover:bg-zinc-800 sm:gap-2" aria-label="Open profile menu" aria-expanded={open}>
              <img src={user?.profileImg} alt={user?.username || "Profile"} className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-zinc-700 sm:h-9 sm:w-9" />

              <ChevronDown size={20} className={`text-zinc-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
            </button>

            {/* PROFILE DROPDOWN */}

            {open && (
              <div onClick={(event) => event.stopPropagation()} className="absolute right-0 top-full z-[9999] mt-2 w-48 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-[0_20px_60px_rgba(0,0,0,0.65)]" >
                <Link to="/profile" onClick={() => setOpen(false)} className="flex flex-col gap-1 px-4 py-3 text-white transition-colors hover:bg-zinc-900" >
                  <span className="flex items-center gap-3 text-sm"><User size={18} />Profile</span>

                  <span className="pl-7.5 text-xs text-zinc-500">@{user?.username || "username"}</span>
                </Link>

                <button type="button" onClick={handleLogout} disabled={isLoggingOut} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-red-500 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50" >
                  <LogOut size={18} />
                  <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
