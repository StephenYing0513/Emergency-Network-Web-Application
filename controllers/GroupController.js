import evacuationGroup from "../models/EvacuationGroup.js";
import UserDAO from "../models/UserDAO.js";
const userDAO = UserDAO.getInstance();
import { getUsernameFromCookie } from "../middlewares/authHelper.js";
import { formatDate } from '../utils/dateFormatter.js';

export const joinGroup = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    const { groupId } = req.params;

    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (group.members.includes(username)) {
      return res.status(409).json({ error: "User already in group" });
    }

    group.members.push(username);
    await group.save();

    res.status(201).json({ message: "Joined successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const splitTasksByStatus = (tasks = []) => {
  const active = tasks.filter((t) => t.status === "active");
  const resolved = tasks.filter((t) => t.status === "resolved");
  return { active, resolved };
};

const filterOutInactiveTaskOwners = async (tasks, userDAO) => {
  const inactiveUsernames = await userDAO.getInactiveUsernames();
  return tasks.filter(task => !inactiveUsernames.has(task.owner));
};


const getMyActiveTasks = (tasks = [], username) => {
  return tasks.filter((t) => t.owner === username && t.status === "active");
};

const fetchMemberUsers = async (usernames, userDAO) => {
  const members = [];

  for (const uname of usernames || []) {
    const user = await userDAO.findByUsername(uname);
    
    if (!user || user.accountStatus === "Inactive") continue;

    members.push({
      ...user,
      isOnline: user.isOnline ? "online" : "offline",
      formattedStatusTime: user.statusTime ? formatDate(user.statusTime) : null,
    });
  }

  members.sort((a, b) => {
    return (b.isOnline === "online") - (a.isOnline === "online");
  });

  return members;
};


export const renderGroupDetailPage = async (req, res) => {
  try {
    const { groupId } = req.params;
    const username = await getUsernameFromCookie(req);

    const group = await evacuationGroup.model.findById(groupId).lean();
    if (!group) return res.status(404).send("Group not found");

    const myTasks = getMyActiveTasks(group.tasks, username);
    const memberUsers = await fetchMemberUsers(group.members, userDAO);
    const filteredTasks = await filterOutInactiveTaskOwners(group.tasks, userDAO);
    const { active, resolved } = splitTasksByStatus(filteredTasks);

    group.members = memberUsers;
    group.goal = group.goal || "";
    group.tasks = [...active, ...resolved];

    res.render("EvacuationGroup", { group, username, myTasks });
  } catch (err) {
    console.error("Failed to render group detail:", err.message);
    res.status(500).send("Error loading group detail page.");
  }
};


const hasActiveGoal = (group) => {
  return (
    group.goal &&
    typeof group.goal.description === "string" &&
    group.goal.description.trim() !== "" &&
    group.goal.status === "active"
  );
};

const createGoal = (description, username) => {
  return {
    description,
    createdBy: username,
    createdAt: new Date(),
    status: "active",
  };
};
export const addEvacuationGoal = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { goal } = req.body;
    const username = await getUsernameFromCookie(req);

    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (hasActiveGoal(group)) {
      return res
        .status(409)
        .json({ error: "Group already has an active goal." });
    }

    group.goal = createGoal(goal, username);
    await group.save();

    res.status(200).json({ message: "Evacuation goal added successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const markGoalAsResolved = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.goal || group.goal.status !== "active") {
      return res.status(400).json({ error: "No active goal to resolve." });
    }

    group.goal = undefined;
    await group.save();

    res.status(200).json({ message: "Goal marked as resolved." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createNewTask = (description, createdBy) => {
  return {
    description,
    status: "active",
    owner: null,
    createdBy,
    createdAt: new Date(),
  };
};

const addTaskToGroup = (group, task) => {
  group.tasks.push(task);
  return group;
};

export const addTask = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { description } = req.body;
    const username = await getUsernameFromCookie(req);

    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const newTask = createNewTask(description, username);
    addTaskToGroup(group, newTask);
    await group.save();

    res.status(200).json({
      _id: newTask._id,
      description: newTask.description,
      status: newTask.status,
      owner: newTask.owner,
      createdBy: newTask.createdBy,
      createdAt: newTask.createdAt,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const findGroupById = async (groupId, model) => {
  const group = await model.findById(groupId);
  if (!group) throw new Error("GroupNotFound");
  return group;
};

const findTaskById = (group, taskId) => {
  const task = group.tasks.id(taskId);
  if (!task) throw new Error("TaskNotFound");
  return task;
};

const claimGroupTask = (task, username) => {
  if (task.owner) throw new Error("TaskAlreadyClaimed");
  task.owner = username;
};


// export const claimTask = async (req, res) => {
//   try {
//     const { groupId, taskId } = req.params;
//     const username = await getUsernameFromCookie(req);

//     const group = await findGroupById(groupId, evacuationGroup.model);
//     const task = findTaskById(group, taskId);

//     claimGroupTask(task, username);
//     await group.save();

//     res.status(200).json({
//       _id: task._id,
//       description: task.description,
//       owner: task.owner,
//       status: task.status,
//     });
//   } catch (err) {
//     switch (err.message) {
//       case "GroupNotFound":
//         return res.status(404).json({ error: "Group not found" });
//       case "TaskNotFound":
//         return res.status(404).json({ error: "Task not found" });
//       case "TaskAlreadyClaimed":
//         return res.status(400).json({ error: "Task already claimed." });
//       default:
//         return res.status(500).json({ error: err.message });
//     }
//   }
// };
export const claimTask = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    const { groupId, taskId } = req.params;

    const group = await fetchGroupOrFail(groupId);
    const task = findTaskOrFail(group, taskId);

    claimGroupTask(task, username);
    await group.save();

    return res.status(200).json(formatTaskResponse(task));
  } catch (err) {
    return respondClaimTaskError(res, err.message);
  }
};

async function fetchGroupOrFail(groupId) {
  const group = await findGroupById(groupId, evacuationGroup.model);
  if (!group) throw new Error("GroupNotFound");
  return group;
}

function findTaskOrFail(group, taskId) {
  const task = findTaskById(group, taskId);
  if (!task) throw new Error("TaskNotFound");
  if (task.owner) throw new Error("TaskAlreadyClaimed");
  return task;
}

function formatTaskResponse(task) {
  return {
    _id: task._id,
    description: task.description,
    owner: task.owner,
    status: task.status,
  };
}

function respondClaimTaskError(res, errorMessage) {
  const statusMap = {
    GroupNotFound: 404,
    TaskNotFound: 404,
    TaskAlreadyClaimed: 400,
  };

  const messageMap = {
    GroupNotFound: "Group not found",
    TaskNotFound: "Task not found",
    TaskAlreadyClaimed: "Task already claimed.",
  };

  const status = statusMap[errorMessage] || 500;
  const message = messageMap[errorMessage] || errorMessage;

  return res.status(status).json({ error: message });
}


export const resolveTask = async (req, res) => {
  try {
    const { groupId, taskId } = req.params;
    const username = await getUsernameFromCookie(req);

    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const task = group.tasks.id(taskId);
    if (!task || task.owner !== username)
      return res.status(403).json({ error: "Permission denied." });

    task.status = "resolved";
    await group.save();

    res.status(200).json({ message: "Task marked as resolved." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const extractClaimedTasks = (groups, username, status) => {
  const claimedTasks = [];

  groups.forEach((group) => {
    group.tasks.forEach((task) => {
      if (task.owner === username && (!status || task.status === status)) {
        claimedTasks.push({
          groupId: group._id,
          groupName: group.name,
          ...task.toObject(),
        });
      }
    });
  });

  return claimedTasks;
};


export const getCurrentUserTasks = async (req, res) => {
  try {
    const username = await getUsernameFromCookie(req);
    const { status } = req.query;

    const groups = await evacuationGroup.model.find({
      "tasks.owner": username,
    });

    const claimedTasks = extractClaimedTasks(groups, username, status);
    res.status(200).json(claimedTasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const deleteTask = async (req, res) => {
  try {
    const { groupId, id: taskId } = req.params;

    const group = await evacuationGroup.model.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const taskIndex = group.tasks.findIndex((t) => t._id.toString() === taskId);
    if (taskIndex === -1)
      return res.status(404).json({ error: "Task not found" });

    group.tasks.splice(taskIndex, 1);
    await group.save();

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (err) {
    console.error("Error deleting task:", err);
    res.status(500).json({ error: "Failed to delete task" });
  }
};
