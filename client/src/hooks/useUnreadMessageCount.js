import useConversations from "./useConversations";

const useUnreadMessageCount = () => {
  const { data: conversations = [], ...queryState } = useConversations();

  const unreadCount = conversations.reduce(
    (total, conversation) =>
      total + Math.max(0, Number(conversation.unreadCount) || 0),
    0
  );

  return {
    unreadCount,
    ...queryState,
  };
};

export default useUnreadMessageCount;
