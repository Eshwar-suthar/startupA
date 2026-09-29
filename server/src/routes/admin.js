import { Router } from 'express';
import { body } from 'express-validator';
import {
  getStats,
  getCharts,
  getCoinSummary,
  listUsers,
  updateUser,
  getPopularLocations,
  listJobs,
  updateJob,
  listApplications,
  getApplicationById,
  listBookings,
  listPayments,
  listTransactions,
  adjustCoins,
  createCategory,
  updateCategory,
  deleteCategory,
  listReports,
  updateReport,
  broadcastNotify,
  getSettings,
  updateSettings,
} from '../controllers/adminController.js';
import { moderateApplication } from '../controllers/applicationController.js';
import { listRequests, reviewRequest } from '../controllers/coinRequestController.js';
import { protect, roleOf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect, roleOf('admin'));

// ---- Dashboard ----
router.get('/stats', getStats);
router.get('/charts', getCharts);

// ---- Users / jobs ----
router.get('/users', listUsers);
router.get('/locations', getPopularLocations);
router.put(
  '/users/:id',
  validate([
    body('role').optional().isIn(['worker', 'employer', 'admin']).withMessage('भूमिका सही नहीं है।'),
    body('status').optional().isIn(['active', 'suspended', 'banned']).withMessage('स्थिति सही नहीं है।'),
  ]),
  updateUser
);

router.get('/jobs', listJobs);
router.put(
  '/jobs/:id',
  validate([
    body('status').optional().isIn(['pending', 'approved', 'rejected', 'suspended']).withMessage('स्टेटस सही नहीं है।'),
  ]),
  updateJob
);

// ---- Applications / bookings / payments ----
router.get('/applications', listApplications);
router.get('/applications/:id', getApplicationById);
router.put(
  '/applications/:id',
  validate([
    body('status').isIn(['accepted', 'rejected']).withMessage('स्टेटस accepted या rejected होना चाहिए।'),
  ]),
  moderateApplication
);
router.get('/bookings', listBookings);
router.get('/payments', listPayments);
router.get('/transactions', listTransactions);
router.get('/coins/summary', getCoinSummary);

// ---- Coin requests (manual top-up verification) ----
router.get('/coin-requests', listRequests);
router.put(
  '/coin-requests/:id',
  validate([
    body('action').isIn(['approve', 'reject']).withMessage('action approve या reject होना चाहिए।'),
    body('note').optional().isString().withMessage('नोट सही नहीं है।'),
  ]),
  reviewRequest
);

// ---- Coin adjustment (transaction-recorded) ----
router.post(
  '/coins/adjust',
  validate([
    body('userId').notEmpty().withMessage('userId आवश्यक है।'),
    body('amount').isInt().withMessage('राशि पूर्णांक होनी चाहिए।'),
    body('reason').optional().isString().withMessage('कारण सही नहीं है।'),
  ]),
  adjustCoins
);

// ---- Categories ----
router.post(
  '/categories',
  validate([body('name').trim().notEmpty().withMessage('श्रेणी का नाम आवश्यक है।')]),
  createCategory
);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// ---- Reports ----
router.get('/reports', listReports);
router.put(
  '/reports/:id',
  validate([
    body('status').optional().isIn(['open', 'investigated', 'closed']).withMessage('स्टेटस सही नहीं है।'),
  ]),
  updateReport
);

// ---- Notifications ----
router.post(
  '/notify',
  validate([
    body('title').trim().notEmpty().withMessage('शीर्षक आवश्यक है।'),
    body('message').trim().notEmpty().withMessage('संदेश आवश्यक है।'),
    body('role').optional().isIn(['worker', 'employer']).withMessage('भूमिका सही नहीं है।'),
  ]),
  broadcastNotify
);

// ---- Settings ----
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;