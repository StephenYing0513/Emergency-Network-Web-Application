import express from "express";
import verifyJWT from "../middlewares/verifyJWT.js";
import { getGroups, getGroupMembers, createGroup, getCitizens } from '../controllers/CreateGroupController.js';
const router = express.Router();
/**
 * @swagger
 * tags:
 *   - name: Evacuation Group
 *     description: Manage and Participate in Evacuation Groups
 */

router.get("/groups/new",verifyJWT, (req, res) => {
    res.render("createGroup");
  });

/**
 * @swagger
 * /groups:
 *   get:
 *     summary: Get all evacuation groups
 *     description: Returns all evacuation groups in the system
 *     tags: [Evacuation Group]
 *     parameters:
 *       - in: query
 *         name: area
 *         schema:
 *           type: string
 *         description: Filter groups by area
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: name
 *         description: Sort by field (name, createdDate)
 *     responses:
 *       200:
 *         description: Successfully retrieved evacuation groups
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/EvacuationGroup'
 *       404:
 *         description: No evacuation groups found
 */
router.get("/groups", verifyJWT, getGroups);

/**
 * @swagger
 * /groups:
 *   post:
 *     summary: Create a new evacuation group
 *     description: Creates a new evacuation group with provided details
 *     tags: [Evacuation Group]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EvacuationGroup'
 *     responses:
 *       201:
 *         description: Group successfully created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EvacuationGroup'
 *       400:
 *         description: Invalid group data supplied
 *       409:
 *         description: Group name already exists
 */
router.post("/groups", verifyJWT, createGroup);

/**
 * @swagger
 * /groups/{groupId}/members:
 *   get:
 *     summary: Get members of a group
 *     description: Returns all members of the specified evacuation group
 *     tags: [Evacuation Group]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the evacuation group
 *       - in: query
 *         name: online
 *         schema:
 *           type: boolean
 *         description: Filter by online status
 *     responses:
 *       200:
 *         description: Successfully retrieved group members
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/GroupMember'
 *       404:
 *         description: Group not found
 */
router.get("/groups/:groupId/members", verifyJWT, getGroupMembers);

/**
 * @swagger
 * /citizens:
 *   get:
 *     summary: Get all registered citizens
 *     tags: [Evacuation Group]
 *     description: Returns a list of all registered citizens who can join evacuation groups
 *     responses:
 *       200:
 *         description: List of citizens retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Citizen'
 *       401:
 *         description: Unauthorized access
 *       500:
 *         description: Server error
 */

router.get("/citizens", verifyJWT, getCitizens);

export default router;
