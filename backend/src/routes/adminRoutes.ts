import { Router } from 'express';
import { VerificationController } from '../controllers/VerificationController';
import { AdminController } from '../controllers/AdminController';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();
const verificationController = new VerificationController();
const adminController = new AdminController();

// @route POST /api/admin/register
// @access Admin only
router.post('/register', authenticateToken, requireAdmin, (req, res) => adminController.register(req, res));

// @route POST /api/admin/login
// @access Public
router.post('/login', (req, res) => adminController.login(req, res));

// @route GET /api/admin/admins
// @access Admin only
router.get('/admins', authenticateToken, requireAdmin, (req, res) => adminController.getAdmins(req, res));

// @route GET /api/admin/list
// @access Admin only
router.get('/list', authenticateToken, requireAdmin, (req, res) => adminController.getAdmins(req, res));

// @route GET /api/admin/verification-queue
// @access Admin only
router.get('/verification-queue', authenticateToken, requireAdmin, verificationController.getVerificationQueue);

// @route POST /api/admin/verification/:userId/approve
// @access Admin only
router.post('/verification/:userId/approve', authenticateToken, requireAdmin, verificationController.approveVerification);

// @route POST /api/admin/verification/:userId/reject
// @access Admin only
router.post('/verification/:userId/reject', authenticateToken, requireAdmin, verificationController.rejectVerification);

export default router;