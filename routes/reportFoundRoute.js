import express from 'express';
import { getMissingCitizenProfile, updatePhysicalFeatures, markAsFound, playSoundAlert } from '../controllers/ReportFoundController.js';
import verifyJWT from '../middlewares/verifyJWT.js';

const router = express.Router();

/**
 * @swagger
 * /missing-citizen/{id}:
 *   get:
 *     summary: Get a specific missing citizen's profile
 *     description: Retrieves and displays detailed information about a specific missing citizen
 *     tags:
 *       - Missing Citizens
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: Username of the missing citizen
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success OK
 *       404:
 *         description: Missing citizen not found
 *       500:
 *         description: Server error
 */
router.get('/missing-citizen/:username', verifyJWT, getMissingCitizenProfile);

/**
 * @swagger
 * /missing-citizen/{id}/features:
 *   put:
 *     summary: Update physical features of a missing citizen
 *     description: Updates the physical features description of a missing citizen
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Missing Citizens
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: Username of the missing citizen
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               physicalFeatures:
 *                 type: string
 *                 example: "Brown hair, blue eyes, scar on right forearm"
 *     responses:
 *       200:
 *         description: Physical features updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Missing citizen not found
 *       500:
 *         description: Server error
 */
router.put('/missing-citizen/:username/features', verifyJWT, updatePhysicalFeatures);

/**
 * @swagger
 * /missing-citizen/{id}:
 *   delete:
 *     summary: Mark a missing citizen as found
 *     description: Marks a citizen as found and removes their missing profile
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Missing Citizens
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: Username of the missing citizen
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Citizen marked as found successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Missing citizen not found
 *       500:
 *         description: Server error
 */
router.delete('/missing-citizen/:username', verifyJWT, markAsFound);

/**
 * @swagger
 * /alert-found/{id}:
 *   get:
 *     summary: Send sound alert to a missing citizen
 *     description: Triggers a sound and pop-up alert on the missing citizen's device
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Missing Citizens
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: Username of the missing citizen
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sound alert sent successfully
 *       400:
 *         description: Missing citizen is offline
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Missing citizen not found
 *       500:
 *         description: Server error
 */
router.get('/alert-found/:username', verifyJWT, playSoundAlert);

export default router;