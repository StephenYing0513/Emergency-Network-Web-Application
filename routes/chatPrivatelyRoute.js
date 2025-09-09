import express from 'express';
import verifyJWT from '../middlewares/verifyJWT.js';
import { getPrivateChat, getPrivateChatJson, sendPrivateMessage, markMessagesAsRead } from '../controllers/ChatPrivatelyController.js';
const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Private Chat
 *     description: Chat privately functionality for users
 */

/**
 * @swagger
 * /private-chat/{id}:
 *   get:
 *     summary: Render the private chat view
 *     description: Renders the private chat page with messages between current user and target user
 *     tags:
 *      - Private Chat
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: target username
 *         schema:
 *           type: string
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully renders the chat view
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/private-chat/:username', verifyJWT, getPrivateChat);

/**
 * @swagger
 * /api/private-chat/{id}:
 *   get:
 *     summary: get private messages
 *     description: get current and target user private messages and create a chatroom and mark as read
 *     tags:
 *      - Private Chat
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: target username
 *         schema:
 *           type: string
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: return private messages
 *         content:
 *           application/json:
 *             schema:
 *                 type: object
 *                 properties:
 *                 success:
 *                   type: boolean
 *                 currentUser:
 *                   type: string
 *                 targetUser:
 *                   type: string
 *                 messages:
 *                   type: array
 *                   items:
 *                     type: object
 *                 chatRoomId:
 *                   type: string
 *       404:
 *         description: not found
 *       401:
 *         description: unauthorized
 *       403:
 *         description: invalid token
 *       500:
 *         description: server error
 */
router.get('/api/private-chat/:username', verifyJWT, getPrivateChatJson);

/**
 * @swagger
 * /private-chat/{username}:
 *   post:
 *     summary: Send private message
 *     description: Send private messages to target user and broadcast via socket.io
 *     tags:
 *       - Private Chat
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: target username
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "hi"
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: successfully sent message
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.post('/private-chat/:username', verifyJWT, sendPrivateMessage);


/**
 * @swagger
 * /private-chat/mark-read:
 *   patch:
 *     summary: mark private messages as read
 *     description: Mark direct messages as read by providing an array of message IDs.
 *     tags:
 *       - Private Chat
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               messageIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["hi", "hii"]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: mark private messags as read successfully
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.patch('/private-chat/mark-read', verifyJWT, markMessagesAsRead);

export default router;