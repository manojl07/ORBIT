const Notification = require('../models/notification.model')
const ApiError = require("../utils/ApiError");



const createNotification = async ({ recipient, actor, type, post = null, comment = null, sourceEventType, sourceEventId, }) => {
  if (String(recipient) === String(actor)) {
    return null;
  }

  // Define the notification data first
  const notificationData = { recipient, actor, type, post, comment, sourceEventType, sourceEventId: String(sourceEventId), };

  const filter = { recipient, sourceEventType, sourceEventId: String(sourceEventId), };

  try {
    const notification = await Notification.findOneAndUpdate(filter, { $setOnInsert: notificationData, },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true, });

    return notification;
  } catch (error) {
    if (error.code === 11000) {
      return Notification.findOne(filter);
    }

    throw error;
  }
};


// Delete a like notification only if it is still unread
const deleteUnreadLikeNotification = async ({ recipient, actor, post, sourceEventId, }) => {
  const result = await Notification.findOneAndDelete({ recipient, actor, post, type: "like", sourceEventType: "Like", sourceEventId: String(sourceEventId), readAt: null })

  return result;
}

const deleteUnreadCommentNotification = async ({ recipient, actor, post, sourceEventId, }) => {
  return Notification.findOneAndDelete({
    recipient,
    actor,
    post,
    type: "comment",
    sourceEventType: "Comment",
    sourceEventId: String(sourceEventId),
    readAt: null,
  });
};

// Delete unread follow notification
const deleteUnreadFollowNotification = async ({
  recipient,
  actor,
}) => {
  return Notification.deleteMany({
    recipient,
    actor,
    type: "follow",
    sourceEventType: "Follow",
    readAt: null,
  });
};



const getNotifications = async ({ userId, page = 1, limit = 10 }) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (currentPage - 1) * pageSize;

  const filter = { recipient: userId };

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("actor", "username profileImg")
      .populate("post", "imageUrl caption")
      .populate("comment", "content")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      ...filter,
      readAt: null,
    }),
  ]);

  return {
    notifications,
    pagination: {
      currentPage,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: currentPage * pageSize < total,
      hasPrevPage: currentPage > 1,
    },
    unreadCount,
  };
};



const markNotificationAsRead = async ({ notificationId, userId }) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      recipient: userId,
      readAt: null,
    },
    {
      $set: { readAt: new Date() },
    },
    {
      returnDocument: "after",
    }
  );

  if (notification) {
    return notification;
  }

  // Check whether it already exists and belongs to this user.
  const existingNotification = await Notification.findOne({_id: notificationId,recipient: userId,});

  if (!existingNotification) {
    throw new ApiError(404, "Notification not found");
  }

  return existingNotification;
};


const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    {
      recipient: userId,
      readAt: null,
    },
    {
      $set: { readAt: new Date() },
    }
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

const getUnreadNotificationCount = async (userId) => {
  return Notification.countDocuments({
    recipient: userId,
    readAt: null,
  });
};




module.exports = { createNotification, deleteUnreadLikeNotification, deleteUnreadCommentNotification, deleteUnreadFollowNotification, getNotifications, markNotificationAsRead, markAllNotificationsAsRead, getUnreadNotificationCount, }