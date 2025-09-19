import { Request, Response } from 'express';
import DiscordBotService from '../services/DiscordBotService';
import { DatabaseService } from '../services/DatabaseService';

export class DiscordController {

  // @route GET /api/discord/status
  public getBotStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const isReady = DiscordBotService.isBotReady();
      const client = DiscordBotService.getClient();

      res.json({
        success: true,
        data: {
          isReady,
          botUser: isReady ? {
            id: client.user?.id,
            username: client.user?.username,
            discriminator: client.user?.discriminator,
            avatar: client.user?.avatarURL()
          } : null,
          guilds: isReady ? client.guilds.cache.size : 0,
          uptime: isReady ? client.uptime : 0
        },
        message: 'ดึงข้อมูลสถานะ Discord Bot สำเร็จ'
      });
    } catch (error) {
      console.error('Get Discord Bot status error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถานะ Discord Bot',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/discord/stats
  public getBotStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = DiscordBotService.getBotStats();
      
      res.json({
        success: true,
        data: stats,
        message: 'Bot statistics retrieved successfully'
      });
    } catch (error) {
      console.error('Get Discord Bot stats error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงสถิติ Bot',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route POST /api/discord/send-message
  public sendMessage = async (req: Request, res: Response): Promise<void> => {
    try {
      const { channelId, message, embed } = req.body;

      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const client = DiscordBotService.getClient();
      const channel = client.channels.cache.get(channelId);

      if (!channel || !channel.isTextBased()) {
        res.status(400).json({
          success: false,
          message: 'ไม่พบช่องข้อความที่ระบุ'
        });
        return;
      }

      const messageOptions: any = {};
      if (message) messageOptions.content = message;
      if (embed) messageOptions.embeds = [embed];

      const sentMessage = await (channel as any).send(messageOptions);

      res.json({
        success: true,
        data: {
          messageId: sentMessage.id,
          channelId: sentMessage.channelId,
          timestamp: sentMessage.createdTimestamp
        },
        message: 'ส่งข้อความสำเร็จ'
      });
    } catch (error) {
      console.error('Send Discord message error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการส่งข้อความ',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/discord/guilds
  public getGuilds = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const client = DiscordBotService.getClient();
      const guilds = client.guilds.cache.map(guild => ({
        id: guild.id,
        name: guild.name,
        memberCount: guild.memberCount,
        icon: guild.iconURL(),
        joinedAt: guild.joinedAt
      }));

      res.json({
        success: true,
        data: guilds,
        message: 'ดึงข้อมูล Discord Servers สำเร็จ'
      });
    } catch (error) {
      console.error('Get Discord guilds error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูล Discord Servers',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/discord/guilds/:guildId/channels
  public getGuildChannels = async (req: Request, res: Response): Promise<void> => {
    try {
      const { guildId } = req.params;

      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const client = DiscordBotService.getClient();
      const guild = client.guilds.cache.get(guildId);

      if (!guild) {
        res.status(404).json({
          success: false,
          message: 'ไม่พบ Discord Server ที่ระบุ'
        });
        return;
      }

      const channels = guild.channels.cache
        .filter(channel => channel.isTextBased())
        .map(channel => ({
          id: channel.id,
          name: channel.name,
          type: channel.type,
          parentId: channel.parentId
        }));

      res.json({
        success: true,
        data: channels,
        message: 'ดึงข้อมูลช่องข้อความสำเร็จ'
      });
    } catch (error) {
      console.error('Get Discord guild channels error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลช่องข้อความ',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route GET /api/discord/team-channels/status
  public getTeamChannelsStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const teamsResult = await DatabaseService.query(`
        SELECT 
          t.id,
          t.name,
          t.team_number,
          s.name as school_name,
          COUNT(st.id) as member_count
        FROM teams t
        LEFT JOIN schools s ON t.school_id = s.id
        LEFT JOIN students st ON t.id = st.team_id
        GROUP BY t.id, t.name, t.team_number, s.name
        ORDER BY CAST(t.team_number AS INTEGER) ASC
      `);

      const teams = teamsResult.rows;
      const teamChannelsStatus = [];

      for (const team of teams) {
        try {
          const client = DiscordBotService.getClient();
          const guild = DiscordBotService.getCompetitionGuild();
          
          if (!guild) {
            teamChannelsStatus.push({
              teamId: team.id,
              teamName: team.name,
              teamNumber: team.team_number,
              schoolName: team.school_name,
              memberCount: parseInt(team.member_count),
              hasChannels: false,
              channelInfo: null,
              isComplete: false,
              error: 'ไม่พบ Discord Server'
            });
            continue;
          }

          const oldCategoryName = `ทีม ${team.team_number} - ${team.name}`;
          const oldStaffChannelName = `ติดต่อ-staff-${team.team_number}`;
          const oldChatChannelName = `ห้องแชท-${team.team_number}`;
          const oldVoiceChannelName = `พูด-${team.team_number}`;
          
          const newStaffChannelName = `${team.team_number} - ${team.name} ติดต่อ-staff`;
          const newChatChannelName = `${team.team_number} - ${team.name}`;
          const newVoiceChannelName = `${team.team_number} - ${team.name}`;
          const oldCategory = guild.channels.cache.find(ch => 
            ch.type === 4 && ch.name === oldCategoryName
          );
          const oldStaffChannel = guild.channels.cache.find(ch => 
            ch.type === 0 && ch.name === oldStaffChannelName
          );
          const oldChatChannel = guild.channels.cache.find(ch => 
            ch.type === 0 && ch.name === oldChatChannelName
          );
          const oldVoiceChannel = guild.channels.cache.find(ch => 
            ch.type === 2 && ch.name === oldVoiceChannelName
          );
          const newStaffChannel = guild.channels.cache.find(ch => 
            ch.type === 0 && ch.name.includes(`${team.team_number} -`) && ch.name.includes('ติดต่อ-staff')
          );
          const newChatChannel = guild.channels.cache.find(ch => 
            ch.type === 0 && ch.name.startsWith(`${team.team_number} -`) && !ch.name.includes('ติดต่อ-staff')
          );
          const newVoiceChannel = guild.channels.cache.find(ch => 
            ch.type === 2 && ch.name.startsWith(`${team.team_number} -`)
          );


          const isOldSystem = !!(oldCategory || oldStaffChannel || oldChatChannel || oldVoiceChannel);
          const isNewSystem = !!(newStaffChannel || newChatChannel || newVoiceChannel);
          const category = isOldSystem ? oldCategory : null;
          const staffChannel = isOldSystem ? oldStaffChannel : newStaffChannel;
          const chatChannel = isOldSystem ? oldChatChannel : newChatChannel;
          const voiceChannel = isOldSystem ? oldVoiceChannel : newVoiceChannel;

          const hasChannels = !!(category || staffChannel || chatChannel || voiceChannel);
          let channelInfo = null;

          if (hasChannels) {
            channelInfo = {
              categoryId: category?.id || '',
              categoryExists: !!category,
              categoryName: category?.name || 'ไม่พบ',
              staffChannelId: staffChannel?.id || '',
              staffChannelExists: !!staffChannel,
              staffChannelName: staffChannel?.name || 'ไม่พบ',
              chatChannelId: chatChannel?.id || '',
              chatChannelExists: !!chatChannel,
              chatChannelName: chatChannel?.name || 'ไม่พบ',
              voiceChannelId: voiceChannel?.id || '',
              voiceChannelExists: !!voiceChannel,
              voiceChannelName: voiceChannel?.name || 'ไม่พบ',
              systemType: isOldSystem ? 'old' : isNewSystem ? 'new' : 'unknown',
            };
          }

          teamChannelsStatus.push({
            teamId: team.id,
            teamName: team.name,
            teamNumber: team.team_number,
            schoolName: team.school_name,
            memberCount: parseInt(team.member_count),
            hasChannels,
            channelInfo,
            isComplete: hasChannels && channelInfo && 
              channelInfo.categoryExists && 
              channelInfo.staffChannelExists && 
              channelInfo.chatChannelExists && 
              channelInfo.voiceChannelExists
          });
        } catch (error) {
          console.error(`Error checking channels for team ${team.team_number}:`, error);
          teamChannelsStatus.push({
            teamId: team.id,
            teamName: team.name,
            teamNumber: team.team_number,
            schoolName: team.school_name,
            memberCount: parseInt(team.member_count),
            hasChannels: false,
            channelInfo: null,
            isComplete: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      const summary = {
        totalTeams: teams.length,
        teamsWithChannels: teamChannelsStatus.filter(t => t.hasChannels).length,
        completeTeams: teamChannelsStatus.filter(t => t.isComplete).length,
        incompleteTeams: teamChannelsStatus.filter(t => t.hasChannels && !t.isComplete).length,
        teamsWithoutChannels: teamChannelsStatus.filter(t => !t.hasChannels).length
      };

      res.json({
        success: true,
        data: {
          summary,
          teams: teamChannelsStatus
        },
        message: 'ดึงข้อมูลสถานะห้องทีมสำเร็จ'
      });
    } catch (error) {
      console.error('Get team channels status error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถานะห้องทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route DELETE /api/discord/team-channels/reset
  public resetAllTeamChannels = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const teamsResult = await DatabaseService.query(`
        SELECT id, name, team_number
        FROM teams
        ORDER BY CAST(team_number AS INTEGER) ASC
      `);

      const teams = teamsResult.rows;
      const results = {
        totalTeams: teams.length,
        deletedChannels: 0,
        errors: [] as string[]
      };

      const client = DiscordBotService.getClient();
      const guild = DiscordBotService.getCompetitionGuild();

      if (!guild) {
        res.status(503).json({
          success: false,
          message: 'ไม่พบ Discord Server'
        });
        return;
      }

      const allCategories = guild.channels.cache.filter(ch => ch.type === 4);
      
      for (const category of Array.from(allCategories.values())) {
        try {
          const categoryName = category.name;
          
          const isOldPattern = categoryName.startsWith('ทีม ') && categoryName.includes(' - ');
          const isNewPattern = categoryName.includes('การแข่งขัน') || categoryName.includes('ชื่อการแข่งขัน') || categoryName.includes('การแข่งกันที่') || categoryName.includes('Bangmod') || categoryName.includes('Hackathon');
          
          if (isOldPattern || isNewPattern) {
            const channelsInCategory = guild.channels.cache.filter(ch => ch.parentId === category.id);
            for (const channel of Array.from(channelsInCategory.values())) {
              await channel.delete();
              results.deletedChannels++;
              console.log(`Deleted channel: ${channel.name}`);
            }
            await category.delete();
            results.deletedChannels++;
            console.log(`Deleted category: ${categoryName}`);
          }

        } catch (error) {
          const errorMsg = `Error deleting category ${category.name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          console.error(errorMsg);
          results.errors.push(errorMsg);
        }
      }

      res.json({
        success: true,
        data: results,
        message: `รีเซ็ตห้องทีมเสร็จสิ้น: ลบ ${results.deletedChannels} ห้อง`
      });
    } catch (error) {
      console.error('Reset all team channels error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการรีเซ็ตห้องทีม',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route POST /api/discord/team-channels/recreate
  public recreateAllTeamChannels = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const teamsResult = await DatabaseService.query(`
        SELECT 
          t.id,
          t.name,
          t.team_number,
          s.name as school_name
        FROM teams t
        LEFT JOIN schools s ON t.school_id = s.id
        ORDER BY CAST(t.team_number AS INTEGER) ASC
      `);

      const teams = teamsResult.rows;
      const results = {
        totalTeams: teams.length,
        createdChannels: 0,
        skippedChannels: 0,
        errors: [] as string[]
      };

      const client = DiscordBotService.getClient();
      const guild = DiscordBotService.getCompetitionGuild();

      if (!guild) {
        res.status(503).json({
          success: false,
          message: 'ไม่พบ Discord Server'
        });
        return;
      }

      for (const team of teams) {
        try {
          const categoryName = `ทีม ${team.team_number} - ${team.name}`;
          const existingCategory = guild.channels.cache.find(ch => 
            ch.type === 4 && ch.name === categoryName
          );

          if (existingCategory) {
            results.skippedChannels++;
            console.log(`Channels already exist for team ${team.team_number} - ${team.name}`);
            continue;
          }

          const category = await guild.channels.create({
            name: categoryName,
            type: 4,
            permissionOverwrites: [
              {
                id: guild.roles.everyone.id,
                deny: ['ViewChannel'],
              },
              {
                id: client.user!.id,
                allow: ['ViewChannel', 'ManageChannels'],
              },
            ],
          });

          const staffChannel = await guild.channels.create({
            name: `${team.team_number} - ${team.name} ติดต่อ-staff`,
            type: 0,
            parent: category.id,
            topic: `ช่องสำหรับทีม ${team.name} (${team.team_number}) ติดต่อ Staff`,
            permissionOverwrites: [
              {
                id: guild.roles.everyone.id,
                deny: ['ViewChannel'],
              },
              {
                id: client.user!.id,
                allow: ['ViewChannel', 'SendMessages'],
              },
            ],
          });

          const chatChannel = await guild.channels.create({
            name: `${team.team_number} - ${team.name}`,
            type: 0,
            parent: category.id,
            topic: `ช่องแชทสำหรับทีม ${team.name} (${team.team_number})`,
            permissionOverwrites: [
              {
                id: guild.roles.everyone.id,
                deny: ['ViewChannel'],
              },
              {
                id: client.user!.id,
                allow: ['ViewChannel', 'SendMessages'],
              },
            ],
          });

          const voiceChannel = await guild.channels.create({
            name: `${team.team_number} - ${team.name}`,
            type: 2,
            parent: category.id,
            permissionOverwrites: [
              {
                id: guild.roles.everyone.id,
                deny: ['ViewChannel'],
              },
              {
                id: client.user!.id,
                allow: ['ViewChannel', 'Connect', 'Speak'],
              },
            ],
          });

          const memberDiscordIds = await this.getTeamMemberDiscordIds(team.id);
          if (memberDiscordIds.length > 0) {
            for (const discordId of memberDiscordIds) {
              try {
                await category.permissionOverwrites.create(discordId, {
                  ViewChannel: true,
                });
              } catch (permError) {
                console.warn(`Failed to add permissions for user ${discordId}:`, permError);
              }
            }
            console.log(`Added ${memberDiscordIds.length} members to team ${team.team_number} channels`);
          }

          results.createdChannels++;
          console.log(`Created channels for team ${team.team_number} - ${team.name}`);

        } catch (error) {
          const errorMsg = `Error creating channels for team ${team.team_number} - ${team.name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          console.error(errorMsg);
          results.errors.push(errorMsg);
        }
      }

      res.json({
        success: true,
        data: results,
        message: `สร้างห้องทีมเสร็จสิ้น: สร้างใหม่ ${results.createdChannels}/${results.totalTeams} ทีม, ข้าม ${results.skippedChannels} ทีม`
      });
    } catch (error) {
      console.error('Recreate all team channels error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการสร้างห้องทีมใหม่',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  // @route POST /api/discord/team-channels/create
  public createTeamChannels = async (req: Request, res: Response): Promise<void> => {
    try {
      if (!DiscordBotService.isBotReady()) {
        res.status(503).json({
          success: false,
          message: 'Discord Bot ยังไม่พร้อมใช้งาน'
        });
        return;
      }

      const { teamCount, competitionName = 'การแข่งขันที่', useOldSystem = false } = req.body;

      if (!teamCount || teamCount <= 0) {
        res.status(400).json({
          success: false,
          message: 'กรุณาระบุจำนวนทีมที่ต้องการสร้าง'
        });
        return;
      }

      const teamsResult = await DatabaseService.query(`
        SELECT 
          t.id,
          t.name,
          t.team_number,
          s.name as school_name
        FROM teams t
        LEFT JOIN schools s ON t.school_id = s.id
        ORDER BY CAST(t.team_number AS INTEGER) ASC
      `);

      const allTeams = teamsResult.rows;
      const results = {
        totalTeams: allTeams.length,
        createdChannels: 0,
        skippedChannels: 0,
        errors: [] as string[]
      };

      const client = DiscordBotService.getClient();
      const guild = DiscordBotService.getCompetitionGuild();

      if (!guild) {
        res.status(503).json({
          success: false,
          message: 'ไม่พบ Discord Server'
        });
        return;
      }

      if (useOldSystem) {
        for (const team of allTeams) {
          try {
            const categoryName = `ทีม ${team.team_number} - ${team.name}`;
            const existingCategory = guild.channels.cache.find(ch => 
              ch.type === 4 && ch.name === categoryName
            );

            if (existingCategory) {
              results.skippedChannels++;
              console.log(`Channels already exist for team ${team.team_number} - ${team.name}`);
              continue;
            }

            const category = await guild.channels.create({
              name: categoryName,
              type: 4,
              permissionOverwrites: [
                {
                  id: guild.roles.everyone.id,
                  deny: ['ViewChannel'],
                },
                {
                  id: client.user!.id,
                  allow: ['ViewChannel', 'ManageChannels'],
                },
              ],
            });

            const staffChannel = await guild.channels.create({
              name: `${team.team_number} - ${team.name} ติดต่อ-staff`,
              type: 0,
              parent: category.id,
              topic: `ช่องสำหรับทีม ${team.name} (${team.team_number}) ติดต่อ Staff`,
              permissionOverwrites: [
                {
                  id: guild.roles.everyone.id,
                  deny: ['ViewChannel'],
                },
                {
                  id: client.user!.id,
                  allow: ['ViewChannel', 'SendMessages'],
                },
              ],
            });

            const chatChannel = await guild.channels.create({
              name: `${team.team_number} - ${team.name}`,
              type: 0,
              parent: category.id,
              topic: `ช่องแชทสำหรับทีม ${team.name} (${team.team_number})`,
              permissionOverwrites: [
                {
                  id: guild.roles.everyone.id,
                  deny: ['ViewChannel'],
                },
                {
                  id: client.user!.id,
                  allow: ['ViewChannel', 'SendMessages'],
                },
              ],
            });

            const voiceChannel = await guild.channels.create({
              name: `${team.team_number} - ${team.name}`,
              type: 2,
              parent: category.id,
              permissionOverwrites: [
                {
                  id: guild.roles.everyone.id,
                  deny: ['ViewChannel'],
                },
                {
                  id: client.user!.id,
                  allow: ['ViewChannel', 'Connect', 'Speak'],
                },
              ],
            });

            const memberDiscordIds = await this.getTeamMemberDiscordIds(team.id);
            if (memberDiscordIds.length > 0) {
              for (const discordId of memberDiscordIds) {
                try {
                  const member = await guild.members.fetch(discordId);
                  if (member) {
                    await category.permissionOverwrites.create(member, {
                      ViewChannel: true,
                    });
                  }
                } catch (permError) {
                  console.warn(`Failed to add permissions for user ${discordId}: User not found in server or invalid ID`);
                }
              }
              console.log(`Added ${memberDiscordIds.length} members to team ${team.team_number} channels`);
            }

            results.createdChannels++;
            console.log(`Created channels for team ${team.team_number} - ${team.name}`);

          } catch (error) {
            const errorMsg = `Error creating channels for team ${team.team_number} - ${team.name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
            console.error(errorMsg);
            results.errors.push(errorMsg);
          }
        }
      } else {
        const totalTeams = allTeams.length;
        const teamsPerCategory = teamCount;
        const numberOfCategories = Math.ceil(totalTeams / teamsPerCategory);

        console.log(`Total teams: ${totalTeams}, Teams per category: ${teamsPerCategory}, Number of categories: ${numberOfCategories}`);
        for (let categoryIndex = 0; categoryIndex < numberOfCategories; categoryIndex++) {
          const categoryName = `${competitionName} ${categoryIndex + 1}`;
          const startIndex = categoryIndex * teamsPerCategory;
          const endIndex = Math.min(startIndex + teamsPerCategory, totalTeams);
          const teamsInThisCategory = allTeams.slice(startIndex, endIndex);

          console.log(`Creating category ${categoryIndex + 1}: ${categoryName} with teams ${startIndex + 1}-${endIndex}`);

          let competitionCategory = guild.channels.cache.find(ch => 
            ch.type === 4 && ch.name === categoryName
          ) as any;

          if (!competitionCategory) {
            try {
              competitionCategory = await guild.channels.create({
                name: categoryName,
                type: 4,
                permissionOverwrites: [
                  {
                    id: guild.roles.everyone.id,
                    deny: ['ViewChannel'],
                  },
                  {
                    id: client.user!.id,
                    allow: ['ViewChannel', 'ManageChannels'],
                  },
                ],
              });
              console.log(`Created competition category: ${categoryName}`);
            } catch (error) {
              console.error('Error creating competition category:', error);
              results.errors.push(`เกิดข้อผิดพลาดในการสร้างหมวดหมู่การแข่งขัน: ${error instanceof Error ? error.message : 'Unknown error'}`);
              continue;
            }
          } else {
            console.log(`Using existing competition category: ${categoryName}`);
          }

          for (const team of teamsInThisCategory) {
            try {
              const voiceChannelName = `${team.team_number} - ${team.name}`;
              const existingVoiceChannel = guild.channels.cache.find(ch => 
                ch.type === 2 && ch.name === voiceChannelName && ch.parentId === competitionCategory?.id
              );

              if (existingVoiceChannel) {
                results.skippedChannels++;
                console.log(`Voice channel already exists for team ${team.team_number} - ${team.name}`);
                continue;
              }

              const voiceChannel = await guild.channels.create({
                name: voiceChannelName,
                type: 2,
                parent: competitionCategory?.id,
                permissionOverwrites: [
                  {
                    id: guild.roles.everyone.id,
                    deny: ['ViewChannel'],
                  },
                  {
                    id: client.user!.id,
                    allow: ['ViewChannel', 'Connect', 'Speak'],
                  },
                ],
              });

              const memberDiscordIds = await this.getTeamMemberDiscordIds(team.id);
              if (memberDiscordIds.length > 0) {
                for (const discordId of memberDiscordIds) {
                  try {
                    const member = await guild.members.fetch(discordId);
                    if (member) {
                      await voiceChannel.permissionOverwrites.create(member, {
                        ViewChannel: true,
                        Connect: true,
                        Speak: true,
                      });
                    }
                  } catch (permError) {
                    console.warn(`Failed to add permissions for user ${discordId}: User not found in server or invalid ID`);
                  }
                }
                console.log(`Added ${memberDiscordIds.length} members to team ${team.team_number} voice channel`);
              }

              results.createdChannels++;
              console.log(`Created voice channel for team ${team.team_number} - ${team.name}`);

            } catch (error) {
              const errorMsg = `Error creating voice channel for team ${team.team_number} - ${team.name}: ${error instanceof Error ? error.message : 'Unknown error'}`;
              console.error(errorMsg);
              results.errors.push(errorMsg);
            }
          }
        }
      }

      res.json({
        success: true,
        data: results,
        message: `สร้างห้องทีมเสร็จสิ้น: สร้างใหม่ ${results.createdChannels}/${results.totalTeams} ทีม, ข้าม ${results.skippedChannels} ทีม`
      });
    } catch (error) {
      console.error('Recreate all team channels error:', error);
      res.status(500).json({
        success: false,
        message: 'เกิดข้อผิดพลาดในการสร้างห้องทีมใหม่',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  private getTeamMemberDiscordIds = async (teamId: number): Promise<string[]> => {
    try {
      const studentsResult = await DatabaseService.query(
        'SELECT s.first_name, s.last_name, u.discord_id FROM students s LEFT JOIN users u ON s.user_id = u.id WHERE s.team_id = $1',
        [teamId]
      );

      const discordIds = studentsResult.rows
        .filter((student: any) => student.discord_id)
        .map((student: any) => student.discord_id);

      return discordIds;
    } catch (error) {
      console.error('Error getting team member Discord IDs:', error);
      return [];
    }
  };
}

export default new DiscordController();
