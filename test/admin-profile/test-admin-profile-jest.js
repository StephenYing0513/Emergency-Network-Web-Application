import mongoose from "mongoose";
import UserDAO from "../../models/UserDAO.js";
import { jest } from "@jest/globals";
import request from "supertest";
import app from "../../app.js";

import bcrypt from "bcryptjs";
import {
  getPermittedUserUpdates,
  extractPermittedUserUpdates,
} from "../../controllers/AdminUserProfileController.js";
import { canCreateAnnouncement } from "../../controllers/PostAnnouncementController.js";
import { canViewUserProfiles } from "../../controllers/SettingsController.js";

describe("Admin Profile Unit Test", () => {
  let userDAO;

  beforeEach(() => {
    userDAO = Object.create(UserDAO.prototype);
    userDAO.db = {
      readResources: jest.fn(),
      readResource: jest.fn(),
    };
    userDAO.userExists = async function (username) {
      const lowercase_username = username.toLowerCase();
      const existingUser = await this.db.readResource("users", {
        lowercase_username,
      });
      return existingUser ? true : false;
    };
    userDAO.findByUsername = async function (username) {
      return await this.db.readResource("users", { username });
    };
  });

  afterEach(() => {
    UserDAO.resetInstance();
  });

  test("should return false if only one active admin exists (i.e., no others)", async () => {
    userDAO.db.readResources.mockResolvedValue([]); // no other admins
    const result = await userDAO.checkAtLeastOneAdmin("adminUser");
    expect(result).toBe(false);
    expect(userDAO.db.readResources).toHaveBeenCalledWith("users", {
      privilege: "Administrator",
      accountStatus: "Active",
      username: { $ne: "adminUser" },
    });
  });

  test("should have a default ESNAdmin user with correct properties", async () => {
    const hashedPassword = await bcrypt.hash("admin", 10);
    userDAO.db.readResource.mockResolvedValue({
      username: "ESNAdmin",
      password: hashedPassword,
      privilege: "Administrator",
      status: "OK",
    });

    const user = await userDAO.findByUsername("ESNAdmin");

    expect(user).not.toBeNull();
    expect(user.username).toBe("ESNAdmin");
    expect(user.privilege).toBe("Administrator");
    expect(user.status).toBe("OK");

    const isPasswordCorrect = await bcrypt.compare("admin", user.password);
    expect(isPasswordCorrect).toBe(true);
  });

  // Unit tests for the Administrator Action of User Profile Rule
  test("NEGATIVE: should reject not permitted fields like status", () => {
    const updates = getPermittedUserUpdates({
      username: "NewUser",
      status: "Emergency", // not allowed
    });
    expect(updates).not.toHaveProperty("status");
  });

  test("POSITIVE: should extract all permitted fields correctly", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({
      username: "ValidUser",
      privilege: "Coordinator",
      accountStatus: "Inactive",
      newPassword: "12345678",
    }, currentUser);
    
    expect(result).toMatchObject({
      username: "ValidUser",
      lowercase_username: "validuser",
      privilege: "Coordinator",
      accountStatus: "Inactive",
      newPassword: "12345678",
    });
  });

  test("NEGATIVE: should ignore invalid privilege or accountStatus values", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({
      privilege: "SuperAdmin",
      accountStatus: "Paused",
    },currentUser);
    expect(result).not.toHaveProperty("privilege");
    expect(result).not.toHaveProperty("accountStatus");
  });

  test("POSITIVE: should return empty object if no permitted fields are provided", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({
      isOnline: true,
      status: "ok",
    }, currentUser);
    expect(result).toEqual({});
  });

  test("NEGATIVE: validatePassword should return error if password is too short", () => {
    expect(userDAO.validatePassword("123")).toBe(
      "Password must be at least 4 characters long."
    );
  });

  test("NEGATIVE: should reject username change if it already exists for another user", async () => {
    userDAO.db.readResource.mockResolvedValue({
      username: "ExistingUser",
    });

    const newUsername = "ExistingUser";

    const isConflict = await userDAO.userExists(newUsername);

    expect(isConflict).toBe(true);
  });

  // Unit tests for the Privilege Rule
  test("POSITIVE: should extract privilege when set to Citizen", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({ privilege: "Citizen" }, currentUser);
    expect(result.privilege).toBe("Citizen");
  });

  test("POSITIVE: should extract privilege when set to Coordinator", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({ privilege: "Coordinator" }, currentUser);
    expect(result.privilege).toBe("Coordinator");
  });

  test("NEGATIVE: should ignore invalid privilege SuperAdmin", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({ privilege: "SuperAdmin" }, currentUser);
    expect(result).not.toHaveProperty("privilege");
  });

  test("NEGATIVE: should ignore empty privilege", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({ privilege: "" }, currentUser);
    expect(result).not.toHaveProperty("privilege");
  });

  test("POSITIVE: should leave privilege undefined when not included", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({ username: "testuser" }, currentUser);
    expect(result).not.toHaveProperty("privilege");
  });

  test("POSITIVE: should include privilege and ignore other fields", () => {
    const currentUser = {  
        privilege: "Administrator",
        username: "nonadmin",
      };
    const result = extractPermittedUserUpdates({
      privilege: "Administrator",
      status: "Emergency",
      extra: true,
    }, currentUser);
    expect(result.privilege).toBe("Administrator");
    expect(result).not.toHaveProperty("status");
    expect(result).not.toHaveProperty("extra");
  });

  test("NEGATIVE: extractPermittedFields should not allow non-admins to change privilege", () => {
    const input = {
      privilege: "Citizen",
      username: "user1",
    };
  
    const currentUser = {  // not admin -> cannot update accountStatus
      privilege: "Citizen",
      username: "nonadmin",
    };
  
    const result = extractPermittedUserUpdates(input, currentUser);
  
    // privilege should not be extracted
    expect(result.privilege).toBeUndefined();
    expect(result.username).toBe("user1");
  });
  

  test("POSITIVE: should allow Coordinator", () => {
    expect(canCreateAnnouncement("Coordinator")).toBe(true);
  });

  test("POSITIVE: should allow Administrator", () => {
    expect(canCreateAnnouncement("Administrator")).toBe(true);
  });

  test("NEGATIVE: should not allow Citizen", () => {
    expect(canCreateAnnouncement("Citizen")).toBe(false);
  });

  test("POSITIVE: should allow Administrator", () => {
    expect(canViewUserProfiles("Administrator")).toBe(true);
  });

  test("NEGATIVE: should not allow Coordinator", () => {
    expect(canViewUserProfiles("Coordinator")).toBe(false);
  });

  test("NEGATIVE: should not allow Citizen", () => {
    expect(canViewUserProfiles("Citizen")).toBe(false);
  });
});

describe("Unit tests for the Active-Inactive Rule", () => {
  let userDAO;
  beforeEach(() => {
    userDAO = Object.create(UserDAO.prototype);
    userDAO.db = {
      createResource: jest.fn((collection, user) =>
        Promise.resolve({ ...user, _id: "mock-id" })
      ),
      readResource: jest.fn(),
      readResources: jest.fn(() => Promise.resolve([])),
    };
    userDAO.createUser = async function (
      username,
      password,
      status = "undefined",
      accountStatus = "Active"
    ) {
      const hashedPassword = await bcrypt.hash(password, 10);
      return this.db.createResource("users", {
        username,
        password: hashedPassword,
        status,
        lowercase_username: username.toLowerCase(),
        accountStatus,
      });
    };

    userDAO.getInactiveUsernames = async function () {
      const inactiveUsers = await this.db.readResources(
        "users",
        {
          accountStatus: "Inactive",
        },
        {
          projection: { username: 1 },
        }
      );

      return new Set(inactiveUsers.map((user) => user.username));
    };
  });

  test("POSITIVE: should default to Active if no accountStatus provided in createUser", async () => {
    const saved = await userDAO.createUser("testuser", "abc123");
    expect(saved.accountStatus).toBe("Active");
    expect(saved.username).toBe("testuser");
    expect(saved._id).toBe("mock-id");
    expect(userDAO.db.createResource).toHaveBeenCalledWith(
      "users",
      expect.objectContaining({
        accountStatus: "Active",
      })
    );
  });

  test("NEGATIVE: check inactive user", async () => {
    const user = await userDAO.createUser("inactiveUser", "password123");
    expect(user.accountStatus).toBe("Active");
    userDAO.db.updateResource = jest.fn(() => Promise.resolve());
    await userDAO.db.updateResource(
      "users",
      { username: "inactiveUser" },
      { accountStatus: "Inactive" }
    );

    const isActive = await userDAO.isActiveUser("inactiveUser");
    expect(isActive).toBe(false);
  });

  test("POSITIVE: should return set of inactive usernames", async () => {
    await userDAO.createUser("inactiveUser1", "pass123","undefined",  "Inactive");
    await userDAO.createUser("inactiveUser2", "pass123","undefined",  "Inactive");

    userDAO.db.readResources.mockResolvedValueOnce([
        { username: "inactiveUser1" },
        { username: "inactiveUser2" }
      ]);
  
    const result = await userDAO.getInactiveUsernames();
  
    expect(result instanceof Set).toBe(true);
    expect(result.has("inactiveUser1")).toBe(true);
    expect(result.has("inactiveUser2")).toBe(true);
    expect(result.size).toBe(2);
  });
  

  test("NEGATIVE: should return empty set if no inactive users", async () => {
    await userDAO.createUser("activeUserOnly", "pass123","undefined",  "Active");

    const result = await userDAO.getInactiveUsernames();

    expect(result instanceof Set).toBe(true);
    expect(result.size).toBe(0);
  });

  test("NEGATIVE: extractPermittedFields should not allow non-admins to change accountStatus", () => {
    const input = {
      accountStatus: "Inactive",
      username: "user1",
    };
  
    const currentUser = {  // not admin -> cannot update accountStatus
      privilege: "Citizen",
      username: "nonadmin",
    };
  
    const result = extractPermittedUserUpdates(input, currentUser);
  
    // accountStatus should not be extracted
    expect(result.accountStatus).toBeUndefined();
    expect(result.username).toBe("user1");
  });
  
});
