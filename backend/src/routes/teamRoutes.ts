import { Router } from 'express';
import { TeamController } from '../controllers/TeamController';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const teamController = new TeamController();

// @route GET /api/teams
// @access Private (Admin only)
router.get('/', authenticateToken, teamController.getAllTeams);

// @route GET /api/teams/with-students
// @access Private (Admin only)
router.get('/with-students', authenticateToken, teamController.getTeamsWithStudents);

// @route GET /api/teams/school/:schoolId
// @access Private (Admin only)
router.get('/school/:schoolId', authenticateToken, teamController.getTeamsBySchool);

// @route GET /api/teams/:id
// @access Private (Admin only)
router.get('/:id', authenticateToken, teamController.getTeamById);

export default router;
