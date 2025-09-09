import express from 'express';
import { getSettings } from '../controllers/SettingsController.js';
import verifyJWT from '../middlewares/verifyJWT.js';

const router = express.Router();

router.get('/settings', verifyJWT, getSettings);

export default router;