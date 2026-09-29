import { Router } from 'express';
import { body } from 'express-validator';
import { createReport, myReports } from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  validate([
    body('targetType').isIn(['job', 'user']).withMessage('targetType job या user होना चाहिए।'),
    body('targetId').isMongoId().withMessage('targetId सही नहीं है।'),
    body('reason').trim().notEmpty().withMessage('कारण आवश्यक है।'),
  ]),
  createReport
);

router.get('/my', protect, myReports);

export default router;