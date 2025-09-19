import { Request, Response } from 'express';
import multer from 'multer';
import csv from 'csv-parser';
import { Readable } from 'stream';
import { DatabaseService } from '../services/DatabaseService';

interface StudentData {
  firstName: string;
  lastName: string;
  school: string;
  team: string;
  teamNumber: string;
}

interface TeamData {
  index: number;
  teamName: string;
  school: string;
  members: {
    firstName: string;
    lastName: string;
  }[];
}

interface ImportResult {
  success: boolean;
  message: string;
  summary: {
    totalRows: number;
    schoolsCreated: number;
    teamsCreated: number;
    studentsCreated: number;
    errors: string[];
  };
}

export class ImportController {

  /**
   * Import CSV data for schools, teams, and students
   */
  public importData = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'ไม่พบไฟล์ CSV'
        });
        return;
      }

      const csvData = await this.parseCSV(req.file.buffer);
      const result = await this.processImportData(csvData);

      res.json(result);
    } catch (error) {
      console.error('Import error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการนำเข้าข้อมูล',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  /**
   * Parse CSV file buffer to array of team data
   */
  private parseCSV = (buffer: Buffer): Promise<TeamData[]> => {
    return new Promise((resolve, reject) => {
      const results: TeamData[] = [];
      const stream = Readable.from(buffer.toString());

      stream
        .pipe(csv())
        .on('data', (data) => {
          // Skip header row (first row with column names)
          if (data.index === 'index' || data.team_name === 'team_name') {
            return;
          }
          
          // Validate required fields
          if (data.index && data.team_name && data.school && 
              data.index.trim() !== '' && data.team_name.trim() !== '' && 
              data.school.trim() !== '') {
            
            // Validate index is a valid number
            const indexNum = parseInt(data.index);
            if (isNaN(indexNum) || indexNum <= 0) {
              console.warn(`Invalid index: ${data.index}`);
              return;
            }

            // Validate length limits
            const teamName = data.team_name.trim();
            const school = data.school.trim();
            
            if (teamName.length > 100) {
              console.warn(`Team name too long: ${teamName}`);
              return;
            }
            
            if (school.length > 255) {
              console.warn(`School name too long: ${school}`);
              return;
            }
            
            const teamData: TeamData = {
              index: indexNum,
              teamName,
              school,
              members: []
            };

            // Extract team members (up to 3 members)
            for (let i = 1; i <= 3; i++) {
              const firstName = data[`first_name_${i}_thai`]?.trim();
              const lastName = data[`last_name_${i}_thai`]?.trim();
              
              if (firstName && lastName && firstName !== '' && lastName !== '') {
                // Validate name length limits
                if (firstName.length > 50 || lastName.length > 50) {
                  console.warn(`Name too long: ${firstName} ${lastName}`);
                  continue;
                }
                
                teamData.members.push({
                  firstName,
                  lastName
                });
              }
            }

            // Only add team if it has at least one member
            if (teamData.members.length > 0) {
              results.push(teamData);
            }
          }
        })
        .on('end', () => {
          resolve(results);
        })
        .on('error', (error) => {
          reject(error);
        });
    });
  };

  /**
   * Process import data: create schools, teams, and students
   */
  private processImportData = async (csvData: TeamData[]): Promise<ImportResult> => {
    const result: ImportResult = {
      success: true,
      message: 'นำเข้าข้อมูลสำเร็จ',
      summary: {
        totalRows: csvData.length,
        schoolsCreated: 0,
        teamsCreated: 0,
        studentsCreated: 0,
        errors: []
      }
    };

    // Check for duplicate indices
    const indices = csvData.map(team => team.index);
    const duplicateIndices = indices.filter((index, i) => indices.indexOf(index) !== i);
    if (duplicateIndices.length > 0) {
      result.summary.errors.push(`พบหมายเลขทีมซ้ำ: ${[...new Set(duplicateIndices)].join(', ')}`);
    }

    try {
      // Start transaction
      await DatabaseService.query('BEGIN');

      // Get unique schools
      const uniqueSchools = [...new Set(csvData.map(team => team.school))];

      // Create schools
      const schoolMap = new Map<string, number>();
      for (const schoolName of uniqueSchools) {
        try {
          // Check if school already exists
          const existingSchool = await DatabaseService.query(
            'SELECT id FROM schools WHERE name = $1',
            [schoolName]
          );

          if (existingSchool.rows.length > 0) {
            schoolMap.set(schoolName, existingSchool.rows[0].id);
          } else {
            // Create new school
            const newSchool = await DatabaseService.query(
              'INSERT INTO schools (name, type) VALUES ($1, $2) RETURNING id',
              [schoolName, 'other'] // Default type
            );
            schoolMap.set(schoolName, newSchool.rows[0].id);
            result.summary.schoolsCreated++;
          }
        } catch (error) {
          result.summary.errors.push(`ไม่สามารถสร้างโรงเรียน "${schoolName}": ${error}`);
        }
      }

      // Create teams
      const teamMap = new Map<string, number>(); // Key: "schoolId:teamName"
      
      for (const teamData of csvData) {
        try {
          const schoolId = schoolMap.get(teamData.school);
          if (!schoolId) {
            result.summary.errors.push(`ไม่พบ school_id สำหรับโรงเรียน "${teamData.school}"`);
            continue;
          }

          const schoolTeamKey = `${schoolId}:${teamData.teamName}`;

          // Check if team already exists (by school_id + name combination)
          const existingTeam = await DatabaseService.query(
            'SELECT id FROM teams WHERE school_id = $1 AND name = $2',
            [schoolId, teamData.teamName]
          );
          
          if (existingTeam.rows.length > 0) {
            // Team exists, use existing team
            teamMap.set(schoolTeamKey, existingTeam.rows[0].id);
          } else {
            // Create new team for this school with team_number
            const newTeam = await DatabaseService.query(
              'INSERT INTO teams (name, team_number, description, school_id) VALUES ($1, $2, $3, $4) RETURNING id',
              [teamData.teamName, teamData.index.toString(), `ทีม ${teamData.teamName}`, schoolId]
            );
            teamMap.set(schoolTeamKey, newTeam.rows[0].id);
            result.summary.teamsCreated++;
          }
        } catch (error) {
          result.summary.errors.push(`ไม่สามารถสร้างทีม "${teamData.teamName}": ${error}`);
        }
      }

      // Create students
      for (const teamData of csvData) {
        try {
          const schoolId = schoolMap.get(teamData.school);
          const schoolTeamKey = `${schoolId}:${teamData.teamName}`;
          const teamId = teamMap.get(schoolTeamKey);

          if (!schoolId || !teamId) {
            result.summary.errors.push(`ไม่พบโรงเรียนหรือทีมสำหรับทีม "${teamData.teamName}"`);
            continue;
          }

          // Create students for each team member
          for (const member of teamData.members) {
            try {
              // Check if student already exists (by name only - ห้ามซ้ำชื่อ-นามสกุล)
              const existingStudent = await DatabaseService.query(
                'SELECT id FROM students WHERE first_name = $1 AND last_name = $2',
                [member.firstName, member.lastName]
              );

              if (existingStudent.rows.length === 0) {
                // Create new student
                await DatabaseService.query(
                  'INSERT INTO students (first_name, last_name, school_id, team_id, user_id) VALUES ($1, $2, $3, $4, $5)',
                  [member.firstName, member.lastName, schoolId, teamId, null]
                );
                result.summary.studentsCreated++;
              } else {
                result.summary.errors.push(`นักเรียน ${member.firstName} ${member.lastName} มีอยู่แล้วในระบบ`);
              }
            } catch (error) {
              result.summary.errors.push(`ไม่สามารถสร้างนักเรียน ${member.firstName} ${member.lastName}: ${error}`);
            }
          }
        } catch (error) {
          result.summary.errors.push(`ไม่สามารถสร้างนักเรียนสำหรับทีม "${teamData.teamName}": ${error}`);
        }
      }

      // Commit transaction
      await DatabaseService.query('COMMIT');

      // Verify imported data matches CSV
      const verificationResult = await this.verifyImportedData(csvData, schoolMap, teamMap);
      result.summary.errors.push(...verificationResult.errors);

      // Discord channels will be created manually through frontend
      console.log('Import completed. Discord channels can be created through the Bot Manager.');

      // Check if there were any errors
      if (result.summary.errors.length > 0) {
        result.success = false;
        result.message = `นำเข้าข้อมูลเสร็จสิ้น แต่มีข้อผิดพลาด ${result.summary.errors.length} รายการ`;
      }

    } catch (error) {
      // Rollback transaction on error
      await DatabaseService.query('ROLLBACK');
      throw error;
    }

    return result;
  };

  /**
   * Verify imported data matches CSV source
   */
  private verifyImportedData = async (
    csvData: TeamData[], 
    schoolMap: Map<string, number>, 
    teamMap: Map<string, number>
  ): Promise<{ errors: string[] }> => {
    const errors: string[] = [];

    try {
      // Verify schools
      for (const [schoolName, schoolId] of schoolMap) {
        const schoolInDb = await DatabaseService.query(
          'SELECT id, name FROM schools WHERE id = $1',
          [schoolId]
        );
        
        if (schoolInDb.rows.length === 0) {
          errors.push(`โรงเรียน "${schoolName}" ไม่พบในฐานข้อมูล`);
        } else if (schoolInDb.rows[0].name !== schoolName) {
          errors.push(`ชื่อโรงเรียนไม่ตรงกัน: CSV="${schoolName}", DB="${schoolInDb.rows[0].name}"`);
        }
      }

      // Verify teams
      for (const [schoolTeamKey, teamId] of teamMap) {
        const [schoolIdStr, teamName] = schoolTeamKey.split(':');
        const schoolId = parseInt(schoolIdStr);
        
        const teamInDb = await DatabaseService.query(
          'SELECT id, name, team_number, school_id FROM teams WHERE id = $1',
          [teamId]
        );
        
        if (teamInDb.rows.length === 0) {
          errors.push(`ทีม "${teamName}" (โรงเรียน ID: ${schoolId}) ไม่พบในฐานข้อมูล`);
        } else {
          const team = teamInDb.rows[0];
          if (team.name !== teamName) {
            errors.push(`ชื่อทีมไม่ตรงกัน: CSV="${teamName}", DB="${team.name}"`);
          }
          if (team.school_id !== schoolId) {
            errors.push(`โรงเรียนของทีมไม่ตรงกัน: CSV="${schoolId}", DB="${team.school_id}"`);
          }
          // Verify team_number if available
          const csvTeam = csvData.find(t => t.teamName === teamName);
          if (csvTeam && team.team_number !== csvTeam.index.toString()) {
            errors.push(`หมายเลขทีมไม่ตรงกัน: CSV="${csvTeam.index}", DB="${team.team_number}"`);
          }
        }
      }

      // Verify students (batch query for better performance)
      if (csvData.length > 0) {
        // Collect all students from all teams
        const allStudents = csvData.flatMap(team => 
          team.members.map(member => ({ ...member, teamName: team.teamName, school: team.school }))
        );

        if (allStudents.length > 0) {
          // Create WHERE clause for batch query
          const studentConditions = allStudents.map((_, index) => 
            `(first_name = $${index * 2 + 1} AND last_name = $${index * 2 + 2})`
          ).join(' OR ');
          
          const studentParams = allStudents.flatMap(student => [student.firstName, student.lastName]);
          
          const studentsInDb = await DatabaseService.query(
            `SELECT id, first_name, last_name, school_id, team_id FROM students WHERE ${studentConditions}`,
            studentParams
          );

          // Create a map for quick lookup
          const studentDbMap = new Map<string, any>();
          studentsInDb.rows.forEach((student: any) => {
            const key = `${student.first_name}:${student.last_name}`;
            studentDbMap.set(key, student);
          });

          // Verify each student
          for (const student of allStudents) {
            const schoolId = schoolMap.get(student.school);
            const schoolTeamKey = `${schoolId}:${student.teamName}`;
            const teamId = teamMap.get(schoolTeamKey);
            const studentKey = `${student.firstName}:${student.lastName}`;
            
            const studentData = studentDbMap.get(studentKey);

            if (!studentData) {
              errors.push(`นักเรียน "${student.firstName} ${student.lastName}" ไม่พบในฐานข้อมูล`);
            } else {
              if (studentData.first_name !== student.firstName) {
                errors.push(`ชื่อไม่ตรงกัน: CSV="${student.firstName}", DB="${studentData.first_name}"`);
              }
              if (studentData.last_name !== student.lastName) {
                errors.push(`นามสกุลไม่ตรงกัน: CSV="${student.lastName}", DB="${studentData.last_name}"`);
              }
              if (studentData.school_id !== schoolId) {
                errors.push(`นักเรียน "${student.firstName} ${student.lastName}" เชื่อมโยงโรงเรียนผิด`);
              }
              if (studentData.team_id !== teamId) {
                errors.push(`นักเรียน "${student.firstName} ${student.lastName}" เชื่อมโยงทีมผิด`);
              }
            }
          }
        }
      }

      // Verify data counts (only check newly created data)
      const totalSchools = await DatabaseService.query('SELECT COUNT(*) as count FROM schools');
      const totalTeams = await DatabaseService.query('SELECT COUNT(*) as count FROM teams');
      const totalStudents = await DatabaseService.query('SELECT COUNT(*) as count FROM students');

      // Note: We can't verify exact counts because data might already exist
      // Instead, we verify that the data we created is correct
      const totalStudentsFromCSV = csvData.reduce((sum, team) => sum + team.members.length, 0);
      console.log(`Import Summary: Schools=${schoolMap.size}, Teams=${teamMap.size}, Students=${totalStudentsFromCSV}`);
      console.log(`DB Totals: Schools=${totalSchools.rows[0].count}, Teams=${totalTeams.rows[0].count}, Students=${totalStudents.rows[0].count}`);

    } catch (error) {
      errors.push(`เกิดข้อผิดพลาดในการตรวจสอบข้อมูล: ${error}`);
    }

    return { errors };
  };

}

export default new ImportController();
