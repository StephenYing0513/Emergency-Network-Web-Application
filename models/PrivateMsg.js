import mongoose from "mongoose";

class PrivateMsg {
  constructor() {
    // Define the schema
    this.privateMsgSchema = new mongoose.Schema(
      {
        chatRoom: {type: mongoose.Schema.Types.ObjectId, ref: "ChatRoom", required: true,},
        sender: {type: String, required: true,},
        message: {type: String, required: true,},
        date: {type: Date, default: Date.now,},
        status: {type: String, default: "undefined",},
        readBy: {type: [String], default: [],},
      },
      { timestamps: true }
    );
    this.model = mongoose.model("PrivateMsg", this.privateMsgSchema);
  }

  /**
   * Create a new private message
   *  - automatically marks the sender as having read it
   */
  async createMessage(
    roomId,
    sender,
    message,
    status = "undefined",
    date = new Date()
  ) {
    const newMsg = new this.model({
      chatRoom: roomId,
      sender,
      message,
      status,
      date,
      readBy: [sender],
    });
    return newMsg.save();
  }

  /**
   * Get all messages in a room, sorted by date ascending
   */
  async getMessagesInRoom(roomId) {
    return this.model.find({ chatRoom: roomId }).sort({ date: 1 }).lean();
  }

  /**
   * Mark all messages in a room as read by 'username'
   */
  async markAllAsReadInRoom(roomId, username) {
    return this.model.updateMany(
      { chatRoom: roomId, readBy: { $ne: username } },
      { $addToSet: { readBy: username } }
    );
  }

  /**
   * Count how many messages are unread by 'username' in a room
   */
  async countUnread(roomId, username) {
    return this.model.countDocuments({
      chatRoom: roomId,
      readBy: { $ne: username },
    });
  }

  /**
   * Mark messages (by IDs) as read by 'username'
   */
  async markMessagesAsReadByIds(messageIds, username) {
    return this.model.updateMany(
      { _id: { $in: messageIds } },
      { $addToSet: { readBy: username } }
    );
  }

  async searchPrivateMessagesByKeywords(roomId, keywordsArray) {
    const keywordRegex = keywordsArray.map((word) => new RegExp(word, "i"));

    return this.model
      .find({
        chatRoom: roomId,
        $or: keywordRegex.map((regex) => ({ message: { $regex: regex } })),
      })
      .sort({ date: -1 })
      .lean();
  }
}

// Export a singleton instance
const privateMsg = new PrivateMsg();
export default privateMsg;
