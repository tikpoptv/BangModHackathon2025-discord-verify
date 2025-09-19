import { Request, Response } from 'express';
import StudentService from '../services/StudentService';

export class StudentController {

  // @route GET /api/students
  public getAllStudents = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await StudentService.getAllStudents();

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลนักเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get students error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/students/:id
  public getStudentById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const data = await StudentService.getStudentById(id);

      if (!data) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบข้อมูลนักเรียน'
        });
        return;
      }

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลนักเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get student by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/students/school/:schoolId
  public getStudentsBySchool = async (req: Request, res: Response): Promise<void> => {
    try {
      const { schoolId } = req.params;
      const data = await StudentService.getStudentsBySchool(schoolId);

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลนักเรียนตามโรงเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get students by school error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/students/team/:teamId
  public getStudentsByTeam = async (req: Request, res: Response): Promise<void> => {
    try {
      const { teamId } = req.params;
      const data = await StudentService.getStudentsByTeam(teamId);

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลนักเรียนตามทีมสำเร็จ'
      });
    } catch (error) {
      console.error('Get students by team error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/students?page=1&limit=10
  public getStudentsWithPagination = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const result = await StudentService.getStudentsWithPagination(page, limit);

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        message: 'ดึงข้อมูลนักเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get students with pagination error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };
}

export default new StudentController();
