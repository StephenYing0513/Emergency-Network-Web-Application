import request from "supertest";
import mongoose from "mongoose";
import app from "../../app.js";
import CitizenDAO from "../../models/UserDAO.js";

const TEST_DB = "mongodb://localhost:27017/test_admin_profile";

import jwt from "jsonwebtoken";
const JWT_SECRET = process.env.JWT_SECRET || "test-secret-key";

const adminUser = {
  username: "AdminUser",
  password: "securePassword123",
  status: "OK",
};
let targetId;

async function registerUserAndGetHeaders(user, privilege) {
  try {
    console.log(
      `Registering user ${user.username} with privilege ${privilege}`
    );

    let userId;
    const existing = await global.citizenDAO.findByUsername(user.username);
    if (!existing) {
      const created = await global.citizenDAO.createUser(
        user.username,
        user.password,
        user.status
      );
      userId = created._id.toString();
    } else {
      userId = existing._id.toString();
    }

    await global.citizenDAO.db.updateResource("users", user.username, {
      privilege,
    });

    const tokenPayload = { userId, privilege };
    console.log("Token payload:", tokenPayload);
    const token = jwt.sign(tokenPayload, JWT_SECRET, {
      expiresIn: "1h",
    });

    return {
      Cookie: `token=${token}`,
    };
  } catch (err) {
    console.error("Registration error:", err.message);
    throw err;
  }
}

beforeAll(async () => {
  process.env.MONGO_URI = "mongodb://localhost:27017/test_admin_profile";
  await mongoose.connect(process.env.MONGO_URI);
  CitizenDAO.resetInstance();
  global.citizenDAO = CitizenDAO.getInstance(process.env.MONGO_URI);
});

beforeEach(async () => {
    const created = await global.citizenDAO.createUser("targetUser", "pass", "Active");
    targetId = created._id.toString();
  });

afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
});

// Positive: update username
test("Admin can update a user's username", async () => {
  const cookieHeader = await registerUserAndGetHeaders(
    adminUser,
    "Administrator"
  );

  const res = await request(app)
    .put(`/admin/users/${targetId}`)
    .set(cookieHeader)
    .send({ username: "updatedUser" });

  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  expect(res.body.user.username).toBe("updatedUser");
  const updateUser = await global.citizenDAO.findById(targetId);
  expect(updateUser.username).toBe("updatedUser");
});

// Positive: update privilege and status
test("Admin can update privilege and accountStatus", async () => {
  const cookieHeader = await registerUserAndGetHeaders(
    adminUser,
    "Administrator"
  );

  const res = await request(app)
    .put(`/admin/users/${targetId}`)
    .set(cookieHeader)
    .send({
      privilege: "Coordinator",
      accountStatus: "Inactive",
    });

  expect(res.status).toBe(200);
  expect(res.body.user.privilege).toBe("Coordinator");
  expect(res.body.user.accountStatus).toBe("Inactive");
  const user = await global.citizenDAO.findByUsername("targetUser");
  expect(user.privilege).toBe("Coordinator");
  expect(user.accountStatus).toBe("Inactive");
});

// Negative: non-admin cannot update
test("Citizen cannot update another user's profile", async () => {
  const cookieHeader = await registerUserAndGetHeaders(adminUser, "Citizen");

  const res = await request(app)
    .put(`/admin/users/${targetId}`)
    .set(cookieHeader)
    .send({ username: "shouldFail" });

  expect(res.status).toBe(403);
  expect(res.body.success).toBe(false);
  expect(res.body.message).toBe("Forbidden - Administrator access required");
  const user = await global.citizenDAO.findById(targetId);
  expect(user.username).toBe("targetUser");
});

// Negative: update non-existent user
test("Admin update non-existent user should return 404", async () => {
  const cookieHeader = await registerUserAndGetHeaders(
    adminUser,
    "Administrator"
  );
  const fakeId = new mongoose.Types.ObjectId();

  const res = await request(app)
    .put(`/admin/users/${fakeId}`)
    .set(cookieHeader)
    .send({ username: "nonexistent" });

  
  const user = await global.citizenDAO.findByUsername("nonexistent");

  expect(res.status).toBe(404);
  expect(res.body.success).toBe(false);
  expect(res.body.message).toBe("User not found");
  expect(user).toBe(null);
});
