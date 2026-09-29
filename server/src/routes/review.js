import { Router } from 'express';
import { body } from 'express-validator';
import { createReview, workerReviews } from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  validate([
    body('bookingId').isMongoId().withMessage('bookingId सही नहीं है।'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('रेटिंग 1 से 5 के बीच होनी चाहिए।'),
  ]),
  createReview
);

router.get('/worker/:workerId', workerReviews);

export default router;