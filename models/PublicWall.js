import Message from './Message.js';

class PublicWall {
  // Retrieve all public messages using the abstraction defined in Message model
  static async getMessages() {
    return Message.findSortedMessages();
  }

  // Post a new message to the public wall
  static async postMessage(username, message, status, date) {
    return Message.createMessage(username, message, status, date);
  }
}

export default PublicWall;