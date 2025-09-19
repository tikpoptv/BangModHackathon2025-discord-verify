import { Router } from 'express';
import { StudentController } from '../controllers/StudentController';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const studentController = new StudentController();

// @route GET /api/students
// @access Private (Admin only)
router.get('/', authenticateToken, studentController.getAllStudents);

// @route GET /api/students/paginated
// @access Private (Admin only)
router.get('/paginated', authenticateToken, studentController.getStudentsWithPagination);

// @route GET /api/students/school/:schoolId
// @access Private (Admin only)
router.get('/school/:schoolId', authenticateToken, studentController.getStudentsBySchool);

// @route GET /api/students/team/:teamId
// @access Private (Admin only)
router.get('/team/:teamId', authenticateToken, studentController.getStudentsByTeam);

// @route GET /api/students/:id
// @access Private (Admin only)
router.get('/:id', authenticateToken, studentController.getStudentById);

export default router;
