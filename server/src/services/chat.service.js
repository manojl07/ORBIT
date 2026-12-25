
const mongoose = require("mongoose");

const User = require("../models/user.model");
const Conversation = require("../models/conversation.model");
const Message = require("../models/message.model");

const ApiError = require("../utils/ApiError");

const MAX_MESSAGE_LENGTH = 2000;


console.log("MESSAGE MODEL DIAGNOSTIC:", {
  type: typeof Message,
  modelName: Message?.modelName,
  find: typeof Message?.find,
  resolvedPath: require.resolve("../models/message.model"),
});

console.log("MESSAGE MODEL CHECK:", {
  value: Message,
  type: typeof Message,
  keys: Object.keys(Message || {}),
  modelName: Message?.modelName,
  find: typeof Message?.find,
  resolvedPath: require.resolve("../models/message.model"),
});

/* =====================================================
   COMMON HELPERS
===================================================== */

// Validate and normalize MongoDB user IDs.
const normalizeUserId = (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  return new mongoose.Types.ObjectId(userId);
};

// Extract an ID from either:
// 1. An unpopulated ObjectId
// 2. A populated Mongoose document
// 3. A populated plain JavaScript object (.lean())

const getReferencedUserId = (user) => {
  if (!user) {
    return null;
  }

  const userId = user._id ?? user;

  if (!userId) {
    return null;
  }

  return userId.toString();
};

// Generate a deterministic key for direct conversations.
const getDirectKey = (userA, userB) => {
  const ids = [userA.toString(), userB.toString(),].sort();
  return `${ids[0]}:${ids[1]}`;
};

// Check whether a user belongs to a conversation.
const isParticipant = (conversation, userId) => {
  if (!conversation?.participants || !userId) {
    return false;
  }

  const normalizedUserId = userId.toString();

  return conversation.participants.some((participant) => getReferencedUserId(participant.user) === normalizedUserId);
};

// Retrieve a particular participant.
const getParticipant = (conversation, userId) => {
  if (!conversation?.participants || !userId) {
    return undefined;
  }

  const normalizedUserId = userId.toString();
  return conversation.participants.find((participant) => getReferencedUserId(participant.user) === normalizedUserId);
};

const assertMutualFollow = async ({ currentUserId, targetUserId, }) => {
  const [currentFollowsTarget, targetFollowsCurrent] = await Promise.all([User.exists({ _id: currentUserId, following: targetUserId, }), User.exists({ _id: targetUserId, following: currentUserId, }),]);

  if (!currentFollowsTarget || !targetFollowsCurrent) {
    throw new ApiError(403, "You can only message users who follow you back");
  }
};

/* =====================================================
   CREATE / GET DIRECT CONVERSATION
===================================================== */

const getOrCreateDirectConversation = async ({ currentUserId, targetUserId, }) => {
  const currentUser = normalizeUserId(currentUserId);
  const targetUser = normalizeUserId(targetUserId);

  if (currentUser.toString() === targetUser.toString()) {
    throw new ApiError(400, "You cannot message yourself");
  }

  // Confirm that the target user exists.
  const targetExists = await User.exists({ _id: targetUser, });

  if (!targetExists) {
    throw new ApiError(404, "User not found");
  }

  // Generate the canonical pair key.
  const directKey = getDirectKey(currentUser, targetUser);

  // Check whether this conversation already exists.
  let conversation = await Conversation.findOne({ directKey, }).populate("participants.user", "_id username profileImg isVerified").lean();

  // Enforce mutual-follow authorization.
  await assertMutualFollow({ currentUserId: currentUser, targetUserId: targetUser, });

  if (conversation) {
    return conversation;
  }

  try {
    conversation = await Conversation.create({
      type: "direct",
      directKey,
      participants: [
        {
          user: currentUser,
        },
        {
          user: targetUser,
        },
      ],
    });
  } catch (error) {
    /*
     * Two requests might attempt to create
     * the same conversation simultaneously.
     *
     * The unique directKey index protects us.
     */
    if (error.code !== 11000) {
      throw error;
    }

    // Retrieve the conversation created by the other request.
    conversation = await Conversation.findOne({ directKey, });

    if (!conversation) {
      throw error;
    }
  }

  // Return the conversation with populated participants.
  return Conversation.findById(conversation._id).populate("participants.user", "_id username profileImg isVerified").lean();
};

/* =====================================================
   GET USER CONVERSATIONS
===================================================== */


const getUserConversations = async ({ userId }) => {
  const normalizedUserId = normalizeUserId(userId);

  const conversations = await Conversation.find({ "participants.user": normalizedUserId, }).sort({ lastMessageAt: -1, updatedAt: -1 }).populate("participants.user", "_id username profileImg isVerified").lean();

  // Collect the other participant IDs.
  const otherUserIds = conversations.map((conversation) => {
    const otherParticipant = conversation.participants.find((participant) => getReferencedUserId(participant.user) !== normalizedUserId.toString());
    return getReferencedUserId(otherParticipant?.user);
  }).filter(Boolean);

  // Fetch mutual-follow permissions for all conversations.
  const [currentUser, otherUsers] = await Promise.all([
    User.findById(normalizedUserId).select("following").lean(),
    User.find({ _id: { $in: otherUserIds }, }).select("_id following").lean(),
  ]);

  const currentFollowing = new Set((currentUser?.following ?? []).map(String));

  const otherUsersMap = new Map(otherUsers.map((user) => [user._id.toString(), new Set((user.following ?? []).map(String)),]));

  return conversations.map((conversation) => {
    const currentParticipant = getParticipant(conversation, normalizedUserId);

    const otherParticipant = conversation.participants.find((participant) => getReferencedUserId(participant.user) !== normalizedUserId.toString());

    const otherUser = otherParticipant?.user || null;
    const otherUserId = getReferencedUserId(otherUser);

    const otherFollowing = otherUsersMap.get(otherUserId);

    const canMessage = currentFollowing.has(otherUserId) && otherFollowing?.has(normalizedUserId.toString()) === true;

    return {
      ...conversation,
      otherUser,
      unreadCount: currentParticipant?.unreadCount || 0,
      canMessage,
    };
  });
};


/* =====================================================
   GET CONVERSATION
===================================================== */

const getConversationForUser = async ({ conversationId, userId, }) => {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, "Invalid conversation ID");
  }

  // Populate participants so their user information
  // is available to the frontend and other services.
  const conversation = await Conversation.findById(conversationId).populate("participants.user", "_id username profileImg isVerified").lean();

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  // Verify that the authenticated user belongs
  // to this conversation.
  if (!isParticipant(conversation, userId)) {
    throw new ApiError(403, "You are not a participant in this conversation");
  }

  return conversation;
};

/* =====================================================
   GET MESSAGE HISTORY
===================================================== */

const getMessages = async ({ conversationId, userId, cursor = null, limit = 30, }) => {
  // Verify conversation access first.
  const conversation = await getConversationForUser({ conversationId, userId, });

  let safeLimit = Number(limit);

  if (!Number.isInteger(safeLimit) || safeLimit < 1) {
    safeLimit = 30;
  }

  safeLimit = Math.min(safeLimit, 50);

  const query = { conversation: conversation._id, };

  /*
   * Cursor format:
   *
   * base64(JSON({
   *   createdAt,
   *   id
   * }))
   */

  if (cursor) {
    let decodedCursor;

    try {
      decodedCursor = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    } catch {
      throw new ApiError(400, "Invalid message cursor");
    }

    if (!decodedCursor?.createdAt || !mongoose.Types.ObjectId.isValid(decodedCursor.id)) {
      throw new ApiError(400, "Invalid message cursor");
    }

    const cursorDate = new Date(decodedCursor.createdAt);

    if (Number.isNaN(cursorDate.getTime())) {
      throw new ApiError(400, "Invalid message cursor");
    }

    query.$or = [
      {
        createdAt: { $lt: cursorDate, },
      },
      {
        createdAt: cursorDate,
        _id: { $lt: new mongoose.Types.ObjectId(decodedCursor.id), },
      },
    ];
  }

  /*
   * Fetch one extra message so we know
   * whether another page exists.
   */

  const messages = await Message.find(query).sort({ createdAt: -1, _id: -1, }).limit(safeLimit + 1).populate("sender", "_id username profileImg isVerified").lean();

  const hasMore = messages.length > safeLimit;

  if (hasMore) {
    messages.pop();
  }

  // Generate the next cursor from the oldest
  // message in the current page.
  const nextCursor = hasMore && messages.length > 0 ? Buffer.from(JSON.stringify({
    createdAt: messages[messages.length - 1].createdAt,
    id: messages[messages.length - 1]._id,
  })).toString("base64url") : null;

  /*
   * History is returned oldest → newest
   * for straightforward frontend rendering.
   */

  messages.reverse();

  return {
    messages,
    pagination: { hasMore, nextCursor, },
  };
};

/* =====================================================
   SEND MESSAGE
===================================================== */

const sendMessage = async ({ conversationId, senderId, clientMessageId, text, }) => {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, "Invalid conversation ID");
  }

  const normalizedSenderId = normalizeUserId(senderId);

  if (typeof clientMessageId !== "string" || !clientMessageId.trim() || clientMessageId.trim().length > 100) {
    throw new ApiError(400, "Invalid client message ID");
  }

  if (typeof text !== "string") {
    throw new ApiError(400, "Message text is required");
  }

  const normalizedText = text.trim();

  if (!normalizedText) {
    throw new ApiError(400, "Message cannot be empty");
  }

  if (normalizedText.length > MAX_MESSAGE_LENGTH) {
    throw new ApiError(400, `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`);
  }

  // Retrieve conversation without populate.
  // Here participant.user is an ObjectId.
  const conversation = await Conversation.findById(conversationId);

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  // Verify sender authorization.
  // This helper now works with populated and
  // unpopulated references.
  // Verify sender authorization.
  if (!isParticipant(conversation, normalizedSenderId)) {
    throw new ApiError(403, "You are not a participant in this conversation");
  }

  // Find the other participant.
  const recipient = conversation.participants.find((participant) => getReferencedUserId(participant.user) !== normalizedSenderId.toString());

  if (!recipient) {
    throw new ApiError(500, "Conversation recipient not found");
  }

  const recipientUserId = getReferencedUserId(recipient.user);

  // Enforce mutual-follow authorization.
  await assertMutualFollow({ currentUserId: normalizedSenderId, targetUserId: recipientUserId, });

  const normalizedClientMessageId = clientMessageId.trim();

  /*
   * IDEMPOTENCY CHECK
   *
   * If the client retries because it didn't
   * receive the acknowledgement, don't create
   * another message.
   */

  const existingMessage = await Message.findOne({ conversation: conversation._id, sender: normalizedSenderId, clientMessageId: normalizedClientMessageId, }).populate("sender", "_id username profileImg isVerified").lean();

  if (existingMessage) {
    return {
      message: existingMessage,
      duplicate: true,
    };
  }

  const session = await mongoose.startSession();

  try {
    let createdMessage;

    await session.withTransaction(async () => {
      // 1. Create and persist the message.
      const [message] = await Message.create(
        [
          {
            conversation: conversation._id,
            sender: normalizedSenderId,
            clientMessageId: normalizedClientMessageId,
            type: "text",
            text: normalizedText,
          },
        ],
        { session }
      );

      createdMessage = message;

      // 2. Find the recipient.
      const recipient = conversation.participants.find((participant) => getReferencedUserId(participant.user) !== normalizedSenderId.toString());

      if (!recipient) {
        throw new ApiError(500, "Conversation recipient not found");
      }

      const recipientUserId = new mongoose.Types.ObjectId(getReferencedUserId(recipient.user));

      /*
       * 3. Update recipient unread count
       *    and conversation preview atomically.
       */

      await Conversation.updateOne(
        {
          _id: conversation._id,
        },
        {
          $set: {
            lastMessage: {
              messageId: message._id,
              sender: normalizedSenderId,
              text: normalizedText,
              createdAt: message.createdAt,
            },
            lastMessageAt: message.createdAt,
          },
          $inc: {
            "participants.$[recipient].unreadCount": 1,
          },
        },
        {
          session,
          arrayFilters: [
            {
              "recipient.user": recipientUserId,
            },
          ],
        }
      );
    });

    /*
     * The transaction has committed successfully.
     *
     * Now fetch the populated message.
     */

    const populatedMessage = await Message.findById(createdMessage._id).populate("sender", "_id username profileImg isVerified").lean();

    return {
      message: populatedMessage,
      duplicate: false,
    };

  } catch (error) {

    /*
     * A concurrent retry may have won
     * the unique clientMessageId race.
     */

    if (error.code === 11000) {
      const duplicateMessage = await Message.findOne({
        conversation: conversation._id,
        sender: normalizedSenderId,
        clientMessageId: normalizedClientMessageId,
      }).populate("sender", "_id username profileImg isVerified").lean();

      if (duplicateMessage) {
        return {
          message: duplicateMessage,
          duplicate: true,
        };
      }
    }

    throw error;

  } finally {
    await session.endSession();
  }
};

/* =====================================================
   MARK CONVERSATION AS READ
===================================================== */


const markConversationAsRead = async ({ conversationId, userId, messageId, }) => {

  const normalizedUserId = normalizeUserId(userId);

  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, "Invalid conversation ID");
  }

  if (!mongoose.Types.ObjectId.isValid(messageId)) {
    throw new ApiError(400, "Invalid message ID");
  }

  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      // 1. Load the conversation and verify membership.
      const conversation = await Conversation.findById(conversationId).session(session);

      if (!conversation) {
        throw new ApiError(404, "Conversation not found");
      }

      if (!isParticipant(conversation, normalizedUserId)) {
        throw new ApiError(403, "You are not a participant in this conversation");
      }

      // 2. Verify that the requested read marker belongs
      //    to this conversation.
      const requestedMessage = await Message.findOne({ _id: messageId, conversation: conversation._id, }).session(session);

      if (!requestedMessage) {
        throw new ApiError(404, "Message not found");
      }

      const participant = getParticipant(conversation, normalizedUserId);

      // 3. Never move the read marker backwards.
      let effectiveReadMessage = requestedMessage;

      if (participant.lastReadMessage) {
        const previousReadMessage = await Message.findOne({ _id: participant.lastReadMessage, conversation: conversation._id, }).session(session);

        if (previousReadMessage) {
          const previousIsNewer = previousReadMessage.createdAt > requestedMessage.createdAt ||
            (
              previousReadMessage.createdAt.getTime() ===
              requestedMessage.createdAt.getTime() &&
              previousReadMessage._id.toString() >
              requestedMessage._id.toString()
            );

          if (previousIsNewer) {
            effectiveReadMessage = previousReadMessage;
          }
        }
      }

      // 4. Count incoming messages newer than the effective
      //    read marker. Messages sent by this user do not count.
      const unreadCount = await Message.countDocuments({
        conversation: conversation._id, sender: { $ne: normalizedUserId },
        $or: [
          {
            createdAt: { $gt: effectiveReadMessage.createdAt, },
          },
          {
            createdAt: effectiveReadMessage.createdAt,
            _id: { $gt: effectiveReadMessage._id, },
          },
        ],
      }).session(session);

      // 5. Persist the marker and accurate unread count together.
      await Conversation.updateOne(
        {
          _id: conversation._id,
          "participants.user": normalizedUserId,
        },
        {
          $set: {
            "participants.$.lastReadMessage": effectiveReadMessage._id,
            "participants.$.unreadCount": unreadCount,
          },
        },
        { session }
      );

      result = {
        conversationId: conversation._id,
        messageId: effectiveReadMessage._id,
        unreadCount,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

const areMutualFollowers = async ({ userAId, userBId }) => {
  const [aFollowsB, bFollowsA] = await Promise.all([
    User.exists({ _id: userAId, following: userBId, }),
    User.exists({ _id: userBId, following: userAId, }),
  ]);

  return Boolean(aFollowsB && bFollowsA);
};


/* =====================================================
   EXPORTS
===================================================== */

module.exports = { getDirectKey, getReferencedUserId, isParticipant, getParticipant, getOrCreateDirectConversation, getUserConversations, getConversationForUser, getMessages, sendMessage, markConversationAsRead, areMutualFollowers, };
