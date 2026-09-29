import { Router } from 'express';
import { listWorkers, listEmployers, getUserProfile, updateProfile } from '../controllers/userController.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/workers', listWorkers);
router.get('/employers', listEmployers);
router.put('/profile', protect, updateProfile);
// Public page, but the optional token lets the API decide whether to reveal
// contact details (a worker's number is only shown once they are booked).
router.get('/:id', optionalAuth, getUserProfile);

export default router;