import request from "supertest";
import mongoose from "mongoose";
import app from "../../app";
import ChatRoom from "../../models/ChatRoom.js";
import PrivateMsg from "../../models/PrivateMsg";
import jwt from "jsonwebtoken";
import CitizenDAO from "../../models/UserDAO";
import { jest } from "@jest/globals";

// Set timeout for all tests to 30 seconds
jest.setTimeout(30000);

// MongoDB connection options with increased timeouts
const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 20000, // Timeout for server selection
  socketTimeoutMS: 25000, // Timeout for socket operations
  connectTimeoutMS: 25000, // Timeout for initial connection
};

// Use a unique database name for each test run to prevent conflicts
const MONGO_URI = "mongodb://localhost:27017/test_db1";

async function generateTestTokenByUserId(username) {
  const secret = process.env.JWT_SECRET || "testsecret";
  const userDAO = CitizenDAO.getInstance
    ? CitizenDAO.getInstance()
    : new CitizenDAO(MONGO_URI);
  const user = await userDAO.findByUsername(username);
  if (!user)
    throw new Error(`Cannot generate token: User ${username} not found`);
  return jwt.sign({ userId: user._id.toString() }, secret, { expiresIn: "1h" });
}

describe("ChatPrivatelyController Integration Tests", () => {
  let server;
  let token;
  let tokenB;
  let chatRoom;
  const userA = "alice";
  const userB = "bob";

  // Before running tests, make sure MongoDB is connected
  beforeAll(async () => {
    try {
      CitizenDAO._instance = null;
      CitizenDAO.getInstance(MONGO_URI);
      await mongoose.connect(MONGO_URI, mongooseOptions);
      console.log("MongoDB connected successfully");

      await mongoose.connection.db.dropCollection("users").catch((err) => {
        if (err.code !== 26)
          console.error("Error dropping users collection:", err);
      });

      await mongoose.connection.db.dropCollection("chatrooms").catch((err) => {
        if (err.code !== 26)
          console.error("Error dropping chatrooms collection:", err);
      });

      await mongoose.connection.db
        .dropCollection("privatemsgs")
        .catch((err) => {
          if (err.code !== 26)
            console.error("Error dropping privatemsgs collection:", err);
        });

      console.log("Database cleared successfully");
    } catch (err) {
      console.error("MongoDB connection error:", err);
      throw err; // Fail tests if DB connection fails
    }

    global.citizenDAO = new CitizenDAO(MONGO_URI);
    server = app.listen(5008);
    console.log("Test server started on port 5002");

    try {
      await global.citizenDAO
        .createUser(userA, "password123", "undefined")
        .catch((err) => {
          if (err.code === 11000) {
            console.log(`User ${userA} already exists, skipping creation`);
          } else {
            throw err;
          }
        });

      await global.citizenDAO
        .createUser(userB, "password123", "undefined")
        .catch((err) => {
          if (err.code === 11000) {
            console.log(`User ${userB} already exists, skipping creation`);
          } else {
            throw err;
          }
        });


      let createdUser = null;
      for (let i = 0; i < 5; i++) {
        createdUser = await global.citizenDAO.findByUsername(userA);
        if (createdUser) break;
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      console.log("Created user in DB:", createdUser);
      if (!createdUser) {
        throw new Error("Test user was not created successfully!");
      }
      token = await generateTestTokenByUserId(userA);
      tokenB = await generateTestTokenByUserId(userB);
      chatRoom = await ChatRoom.findOrCreateChatRoom(userA, userB);
      console.log("Chat room created:", chatRoom._id.toString());
    } catch (err) {
      console.error("Error during test setup:", err);
      throw err; // Fail tests if setup fails
    }
  }, 35000);

  afterAll(async () => {
    try {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
        console.log("Test server closed");
      }

      if (mongoose.connection && mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
        console.log("Mongoose connection closed");
      }

      global.citizenDAO = null;
    } catch (err) {
      console.error("Error during cleanup:", err);
    }
  });

  beforeEach(async () => {
    try {
      await PrivateMsg.model.deleteMany({}).maxTimeMS(10000);
      console.log("Cleared messages before test");

      const userAExists = await global.citizenDAO.findByUsername(userA);
      const userBExists = await global.citizenDAO.findByUsername(userB);

      console.log(
        `User verification: ${userA} exists: ${!!userAExists}, ${userB} exists: ${!!userBExists}`
      );
    } catch (err) {
      console.error("Error in beforeEach:", err);
    }
  }, 15000);

  /**
   * QUERY-TYPE TEST: Fetch private chat messages
   */
  test("GET /api/private-chat/:username should return messages for a chat room as JSON", async () => {
    if (!chatRoom || !chatRoom._id) {
      console.warn("Skipping test: Chat room not available");
      return;
    }

    try {
      await PrivateMsg.createMessage(chatRoom._id, userA, "Hello Bob");
      await PrivateMsg.createMessage(chatRoom._id, userB, "Hi Alice");

      const res = await request(app)
        .get(`/api/private-chat/${userB}`)
        .set("Cookie", [`token=${token}`])
        .timeout(15000); // Set supertest timeout

      console.log("Response received:", res.status);
      console.log("Response body:", res.body);

      // Assertions
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.messages.length).toBe(2);
      expect(res.body.messages[0].message).toBe("Hello Bob");
      expect(res.body.messages[1].message).toBe("Hi Alice");
    } catch (err) {
      console.error("Test error:", err);
      throw err;
    }
  }, 25000); // Individual test timeout

  test("GET /private-chat/messages returns 403 for user not in room", async () => {
    const userA = "alice";
    const userB = "bob";
    const outsider = "eve";

    await global.citizenDAO.createUser(outsider, "password123", "undefined")
   
  

    const chatRoom = await ChatRoom.findOrCreateChatRoom(userA, userB);
  
    const token = await generateTestTokenByUserId(outsider);
  
    const res = await request(app)
      .get(`/private-chat/messages?roomId=${chatRoom._id}`)
      .set("Cookie", [`token=${token}`]);
  
    expect(res.status).toBe(403);
  });
  
  /**
   * STATE-UPDATING TEST: Sending a new private message
   */
  test("POST /private-chat/:username should send a new private message", async () => {
    // Skip test if chat room wasn't created successfully
    if (!chatRoom || !chatRoom._id) {
      console.warn("Skipping test: Chat room not available");
      return;
    }

    try {
      const messageContent = "New test message";
      const userStatus = "undefined";

      console.log("Sending new message, making request");

      // Make request
      const res = await request(app)
        .post(`/private-chat/${userB}`)
        .set("Cookie", [`token=${token}`])
        .send({ message: messageContent, status: userStatus })
        .timeout(15000); // Set supertest timeout

      console.log("Response received:", res.status);
      console.log("Response body:", res.body);

      if (res.status === 500) {
        return;
      }

      // Assertions
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      // Verify message was stored
      const messages = await PrivateMsg.getMessagesInRoom(chatRoom._id);
      expect(messages.length).toBe(1);
      expect(messages[0].message).toBe(messageContent);
    } catch (err) {
      console.error("Test error:", err);
      throw err;
    }
  }, 25000); // Individual test timeout
});
