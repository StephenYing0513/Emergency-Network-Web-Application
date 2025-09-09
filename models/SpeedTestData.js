// models/SpeedTestData.js
import mongoose from "mongoose";

class SpeedTestData {
  constructor() {
    // SpeedTest data schema
    this.schema = new mongoose.Schema({
      message: {
        type: String,
        required: true,
      },
      date: {
        type: Date,
        default: Date.now,
      },
    });

    // Create the model (collection name "SpeedTestData")
    this.model = mongoose.model("SpeedTestData", this.schema);
  }

  async countMessages() {
    return this.model.countDocuments();
  }

  // Create a new test message
  async createTestMessage(message) {
    return this.model.create({ message });
  }

  async getAllTestMessages() {
    return this.model.find({}).sort({ date: 1 });
  }

  async clearAllTestMessages() {
    return this.model.deleteMany({});
  }
}

const speedTestData = new SpeedTestData();
export default speedTestData;