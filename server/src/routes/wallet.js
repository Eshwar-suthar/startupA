import { Router } from 'express';
import { myWallet } from '../controllers/walletController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/me', protect, myWallet);

export default router;