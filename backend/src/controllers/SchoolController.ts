import { Request, Response } from 'express';
import SchoolService from '../services/SchoolService';

export class SchoolController {

  // @route GET /api/schools
  public getAllSchools = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await SchoolService.getAllSchools();

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลโรงเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get schools error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลโรงเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/schools/:id
  public getSchoolById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const data = await SchoolService.getSchoolById(id);

      if (!data) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบข้อมูลโรงเรียน'
        });
        return;
      }

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลโรงเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get school by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลโรงเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/schools/with-teams
  public getSchoolsWithTeams = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await SchoolService.getSchoolsWithTeams();

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลโรงเรียนพร้อมจำนวนทีมสำเร็จ'
      });
    } catch (error) {
      console.error('Get schools with teams error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลโรงเรียน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };
}

export default new SchoolController();
