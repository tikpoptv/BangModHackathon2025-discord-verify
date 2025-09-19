import { DatabaseService } from './DatabaseService';

export class TeamService {

  public async getAllTeams() {
    const result = await DatabaseService.query(`
      SELECT 
        t.id,
        t.name,
        t.team_number,
        t.description,
        t.school_id,
        t.created_at,
        t.updated_at,
        s.name as school_name
      FROM teams t
      LEFT JOIN schools s ON t.school_id = s.id
      ORDER BY s.name ASC, CAST(t.team_number AS INTEGER) ASC, t.name ASC
    `);
    return result.rows;
  }

  public async getTeamById(id: string) {
    const result = await DatabaseService.query(`
      SELECT 
        t.id,
        t.name,
        t.team_number,
        t.description,
        t.school_id,
        t.created_at,
        t.updated_at,
        s.name as school_name
      FROM teams t
      LEFT JOIN schools s ON t.school_id = s.id
      WHERE t.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  public async getTeamsBySchool(schoolId: string) {
    const result = await DatabaseService.query(`
      SELECT 
        t.id,
        t.name,
        t.team_number,
        t.description,
        t.school_id,
        t.created_at,
        t.updated_at,
        s.name as school_name,
        COUNT(st.id) as student_count
      FROM teams t
      LEFT JOIN schools s ON t.school_id = s.id
      LEFT JOIN students st ON t.id = st.team_id
      WHERE t.school_id = $1
      GROUP BY t.id, t.name, t.team_number, t.description, t.school_id, t.created_at, t.updated_at, s.name
      ORDER BY CAST(t.team_number AS INTEGER) ASC, t.name ASC
    `, [schoolId]);
    return result.rows;
  }

  public async getTeamsWithStudents() {
    const result = await DatabaseService.query(`
      SELECT 
        t.id,
        t.name,
        t.team_number,
        t.description,
        t.school_id,
        t.created_at,
        t.updated_at,
        s.name as school_name,
        COUNT(st.id) as student_count
      FROM teams t
      LEFT JOIN schools s ON t.school_id = s.id
      LEFT JOIN students st ON t.id = st.team_id
      GROUP BY t.id, t.name, t.team_number, t.description, t.school_id, t.created_at, t.updated_at, s.name
      ORDER BY s.name ASC, CAST(t.team_number AS INTEGER) ASC, t.name ASC
    `);
    return result.rows;
  }
}

export default new TeamService();
