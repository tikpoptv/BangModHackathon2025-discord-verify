import { Request, Response } from 'express';
import { DatabaseService } from '../services/DatabaseService';
import DiscordBotService from '../services/DiscordBotService';
import { config } from '../config/env';

export class VerificationController {

  private getThaiTime = (): Date => {
    return new Date();
  };

  private formatThaiDate = (date: Date): string => {
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Bangkok'
    });
  };

  // @route GET /api/verification/check/:token
  public checkVerificationToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const { token } = req.params;

      if (!token) {
        res.status(400).json({
          success: false,
          message: 'Verification token is required'
        });
        return;
      }

      const result = await DatabaseService.query(
        'SELECT id, discord_id, discord_username, discord_display_name, verification_status, created_at, verified_at FROM users WHERE verification_token = $1',
        [token]
      );

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Verification token not found'
        });
        return;
      }

      const user = result.rows[0];

      res.json({
        success: true,
        data: {
          token: token,
          status: user.verification_status,
          verified_at: user.verified_at,
          user: {
            id: user.id,
            discord_id: user.discord_id,
            discord_username: user.discord_username,
            discord_display_name: user.discord_display_name,
            created_at: user.created_at
          }
        },
        message: `OK - Verification token is valid, user status: ${user.verification_status}`
      });
    } catch (error) {
      console.error('Check verification token error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการตรวจสอบ verification token',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/verification/schools-teams/:token
  public getSchoolsAndTeams = async (req: Request, res: Response): Promise<void> => {
    try {
      const { token } = req.params;

      if (!token) {
        res.status(400).json({
          success: false,
          message: 'Verification token is required'
        });
        return;
      }

      const tokenResult = await DatabaseService.query(
        'SELECT id FROM users WHERE verification_token = $1',
        [token]
      );

      if (tokenResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Verification token not found'
        });
        return;
      }

      const result = await DatabaseService.query(`
        SELECT 
          s.id as school_id,
          s.name as school_name,
          t.id as team_id,
          t.name as team_name
        FROM schools s
        LEFT JOIN teams t ON s.id = t.school_id
        ORDER BY s.name, t.name
      `);

      const schoolsData: { [key: string]: { school_id: number; teams: { team_id: number; team_name: string }[] } } = {};

      result.rows.forEach((row: any) => {
        const schoolName = row.school_name;
        
        if (!schoolsData[schoolName]) {
          schoolsData[schoolName] = {
            school_id: row.school_id,
            teams: []
          };
        }

        if (row.team_id && row.team_name) {
          schoolsData[schoolName].teams.push({
            team_id: row.team_id,
            team_name: row.team_name
          });
        }
      });

      res.json({
        success: true,
        data: schoolsData,
        message: 'Schools and teams data retrieved successfully'
      });

    } catch (error) {
      console.error('Get schools and teams error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลโรงเรียนและทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route POST /api/verification/submit/:token
  public submitVerificationData = async (req: Request, res: Response): Promise<void> => {
    try {
      const { token } = req.params;
      const { school, team, firstName, lastName } = req.body;

      if (!school || !team || !firstName || !lastName) {
        res.status(400).json({
          success: false,
          message: 'กรุณากรอกข้อมูลให้ครบถ้วน (โรงเรียน, ทีม, ชื่อ, นามสกุล)'
        });
        return;
      }

      const tokenResult = await DatabaseService.query(
        'SELECT id, verification_status FROM users WHERE verification_token = $1',
        [token]
      );

      if (tokenResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Verification token not found'
        });
        return;
      }

      const user = tokenResult.rows[0];

      if (user.verification_status !== 'pending') {
        res.status(400).json({
          success: false,
          message: `ไม่สามารถส่งข้อมูลได้ สถานะปัจจุบัน: ${user.verification_status}`
        });
        return;
      }

      console.log('Verification submit request:', {
        firstName: firstName,
        lastName: lastName,
        school: school,
        team: team,
        trimmed: {
          firstName: firstName?.trim(),
          lastName: lastName?.trim(),
          school: school?.trim(),
          team: team?.trim()
        }
      });

      const studentResult = await DatabaseService.query(`
        SELECT 
          s.id,
          s.first_name,
          s.last_name,
          s.school_id,
          s.team_id,
          s.user_id,
          sch.name as school_name,
          t.name as team_name
        FROM students s
        LEFT JOIN schools sch ON s.school_id = sch.id
        LEFT JOIN teams t ON s.team_id = t.id
        WHERE LOWER(TRIM(s.first_name)) = LOWER(TRIM($1))
          AND LOWER(TRIM(s.last_name)) = LOWER(TRIM($2))
          AND LOWER(TRIM(sch.name)) = LOWER(TRIM($3))
          AND LOWER(TRIM(t.name)) = LOWER(TRIM($4))
      `, [firstName, lastName, school, team]);

      console.log('Student query result:', {
        found: studentResult.rows.length,
        students: studentResult.rows.map((row: any) => ({
          id: row.id,
          first_name: row.first_name,
          last_name: row.last_name,
          school_name: row.school_name,
          team_name: row.team_name,
          user_id: row.user_id
        }))
      });

      if (studentResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบข้อมูลนักเรียนในระบบ กรุณาตรวจสอบข้อมูลอีกครั้ง'
        });
        return;
      }

      const student = studentResult.rows[0];

      if (student.user_id && student.user_id !== user.id) {
        res.status(400).json({
          success: false,
          message: 'ข้อมูลนักเรียนนี้ถูกเชื่อมโยงกับผู้ใช้อื่นแล้ว'
        });
        return;
      }

      await DatabaseService.query('BEGIN');

      try {
        await DatabaseService.query(
          'UPDATE users SET student_profile_id = $1, verification_status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
          [student.id, 'submitted', user.id]
        );

        await DatabaseService.query(
          'UPDATE students SET user_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [user.id, student.id]
        );

        await DatabaseService.query('COMMIT');

        try {
          await this.sendDiscordDM(user.id, student);
        } catch (dmError) {
          console.error('Failed to send Discord DM:', dmError);
        }

        res.json({
          success: true,
          message: 'ส่งข้อมูลยืนยันตัวตนสำเร็จ',
          data: {
            user_id: user.id,
            student_id: student.id,
            verification_status: 'submitted',
            student_info: {
              first_name: student.first_name,
              last_name: student.last_name,
              school_name: student.school_name,
              team_name: student.team_name
            }
          }
        });

      } catch (error) {
        await DatabaseService.query('ROLLBACK');
        throw error;
      }

    } catch (error) {
      console.error('Submit verification data error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการส่งข้อมูลยืนยันตัวตน',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  private sendDiscordDM = async (userId: number, student: any): Promise<void> => {
    try {
      const userResult = await DatabaseService.query(
        'SELECT discord_id, discord_username, discord_display_name, verification_token FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        console.error('User not found for Discord DM:', userId);
        return;
      }

      const user = userResult.rows[0];
      const discordId = user.discord_id;

      const frontendUrl = process.env.FRONTEND_BASE_URL || 'https://bangmodhackathon-discord-verify.vercel.app';
      const registerUrl = `${frontendUrl}/register?accesstoken=${user.verification_token}`;
      const embed = {
        title: "🎉 ยืนยันตัวตนสำเร็จ!",
        description: `สวัสดี **${user.discord_display_name || user.discord_username}**!\n\nข้อมูลการยืนยันตัวตนของคุณได้รับการส่งเรียบร้อยแล้ว\n\n🔗 **[ตรวจสอบสถานะการยืนยันตัวตน](${registerUrl})**`,
        color: 0x00ff00,
        fields: [
          {
            name: "📋 ข้อมูลที่ส่ง",
            value: `**ชื่อ-นามสกุล:** ${student.first_name} ${student.last_name}\n**โรงเรียน:** ${student.school_name}\n**ทีม:** ${student.team_name}`,
            inline: false
          },
          {
            name: "⏳ สถานะ",
            value: "รอการตรวจสอบจากแอดมิน",
            inline: true
          },
            {
              name: "📅 วันที่ส่ง",
              value: this.formatThaiDate(this.getThaiTime()),
              inline: true
            }
        ],
        footer: {
          text: "Bangmod Hackathon 2025"
        },
        timestamp: new Date().toISOString()
      };

      await DiscordBotService.sendDirectMessage(discordId, { embeds: [embed] });
      
      console.log(`Discord DM sent successfully to user ${discordId}`);
    } catch (error) {
      console.error('Error sending Discord DM:', error);
      throw error;
    }
  };

  public getVerificationQueue = async (req: Request, res: Response): Promise<void> => {
    try {
      const { 
        status, 
        school, 
        team, 
        search, 
        page = 1, 
        limit = 20 
      } = req.query;

      const offset = (Number(page) - 1) * Number(limit);

      let whereConditions = [];
      let queryParams = [];
      let paramIndex = 1;

      if (status) {
        whereConditions.push(`u.verification_status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }

      if (school) {
        whereConditions.push(`s.name ILIKE $${paramIndex}`);
        queryParams.push(`%${school}%`);
        paramIndex++;
      }

      if (team) {
        whereConditions.push(`t.name ILIKE $${paramIndex}`);
        queryParams.push(`%${team}%`);
        paramIndex++;
      }

      if (search) {
        whereConditions.push(`(
          u.discord_username ILIKE $${paramIndex} OR 
          u.discord_display_name ILIKE $${paramIndex} OR
          st.first_name ILIKE $${paramIndex} OR 
          st.last_name ILIKE $${paramIndex}
        )`);
        queryParams.push(`%${search}%`);
        paramIndex++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const countQuery = `
        SELECT COUNT(*) as total
        FROM users u
        LEFT JOIN students st ON u.student_profile_id = st.id
        LEFT JOIN schools s ON st.school_id = s.id
        LEFT JOIN teams t ON st.team_id = t.id
        ${whereClause}
      `;

      const countResult = await DatabaseService.query(countQuery, queryParams);
      const total = parseInt(countResult.rows[0].total);

      const queueQuery = `
        SELECT 
          u.id as verification_id,
          u.verification_status as status,
          u.created_at,
          u.updated_at,
          u.verified_at,
          u.approved_by,
          u.id as user_id,
          u.discord_id,
          u.discord_username,
          u.discord_display_name,
          st.id as student_id,
          st.first_name,
          st.last_name,
          s.id as school_id,
          s.name as school_name,
          t.id as team_id,
          t.name as team_name,
          a.username as approved_by_username
        FROM users u
        LEFT JOIN students st ON u.student_profile_id = st.id
        LEFT JOIN schools s ON st.school_id = s.id
        LEFT JOIN teams t ON st.team_id = t.id
        LEFT JOIN admin_users a ON u.approved_by = a.id
        ${whereClause}
        ORDER BY u.created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(Number(limit), offset);
      const queueResult = await DatabaseService.query(queueQuery, queryParams);

      const totalPages = Math.ceil(total / Number(limit));
      const hasNextPage = Number(page) < totalPages;
      const hasPrevPage = Number(page) > 1;

      res.json({
        success: true,
        data: {
          verifications: queueResult.rows,
          pagination: {
            currentPage: Number(page),
            totalPages,
            totalItems: total,
            itemsPerPage: Number(limit),
            hasNextPage,
            hasPrevPage
          }
        }
      });

    } catch (error) {
      console.error('Error getting verification queue:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคิวการยืนยันตัวตน'
      });
    }
  };

  public approveVerification = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const adminId = req.user?.id;

      if (!adminId) {
        res.status(401).json({
          success: false,
          message: 'ไม่พบข้อมูล admin'
        });
        return;
      }

      const userQuery = `
        SELECT discord_id, discord_username, discord_display_name, student_profile_id
        FROM users 
        WHERE id = $1 AND verification_status = 'submitted'
      `;
      const userResult = await DatabaseService.query(userQuery, [userId]);

      if (userResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบผู้ใช้หรือสถานะไม่ถูกต้อง'
        });
        return;
      }

      const user = userResult.rows[0];

      let studentInfo = null;
      if (user.student_profile_id) {
        const studentQuery = `
          SELECT st.first_name, st.last_name, s.name as school_name, t.name as team_name, t.team_number
          FROM students st
          LEFT JOIN schools s ON st.school_id = s.id
          LEFT JOIN teams t ON st.team_id = t.id
          WHERE st.id = $1
        `;
        const studentResult = await DatabaseService.query(studentQuery, [user.student_profile_id]);
        if (studentResult.rows.length > 0) {
          studentInfo = studentResult.rows[0];
        }
      }

      // Execute all Discord operations first (without DM)
      try {
        if (studentInfo) {
          const fullNickname = `${studentInfo.team_number} - ${studentInfo.team_name} - ${studentInfo.first_name}`;
          const nickname = fullNickname.length > 32 ? fullNickname.substring(0, 32) : fullNickname;
          await DiscordBotService.setUserNickname(user.discord_id, nickname);
          console.log(`Successfully set nickname for user ${user.discord_id} to: ${nickname}`);
        }

        if (config.discord.participantRoleId) {
          await DiscordBotService.addUserRole(user.discord_id, config.discord.participantRoleId);
          console.log(`Successfully added participant role to user ${user.discord_id}`);
        }

        if (studentInfo && studentInfo.team_number) {
          const client = DiscordBotService.getClient();
          const guild = DiscordBotService.getCompetitionGuild();
          
          if (guild) {
            const channelName = `${studentInfo.team_number} - ${studentInfo.team_name}`;
            const staffChannelName = `${studentInfo.team_number} - ${studentInfo.team_name} ติดต่อ-staff`;
            
            const voiceChannel = guild.channels.cache.find(ch => 
              ch.type === 2 && ch.name === channelName
            );

            const textChannel = guild.channels.cache.find(ch => 
              ch.type === 0 && ch.name === channelName
            );

            const staffChannel = guild.channels.cache.find(ch => 
              ch.type === 0 && ch.name === staffChannelName
            );

            if (voiceChannel && voiceChannel.type === 2) {
              await (voiceChannel as any).permissionOverwrites.create(user.discord_id, {
                ViewChannel: true,
                Connect: true,
                Speak: true,
              });
              console.log(`Successfully added user ${user.discord_id} to team voice channel: ${channelName}`);
            } else {
              console.log(`Team voice channel not found: ${channelName}`);
            }

            if (textChannel && textChannel.type === 0) {
              await (textChannel as any).permissionOverwrites.create(user.discord_id, {
                ViewChannel: true,
                SendMessages: true,
                ReadMessageHistory: true,
              });
              console.log(`Successfully added user ${user.discord_id} to team text channel: ${channelName}`);
            } else {
              console.log(`Team text channel not found: ${channelName}`);
            }

            if (staffChannel && staffChannel.type === 0) {
              await (staffChannel as any).permissionOverwrites.create(user.discord_id, {
                ViewChannel: true,
                SendMessages: true,
                ReadMessageHistory: true,
              });
              console.log(`Successfully added user ${user.discord_id} to team staff channel: ${staffChannelName}`);
            } else {
              console.log(`Team staff channel not found: ${staffChannelName}`);
            }
          }
        }

        const updateQuery = `
          UPDATE users 
          SET verification_status = 'verified', 
              approved_by = $1, 
              verified_at = CURRENT_TIMESTAMP,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $2 AND verification_status = 'submitted'
        `;
        await DatabaseService.query(updateQuery, [adminId, userId]);
        console.log(`Successfully updated user ${userId} verification status to verified`);

        const embed = {
          title: "✅ การยืนยันตัวตนได้รับการอนุมัติ!",
          description: `สวัสดี **${user.discord_display_name || user.discord_username}**!\n\nการยืนยันตัวตนของคุณได้รับการอนุมัติเรียบร้อยแล้ว`,
          color: 0x00ff00,
          fields: [
            ...(studentInfo ? [{
              name: "📋 ข้อมูลที่อนุมัติ",
              value: `**ชื่อ-นามสกุล:** ${studentInfo.first_name} ${studentInfo.last_name}\n**โรงเรียน:** ${studentInfo.school_name}\n**ทีม:** ${studentInfo.team_name}`,
              inline: false
            }] : []),
            {
              name: "🎉 สถานะ",
              value: "อนุมัติแล้ว",
              inline: true
            },
            {
              name: "📅 วันที่อนุมัติ",
              value: this.formatThaiDate(this.getThaiTime()),
              inline: true
            }
          ],
          footer: {
            text: "Bangmod Hackathon 2025"
          },
          timestamp: new Date().toISOString()
        };

        await DiscordBotService.sendDirectMessage(user.discord_id, { embeds: [embed] });
        console.log(`Approval DM sent successfully to user ${user.discord_id}`);

      } catch (discordError) {
        console.error('Error with Discord operations:', discordError);
        
        res.status(500).json({
          success: false,
          message: 'เกิดปัญหากับ Discord Bot กรุณาลองใหม่อีกครั้ง'
        });
        return;
      }

      res.json({
        success: true,
        message: 'อนุมัติการยืนยันตัวตนเรียบร้อยแล้ว'
      });

    } catch (error) {
      console.error('Error approving verification:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการอนุมัติ'
      });
    }
  };

  public rejectVerification = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const adminId = req.user?.id;

      if (!adminId) {
        res.status(401).json({
          success: false,
          message: 'ไม่พบข้อมูล admin'
        });
        return;
      }

      const updateQuery = `
        UPDATE users 
        SET verification_status = 'rejected', 
            approved_by = $1, 
            verified_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2 AND verification_status = 'submitted'
        RETURNING discord_id, discord_username, discord_display_name, student_profile_id
      `;

      const updateResult = await DatabaseService.query(updateQuery, [adminId, userId]);

      if (updateResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบผู้ใช้หรือสถานะไม่ถูกต้อง'
        });
        return;
      }

      const user = updateResult.rows[0];

      let studentInfo = null;
      if (user.student_profile_id) {
        const studentQuery = `
          SELECT st.first_name, st.last_name, s.name as school_name, t.name as team_name, t.team_number
          FROM students st
          LEFT JOIN schools s ON st.school_id = s.id
          LEFT JOIN teams t ON st.team_id = t.id
          WHERE st.id = $1
        `;
        const studentResult = await DatabaseService.query(studentQuery, [user.student_profile_id]);
        if (studentResult.rows.length > 0) {
          studentInfo = studentResult.rows[0];
        }
      }

      try {
        const embed = {
          title: "❌ การยืนยันตัวตนถูกปฏิเสธ",
          description: `สวัสดี **${user.discord_display_name || user.discord_username}**!\n\nขออภัย การยืนยันตัวตนของคุณถูกปฏิเสธ\n\nกรุณาทำการ \`/verify\` ใหม่ใน Discord เพื่อยืนยันตัวตนอีกครั้ง`,
          color: 0xff0000,
          fields: [
            ...(studentInfo ? [{
              name: "📋 ข้อมูลที่ถูกปฏิเสธ",
              value: `**ชื่อ-นามสกุล:** ${studentInfo.first_name} ${studentInfo.last_name}\n**โรงเรียน:** ${studentInfo.school_name}\n**ทีม:** ${studentInfo.team_name}`,
              inline: false
            }] : []),
            {
              name: "📋 สถานะ",
              value: "ปฏิเสธ",
              inline: true
            },
            {
              name: "📅 วันที่ปฏิเสธ",
              value: this.formatThaiDate(this.getThaiTime()),
              inline: true
            }
          ],
          footer: {
            text: "Bangmod Hackathon 2025"
          },
          timestamp: new Date().toISOString()
        };

        await DiscordBotService.sendDirectMessage(user.discord_id, { embeds: [embed] });
        console.log(`Rejection DM sent successfully to user ${user.discord_id}`);
      } catch (dmError) {
        console.error('Error sending rejection DM:', dmError);
      }

      res.json({
        success: true,
        message: 'ปฏิเสธการยืนยันตัวตนเรียบร้อยแล้ว'
      });

    } catch (error) {
      console.error('Error rejecting verification:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการปฏิเสธ'
      });
    }
  };
}

export default new VerificationController();
