import express from 'express';
import { 
  login, 
  getDirectory, 
  handleLogout, 
  getAllUsers,
  getOnlineUsers,
  getOfflineUsers,
  getUserById
} from '../controllers/LoginLogoutController.js';
import verifyJWT from '../middlewares/verifyJWT.js';

const router = express.Router();

// Directory route
/**
 * @swagger
 * tags:
 *   - name: Login/Logout
 *     description: User login and logout functionality
 */

/**
 * @swagger
 * /directory:
 *   get:
 *     summary: get esn directory
 *     description: return all esn users
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Login/Logout
 *     responses:
 *       200:
 *         description: return esn directory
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
 *                   status:
 *                     type: string
 *                     example: "online"
 *                   unreadCount:
 *                     type: integer
 *                     example: 5
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/directory', verifyJWT, getDirectory);

// Authentication routes
/**
 * @swagger
 * /users/login:
 *   post:
 *     summary: user login
 *     description: The user authenticates with username and password.
 *     tags:
 *       - Login/Logout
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
 *       200:
 *         description: successfully logged in
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Login successful"
 *       400:
 *         description: user not found or password incorrect
 *       500:
 *         description: server error
 */
router.post('/users/login', login);
/**
 * @swagger
 * /logout:
 *   post:
 *     summary: user logout
 *     description: user logout, delete token
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Login/Logout
 *     responses:
 *       200:
 *         description: successfully logged out
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "testuser is now logged out"
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.post('/logout', verifyJWT, handleLogout);

/**
 * @swagger
 * /users/all:
 *   get:
 *     summary: get all users
 *     description: returns all users with their status
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Login/Logout
 *     responses:
 *       200:
 *         description: successfully retrieved all users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/users/all', verifyJWT, getAllUsers);

/**
 * @swagger
 * /users/online:
 *   get:
 *     summary: get online users
 *     description: returns all users who are currently online
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Login/Logout
 *     responses:
 *       200:
 *         description: successfully retrieved online users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/users/online', verifyJWT, getOnlineUsers);

/**
 * @swagger
 * /users/offline:
 *   get:
 *     summary: get offline users
 *     description: returns all users who are currently offline
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Login/Logout
 *     responses:
 *       200:
 *         description: successfully retrieved offline users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: unauthorized
 *       500:
 *         description: server error
 */
router.get('/users/offline', verifyJWT, getOfflineUsers);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: get user by id
 *     description: returns a specific user's records by id
 *     security:
 *       - bearerAuth: []
 *     tags:
 *       - Login/Logout
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: User ID
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: successfully retrieved user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *       401:
 *         description: unauthorized
 *       404:
 *         description: user not found
 *       500:
 *         description: server error
 */
router.get('/users/:id', verifyJWT, getUserById);

export default router;