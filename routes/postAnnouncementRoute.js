import express from 'express';
import { getAnnouncementsPage, getAnnouncementsJson, postAnnouncement} from '../controllers/PostAnnouncementController.js';
import verifyJWT from '../middlewares/verifyJWT.js';
const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Announcement
 *     description: Public announcement operations for Coordinators and Administrators
 */

/**
 * @swagger
 * /announcement:
 *   get:
 *     summary: Get public announcements
 *     description: Retrieves the latest public announcements in reverse chronological order
 *     tags:
 *       - Announcement
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of public announcements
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
 *                         example: "coordinator1"
 *                       message:
 *                         type: string
 *                         example: "Important system update scheduled for tomorrow"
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
router.get('/announcement', verifyJWT, getAnnouncementsPage);

/**
 * @swagger
 * /api/announcement:
 *   post:
 *     summary: Post a public announcement
 *     description: Creates a new public announcement that will be visible to all users. Only available to Coordinators and Administrators.
 *     tags:
 *       - Announcement
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Important announcement for all citizens"
 *                 description: Content of the announcement
 *             required:
 *               - message
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       201:
 *         description: Announcement created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 announcement:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: "60d21b4667d0d8992e610c85"
 *                     username:
 *                       type: string
 *                       example: "coordinator1"
 *                     message:
 *                       type: string
 *                       example: "Important announcement for all citizens"
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                     status:
 *                       type: string
 *                       example: "OK"
 *       400:
 *         description: Bad request - invalid announcement data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - user is not a Coordinator or Administrator
 *       500:
 *         description: Server error
 */
router.post('/api/announcement', verifyJWT, postAnnouncement);

/**
 * @swagger
 * /api/announcements:
 *   get:
 *     summary: Get public announcements JSON
 *     description: Retrieves the latest public announcements in JSON format
 *     tags:
 *       - Announcement
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of public announcements
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/api/announcements', verifyJWT, getAnnouncementsJson);

export default router;