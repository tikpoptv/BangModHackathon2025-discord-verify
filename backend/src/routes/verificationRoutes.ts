import { Router } from 'express';
import { VerificationController } from '../controllers/VerificationController';

const router = Router();
const verificationController = new VerificationController();

// @route GET /api/verification/check/:token
// @access Public
router.get('/check/:token', verificationController.checkVerificationToken);

// @route GET /api/verification/schools-teams/:token
// @access Public (with token verification)
router.get('/schools-teams/:token', verificationController.getSchoolsAndTeams);

// @route POST /api/verification/submit/:token
// @access Public (with token verification)
router.post('/submit/:token', verificationController.submitVerificationData);

export default router;
