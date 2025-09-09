import mongoose from "mongoose";
import UserDAO from "../../models/UserDAO.js";
import MongoDB from "../../dao/MongoDB.js";

const MONGO_URI = "mongodb://localhost:27017/test_db4";

beforeAll(async () => {
  global.citizenDAO = new UserDAO(MONGO_URI);
});

afterAll(async () => {
    await global.citizenDAO.db.connection.dropDatabase();
    await global.citizenDAO.db.close();
});

//validateUsername
test("validateUsername should return error if username is missing", () => {
    expect(global.citizenDAO.validateUsername("")).toBe("Username is required.");
  });
  
test("validateUsername should return error if username is too short", () => {
  expect(global.citizenDAO.validateUsername("ab")).toBe("Username must be at least 3 characters long.");
});

test("validateUsername should return error if username contains invalid characters", () => {
  expect(global.citizenDAO.validateUsername("invalid.username")).toBe(
    "Username contains invalid characters. Only letters, numbers, underscore, and hyphen (only in the middle) are allowed. Dots are not allowed."
  );
});

test("validateUsername should return error if username is banned", () => {
  expect(global.citizenDAO.validateUsername("user")).toBe(
    "This username is not allowed. Please choose a different username."
  );
});

test("validateUsername should pass for valid usernames", () => {
  expect(global.citizenDAO.validateUsername("valid_username")).toBeNull();
});

test("validateUsername should reject username with hyphen at the beginning", () => {
  expect(global.citizenDAO.validateUsername("-username")).not.toBeNull();
});

test("validateUsername should reject username with hyphen at the end", () => {
  expect(global.citizenDAO.validateUsername("username-")).not.toBeNull();
});

test("validateUsername should accept username with hyphen in the middle", () => {
  expect(global.citizenDAO.validateUsername("valid-username")).toBeNull();
});

test("Should create a new user", async () => {
  const result = await global.citizenDAO.createUser("test_user", "securePassword123");
  expect(result).toBeDefined();
});

test("Should login existing user with case-insensitive username if password matches", async () => {
  await global.citizenDAO.createUser("existing_user", "securePassword123");
  const user = await global.citizenDAO.authenticate("Existing_User", "securePassword123");
  expect(user).toBeDefined();
});

// test for password case sensitive rule
test("Should fail authentication for incorrect password", async () => {
  await global.citizenDAO.createUser("valid_user", "securePassword123");
  const user = await global.citizenDAO.authenticate("valid_user", "securepassword123");
  expect(user).toBeNull();
});

test("Should pass authentication for correct password", async () => {
  await global.citizenDAO.createUser("valid_user1", "securePassword123");
  const user = await global.citizenDAO.authenticate("valid_user1", "securePassword123");
  expect(user).toBeDefined();
});

test("validatePassword should return error if password is missing", () => {
  expect(global.citizenDAO.validatePassword("")).toBe("Password is required.");
});

test("validatePassword should return error if password is too short", () => {
  expect(global.citizenDAO.validatePassword("123")).toBe("Password must be at least 4 characters long.");
});

test("validatePassword should pass for valid passwords", () => {
  expect(global.citizenDAO.validatePassword("validPasswords")).toBeNull();
  expect(global.citizenDAO.validatePassword("12345")).toBeNull();
});

test("validatePassword should accept passwords with mixed characters", () => {
  expect(global.citizenDAO.validatePassword("Pass123!")).toBeNull();
});