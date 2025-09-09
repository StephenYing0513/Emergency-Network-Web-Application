import express from 'express';
import verifyJWT from '../middlewares/verifyJWT.js';
import { 
  getAdminUserProfilePage,
  getUserProfile,
  getAllUsers,
  updateUserProfile,
  validateUsername
} from '../controllers/AdminUserProfileController.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: User Administration
 *     description: Administer user profiles and accounts
 */

/**
 * @swagger
 * /admin/user-profiles:
 *   get:
 *     summary: Render User Administration page
 *     description: Displays the interface for administering user profiles
 *     tags:
 *      - User Administration
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully renders the User Administration page
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an administrator
 *       500:
 *         description: Server error
 */
router.get('/admin/user-profiles', verifyJWT, getAdminUserProfilePage);

/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: Get all users
 *     description: Retrieves a list of all users in the system
 *     tags:
 *      - User Administration
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all users
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     description: User ID
 *                   username:
 *                     type: string
 *                     description: Username
 *                   privilege:
 *                     type: string
 *                     enum: [Administrator, Coordinator, Citizen]
 *                     description: User privilege level
 *                   status:
 *                     type: string
 *                     enum: [Active, Inactive]
 *                     description: Account status
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an administrator
 *       500:
 *         description: Server error
 */
router.get('/admin/users', verifyJWT, getAllUsers);

/**
 * @swagger
 * /admin/users/{id}:
 *   get:
 *     summary: Get specific user profile
 *     description: Retrieves the profile information for a specific user
 *     tags:
 *      - User Administration
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: Username of the target user
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User profile information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   description: User ID
 *                 username:
 *                   type: string
 *                   description: Username
 *                 privilege:
 *                   type: string
 *                   enum: [Administrator, Coordinator, Citizen]
 *                   description: User privilege level
 *                 status:
 *                   type: string
 *                   enum: [Active, Inactive]
 *                   description: Account status
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an administrator
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.get('/admin/users/:id', verifyJWT, getUserProfile);

/**
 * @swagger
 * /admin/users/{id}:
 *   put:
 *     summary: Update user profile
 *     description: Updates the profile information for a specific user
 *     tags:
 *      - User Administration
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: Username of the target user
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 description: New username (must be unique)
 *               privilege:
 *                 type: string
 *                 enum: [Administrator, Coordinator, Citizen]
 *                 description: User privilege level
 *               status:
 *                 type: string
 *                 enum: [Active, Inactive]
 *                 description: Account status
 *     responses:
 *       200:
 *         description: User profile updated successfully
 *       400:
 *         description: Invalid input data or username already exists
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an administrator
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.put('/admin/users/:id', verifyJWT, updateUserProfile);

/**
 * @swagger
 * /admin/valid-username:
 *   post:
 *     summary: Validate a username
 *     description: Validates a username to ensure it meets the requirements and is not already taken
 *     tags:
 *      - User Administration
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 description: Username to validate
 *               currentUserId:
 *                 type: string
 *                 description: ID of the user being edited (to allow same username for same user)
 *     responses:
 *       200:
 *         description: Username validation result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Whether the operation was successful
 *                 message:
 *                   type: string
 *                   description: Validation message
 *                 isValid:
 *                   type: boolean
 *                   description: Whether the username is valid
 *       400:
 *         description: Invalid username
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an administrator
 *       500:
 *         description: Server error
 */
router.post('/admin/valid-username', verifyJWT, validateUsername);

export default router;