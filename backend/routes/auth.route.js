import express from 'express';
import { body } from 'express-validator';
import {
  userRegister,
  userLogin,
  userLogout,
  requestPasswordReset,
  resetPassword,
  getCurrentUser,
  updateProfile,
  changePassword,
  getDirectory,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
} from '../controllers/auth.controller.js';
import { protect, authorize } from '../middlewares/auth.middlware.js';
import { validate } from '../middlewares/error.middleware.js';

const router = express.Router();

const nameRule = () => body('name').trim().notEmpty().withMessage('Name is required');
const emailRule = () => body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail({ gmail_remove_dots: false });
const passwordRule = (field = 'password') =>
  body(field).isLength({ min: 6 }).withMessage('Password must be at least 6 characters long');
const roleRule = () => body('role').optional().isIn(['admin', 'manager', 'member']).withMessage('Role must be admin, manager, or member');

router.post('/register', [nameRule(), emailRule(), passwordRule(), body('title').optional().isString().isLength({ max: 40 }).withMessage('Role title is too long')], validate, userRegister);
router.post('/login', [emailRule(), body('password').notEmpty().withMessage('Password is required')], validate, userLogin);
router.post('/forgot-password', [emailRule()], validate, requestPasswordReset);
router.post(
  '/reset-password',
  [
    body('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid password reset token'),
    passwordRule(),
  ],
  validate,
  resetPassword
);
router.post('/logout', userLogout);

router.get('/me', protect, getCurrentUser);
router.put('/me', protect, [nameRule().optional(), emailRule().optional(), body('title').optional().isString().isLength({ max: 40 }).withMessage('Role title is too long')], validate, updateProfile);
router.put(
  '/me/password',
  protect,
  [body('currentPassword').notEmpty().withMessage('Current password is required'), passwordRule('newPassword')],
  validate,
  changePassword
);

router.get('/directory', protect, getDirectory);

// Team management (admins and managers; controllers check who can manage whom)
router.get('/users', protect, authorize('admin', 'manager'), getAllUsers);
router.post('/users', protect, authorize('admin', 'manager'), [nameRule(), emailRule(), passwordRule().optional({ values: 'falsy' }), roleRule(), body('projectId').optional({ values: 'falsy' }).isMongoId()], validate, createUser);
router.put(
  '/users/:userId',
  protect,
  authorize('admin', 'manager'),
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail({ gmail_remove_dots: false }),
    roleRule(),
  ],
  validate,
  updateUser
);
router.delete('/users/:userId', protect, authorize('admin', 'manager'), deleteUser);
router.patch(
  '/users/:userId/status',
  protect,
  authorize('admin', 'manager'),
  [body('isActive').isBoolean().withMessage('isActive must be a boolean')],
  validate,
  toggleUserStatus
);

export default router;
