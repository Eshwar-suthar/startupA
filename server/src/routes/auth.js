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
    body('name').trim().notEmpty().withMessage('नाम आवश्यक है।'),
    body('email').trim().isEmail().withMessage('मान्य ईमेल दर्ज करें।'),
    body('mobile')
      .trim()
      .matches(/^[0-9+]{10,15}$/)
      .withMessage('मान्य मोबाइल नंबर दर्ज करें।'),
    body('password').isLength({ min: 6 }).withMessage('पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'),
    body('role').optional().isIn(['worker', 'employer']).withMessage('केवल worker या employer चुनें।'),
  ]),
  register
);

router.post(
  '/login',
  loginLimiter,
  validate([
    body('email').trim().isEmail().withMessage('मान्य ईमेल दर्ज करें।'),
    body('password').notEmpty().withMessage('पासवर्ड आवश्यक है।'),
  ]),
  login
);

router.get('/me', protect, me);

router.post(
  '/change-password',
  protect,
  validate([
    body('currentPassword').notEmpty().withMessage('वर्तमान पासवर्ड आवश्यक है।'),
    body('newPassword').isLength({ min: 6 }).withMessage('नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'),
  ]),
  changePassword
);

router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate([body('email').trim().isEmail().withMessage('मान्य ईमेल दर्ज करें।')]),
  forgotPassword
);

router.post(
  '/reset-password',
  validate([
    body('email').trim().isEmail().withMessage('मान्य ईमेल दर्ज करें।'),
    body('token').notEmpty().withMessage('टोकन आवश्यक है।'),
    body('newPassword').isLength({ min: 6 }).withMessage('पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'),
  ]),
  resetPassword
);

export default router;