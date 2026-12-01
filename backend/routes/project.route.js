import express from 'express';
import { body, param } from 'express-validator';
import {
  createProject,
  getUserProjects,
  getProjectById,
  updateProject,
  deleteProjectById,
} from '../controllers/project.controller.js';
import { createProjectMessage, getProjectMeetingRoom, getProjectMessages } from '../controllers/projectmessage.controller.js';
import { protect, authorize } from '../middlewares/auth.middlware.js';
import { validate } from '../middlewares/error.middleware.js';

const router = express.Router();

const projectId = param('projectId').isMongoId().withMessage('Invalid project id');
const optionalFields = () => [
  body('description').optional().isString(),
  body('members').optional().isArray().withMessage('Members must be a list of user IDs'),
  body('members.*').optional().isMongoId().withMessage('Invalid member id'),
  body('deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Deadline must be a valid date').toDate(),
  body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Start date must be a valid date').toDate(),
  body('milestones').optional().isArray().withMessage('Milestones must be a list'),
  body('milestones.*.title').optional().isString(), // blank rows are dropped by the controller
  body('milestones.*.dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Milestone date must be a valid date'),
  body('milestones.*.done').optional().isBoolean(),
  body('status').optional().isIn(['not started', 'in progress', 'completed']).withMessage('Invalid project status'),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a hex value'),
];

router.use(protect);

// Only team leaders (managers) and admins start projects
router.post('/create', authorize('admin', 'manager'), [body('title').trim().notEmpty().withMessage('Title is required'), ...optionalFields()], validate, createProject);
router.get('/user-projects', getUserProjects);
router.get('/:projectId/messages', [projectId], validate, getProjectMessages);
router.post(
  '/:projectId/messages',
  [projectId, body('text').trim().notEmpty().withMessage('Message cannot be empty').isLength({ max: 2000 }).withMessage('Message must be 2000 characters or fewer')],
  validate,
  createProjectMessage
);
router.get('/:projectId/meeting-room', [projectId], validate, getProjectMeetingRoom);
router.get('/:projectId', [projectId], validate, getProjectById);
router.put(
  '/:projectId',
  [projectId, body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'), ...optionalFields()],
  validate,
  updateProject
);
router.delete('/:projectId', [projectId], validate, deleteProjectById);

export default router;
