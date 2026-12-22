import API from "../api/axios";

export const getNotifications = async (page = 1, limit = 10) => {
  const response = await API.get("/notifications", {
    params: { page, limit },
  });

  return response.data.data;
};

export const getUnreadNotificationCount = async () => {
  const response = await API.get("/notifications/unread-count");

  return response.data.data;
};

export const markNotificationAsRead = async (notificationId) => {
  const response = await API.patch(
    `/notifications/${notificationId}/read`
  );

  return response.data.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await API.patch("/notifications/read-all");

  return response.data.data;
};