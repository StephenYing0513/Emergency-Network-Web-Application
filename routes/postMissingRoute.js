import express from 'express';
import { getAllMissingCitizens, getPostMissingForm, postMissingCitizen } from '../controllers/PostMissingController.js';
import verifyJWT from '../middlewares/verifyJWT.js';
import multer from 'multer';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 1048576 // 1MB in bytes
    }
});

/**
 * @swagger
 * tags:
 *   - name: Missing Citizens
 *     description: Missing citizens functionality
 */

/**
 * @swagger
 * /missing-citizen:
 *   get:
 *     summary: Get list of missing citizens
 *     description: Retrieves and displays all citizens marked as missing
 *     tags:
 *       - Missing Citizens
 *     responses:
 *       200:
 *         description: Success OK
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   username:
 *                     type: string
 *                     example: "user1"
 *                   gender:
 *                     type: string
 *                     example: "Male"
 *                   age:
 *                     type: number
 *                     example: 30
 *                   height:
 *                     type: number
 *                     example: 180
 *                   physicalFeatures:
 *                     type: string
 *                     example: "Brown hair, blue eyes"
 *       500:
 *         description: server error
 */
router.get('/missing-citizen', getAllMissingCitizens);

/**
 * @swagger
 * /post-missing:
 *   get:
 *     summary: Get form to post missing citizen
 *     description: Displays form to report a citizen as missing
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Missing Citizens
 *     responses:
 *       200:
 *         description: Success OK
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/post-missing', verifyJWT, getPostMissingForm);

/**
 * @swagger
 * /post-missing:
 *   post:
 *     summary: Report a citizen as missing
 *     description: Submit information about a missing citizen
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Missing Citizens
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 example: "user1"
 *               gender:
 *                 type: string
 *                 example: "Male"
 *               age:
 *                 type: number
 *                 example: 30
 *               height:
 *                 type: number
 *                 example: 180
 *               physicalFeatures:
 *                 type: string
 *                 example: "Brown hair, blue eyes"
 *               photo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Success OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 redirect:
 *                   type: string
 *                   example: "/missing-citizen"
 *       400:
 *         description: validation error
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.post('/post-missing', verifyJWT, upload.single('photo'), postMissingCitizen);

export default router;