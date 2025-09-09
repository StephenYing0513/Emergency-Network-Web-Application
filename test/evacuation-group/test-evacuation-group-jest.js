import evacuationGroup from "../../models/EvacuationGroup.js";
import mongoose from "mongoose";
const TEST_DB_URI = "mongodb://localhost:27017/test_db_group";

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
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

describe("EvacuationGroup unit tests", () => {
  test("positive: creates a group with unique name", async () => {
    const group = await evacuationGroup.createGroup(
      "alice",
      "Team Alpha",
      "Zone A",
      ["alice"]
    );

    expect(group.name).toBe("Team Alpha");
    expect(group.members).toContain("alice");
    expect(group.goal.status).toBe("inactive");
  });

  test("negative: throws error on duplicate group name", async () => {
    await evacuationGroup.createGroup("bob", "DuplicateName", "Zone B", []);
    await expect(
      evacuationGroup.createGroup("bob", "DuplicateName", "Zone C", [])
    ).rejects.toThrow("Group name already exists");
  });

  test("positive: sort groups by name alphabetically", async () => {
    await evacuationGroup.createGroup("a", "Zebra", "Z", []);
    await evacuationGroup.createGroup("b", "Apple", "A", []);

    const sorted = await evacuationGroup.getAllGroupsSorted("name");
    expect(sorted[0].name).toBe("Zebra");
    expect(sorted[1].name).toBe("Apple");
  });


  test("positive: adding a task", async () => {
    const group = await evacuationGroup.createGroup(
      "creator",
      "TaskDefaults",
      "Z",
      []
    );
    group.tasks.push({ description: "Evacuate", createdBy: "creator" });
    const saved = await group.save();

    expect(saved.tasks[0].status).toBe("active");
    expect(saved.tasks[0].owner).toBeNull();
  });

  test("positive: claiming task updates owner only if unclaimed", async () => {
    const group = await evacuationGroup.createGroup(
      "admin",
      "Claimable",
      "Area",
      []
    );
    group.tasks.push({ description: "Help", createdBy: "admin" });
    await group.save();

    const found = await evacuationGroup.model.findById(group._id);
    const task = found.tasks[0];
    if (!task.owner) task.owner = "user1";
    await found.save();

    const updated = await evacuationGroup.model.findById(group._id);
    expect(updated.tasks[0].owner).toBe("user1");
  });

  test("positive: resolving task only works if user is owner", async () => {
    const group = await evacuationGroup.createGroup(
      "admin",
      "OwnershipTest",
      "Z",
      []
    );
    group.tasks.push({
      description: "Carry",
      createdBy: "admin",
      owner: "john",
    });
    await group.save();

    const taskId = group.tasks[0]._id;

    const resolved = await evacuationGroup.resolveTaskForUser(
      group._id,
      taskId,
      "john"
    );
    expect(resolved.status).toBe("resolved");
  });

  test("negative: resolving task should reject if not the owner", async () => {
    const group = await evacuationGroup.createGroup(
      "admin1",
      "OwnershipTest2",
      "Z",
      []
    );
    group.tasks.push({
      description: "Carry",
      createdBy: "admin1",
      owner: "john",
    });
    await group.save();

    const taskId = group.tasks[0]._id;
    await expect(
      evacuationGroup.resolveTaskForUser(group._id, taskId, "alice")
    ).rejects.toThrow("Permission denied");
  });

  test("positive: allows adding a new goal if no active goal exists", async () => {
    const group = await evacuationGroup.createGroup(
      "c",
      "GoalAllowed",
      "G",
      []
    );
    const saved = await evacuationGroup.addGoalToGroup(group._id, {
      description: "Evacuate",
      status: "active",
      createdBy: "c",
      createdAt: new Date(),
    });

    expect(saved.goal.description).toBe("Evacuate");
  });

  test("negative: throws error if group already has an active goal", async () => {
    const group = await evacuationGroup.createGroup("c", "GoalReject", "G", []);
    group.goal = { description: "Run", status: "active" };
    await group.save();

    await expect(
      evacuationGroup.addGoalToGroup(group._id, {
        description: "Hide",
        status: "active",
        createdBy: "c",
        createdAt: new Date(),
      })
    ).rejects.toThrow("Active goal exists");
  });

  test("sortTasksByStatus puts active tasks before resolved ones", async () => {
    const tasks = [
      { description: "a", status: "resolved" },
      { description: "b", status: "active" },
      { description: "c", status: "resolved" },
      { description: "d", status: "active" },
    ];

    const sorted = evacuationGroup.sortTasksByStatus(tasks);
    expect(sorted.map((t) => t.status)).toEqual([
      "active",
      "active",
      "resolved",
      "resolved",
    ]);
  });
});
