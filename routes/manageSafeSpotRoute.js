import express from 'express';
import verifyJWT from '../middlewares/verifyJWT.js';
import { 
  getManageSafeSpotPage,
  createSafeSpot,
  updateSafeSpot,
  getSafeSpots
} from '../controllers/manageSafeSpotController.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Manage Safe Spot
 *     description: Create and manage safe spots
 */

/**
 * @swagger
 * /safe-spots/management:
 *   get:
 *     summary: Render Manage Safe Spot page
 *     description: Displays the interface for creating and managing safe spots
 *     tags:
 *      - Manage Safe Spot
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully renders the Manage Safe Spot page
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/safe-spots/management', verifyJWT, getManageSafeSpotPage);

/**
 * @swagger
 * /safe-spots:
 *   get:
 *     summary: Get all safe spots
 *     description: Retrieves all safe spots with optional filtering
 *     tags:
 *      - Manage Safe Spot
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of safe spots
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/safe-spots', verifyJWT, getSafeSpots);

/**
 * @swagger
 * /safe-spots:
 *   post:
 *     summary: Create a new safe spot
 *     description: Creates a new safe spot location
 *     tags:
 *      - Manage Safe Spot
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name of the safe spot
 *               address:
 *                 type: string
 *                 description: Street address
 *               city:
 *                 type: string
 *                 description: City
 *               state:
 *                 type: string
 *                 description: State
 *               maxCapacity:
 *                 type: number
 *                 description: Maximum capacity
 *               currentOccupancy:
 *                 type: number
 *                 description: Current occupancy
 *               foodSupplies:
 *                 type: boolean
 *                 description: Food supplies available
 *               medicalSupport:
 *                 type: boolean
 *                 description: Medical support available
 *               waterSupplies:
 *                 type: boolean
 *                 description: Water supplies available
 *               shelterBedding:
 *                 type: boolean
 *                 description: Shelter/bedding available
 *     responses:
 *       201:
 *         description: Safe spot created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post('/safe-spots', verifyJWT, createSafeSpot);

/**
 * @swagger
 * /safe-spots/{id}:
 *   put:
 *     summary: Update a safe spot
 *     description: Updates an existing safe spot
 *     tags:
 *      - Manage Safe Spot
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Safe spot ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name of the safe spot
 *               address:
 *                 type: string
 *                 description: Street address
 *               city:
 *                 type: string
 *                 description: City
 *               state:
 *                 type: string
 *                 description: State
 *               maxCapacity:
 *                 type: number
 *                 description: Maximum capacity
 *               currentOccupancy:
 *                 type: number
 *                 description: Current occupancy
 *               resources:
 *                 type: object
 *                 properties:
 *                   foodSupplies:
 *                     type: boolean
 *                   medicalSupport:
 *                     type: boolean
 *                   waterSupplies:
 *                     type: boolean
 *                   shelterBedding:
 *                     type: boolean
 *     responses:
 *       200:
 *         description: Safe spot updated successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not the creator of the safe spot
 *       404:
 *         description: Safe spot not found
 *       500:
 *         description: Server error
 */
router.put('/safe-spots/:id', verifyJWT, updateSafeSpot);


export default router;