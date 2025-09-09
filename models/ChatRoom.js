import mongoose from 'mongoose';
import UserDAO from './UserDAO.js';

class ChatRoom {
  constructor() {
    // Define schema
    this.chatRoomSchema = new mongoose.Schema(
      {
        participants: {
          type: [String],
          required: true,
          validate: {
            validator: function (arr) {
              // must have at least two unique participants
              return arr.length >= 2;
            },
            message: 'A private chat room must have at least two participants.',
          },
        },
      },
      { timestamps: true }
    );

    // Create the Mongoose model
    this.model = mongoose.model('ChatRoom', this.chatRoomSchema);
  }

  /**
   * Find or create a chat room for exactly 2 participants
   * (Sorting ensures the array matches what's in DB)
   */
  // async findOrCreateChatRoom(userA, userB) {
  //   const participantsSorted = [userA, userB].sort();
  //   let room = await this.model.findOne({ participants: participantsSorted });
  //   if (!room) {
  //     room = await this.model.create({ participants: participantsSorted });
  //   }
  //   return room;
  // }
  async findOrCreateChatRoom(userA, userB) {
    const userDAO = UserDAO.getInstance(); 
    const [userADoc, userBDoc] = await Promise.all([
      userDAO.findByUsername(userA),
      userDAO.findByUsername(userB),
    ]);
  
    if (
      !userADoc || userADoc.accountStatus === "Inactive" ||
      !userBDoc || userBDoc.accountStatus === "Inactive"
    ) {
      return null; 
    }
  
    const participantsSorted = [userA, userB].sort();
    let room = await this.model.findOne({ participants: participantsSorted });
    if (!room) {
      room = await this.model.create({ participants: participantsSorted });
    }
    return room;
  }
  

  /**
   * Find a room by sorted participants array (returns null if not found)
   */
  async findOneByParticipants(userA, userB) {
    const participantsSorted = [userA, userB].sort();
    return this.model.findOne({ participants: participantsSorted }).lean();
  }

  /**
   * Find all rooms that have 'username' in their participants array
   */
  async findRoomsByUser(username) {
    return this.model.find({ participants: username }).lean();
  }
}

// Export a singleton instance
const chatRoom = new ChatRoom();
export default chatRoom;