import mongoose from "mongoose";
import { formatDate } from '../utils/dateFormatter.js';
class Message {
  constructor() {
    // Define the schema
    this.messageSchema = new mongoose.Schema({
      username: {
        type: String,
        required: true,
      },
      message: {
        type: String,
        required: true,
      },
      date: {
        type: Date,
        default: Date.now,
      },
      status: {
        type: String,
        default: "undefined", // Placeholder for future status functionality.
      },
    });

    // Create the model
    this.model = mongoose.model("Message", this.messageSchema);
  }

  // Create a new message
  async createMessage(username, message, status, date) {
    const newMsg = new this.model({ 
      username, 
      message, 
      status, 
      date: formatDate(date) ? new Date(date) : formatDate(new Date()) 
    });
    return newMsg.save();
  }

  // Find all messages sorted by date (oldest first)
  // async findSortedMessages() {
  //   return this.model.find({}).sort({ date: 1 });
  // }
  async findSortedMessages() {
    const results = await this.model.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "username",
          foreignField: "username",
          as: "user_info"
        }
      },
      { $unwind: "$user_info" },
      {
        $match: {
          "user_info.accountStatus": { $ne: "Inactive" }
        }
      },
      { $sort: { date: 1 } }
    ]);
  
    return results;
  }
  

  // Update a message
  async updateMessage(id, newData) {
    return this.model.findByIdAndUpdate(id, newData, { new: true });
  }
  
  async searchMessagesByKeywords(keywordsArray) {
    const keywordRegex = keywordsArray.map((word) => ({
      message: { $regex: word, $options: "i" }
    }));
  
    const pipeline = [
      {$match: { $or: keywordRegex }},
      {$lookup: {from: "users", localField: "username", foreignField: "username", as: "user_info"}
      },
      { $unwind: "$user_info" },
      {$match: { "user_info.accountStatus": { $ne: "Inactive" }}},
      { $sort: { date: -1 } }
    ];
  
    return this.model.aggregate(pipeline);
  }
  
}

// Create and export a singleton instance
const message = new Message();
export default message;
