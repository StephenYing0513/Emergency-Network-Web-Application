import express from 'express';
import registerController from '../controllers/registerController.js';

const router = express.Router();

// Registration route
/**
 * @swagger
 * tags:
 *   - name: Register
 *     description: User registration
 */
/**
 * @swagger
 * /users/registration:
 *   post:
 *     summary: register user
 *     description: register user with username and password
 *     tags:
 *       - Register
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 example: "testuser"
 *               password:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       201:
 *         description: successfully registered
 *       400:
 *         description: conflict (if username exists or invalid)
 */
router.post('/users/registration', registerController.registerUser);

export default router;