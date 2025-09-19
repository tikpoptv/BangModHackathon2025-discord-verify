import { Router } from 'express';
import { SchoolController } from '../controllers/SchoolController';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const schoolController = new SchoolController();

// @route GET /api/schools
// @access Private (Admin only)
router.get('/', authenticateToken, schoolController.getAllSchools);

// @route GET /api/schools/with-teams
// @access Private (Admin only)
router.get('/with-teams', authenticateToken, schoolController.getSchoolsWithTeams);

// @route GET /api/schools/:id
// @access Private (Admin only)
router.get('/:id', authenticateToken, schoolController.getSchoolById);

export default router;
