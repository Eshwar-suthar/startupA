import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
} from '../middleware/rateLimiter.js';

const router = Router();

router.post(
  '/register',
  registerLimiter,
  validate([
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').trim().isEmail().withMessage('A valid email is required.'),
    body('mobile')
      .trim()
      .matches(/^[0-9+]{10,15}$/)
      .withMessage('A valid mobile number is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role').optional().isIn(['worker', 'employer']).withMessage('Role must be worker or employer.'),
  ]),
  register
);

router.post(
  '/login',
  loginLimiter,
  validate([
    body('email').trim().isEmail().withMessage('A valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ]),
  login
);

router.get('/me', protect, me);

router.post(
  '/change-password',
  protect,
  validate([
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ]),
  changePassword
);

router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate([body('email').trim().isEmail().withMessage('A valid email is required.')]),
  forgotPassword
);

router.post(
  '/reset-password',
  validate([
    body('email').trim().isEmail().withMessage('A valid email is required.'),
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ]),
  resetPassword
);

export default router;
