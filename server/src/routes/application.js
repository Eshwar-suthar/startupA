import { Router } from 'express';
import { body } from 'express-validator';
import { myApplications, updateApplication } from '../controllers/applicationController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/my', protect, myApplications);

router.put(
  '/:id',
  protect,
  validate([
    body('status').isIn(['accepted', 'rejected', 'cancelled']).withMessage('स्टेटस accepted, rejected या cancelled होना चाहिए।'),
  ]),
  updateApplication
);

export default router;