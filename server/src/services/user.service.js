const mongoose = require("mongoose");
const User = require("../models/user.model");
const Post = require("../models/post.model");
const ApiError = require("../utils/ApiError");

const { randomUUID } = require("crypto");
const { createNotification, deleteUnreadFollowNotification, } = require("./notification.service");
const { emitNewNotification } = require("../socket/notification.socket");

/* =====================================================
   SANITIZE USER PROFILE
===================================================== */
const sanitizeUserProfile = (user, extras = {}) => ({
  id: user._id,
  username: user.username,
  bio: user.bio,
  profileImg: user.profileImg,
  isVerified: Boolean(user.isVerified),
  followersCount: user.followers.length,
  followingCount: user.following.length,
  ...extras,
});

/* =====================================================
   GET USER PROFILE
===================================================== */
const getUserProfile = async ({ profileUserId, currentUserId, }) => {
  const [user, postsCount, currentUser] = await Promise.all([
    User.findById(profileUserId),
    Post.countDocuments({ user: profileUserId }),
    User.findById(currentUserId).select("following").lean(),
  ]);

  const isOwnProfile = String(user._id) === String(currentUserId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (!currentUser) {
    throw new ApiError(404, "Current user not found");
  }

  const currentUserFollowsProfile = currentUser.following.some((id) => String(id) === String(profileUserId));

  const profileFollowsCurrentUser = user.following.some((id) => String(id) === String(currentUserId));

  const canMessage = !isOwnProfile && currentUserFollowsProfile && profileFollowsCurrentUser;


  // IDs of everyone the current user follows.
  const currentFollowingIds = new Set((currentUser?.following ?? []).map((id) => String(id)));

  // Find users who follow this profile AND are followed
  // by the currently logged-in user.
  const mutualIds = [...new Set(user.followers.map((id) => String(id)).filter((id) => currentFollowingIds.has(id))),];

  // Only retrieve a small number of user previews.
  const mutualUsers = await User.find({ _id: { $in: mutualIds }, }).select("username profileImg").limit(3).lean();

  return sanitizeUserProfile(user, {
    postsCount,
    isOwnProfile,
    isFollowing: currentUserFollowsProfile,
    canMessage,

    mutualFriends: {
      count: mutualIds.length,
      users: mutualUsers.map((friend) => ({
        id: String(friend._id),
        username: friend.username,
        profileImg: friend.profileImg,
      })),
    },
  })
};

/* =====================================================
   CHECK USERNAME
===================================================== */
const checkUsername = async ({ username, currentUserId, }) => {
  const normalizedUsername = username.trim().toLowerCase();

  const existingUser = await User.findOne({ username: normalizedUsername, }).select("_id").lean();

  const available = !existingUser || String(existingUser._id) === String(currentUserId);

  return { username: normalizedUsername, available, };
};

/* =====================================================
   FOLLOW / UNFOLLOW
===================================================== */
const toggleFollow = async ({ profileUserId, currentUserId, io }) => {
  if (String(profileUserId) === String(currentUserId)) {
    throw new ApiError(400, "You cannot follow yourself.");
  }

  const [currentUser, targetUser] = await Promise.all([
    User.findById(currentUserId),
    User.findById(profileUserId),
  ]);

  if (!currentUser) {
    throw new ApiError(404, "Current user not found");
  }

  if (!targetUser) {
    throw new ApiError(404, "User not found");
  }

  const alreadyFollowing = currentUser.following.some(
    (id) => String(id) === String(profileUserId)
  );

  const targetFollowsCurrent = targetUser.following.some(
    (id) => String(id) === String(currentUserId)
  );

  const wasMutual = alreadyFollowing && targetFollowsCurrent;

  // Perform follow / unfollow
  if (alreadyFollowing) {
    currentUser.following.pull(profileUserId);
    targetUser.followers.pull(currentUserId);
  } else {
    currentUser.following.push(profileUserId);
    targetUser.followers.push(currentUserId);
  }

  await Promise.all([
    currentUser.save(),
    targetUser.save(),
  ]);

  const isNowFollowing = !alreadyFollowing;

  // FOLLOW / UNFOLLOW notification handling
  try {
    if (isNowFollowing) {
      const notification = await createNotification({
        recipient: targetUser._id,
        actor: currentUser._id,
        type: "follow",
        sourceEventType: "Follow",
        sourceEventId: randomUUID(),
      });

      if (notification) {
        emitNewNotification(io, notification);
      }
    } else {
      const result = await deleteUnreadFollowNotification({
        recipient: targetUser._id,
        actor: currentUser._id,
      });

      console.log(
        "Deleted unread follow notifications:",
        result.deletedCount
      );
    }
  } catch (error) {
    console.error(
      "Failed to update follow notification:",
      error.message
    );
  }

  const isMutual = isNowFollowing && targetFollowsCurrent;

  return {
    following: isNowFollowing,
    followersCount: targetUser.followers.length,
    followingCount: currentUser.following.length,
    canMessage: isMutual,
    relationshipChanged: wasMutual !== isMutual,
  };
};


/* =====================================================
   SEARCH USERS — PAGINATED + RANKED
===================================================== */
const searchUsers = async ({query,currentUserId,page = 1,limit = 12,}) => {
  const trimmedQuery = query?.trim().toLowerCase();

  if (!trimmedQuery) {
    return {
      users: [],
      pagination: {
        page,limit,totalUsers: 0,totalPages: 0,hasNextPage: false,
      },
    };
  }

  // Escape regex special characters to prevent
  // unintended regex patterns.
  const escapedQuery = trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");

  const currentUserObjectId = new mongoose.Types.ObjectId(currentUserId);

  const skip = (page - 1) * limit;

  const [result] = await User.aggregate([
    {
      $match: {
        _id: { $ne: currentUserObjectId },
        username: {
          $regex: escapedQuery,
          $options: "i",
        },
      },
    },

    // Rank exact matches above prefix matches,
    // and prefix matches above partial matches.
    {
      $addFields: {
        relevance: {
          $switch: {
            branches: [
              {
                case: {
                  $eq: ["$username", trimmedQuery],
                },
                then: 3,
              },
              {
                case: {
                  $regexMatch: {
                    input: "$username",
                    regex: `^${escapedQuery}`,
                    options: "i",
                  },
                },
                then: 2,
              },
            ],
            default: 1,
          },
        },
      },
    },

    {
      $sort: {
        relevance: -1,
        username: 1,
        _id: 1,
      },
    },

    {
      $facet: {
        users: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              username: 1,
              profileImg: 1,
            },
          },
        ],

        totalCount: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const users = result?.users ?? [];
  const totalUsers = result?.totalCount?.[0]?.total ?? 0;

  const totalPages = Math.ceil(totalUsers / limit);

  return {
    users: users.map((user) => ({
      id: String(user._id),
      username: user.username,
      profileImg: user.profileImg,
    })),

    pagination: {
      page,
      limit,
      totalUsers,
      totalPages,
      hasNextPage: page < totalPages,
    },
  };
};


/* =====================================================
   FOLLOWERS
===================================================== */
const getFollowers = async ({ profileUserId, currentUserId, }) => {
  const user = await User.findById(profileUserId).populate("followers", "username profileImg followers");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user.followers.map((follower) => ({
    id: follower._id,
    username: follower.username,
    profileImg: follower.profileImg,
    isFollowing: follower.followers.some((id) => String(id) === String(currentUserId)),
  })
  );
};

/* =====================================================
   FOLLOWING
===================================================== */
const getFollowing = async ({ profileUserId, currentUserId, }) => {
  const user = await User.findById(profileUserId).populate("following", "username profileImg followers");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user.following.map((following) => ({
    id: following._id,
    username: following.username,
    profileImg: following.profileImg,
    isFollowing: following.followers.some((id) => String(id) === String(currentUserId)),
  })
  );
};

module.exports = { getUserProfile, checkUsername, toggleFollow, searchUsers, getFollowers, getFollowing, };