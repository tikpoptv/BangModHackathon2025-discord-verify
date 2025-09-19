import { DatabaseService } from './DatabaseService';

export class StudentService {

  public async getAllStudents() {
    const result = await DatabaseService.query(`
      SELECT 
        st.id,
        st.first_name,
        st.last_name,
        st.school_id,
        st.team_id,
        st.user_id,
        st.created_at,
        st.updated_at,
        s.name as school_name,
        t.name as team_name
      FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN teams t ON st.team_id = t.id
      ORDER BY s.name ASC, t.name ASC, st.first_name ASC, st.last_name ASC
    `);
    return result.rows;
  }

  public async getStudentById(id: string) {
    const result = await DatabaseService.query(`
      SELECT 
        st.id,
        st.first_name,
        st.last_name,
        st.school_id,
        st.team_id,
        st.user_id,
        st.created_at,
        st.updated_at,
        s.name as school_name,
        t.name as team_name
      FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN teams t ON st.team_id = t.id
      WHERE st.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  public async getStudentsBySchool(schoolId: string) {
    const result = await DatabaseService.query(`
      SELECT 
        st.id,
        st.first_name,
        st.last_name,
        st.school_id,
        st.team_id,
        st.user_id,
        st.created_at,
        st.updated_at,
        s.name as school_name,
        t.name as team_name
      FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN teams t ON st.team_id = t.id
      WHERE st.school_id = $1
      ORDER BY t.name ASC, st.first_name ASC, st.last_name ASC
    `, [schoolId]);
    return result.rows;
  }

  public async getStudentsByTeam(teamId: string) {
    const result = await DatabaseService.query(`
      SELECT 
        st.id,
        st.first_name,
        st.last_name,
        st.school_id,
        st.team_id,
        st.user_id,
        st.created_at,
        st.updated_at,
        s.name as school_name,
        t.name as team_name
      FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN teams t ON st.team_id = t.id
      WHERE st.team_id = $1
      ORDER BY st.first_name ASC, st.last_name ASC
    `, [teamId]);
    return result.rows;
  }

  public async getStudentsWithPagination(page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const countResult = await DatabaseService.query('SELECT COUNT(*) as total FROM students');
    const total = parseInt(countResult.rows[0].total);
    const result = await DatabaseService.query(`
      SELECT 
        st.id,
        st.first_name,
        st.last_name,
        st.school_id,
        st.team_id,
        st.user_id,
        st.created_at,
        st.updated_at,
        s.name as school_name,
        t.name as team_name
      FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN teams t ON st.team_id = t.id
      ORDER BY s.name ASC, t.name ASC, st.first_name ASC, st.last_name ASC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
}

export default new StudentService();
