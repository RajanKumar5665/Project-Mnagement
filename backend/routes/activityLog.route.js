import express from 'express';
import { body, param } from 'express-validator';
import { logActivity, getProjectActivityLogs, getRecentActivity } from '../controllers/activitylog.controller.js';
import { protect } from '../middlewares/auth.middlware.js';
import { validate } from '../middlewares/error.middleware.js';

const router = express.Router();

router.use(protect);

router.post('/log', [body('action').trim().notEmpty().withMessage('Action is required')], validate, logActivity);
router.get('/recent', getRecentActivity);
router.get('/project/:projectId', [param('projectId').isMongoId().withMessage('Invalid project id')], validate, getProjectActivityLogs);

export default router;
