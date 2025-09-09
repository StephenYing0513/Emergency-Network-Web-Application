import express from 'express';
import verifyJWT from '../middlewares/verifyJWT.js';
import multer from 'multer';
import {
  getAllReportsPage,
  getReportDetail,
  getCreateReportPage,
  createReport,
  voteOnReport,
  subscribeToReport,
  unsubscribeFromReport,
  deleteReport
} from '../controllers/EmergencyReportController.js';

const router = express.Router();

// Configure multer for file uploads with memory storage (like in Missing Citizen feature)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5242880 // 5MB in bytes
  }
});

/**
 * @swagger
 * /emergency-reports:
 *   post:
 *     summary: Create a new emergency report (with optional image uploads)
 *     description: |
 *       Allows a citizen to create a new emergency report by providing
 *       a title, description, and initial severity, plus optional images.
 *       The request must be multipart/form-data to include file uploads.
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Fire at Main Street"
 *                 description: A short title for the incident
 *               description:
 *                 type: string
 *                 example: "Flames spotted, heavy smoke..."
 *                 description: A detailed description
 *               severity:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 example: "high"
 *                 description: The initial severity
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Optional multiple image files
 *     responses:
 *       201:
 *         description: Emergency report created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Emergency report created successfully"
 *                 report:
 *                   $ref: '#/components/schemas/EmergencyReport'
 *       400:
 *         description: Missing required fields or invalid data
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post(
  '/emergency-reports',
  verifyJWT,
  upload.array('images', 5),
  createReport
);

/**
 * @swagger
 * /emergency-reports:
 *   get:
 *     summary: Get all emergency reports
 *     description: Retrieves a list of all emergency reports in reverse chronological order or any chosen sort
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: List of emergency reports
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/EmergencyReport'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/emergency-reports', verifyJWT, getAllReportsPage);

/**
 * @swagger
 * /emergency-reports/create:
 *   get:
 *     summary: Get the 'create new report' form
 *     description: Renders an EJS form page for creating a new emergency report
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Returns the form page (HTML)
 *       401:
 *         description: Unauthorized
 */
router.get('/emergency-reports/create', verifyJWT, getCreateReportPage);

/**
 * @swagger
 * /emergency-reports/{id}:
 *   delete:
 *     summary: Delete an emergency report
 *     description: Deletes an emergency report if the requesting user is the original author.
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the report to delete
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Report deleted
 *       403:
 *         description: Forbidden - only author can delete
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 */
router.delete('/emergency-reports/:id', verifyJWT, deleteReport);

/**
 * @swagger
 * /emergency-reports/{id}:
 *   get:
 *     summary: Get a single emergency report by its ID
 *     description: Retrieves a specific emergency report including details like title, description, images, votes, etc.
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the emergency report
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: The requested emergency report
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *               example: "<html> ... EJS content ... </html>"
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 */
router.get('/emergency-reports/:id', verifyJWT, getReportDetail);

/**
 * @swagger
 * /emergency-reports/{id}/votes:
 *   post:
 *     summary: Cast or update a vote on an emergency report
 *     description: Allows a citizen to vote on severity (low, medium, or high). If the user already voted, it overrides their previous vote.
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Emergency report ID to vote on
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       description: The severity vote
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               severity:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 example: "high"
 *     responses:
 *       200:
 *         description: Vote cast successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 report:
 *                   $ref: '#/components/schemas/EmergencyReport'
 *       400:
 *         description: Invalid severity or missing data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 */
router.post('/emergency-reports/:id/votes', verifyJWT, voteOnReport);

/**
 * @swagger
 * /emergency-reports/{id}/subscriptions:
 *   post:
 *     summary: Subscribe to an emergency report
 *     description: Subscribe via email to receive critical alerts when severity threshold is crossed
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Emergency report ID to subscribe to
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       description: The email to subscribe
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Subscribed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 report:
 *                   $ref: '#/components/schemas/EmergencyReport'
 *       400:
 *         description: Invalid email or missing data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 *   delete:
 *     summary: Unsubscribe from an emergency report
 *     description: Removes an email subscription from the given emergency report
 *     tags:
 *       - EmergencyReports
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Emergency report ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       description: The email to unsubscribe
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Unsubscribed successfully
 *       400:
 *         description: Email is required
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 */
router.post('/emergency-reports/:id/subscriptions', verifyJWT, subscribeToReport);
router.delete('/emergency-reports/:id/subscriptions', verifyJWT, unsubscribeFromReport);

export default router;