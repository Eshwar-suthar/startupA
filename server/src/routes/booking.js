import { Router } from 'express';
import { body } from 'express-validator';
import {
  createBooking,
  myBookings,
  getBooking,
  updateBooking,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  validate([
    body('applicationId').optional({ values: 'falsy' }).isMongoId().withMessage('applicationId valid ObjectId होना चाहिए।'),
    body('workerId').optional({ values: 'falsy' }).isMongoId().withMessage('workerId valid ObjectId होना चाहिए।'),
    body().custom((_, { req }) => Boolean(req.body?.applicationId || req.body?.workerId)).withMessage('applicationId या workerId देना आवश्यक है।'),
  ]),
  createBooking
);

router.get('/my', protect, myBookings);
router.get('/:id', protect, getBooking);

router.put(
  '/:id',
  protect,
  validate([
    body('action')
      .isIn(['accept', 'reject', 'start', 'complete', 'verify', 'cancel'])
      .withMessage('action accept, reject, start, complete, verify या cancel होना चाहिए।'),
  ]),
  updateBooking
);

export default router;