import request from "supertest";
import mongoose from "mongoose";
import app from "../../app.js";
import evacuationGroup from "../../models/EvacuationGroup.js";

const TEST_DB_URI = "mongodb://localhost:27017/integration_test_db";
const TEST_USER = "testUser";

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
});

afterEach(async () => {
  await evacuationGroup.model.deleteMany();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongoose.connection.close();
});

describe("Integration tests for evacuation group", () => {
  let groupId;

  test("POST /groups - creates a new group [positive]", async () => {
    const res = await request(app)
      .post("/groups")
      .set("x-test-user", "testUser")
      .send({ name: "Alpha Group", area: "A1" });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Alpha Group");

    const group = await evacuationGroup.model.findOne({name: "Alpha Group"});
    expect(group.area).toBe("A1");
  });

  test("POST /groups - fails with duplicate group name [negative]", async () => {
    await evacuationGroup.createGroup(TEST_USER, "Dup Group", "B1");
    const res = await request(app)
      .post("/groups")
      .set("x-test-user", "testUser")
      .send({ name: "Dup Group", area: "B1" });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });

  test("POST /groups/:groupId/goal - creates goal [positive]", async () => {
    const group = await evacuationGroup.createGroup(
      TEST_USER,
      "GoalTest",
      "Z1"
    );
    const res = await request(app)
      .post(`/groups/${group._id}/goal`)
      .set("x-test-user", "testUser")
      .send({ goal: "Reach Shelter" });

    expect(res.status).toBe(200);
    const updated = await evacuationGroup.model.findById(group._id);
    expect(updated.goal.description).toBe("Reach Shelter");
    expect(updated.goal.status).toBe("active");
  });

  test("PATCH /groups/:groupId/goal - resolves goal [positive]", async () => {
    const group = await evacuationGroup.createGroup(
      TEST_USER,
      "ResolveTest",
      "C2"
    );
    group.goal = { description: "meet at gate", status: "active" };
    await group.save();

    const res = await request(app)
      .patch(`/groups/${group._id}/goal`)
      .set("x-test-user", "testUser");
    expect(res.status).toBe(200);

    const updated = await evacuationGroup.model.findById(group._id);
    expect(updated.goal.status).toBe("inactive");
  });

  test("POST /groups/:groupId/tasks - adds a task [positive]", async () => {
    const group = await evacuationGroup.createGroup(
      TEST_USER,
      "TaskGroup",
      "D4"
    );
    const res = await request(app)
      .post(`/groups/${group._id}/tasks`)
      .set("x-test-user", "testUser")
      .send({ description: "carry food" });

    expect(res.status).toBe(200);
    expect(res.body.description).toBe("carry food");

    const updated = await evacuationGroup.model.findById(group._id);
    expect(updated.tasks.length).toBe(1);
    expect(updated.tasks[0].description).toBe("carry food");
  });

  test("GET /me/tasks returns only tasks claimed by the current user [positive]", async () => {
    const group = await evacuationGroup.createGroup("admin", "TaskGroup", "A1", []);

    group.tasks.push(
      { description: "Secure water", owner: "testUser", status: "active" },
      { description: "Set up shelter", owner: "testUser", status: "resolved" },
      { description: "Organize transport", owner: "otherUser", status: "active" }
    );

    await group.save();

    const res = await request(app)
      .get("/me/tasks")
      .set("x-test-user", TEST_USER);

    expect(res.status).toBe(200);
    const descriptions = res.body.map((task) => task.description);
    expect(descriptions).toContain("Secure water");
    expect(descriptions).toContain("Set up shelter");
    expect(descriptions).not.toContain("Organize transport");
  });

  test("PATCH /groups/:groupId/tasks/:taskId/owner - cannot claim already claimed task [negative]", async () => {
    const group = await evacuationGroup.createGroup(
      TEST_USER,
      "ClaimTest",
      "Z9"
    );
    group.tasks.push({ description: "Evacuate Elderly", owner: "anotherUser" });
    await group.save();

    const taskId = group.tasks[0]._id;
    const res = await request(app)
      .patch(`/groups/${group._id}/tasks/${taskId}/owner`)
      .set("x-test-user", "testUser");

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already claimed/i);
  });
});
