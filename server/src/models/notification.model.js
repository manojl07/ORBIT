const mongoose = require('mongoose')


const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, },
  type: {type: String,enum: ["follow", "like", "comment"],required: true,},
  post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null, },
  sourceEventType: {type: String, enum: ["Like", "Comment", "Follow"], required: true,},
  comment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null, },
  sourceEventId: { type: String, required: true, },
  readAt: { type: Date, default: null },
}, { timestamps: true })

notificationSchema.index({recipient: 1, createdAt: -1})

notificationSchema.index({recipient: 1, sourceEventType: 1, sourceEventId: 1}, {unique: true})

module.exports = mongoose.model("Notification", notificationSchema);