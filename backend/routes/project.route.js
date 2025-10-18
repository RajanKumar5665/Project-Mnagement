import express from 'express';
import { body } from 'express-validator';
import { createProject, getUserProjects, getProjectById, deleteProjectById } from '../controllers/project.controller.js';
import { protect } from '../middlewares/auth.middlware.js';

const router = express.Router();

//create project
router.post('/create', protect, [
    body('title').notEmpty().withMessage('Title is required'),
    body('members').optional().isArray().withMessage('Members must be an array of User IDs'),
    body('deadline').optional().isISO8601().toDate().withMessage('Deadline must be a valid date')
], createProject);

//get all projects for logged in user
router.get('/user-projects', protect, getUserProjects);
//get project by id
router.get('/:projectId', protect, getProjectById);
//delete project by id
router.delete('/:projectId', protect, deleteProjectById);

export default router;