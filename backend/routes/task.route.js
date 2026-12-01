import express from 'express';
import { body, param } from 'express-validator';
import {
  createTask,
  getAllTasks,
  getProjectTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  deleteTask,
  updateTaskStatus,
  reviewTask,
  addCommentToTask,
  deleteComment,
} from '../controllers/task.controller.js';
import { protect } from '../middlewares/auth.middlware.js';
import { validate } from '../middlewares/error.middleware.js';

const router = express.Router();

const STATUSES = ['pending', 'in-progress', 'review', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const taskId = param('taskId').isMongoId().withMessage('Invalid task id');

const optionalFields = () => [
  body('description').optional().isString(),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Priority must be low, medium, or high'),
  body('deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Deadline must be a valid date').toDate(),
];

router.use(protect);

router.post(
  '/create',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('projectId').isMongoId().withMessage('Please choose a project'),
    body('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignee'),
    ...optionalFields(),
  ],
  validate,
  createTask
);

router.get('/all', getAllTasks);
router.get('/my-tasks', getMyTasks);
router.get('/project/:projectId', [param('projectId').isMongoId().withMessage('Invalid project id')], validate, getProjectTasks);
router.get('/:taskId', [taskId], validate, getTaskById);

router.put(
  '/:taskId/status',
  [taskId, body('status').isIn(STATUSES).withMessage('Invalid status')],
  validate,
  updateTaskStatus
);
router.put(
  '/:taskId',
  [
    taskId,
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('assignedTo').optional().isMongoId().withMessage('Invalid assignee'),
    ...optionalFields(),
  ],
  validate,
  updateTask
);
router.post(
  '/:taskId/review',
  [taskId, body('decision').isIn(['approve', 'changes']).withMessage('Decision must be approve or changes'), body('note').optional().isString()],
  validate,
  reviewTask
);
router.delete('/:taskId', [taskId], validate, deleteTask);

router.post('/:taskId/comment', [taskId, body('text').trim().notEmpty().withMessage('Comment cannot be empty')], validate, addCommentToTask);
router.delete('/:taskId/comment/:commentId', [taskId, param('commentId').isMongoId()], validate, deleteComment);

export default router;
