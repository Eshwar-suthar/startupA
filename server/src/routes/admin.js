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
import { protect, roleOf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect, roleOf('admin'));

// ---- Dashboard ----
router.get('/stats', getStats);

// ---- Users ----
router.get('/users', listUsers);
router.put(
  '/users/:id',
  validate([
    body('role').optional().isIn(['worker', 'employer', 'admin']).withMessage('भूमिका सही नहीं है।'),
    body('status').optional().isIn(['active', 'suspended', 'banned']).withMessage('स्थिति सही नहीं है।'),
  ]),
  updateUser
);

// ---- Jobs ----
router.get('/jobs', listJobs);
router.put(
  '/jobs/:id',
  validate([
    body('status').optional().isIn(['pending', 'approved', 'rejected', 'suspended']).withMessage('स्टेटस सही नहीं है।'),
  ]),
  updateJob
);

// ---- Applications / bookings ----
router.get('/applications', listApplications);
router.put(
  '/applications/:id',
  validate([
    body('status').isIn(['accepted', 'rejected']).withMessage('स्टेटस accepted या rejected होना चाहिए।'),
  ]),
  moderateApplication
);
router.get('/bookings', listBookings);

// ---- Coin purchase requests ----
router.get('/coin-requests', listRequests);
router.put(
  '/coin-requests/:id',
  validate([
    body('action').isIn(['approve', 'reject']).withMessage('action approve या reject होना चाहिए।'),
    body('note').optional().isString().withMessage('नोट सही नहीं है।'),
  ]),
  reviewRequest
);

// ---- Categories ----
router.get('/categories', listCategories);
router.post(
  '/categories',
  validate([
    body('name').isString().withMessage('श्रेणी का नाम सही नहीं है।').bail().trim().notEmpty().withMessage('श्रेणी का नाम आवश्यक है।'),
    body('description').optional().isString().withMessage('विवरण सही नहीं है।'),
    body('icon').optional().isString().withMessage('आइकन सही नहीं है।'),
  ]),
  createCategory
);
router.put(
  '/categories/:id',
  validate([
    body('name').optional().isString().withMessage('श्रेणी का नाम सही नहीं है।').bail().trim().notEmpty().withMessage('श्रेणी का नाम आवश्यक है।'),
    body('description').optional().isString().withMessage('विवरण सही नहीं है।'),
    body('icon').optional().isString().withMessage('आइकन सही नहीं है।'),
    body('active').optional().isBoolean().withMessage('स्थिति सही नहीं है।'),
    body('sortOrder').optional().isInt({ min: 0 }).withMessage('क्रम सही नहीं है।'),
  ]),
  updateCategory
);
router.delete('/categories/:id', deleteCategory);

// ---- Settings ----
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;
