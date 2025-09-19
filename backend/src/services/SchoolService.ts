import { DatabaseService } from './DatabaseService';

export class SchoolService {

  public async getAllSchools() {
    const result = await DatabaseService.query(
      'SELECT id, name, type, created_at, updated_at FROM schools ORDER BY name ASC'
    );
    return result.rows;
  }

  public async getSchoolById(id: string) {
    const result = await DatabaseService.query(
      'SELECT id, name, type, created_at, updated_at FROM schools WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  public async getSchoolsWithTeams() {
    const result = await DatabaseService.query(`
      SELECT 
        s.id,
        s.name,
        s.type,
        s.created_at,
        s.updated_at,
        COUNT(t.id) as team_count
      FROM schools s
      LEFT JOIN teams t ON s.id = t.school_id
      GROUP BY s.id, s.name, s.type, s.created_at, s.updated_at
      ORDER BY s.name ASC
    `);
    return result.rows;
  }
}

export default new SchoolService();
