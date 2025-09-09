import mongoose from "mongoose";
import { ESNDirectory } from "../../models/ESNDirectory.js";
import dotenv from "dotenv";
dotenv.config(); // For process.env.MONGO_URI

let esnDirectory;

beforeAll(async () => {
  // await mongoose.connect("mongodb://localhost:27017/test_db6");

  esnDirectory = new ESNDirectory("mongodb://localhost:27017/test_db6");

  // Setup test data
  const User = esnDirectory.UserModel;
  await User.deleteMany();

  await User.insertMany([
    {
      username: "Alice",
      password: "test123",
      isOnline: true,
      status: "ok",
      statusTime: new Date("2023-01-01"),
    },
    {
      username: "Bob",
      password: "test123",
      isOnline: false,
      status: "help",
      statusTime: new Date("2023-01-02"),
    },
    {
      username: "Charlie",
      password: "test123",
      isOnline: true,
      status: "undefined",
      statusTime: null,
    },
  ]);
});

afterAll(async () => {
    await esnDirectory.db.connection.dropDatabase();
    await esnDirectory.db.connection.close();
  });
  

describe("ESNDirectory tests", () => {
  test("getAllUsersWithStatus returns sorted list with formatting", async () => {
    const users = await esnDirectory.getAllUsersWithStatus();
    expect(users.length).toBe(3);
    expect(users[0].isOnline).toBe("online"); // Online users first
    expect(users[0].username).toBe("Alice");
    expect(users[2].isOnline).toBe("offline");
  });

  test("getAllOnlineUsers returns only online usernames", async () => {
    const onlineUsers = await esnDirectory.getAllOnlineUsers();
    expect(onlineUsers).toContain("Alice");
    expect(onlineUsers).toContain("Charlie");
    expect(onlineUsers).not.toContain("Bob");
  });

  test("getAllOfflineUsers returns only offline usernames", async () => {
    const offlineUsers = await esnDirectory.getAllOfflineUsers();
    expect(offlineUsers).toEqual(["Bob"]);
  });

  test("getUserRecordsById returns a user by _id", async () => {
    const User = esnDirectory.UserModel;

    const bob = await User.findOne({ username: "Bob" });
    const result = await esnDirectory.getUserRecordsById(bob._id.toString());
    expect(result.username).toBe("Bob");
  });
});
