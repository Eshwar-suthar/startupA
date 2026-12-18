import { Router } from 'express';
import { body } from 'express-validator';
import {
  getStats,
  listUsers,
  updateUser,
  listJobs,
  updateJob,
  listApplications,
  listBookings,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getSettings,
  updateSettings,
} from '../controllers/adminController.js';
import { moderateApplication } from '../controllers/applicationController.js';
import { listRequests, reviewRequest } from '../controllers/coinRequestController.js';
import { listUserWallets, adjustUserCoins } from '../controllers/adminWalletController.js';
import { getAnalyticsStats } from '../controllers/analyticsController.js';
import { protect, roleOf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect, roleOf('admin'));

// ---- Dashboard ----
router.get('/stats', getStats);
router.get('/analytics', getAnalyticsStats);

// ---- Wallet / Coin management ----
router.get('/wallets', listUserWallets);
router.post(
  '/wallets/:userId/adjust',
  validate([
    body('action').isIn(['add', 'deduct']).withMessage('action must be add or deduct'),
    body('amount').isInt({ min: 1 }).withMessage('amount must be a positive whole number'),
    body('reason').optional().isString().isLength({ max: 300 }).withMessage('reason is too long'),
  ]),
  adjustUserCoins
);

// ---- Users ----
router.get('/users', listUsers);
router.put(
  '/users/:id',
  validate([
    body('role').optional().isIn(['worker', 'employer', 'admin']).withMessage('à¤­à¥‚à¤®à¤¿à¤•à¤¾ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
    body('status').optional().isIn(['active', 'suspended', 'banned']).withMessage('à¤¸à¥à¤¥à¤¿à¤¤à¤¿ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
  ]),
  updateUser
);

// ---- Jobs ----
router.get('/jobs', listJobs);
router.put(
  '/jobs/:id',
  validate([
    body('status').optional().isIn(['pending', 'approved', 'rejected', 'suspended']).withMessage('à¤¸à¥à¤Ÿà¥‡à¤Ÿà¤¸ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
  ]),
  updateJob
);

// ---- Applications / bookings ----
router.get('/applications', listApplications);
router.put(
  '/applications/:id',
  validate([
    body('status').isIn(['accepted', 'rejected']).withMessage('à¤¸à¥à¤Ÿà¥‡à¤Ÿà¤¸ accepted à¤¯à¤¾ rejected à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤'),
  ]),
  moderateApplication
);
router.get('/bookings', listBookings);

// ---- Coin purchase requests ----
router.get('/coin-requests', listRequests);
router.put(
  '/coin-requests/:id',
  validate([
    body('action').isIn(['approve', 'reject']).withMessage('action approve à¤¯à¤¾ reject à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤'),
    body('note').optional().isString().withMessage('à¤¨à¥‹à¤Ÿ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
  ]),
  reviewRequest
);

// ---- Categories ----
router.get('/categories', listCategories);
router.post(
  '/categories',
  validate([
    body('name').isString().withMessage('à¤¶à¥à¤°à¥‡à¤£à¥€ à¤•à¤¾ à¤¨à¤¾à¤® à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤').bail().trim().notEmpty().withMessage('à¤¶à¥à¤°à¥‡à¤£à¥€ à¤•à¤¾ à¤¨à¤¾à¤® à¤†à¤µà¤¶à¥à¤¯à¤• à¤¹à¥ˆà¥¤'),
    body('description').optional().isString().withMessage('à¤µà¤¿à¤µà¤°à¤£ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
    body('icon').optional().isString().withMessage('à¤†à¤‡à¤•à¤¨ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
  ]),
  createCategory
);
router.put(
  '/categories/:id',
  validate([
    body('name').optional().isString().withMessage('à¤¶à¥à¤°à¥‡à¤£à¥€ à¤•à¤¾ à¤¨à¤¾à¤® à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤').bail().trim().notEmpty().withMessage('à¤¶à¥à¤°à¥‡à¤£à¥€ à¤•à¤¾ à¤¨à¤¾à¤® à¤†à¤µà¤¶à¥à¤¯à¤• à¤¹à¥ˆà¥¤'),
    body('description').optional().isString().withMessage('à¤µà¤¿à¤µà¤°à¤£ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
    body('icon').optional().isString().withMessage('à¤†à¤‡à¤•à¤¨ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
    body('active').optional().isBoolean().withMessage('à¤¸à¥à¤¥à¤¿à¤¤à¤¿ à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
    body('sortOrder').optional().isInt({ min: 0 }).withMessage('à¤•à¥à¤°à¤® à¤¸à¤¹à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤'),
  ]),
  updateCategory
);
router.delete('/categories/:id', deleteCategory);

// ---- Settings ----
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;


