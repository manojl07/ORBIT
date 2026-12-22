
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const notificationService = require("../services/notification.service");

const getNotificationsController = asyncHandler(async (req, res) => {
  const result = await notificationService.getNotifications({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });

  return res.status(200).json(
    new ApiResponse(200, "Notifications fetched successfully", result)
  );
});


const markNotificationAsReadController = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationAsRead({
    notificationId: req.params.notificationId,
    userId: req.user.id,
  });

  return res.status(200).json(
    new ApiResponse(200, "Notification marked as read", notification)
  );
});


const markAllNotificationsAsReadController = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsAsRead(
    req.user.id
  );

  return res.status(200).json(
    new ApiResponse(200, "All notifications marked as read", result)
  );
});

const getUnreadNotificationCountController = asyncHandler(async (req, res) => {
  const unreadCount = await notificationService.getUnreadNotificationCount(
    req.user.id
  );

  return res.status(200).json(
    new ApiResponse(200, "Unread notification count fetched successfully", {
      unreadCount,
    })
  );
});



module.exports = {
  getNotificationsController, markNotificationAsReadController, markAllNotificationsAsReadController,getUnreadNotificationCountController, 
};
