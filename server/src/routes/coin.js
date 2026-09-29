import { Router } from 'express';
import { body } from 'express-validator';
import { createRequest, myRequests } from '../controllers/coinRequestController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/requests', myRequests);
router.post(
  '/requests',
  validate([body('coins').isInt({ min: 1 }).withMessage('सिक्कों की संख्या सही नहीं है।')]),
  createRequest
);

export default router;