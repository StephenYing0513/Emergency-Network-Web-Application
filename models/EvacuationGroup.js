import mongoose from "mongoose";

class EvacuationGroup {
  constructor() {
    this.groupSchema = new mongoose.Schema({
      creator: { type: String, required: true },
      name: { type: String, required: true, unique: true },
      area: { type: String, required: true },
      members: [{ type: String }],
      goal: {description: { type: String }, createdBy: { type: String }, createdAt: { type: Date }, status: { type: String, enum: ["active", "resolved", "inactive"], default: "inactive",},},
      tasks: [{ description: { type: String, required: true }, status: { type: String, enum: ["active", "resolved"], default: "active" },owner: { type: String, default: null }, createdBy: { type: String },createdAt: { type: Date, default: Date.now }}],      
      createdAt: { type: Date, default: Date.now },
    });

    this.model = mongoose.model("EvacuationGroup", this.groupSchema);
  }

  async createGroup(creator, name, area, members = []) {
    const existing = await this.model.findOne({ name });
    if (existing) {
      throw new Error("Group name already exists");
    }

    const newGroup = new this.model({
      creator,
      name,
      area,
      members,
      createdAt: new Date(),
      goal: {
        description: "",     
        status: "inactive",  
        createdAt: new Date()
      },
    });
    return newGroup.save();
  }

  async getAllGroupsSorted(sortBy = "createdAt") {
    return this.model.find({}).sort({ [sortBy]: -1 });
  }

  async updateGroup(id, newData) {
    return this.model.findByIdAndUpdate(id, newData, { new: true });
  }

  sortTasksByStatus(tasks) {
    const active = tasks.filter((t) => t.status === "active");
    const resolved = tasks.filter((t) => t.status === "resolved");
    return [...active, ...resolved];
  }


  
  

  async addGoalToGroup(groupId, newGoal) {
    const group = await this.model.findById(groupId);
    if (!group) throw new Error("Group not found");
    if (group.goal && group.goal.status === "active") {
      throw new Error("Active goal exists");
    }
    group.goal = newGoal;
    return group.save();
  }

  async resolveTaskForUser(groupId, taskId, username) {
    const group = await this.model.findById(groupId);
    if (!group) throw new Error("Group not found");

    const task = group.tasks.id(taskId);
    if (!task) throw new Error("Task not found");

    if (task.owner !== username) {
      throw new Error("Permission denied");
    }

    task.status = "resolved";
    await group.save();
    return task;
  }
  
}

const evacuationGroup = new EvacuationGroup();
export default evacuationGroup;
