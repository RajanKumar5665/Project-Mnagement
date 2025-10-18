import express from 'express';
import { body } from 'express-validator';
import { createTask, getProjectTasks, updateTask, deleteTask, updateTaskStatus, addCommentToTask, getMyTasks } from '../controllers/task.controller.js';
import { protect } from '../middlewares/auth.middlware.js';

const router = express.Router();

//create task
router.post('/create', protect, [
    body('title').notEmpty().withMessage('Title is required'),
    body('assignedTo').notEmpty().withMessage('Assigned User ID is required'),
    body('projectId').notEmpty().withMessage('Project ID is required'),
    body('status').optional().isIn(['pending', 'in-progress', 'done']).withMessage('Status must be pending, in-progress, or done'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Priority must be low, medium, or high'),
    body('dueDate').optional().isISO8601().toDate().withMessage('Due Date must be a valid date')
], createTask);

//get tasks for a project
router.get('/project/:projectId', protect, getProjectTasks);

//get tasks assigned to me
router.get('/my-tasks', protect, getMyTasks);
//update task status
router.put('/:taskId/status', protect, [
    body('status').notEmpty().isIn(['pending', 'in-progress', 'done']).withMessage('Status must be pending, in-progress, or done')
], updateTaskStatus);

//update task
router.put('/:taskId', protect, [
    body('title').optional().notEmpty().withMessage('Title cannot be empty'),
    body('assignedTo').optional().notEmpty().withMessage('Assigned User ID cannot be empty'),
    body('status').optional().isIn(['pending', 'in-progress', 'done']).withMessage('Status must be pending, in-progress, or done'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Priority must be low, medium, or high'),
    body('deadline').optional().isISO8601().toDate().withMessage('Deadline must be a valid date')
], updateTask);

//delete task by id
router.delete('/:taskId', protect, deleteTask);

//add comment to task
router.post('/:taskId/comment', protect, [
    body('text').notEmpty().withMessage('Comment text is required'),
    body('createdBy').notEmpty().withMessage('Commenter User ID is required')
], addCommentToTask);

export default router;

