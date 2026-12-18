import { Router } from 'express';
import authRoutes from './auth.js';
import categoryRoutes from './category.js';
import jobRoutes from './job.js';
import applicationRoutes from './application.js';
import bookingRoutes from './booking.js';
import walletRoutes from './wallet.js';
import coinRoutes from './coin.js';
import notificationRoutes from './notification.js';
import messageRoutes from './message.js';
import reportRoutes from './report.js';
import reviewRoutes from './review.js';
import userRoutes from './user.js';
import adminRoutes from './admin.js';
import analyticsRoutes from './analytics.js';
import { getStats } from '../controllers/statsController.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/jobs', jobRoutes);
router.use('/applications', applicationRoutes);
router.use('/bookings', bookingRoutes);
router.use('/wallet', walletRoutes);
router.use('/coins', coinRoutes);
router.use('/notifications', notificationRoutes);
router.use('/', messageRoutes);
router.use('/reports', reportRoutes);
router.use('/reviews', reviewRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/analytics', analyticsRoutes);

router.get('/stats', getStats);

export default router;
