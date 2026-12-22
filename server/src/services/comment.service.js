const Comment = require('../models/comment.model')
const Post = require('../models/post.model')
const ApiError = require('../utils/ApiError')

const { createNotification, deleteUnreadCommentNotification } = require("./notification.service");
const { emitNewNotification } = require("../socket/notification.socket");



const createComment = async ({ postId, userId, content, io }) => {
  const post = await Post.findById(postId);

  if (!post) {
    throw new ApiError(404, "Post not found");
  }

  const comment = await Comment.create({
    content,
    user: userId,
    post: postId,
  });

  post.commentsCount += 1;
  await post.save();

  // Create notification for the post owner
  try {
    const notification = await createNotification({
      recipient: post.user,
      actor: userId,
      type: "comment",
      post: post._id,
      comment: comment._id,
      sourceEventType: "Comment",
      sourceEventId: comment._id,
    });

    if (notification) {
      emitNewNotification(io, notification);
    }
  } catch (error) {
    console.error("Failed to create comment notification:", error.message);
  }

  await comment.populate("user", "username profileImg");

  return {
    id: comment._id,
    content: comment.content,
    user: {
      id: comment.user._id,
      username: comment.user.username,
      profileImg: comment.user.profileImg,
    },
    createdAt: comment.createdAt,
  };
};


const getComments = async (postId) => {
  const comments = await Comment.find({ post: postId }).populate("user", "username profileImg").sort({ createdAt: -1 });

  return comments.map((comment) => ({
    id: comment._id,
    content: comment.content,
    user: {
      id: comment.user._id,
      username: comment.user.username,
      profileImg: comment.user.profileImg,
    },
    createdAt: comment.createdAt,
  }));
};


const deleteComment = async ({ commentId, userId }) => {
  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.user.toString() !== userId.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  const post = await Post.findById(comment.post);

  // Update post comment count
  if (post) {
    post.commentsCount = Math.max(0, post.commentsCount - 1);
    await post.save();
  }

  await Comment.findByIdAndDelete(commentId);

  // Remove the corresponding unread notification
  if (post) {
    try {
      await deleteUnreadCommentNotification({
        recipient: post.user,
        actor: comment.user,
        post: comment.post,
        sourceEventId: comment._id,
      });
    } catch (error) {
      console.error(
        "Failed to delete unread comment notification:",
        error.message
      );
    }
  }

  return true;
};


module.exports = { createComment, getComments, deleteComment }