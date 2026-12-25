export const queryKeys = {
  feed: ["feed"],
  savedPosts: ["saved-posts"],
  likedPosts: ["liked-posts"],
  commentedPosts: ["commented-posts"],

  profile: (userId) => ["user-profile", userId,],

  userPosts: (userId) => ["user-posts", userId,],

  comments: (postId) => ["comments", postId,],

  followers: (userId) => ["followers", userId,],

  following: (userId) => ["following", userId,],

  searchUsers: (query) => ["search-users", query.trim().toLowerCase()],

  usernameAvailability: (username) => ["username-availability", username,],

  conversations: ["conversations"],

  presence: ["presence"],

  messages: (conversationId) => ["messages", conversationId,],

  notifications: (page = 1, limit = 10) => ["notifications", page, limit],

  unreadNotificationCount: ["unread-notification-count"],
};
