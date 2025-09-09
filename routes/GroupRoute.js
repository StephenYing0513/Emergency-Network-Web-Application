import express from "express";
import verifyJWT from "../middlewares/verifyJWT.js";
import {
  joinGroup,
  renderGroupDetailPage,
  addEvacuationGoal,
  markGoalAsResolved,
  addTask,
  claimTask,
  getCurrentUserTasks,
  resolveTask,
  deleteTask,
} from "../controllers/GroupController.js";
// import { getPrivateChat, getPrivateChatJson, sendPrivateMessage, markMessagesAsRead } from '../controllers/ChatPrivatelyController.js';
const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Evacuation Group
 *     description: Manage and Participate in Evacuation Groups
 */

/**
 * @swagger
 * /groups/{groupId}/members:
 *   post:
 *     summary: Join an evacuation group
 *     tags: [Evacuation Group]
 *     description: Add the current user to the specified evacuation group
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *     responses:
 *       201:
 *         description: Successfully joined the group
 *       404:
 *         description: Group not found
 *       409:
 *         description: User already in the group
 */
router.post("/groups/:groupId/members", verifyJWT, joinGroup);


/**
 * @swagger
 * /groups/{groupId}/goals:
 *   post:
 *     summary: Create evacuation goal
 *     tags: [Evacuation Group]
 *     description: Creates a new evacuation goal for the specified group
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EvacuationGoal'
 *     responses:
 *       201:
 *         description: Goal successfully created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EvacuationGoal'
 *       400:
 *         description: Invalid goal data
 *       404:
 *         description: Group not found
 *       409:
 *         description: Active goal already exists (A Goal At A Time Rule)
 */
router.post("/groups/:groupId/goal", verifyJWT, addEvacuationGoal);

/**
 * @swagger
 * /groups/{groupId}/goals/{goalId}:
 *   patch:
 *     summary: Update goal status
 *     tags: [Evacuation Group]
 *     description: Updates the status of an evacuation goal
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *       - in: path
 *         name: goalId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the goal
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/GoalStatusUpdate'
 *     responses:
 *       200:
 *         description: Goal status updated successfully
 *       404:
 *         description: Group or goal not found
 *       400:
 *         description: Invalid status value
 */
router.patch("/groups/:groupId/goal", verifyJWT, markGoalAsResolved);


/**
 * @swagger
 * /groups/{groupId}/tasks:
 *   post:
 *     summary: Create a new task
 *     tags: [Evacuation Group]
 *     description: Creates a new task for the specified evacuation group
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Task'
 *     responses:
 *       201:
 *         description: Task successfully created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Task'
 *       404:
 *         description: Group not found
 *       400:
 *         description: Invalid task data
 */
router.post("/groups/:groupId/tasks", verifyJWT, addTask);

/**
 * @swagger
 * /groups/{groupId}/tasks/{taskId}/owner:
 *   patch:
 *     summary: Claim a task
 *     tags: [Evacuation Group]
 *     description: Current user claims the specified task
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the task
 *     responses:
 *       200:
 *         description: Task claimed successfully
 *       404:
 *         description: Group or task not found
 *       409:
 *         description: Task already claimed
 */
router.patch("/groups/:groupId/tasks/:taskId/owner", verifyJWT, claimTask);

/**
 * @swagger
 * /groups/{groupId}/tasks/{taskId}/status:
 *   patch:
 *     summary: Update task status
 *     tags: [Evacuation Group]
 *     description: Updates the status of a task
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TaskStatusUpdate'
 *     responses:
 *       200:
 *         description: Task status updated successfully
 *       404:
 *         description: Group or task not found
 *       400:
 *         description: Invalid status value
 *       403:
 *         description: Not authorized to update this task
 */
router.patch("/groups/:groupId/tasks/:taskId/status", verifyJWT, resolveTask);

/**
 * @swagger
 * /me/tasks:
 *   get:
 *     summary: Get user's task backlog
 *     tags: [Evacuation Group]
 *     description: Returns all tasks claimed by the current user
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by task status
 *     responses:
 *       200:
 *         description: Successfully retrieved user's tasks
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Task'
 */
router.get("/me/tasks", verifyJWT, getCurrentUserTasks);

/**
 * @swagger
 * /groups/{groupId}:
 *   get:
 *     summary: Render the group detail page
 *     description: Renders an HTML page showing group name, evacuation goal, all tasks, and the current user's tasks.
 *     tags: [Evacuation Group]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         description: The ID of the group to view
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Group detail page rendered successfully (HTML content)
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *               example: "<!DOCTYPE html><html>...</html>"
 *       '401':
 *         description: Unauthorized - user is not logged in or token missing
 *       '404':
 *         description: Group not found
 *       '500':
 *         description: Server error while loading group detail
 */
router.get("/groups/:groupId", verifyJWT, renderGroupDetailPage);

/**
 * @swagger
 * /groups/{groupId}/tasks/{taskId}:
 *   delete:
 *     summary: Delete a task from a group
 *     tags: [Evacuation Group]
 *     description: Deletes the specified task from the given group
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the task
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       404:
 *         description: Group or task not found
 */

router.delete('/groups/:groupId/tasks/:id',verifyJWT, deleteTask);

export default router;
