import { Router } from 'express';
import { body } from 'express-validator';
import {
  listJobs,
  createJob,
  getJob,
  updateJob,
  deleteJob,
  myJobs,
  applyJob,
  getJobApplications,
} from '../controllers/jobController.js';
import { protect, roleOf, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', listJobs);
router.get('/my', protect, roleOf('employer', 'admin'), myJobs);
router.get('/:id', optionalAuth, getJob);

router.post(
  '/',
  protect,
  roleOf('employer', 'admin'),
  validate([
    body('title').trim().notEmpty().withMessage('जॉब का शीर्षक आवश्यक है।'),
    body('category').notEmpty().withMessage('श्रेणी आवश्यक है।'),
    body('price').isNumeric().withMessage('कीमत संख्यात्मक होनी चाहिए।'),
    body('location').trim().notEmpty().withMessage('स्थान आवश्यक है।'),
  ]),
  createJob
);

router.put(
  '/:id',
  protect,
  roleOf('employer', 'admin'),
  validate([
    body('title').optional().isString().withMessage('जॉब का शीर्षक सही नहीं है।').bail().trim().notEmpty().withMessage('जॉब का शीर्षक आवश्यक है।'),
    body('category').optional().isString().withMessage('श्रेणी सही नहीं है।').bail().trim().notEmpty().withMessage('श्रेणी आवश्यक है।'),
    body('price').optional().isNumeric().withMessage('कीमत संख्यात्मक होनी चाहिए।'),
    body('location').optional().isString().withMessage('स्थान सही नहीं है।').bail().trim().notEmpty().withMessage('स्थान आवश्यक है।'),
  ]),
  updateJob
);
router.delete('/:id', protect, roleOf('employer', 'admin'), deleteJob);

router.post(
  '/:id/apply',
  protect,
  roleOf('worker'),
  validate([body('note').optional().isString().withMessage('नोट सही नहीं है।')]),
  applyJob
);

router.get('/:id/applications', protect, roleOf('employer', 'admin'), getJobApplications);

export default router;