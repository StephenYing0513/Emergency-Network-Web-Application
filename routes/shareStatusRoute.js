import express from 'express';
import { updateStatus, getUser } from '../controllers/ShareStatusController.js';
import verifyJWT from '../middlewares/verifyJWT.js';

const router = express.Router();
/**
 * @swagger
 * tags:
 *   - name: Share Status
 *     description: Share status functionality
 */

/**
 * @swagger
 * /share-status:
 *   get:
 *     summary: get user status
 *     description: get user status
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Share Status
 *     responses:
 *       200:
 *         description: Success OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 username:
 *                   type: string
 *                   example: "user1"
 *                 status:
 *                   type: string
 *                   example: "undefined"
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/share-status', verifyJWT, getUser);
/**
 * @swagger
 * /update-status:
 *   post:
 *     summary: update user status
 *     description: update user status
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Share Status
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 example: "OK"
 *     responses:
 *       200:
 *         description: Success OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 redirect:
 *                   type: string
 *                   example: "/directory"
 *       400:
 *         description: missing status
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.post('/update-status', verifyJWT, updateStatus);

export default router;
