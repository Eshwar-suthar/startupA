import { Router } from 'express';
import { trackVisit, getAnalyticsStats } from '../controllers/analyticsController.js';
import { protect, roleOf } from '../middleware/auth.js';

const router = Router();

// Public: record a visit (frontend calls once per session)
router.post('/track', trackVisit);

// Admin: read stats
router.get('/stats', protect, roleOf('admin'), getAnalyticsStats);

export default router;
