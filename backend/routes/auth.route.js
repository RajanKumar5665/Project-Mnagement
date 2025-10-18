import express from 'express';
import { body } from 'express-validator';
import { 
    userRegister, 
    userLogin, 
    userLogout, 
    getCurrentUser,
    getAllUsers,
    createUser,
    updateUser,
    deleteUser,
    toggleUserStatus
} from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middlware.js';

const router = express.Router();

//register user
router.post('/register',[
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('role').optional().isIn(['admin', 'manager', 'member']).withMessage('Role must be admin, manager, or member')
], userRegister);

//login user
router.post('/login', [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
], userLogin);

//logout user
router.post('/logout', userLogout);

// Get current user (protected route)
router.get('/me', protect, getCurrentUser);

// User management routes (Admin only)
router.get('/users', protect, getAllUsers);
router.post('/users', protect, [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('role').optional().isIn(['admin', 'manager', 'member']).withMessage('Role must be admin, manager, or member')
], createUser);
router.put('/users/:userId', protect, [
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('role').optional().isIn(['admin', 'manager', 'member']).withMessage('Role must be admin, manager, or member')
], updateUser);
router.delete('/users/:userId', protect, deleteUser);
router.patch('/users/:userId/status', protect, [
    body('isActive').isBoolean().withMessage('isActive must be a boolean')
], toggleUserStatus);

export default router;


