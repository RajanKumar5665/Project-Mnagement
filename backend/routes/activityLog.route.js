import express from 'express';
import { logActivity, getProjectActivityLogs } from '../controllers/activitylog.controller.js';
import { protect } from '../middlewares/auth.middlware.js';

const router = express.Router();

// Log user activity
router.post('/log', protect, logActivity);

// Get activity logs for a project
router.get('/project/:projectId', protect, getProjectActivityLogs);

export default router;
