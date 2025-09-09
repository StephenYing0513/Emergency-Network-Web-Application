import express from 'express';
import {
  getPublicChatPage,
  getPublicChatStatus,
  searchMessagesByUsername,
  postPublicChatMessage
} from '../controllers/ChatPubliclyController.js';
import verifyJWT from '../middlewares/verifyJWT.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Public Chat
 *     description: Chat publicly functionality for users
 */

/**
 * @swagger
 * /public-chat:
 *   get:
 *     summary: public wall
 *     description: public wall
 *     tags:
 *       - Public Chat
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success OK
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/public-chat', verifyJWT, getPublicChatPage);

// Returns JSON with all messages updated with real-time user status.
/**
 * @swagger
 * /api/public-chat:
 *   get:
 *     summary: get public messages json
 *     description: get public messages
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Public Chat
 *     responses:
 *       200:
 *         description: successfully get public messages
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
 *                         example: "user1"
 *                       message:
 *                         type: string
 *                         example: "Hello, everyone!"
 *                       status:
 *                         type: string
 *                         example: "undefined"
 *       401:
 *         description: unauthrized
 *       500:
 *         description: server error
 */
router.get('/api/public-chat', verifyJWT, getPublicChatStatus);

// Get all messages from a specific username, for API
// router.post('/api/public-chat/search', verifyJWT, searchMessagesByUsername);

// Protected route: Creates a new message using the verified JWT.
/**
 * @swagger
 * /public-chat:
 *   post:
 *     summary: send public messages
 *     description: send public messages
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Public Chat
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Hey everyone!"
 *     responses:
 *       201:
 *         description: Success OK
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.post('/public-chat', verifyJWT, postPublicChatMessage);

export default router;