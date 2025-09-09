import mongoose from "mongoose";
import IDatabase from "./IDatabase.js";
import User from "../models/User.js"; // Still importing for potential logic use

class MongoDB extends IDatabase {
  constructor(connectionString) {
    super();
    this.connection = mongoose.createConnection(connectionString);

    // Define Mongoose schema separately (decoupled from Citizen.js)
    const UserSchema = new mongoose.Schema({
      username: { type: String, required: true, unique: true },
      password: { type: String, required: true },
      accountStatus: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
      privilege: { type: String, enum: ['Administrator', 'Coordinator', 'Citizen'], default: 'Citizen' },
      isOnline: { type: Boolean, default: false },
      status: {type: String, default: "undefined"},
      statusTime: {type: Date, default: Date.now,},
      lowercase_username: {type: String, unique: true},
      lastActive: {type: Date, default: Date.now},
      statusHistory: [{
        status: { type: String },
        time: { type: Date }
      }],
      // missing citizen
      isMissing: { type: Boolean, default: false }, gender: { type: String }, age: { type: Number }, height: { type: Number }, physicalFeatures: { type: String }, photo: { type: Buffer }, reportedMissingAt: { type: Date }
    });

    // Register model with connection
    this.models = {
      users: this.connection.model("User", UserSchema),
    };
  }

  async init() {
    console.log("MongoDB connection initialized.");
  }

  async close() {
    if (this.connection) {
      await this.connection.close();
    }
  }
  
  

  async createResource(type, data) {
    if (!this.models[type]) throw new Error(`Model ${type} not found`);
    return await this.models[type].create(data);
  }

  async readResource(collection, filter) {
    return await this.connection.collection(collection).findOne(filter);
  }

  async readResources(collection, filter = {}) {
    if (!this.models[collection]) {
      throw new Error(`Model ${collection} not found`);
    }
  
    return await this.models[collection].find(filter).lean().exec();
  }
  

  async updateResource(type, key, updateData) {
    if (!this.models[type]) throw new Error(`Model ${type} not found`);
    return await this.models[type].findOneAndUpdate(
      { username: key },
      updateData,
      { new: true }
    ).exec();
  }

  async updateResourceById(type, id, updateData) {
    if (!this.models[type]) throw new Error(`Model ${type} not found`);
    return await this.models[type].findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).exec();
  }

  async deleteResource(type, key) {
    if (!this.models[type]) throw new Error(`Model ${type} not found`);
    return await this.models[type].deleteOne({ username: key }).exec();
  }

  async updateMany(collection, filter, update) {
    try {
      const result = await this.connection.collection(collection).updateMany(filter, update);
      console.log(`UpdateMany on ${collection}: matched ${result.matchedCount}, modified ${result.modifiedCount}`);
      return result;
    } catch (error) {
      console.error(`Error in updateMany for ${collection}:`, error);
      throw error;
    }
  }

  getModel(modelName){
    return this.models[modelName];
  }

  objectId(id) {
    return new mongoose.Types.ObjectId(id);
  }
}

export default MongoDB;
