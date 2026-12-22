const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");

const userService = require("../services/user.service");

const { revokeRelationshipAccess, } = require("../socket/socket");

/* =====================================================
   GET USER PROFILE
===================================================== */
const getUserProfileController = asyncHandler(async (req, res) => {
  const result = await userService.getUserProfile({
    profileUserId: req.params.userId,
    currentUserId: req.user.id,
  });

  return res.status(200).json(new ApiResponse(200, "Profile fetched successfully", result));
}
);

/* =====================================================
   CHECK USERNAME
===================================================== */
const checkUsernameController = asyncHandler(async (req, res) => {
  const result = await userService.checkUsername({
    username: req.validatedQuery.username,
    currentUserId: req.user.id,
  });

  return res.status(200).json(new ApiResponse(200, "Username availability checked", result));
}
);

/* =====================================================
   FOLLOW / UNFOLLOW
===================================================== */
const toggleFollowController = asyncHandler(async (req, res) => {
  const currentUserId = String(req.user.id);
  const profileUserId = String(req.params.userId);
  
  const io = req.app.get("io");
  const result = await userService.toggleFollow({ profileUserId, currentUserId, io, });

  // Notify both users only when mutual-follow permission changes.
  if (result.relationshipChanged) {
    const io = req.app.get("io");

    if (io) {
      // Notify both users.
      io.to(`user:${currentUserId}`).emit("relationship:updated", { userId: profileUserId, canMessage: result.canMessage, });

      io.to(`user:${profileUserId}`).emit("relationship:updated", { userId: currentUserId, canMessage: result.canMessage, });

      // Immediately revoke existing socket access when
      // mutual-follow permission is removed.
      if (!result.canMessage) {
        await revokeRelationshipAccess(io, { userAId: currentUserId, userBId: profileUserId, });
      }
    }
  }
  return res.status(200).json(new ApiResponse(200, result.following ? "User followed" : "User unfollowed", result));
});


/* =====================================================
   SEARCH USERS
===================================================== */
const searchUsersController = asyncHandler(async (req, res) => {
  const users = await userService.searchUsers(req.query.q);
  return res.status(200).json(new ApiResponse(200, "User fetched successfully", users));
}
);

/* =====================================================
   FOLLOWERS
===================================================== */
const getFollowersController = asyncHandler(async (req, res) => {
  const result = await userService.getFollowers({
    profileUserId: req.params.userId,
    currentUserId: req.user.id,
  });

  return res.status(200).json(new ApiResponse(200, "Followers fetched successfully", result));
}
);

/* =====================================================
   FOLLOWING
===================================================== */
const getFollowingController = asyncHandler(async (req, res) => {
  const result = await userService.getFollowing({
    profileUserId: req.params.userId,
    currentUserId: req.user.id,
  });

  return res.status(200).json(new ApiResponse(200, "Following fetched successfully", result));
}
);

module.exports = { getUserProfileController, checkUsernameController, toggleFollowController, searchUsersController, getFollowersController, getFollowingController, };