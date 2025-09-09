import express from 'express';
import { searchByUsername, searchByStatus, searchPublicAnnouncement, searchPublicMessage, searchPrivateMessage } from '../controllers/SearchController.js';
import verifyJWT from '../middlewares/verifyJWT.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Search
 *     description: Search functionality for users, messages, and announcements
 */

/**
 * @swagger
 * /info/citizen_username:
 *   get:
 *     summary: Search users by username
 *     description: Search for users by full or partial username. Results are sorted with online users first, then offline users, both in alphabetical order.
 *     tags:
 *       - Search
 *     parameters:
 *       - in: query
 *         name: username
 *         schema:
 *           type: string
 *         required: true
 *         description: Full or partial username to search for
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of users matching the search criteria
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       username:
 *                         type: string
 *                         example: "john"
 *                       status:
 *                         type: string
 *                         example: "Help"
 *                       isOnline:
 *                         type: boolean
 *                         example: true
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/info/citizen_username', verifyJWT, searchByUsername);

/**
 * @swagger
 * /info/citizen_status:
 *   get:
 *     summary: Search users by status
 *     description: Search for users with a specific status (OK, Help, Emergency). Results are sorted with online users first, then offline users, both in alphabetical order.
 *     tags:
 *       - Search
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [OK, Help, Emergency]
 *         required: true
 *         description: Status to search for
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of users with the specified status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       username:
 *                         type: string
 *                         example: "john"
 *                       status:
 *                         type: string
 *                         example: "Help"
 *                       isOnline:
 *                         type: boolean
 *                         example: true
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/info/citizen_status', verifyJWT, searchByStatus);

/**
 * @swagger
 * /info/public_announcements:
 *   get:
 *     summary: Search public announcements
 *     description: Search for public announcements containing specific words. Returns the 10 latest matching announcements in reverse chronological order.
 *     tags:
 *       - Search
 *     parameters:
 *       - in: query
 *         name: keywords
 *         schema:
 *           type: string
 *         required: true
 *         description: Words to search for in announcements (space-separated)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination (10 items per page)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of matching announcements
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 announcements:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       username:
 *                         type: string
 *                         example: "admin"
 *                       message:
 *                         type: string
 *                         example: "Important announcement about the system"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *                         example: "OK"
 *                 totalPages:
 *                   type: integer
 *                   example: 3
 *                 currentPage:
 *                   type: integer
 *                   example: 1
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/info/public_announcements', verifyJWT, searchPublicAnnouncement);

/**
 * @swagger
 * /info/public_messages:
 *   get:
 *     summary: Search public messages
 *     description: Search for public messages containing specific words. Returns the 10 latest matching messages in reverse chronological order.
 *     tags:
 *       - Search
 *     parameters:
 *       - in: query
 *         name: keywords
 *         schema:
 *           type: string
 *         required: true
 *         description: Words to search for in messages (space-separated)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination (10 items per page)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of matching public messages
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       username:
 *                         type: string
 *                         example: "john"
 *                       message:
 *                         type: string
 *                         example: "Hello everyone, how are you doing today?"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *                         example: "OK"
 *                 totalPages:
 *                   type: integer
 *                   example: 5
 *                 currentPage:
 *                   type: integer
 *                   example: 1
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/info/public_messages', verifyJWT, searchPublicMessage);

/**
 * @swagger
 * /info/private-chat/{id}:
 *   get:
 *     summary: Search private messages
 *     description: Search for private messages with a specific user containing certain words. Returns the 10 latest matching messages in reverse chronological order.
 *     tags:
 *       - Search
 *     parameters:
 *       - in: path
 *         name: username
 *         schema:
 *           type: string
 *         required: true
 *         description: Username of the chat partner
 *       - in: query
 *         name: keywords
 *         schema:
 *           type: string
 *         required: false
 *         description: Words to search for in messages (space-separated). If "status" is provided as the only keyword, returns status history.
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination (10 items per page)
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of matching private messages
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       username:
 *                         type: string
 *                         example: "john"
 *                       target:
 *                         type: string
 *                         example: "jane"
 *                       message:
 *                         type: string
 *                         example: "Hi, can you help me with something?"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *                         example: "Help"
 *                 totalPages:
 *                   type: integer
 *                   example: 2
 *                 currentPage:
 *                   type: integer
 *                   example: 1
 *                 isStatusHistory:
 *                   type: boolean
 *                   example: false
 *                   description: True if this is a status history response
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.get('/info/private-chat/:id', verifyJWT, searchPrivateMessage);

export default router;