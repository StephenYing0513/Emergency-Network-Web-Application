import express from 'express';
import verifyJWT from '../middlewares/verifyJWT.js';
import { 
  getFindSafeSpotPage,
  findNearbySafeSpots
} from '../controllers/FindSafeSpotController.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Find Safe Spot
 *     description: Find nearby safe spots
 */

/**
 * @swagger
 * /safeSpots:
 *   get:
 *     summary: Render Find Safe Spot page
 *     description: Displays the interface for finding nearby safe spots
 *     tags:
 *      - Find Safe Spot
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully renders the Find Safe Spot page
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/safeSpots', verifyJWT, getFindSafeSpotPage);

/**
 * @swagger
 * /safe-spots/nearby:
 *   get:
 *     summary: Find nearby safe spots
 *     description: Returns a list of safe spots near a specified location
 *     tags:
 *      - Find Safe Spot
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: lat
 *         required: true
 *         description: Latitude
 *         schema:
 *           type: number
 *       - in: query
 *         name: lng
 *         required: true
 *         description: Longitude
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxDistance
 *         required: false
 *         description: Maximum distance in meters (default 10000)
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxDistance
 *         required: false
 *         description: Maximum distance in meters (default 10000)
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: List of nearby safe spots
 *       400:
 *         description: Invalid parameters
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/safe-spots/nearby', verifyJWT, findNearbySafeSpots);

export default router;