const { getUserRoom } = require("./socket");

const emitNewNotification = (io, notification) => {
  if (!io || !notification) return;

  try {
    const recipientId = String(notification.recipient);

    io.to(getUserRoom(recipientId)).emit("notification:new", {
      notification,
    });
  } catch (error) {
    console.error(
      "Failed to emit real-time notification:",
      error.message
    );
  }
};

module.exports = { emitNewNotification };