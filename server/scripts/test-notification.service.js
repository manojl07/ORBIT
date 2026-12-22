require("dotenv").config();
const mongoose = require("mongoose");




const connectDB = require("../src/config/db");
const Notification = require("../src/models/notification.model");

const {
  createNotification,
  deleteUnreadLikeNotification,
} = require("../src/services/notification.service");

const runTests = async () => {
  let recipient;
  let actor;
  let unreadEventId;
  let readEventId;

  try {
    await connectDB();

    // Ensure the schema indexes exist before testing
    await Notification.init();

    recipient = new mongoose.Types.ObjectId();
    actor = new mongoose.Types.ObjectId();

    unreadEventId = new mongoose.Types.ObjectId().toString();
    readEventId = new mongoose.Types.ObjectId().toString();

    console.log("\n--- Notification Service Tests ---\n");

    // TEST 1: Create notification
    const firstNotification = await createNotification({
      recipient,
      actor,
      type: "like",
      sourceEventType: "Like",
      sourceEventId: unreadEventId,
    });

    console.log(
      "TEST 1 - Create notification:",
      firstNotification ? "PASSED" : "FAILED"
    );

    // TEST 2: Duplicate event should return existing notification
    const duplicateNotification = await createNotification({
      recipient,
      actor,
      type: "like",
      sourceEventType: "Like",
      sourceEventId: unreadEventId,
    });

    const duplicateCount = await Notification.countDocuments({
      recipient,
      sourceEventType: "Like",
      sourceEventId: unreadEventId,
    });

    const duplicatePassed =
      firstNotification._id.equals(duplicateNotification._id) &&
      duplicateCount === 1;

    console.log(
      "TEST 2 - Duplicate prevention:",
      duplicatePassed ? "PASSED" : "FAILED"
    );

    // TEST 3: Unread notification should be deleted
    const deletedNotification = await deleteUnreadLikeNotification({
      recipient,
      actor,
      sourceEventId: unreadEventId,
    });

    console.log(
      "TEST 3 - Delete unread like:",
      deletedNotification ? "PASSED" : "FAILED"
    );

    // Create another notification for read-state testing
    const readNotification = await createNotification({
      recipient,
      actor,
      type: "like",
      sourceEventType: "Like",
      sourceEventId: readEventId,
    });

    // Mark it as read
    await Notification.updateOne(
      { _id: readNotification._id },
      { $set: { readAt: new Date() } }
    );

    // TEST 4: Read notification should not be deleted
    const readDeletionResult = await deleteUnreadLikeNotification({
      recipient,
      actor,
      sourceEventId: readEventId,
    });

    const preservedNotification = await Notification.findById(
      readNotification._id
    );

    const readPassed =
      readDeletionResult === null &&
      preservedNotification !== null &&
      preservedNotification.readAt !== null;

    console.log(
      "TEST 4 - Preserve read notification:",
      readPassed ? "PASSED" : "FAILED"
    );

    console.log("\n--- Tests Completed ---");
  } catch (error) {
    console.error("\nTEST ERROR:", error);
  } finally {
    // Remove only documents created by this test
    if (recipient) {
      await Notification.deleteMany({ recipient });
    }

    await mongoose.disconnect();
  }
};

runTests();
