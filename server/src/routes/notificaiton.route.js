
const express = require("express");

const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");

const {getNotificationsController,markNotificationAsReadController, markAllNotificationsAsReadController, getUnreadNotificationCountController} = require("../controllers/notification.controller");

router.get("/", authMiddleware, getNotificationsController);

router.patch("/:notificationId/read",authMiddleware,markNotificationAsReadController);

router.patch("/read-all",authMiddleware,markAllNotificationsAsReadController);

router.get("/unread-count",authMiddleware,getUnreadNotificationCountController);

module.exports = router;
