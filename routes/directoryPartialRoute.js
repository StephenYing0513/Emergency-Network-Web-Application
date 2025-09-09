// routes/directoryPartialRoute.js
import express from 'express';
import verifyJWT from '../middlewares/verifyJWT.js';
import { getUserPartial } from '../controllers/DirectoryController.js';

const router = express.Router();

/**
 * GET /directory/partial/user/:username
 * Returns the single user row partial (directoryUserRow.ejs) 
 * for :username, including the unreadCount for the current user.
 */
router.get('/partial/user/:targetUsername', verifyJWT, getUserPartial);

export default router;