import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getConversations,
  getMessages,
  sendMessage,
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/conversations', protect, getConversations);

router.get(
  '/messages/:userId',
  protect,
  validate([param('userId').isMongoId().withMessage('उपयोगकर्ता सही नहीं है।')]),
  getMessages
);

router.post(
  '/messages',
  protect,
  validate([
    body('to').isMongoId().withMessage('प्राप्तकर्ता सही नहीं है।'),
    body('to').custom((value, { req }) => String(value) !== String(req.user._id)).withMessage('आप अपने आप को मैसेज नहीं भेज सकते।'),
    body('text').trim().notEmpty().withMessage('मैसेज खाली नहीं हो सकता।'),
  ]),
  sendMessage
);

export default router;