import { Request, Response } from 'express';
import TeamService from '../services/TeamService';

export class TeamController {

  // @route GET /api/teams
  public getAllTeams = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await TeamService.getAllTeams();

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลทีมสำเร็จ'
      });
    } catch (error) {
      console.error('Get teams error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/teams/:id
  public getTeamById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const data = await TeamService.getTeamById(id);

      if (!data) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบข้อมูลทีม'
        });
        return;
      }

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลทีมสำเร็จ'
      });
    } catch (error) {
      console.error('Get team by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/teams/school/:schoolId
  public getTeamsBySchool = async (req: Request, res: Response): Promise<void> => {
    try {
      const { schoolId } = req.params;
      const data = await TeamService.getTeamsBySchool(schoolId);

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลทีมตามโรงเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get teams by school error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/teams/with-students
  public getTeamsWithStudents = async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await TeamService.getTeamsWithStudents();

      res.json({
        success: true,
        data,
        message: 'ดึงข้อมูลทีมพร้อมจำนวนนักเรียนสำเร็จ'
      });
    } catch (error) {
      console.error('Get teams with students error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };
}

export default new TeamController();
