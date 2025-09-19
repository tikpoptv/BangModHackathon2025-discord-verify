import { Client, GatewayIntentBits, Events, Interaction, SlashCommandBuilder, REST, Routes, MessageFlags } from 'discord.js';
import { config } from '../config/env';
import { DiscordChannelService } from './DiscordChannelService';

export class DiscordBotService {
  private static instance: DiscordBotService;
  private client: Client;
  private isReady: boolean = false;
  private channelService: DiscordChannelService;
  
  private userCooldowns: Map<string, number> = new Map();
  private userCommandCounts: Map<string, { count: number; resetTime: number }> = new Map();
  private readonly VERIFY_COOLDOWN_MS = 30000;
  private readonly COMMAND_RATE_LIMIT = 10;
  private readonly COMMAND_RATE_WINDOW_MS = 60000;
  private readonly MAX_RETRY_ATTEMPTS = 3;
  private readonly RETRY_DELAY_MS = 1000;
  
  private adminOperationQueue: Promise<void> = Promise.resolve();
  private readonly ADMIN_OPERATION_DELAY_MS = 500;
  
  private commandStats: Map<string, { count: number; lastUsed: number }> = new Map();
  private dailyStats: { date: string; totalCommands: number; uniqueUsers: number } = { date: '', totalCommands: 0, uniqueUsers: 0 };

  private getThaiTime(): Date {
    return new Date();
  }
  private async checkUserRateLimit(userId: string): Promise<boolean> {
    const now = Date.now();
    const userData = this.userCommandCounts.get(userId);

    if (!userData || now > userData.resetTime) {
      this.userCommandCounts.set(userId, {
        count: 1,
        resetTime: now + this.COMMAND_RATE_WINDOW_MS
      });
      return true;
    }

    if (userData.count >= this.COMMAND_RATE_LIMIT) {
      return false;
    }

    userData.count++;
    return true;
  }
  private async retryDiscordOperation<T>(
    operation: () => Promise<T>,
    operationName: string,
    maxAttempts: number = this.MAX_RETRY_ATTEMPTS
  ): Promise<T> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;
        
        if (error.code === 429) {
          const retryAfter = error.retry_after || this.RETRY_DELAY_MS * attempt;
          console.warn(`Discord API rate limit hit for ${operationName}, retrying after ${retryAfter}ms (attempt ${attempt}/${maxAttempts})`);
          
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, retryAfter));
            continue;
          }
        }
        
        console.error(`Discord operation ${operationName} failed (attempt ${attempt}/${maxAttempts}):`, error.message);
        
        if (attempt < maxAttempts) {
          const delay = this.RETRY_DELAY_MS * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError || new Error(`Discord operation ${operationName} failed after ${maxAttempts} attempts`);
  }
  private async queueAdminOperation<T>(operation: () => Promise<T>, operationName: string): Promise<T> {
    return new Promise((resolve, reject) => {
      this.adminOperationQueue = this.adminOperationQueue.then(async () => {
        try {
          console.log(`[ADMIN_QUEUE] Starting ${operationName}`);
          const result = await this.retryDiscordOperation(operation, operationName);
          console.log(`[ADMIN_QUEUE] Completed ${operationName}`);
          resolve(result);
        } catch (error) {
          console.error(`[ADMIN_QUEUE] Failed ${operationName}:`, error);
          reject(error);
        }
        
        await new Promise(resolve => setTimeout(resolve, this.ADMIN_OPERATION_DELAY_MS));
      });
    });
  }
  private logCommandUsage(commandName: string, userId: string, guildId?: string): void {
    const now = Date.now();
    const today = new Date().toISOString().split('T')[0];
    
    if (this.dailyStats.date !== today) {
      this.dailyStats = { date: today, totalCommands: 0, uniqueUsers: 0 };
    }
    this.dailyStats.totalCommands++;
    
    const commandKey = `${commandName}_${guildId || 'dm'}`;
    const existing = this.commandStats.get(commandKey) || { count: 0, lastUsed: 0 };
    this.commandStats.set(commandKey, {
      count: existing.count + 1,
      lastUsed: now
    });
    
    console.log(`[DISCORD_COMMAND] ${commandName} used by ${userId} in ${guildId || 'DM'} (Total today: ${this.dailyStats.totalCommands})`);
    
    if (this.dailyStats.totalCommands > 500) {
      console.warn(`[DISCORD_WARNING] High command usage detected: ${this.dailyStats.totalCommands} commands today`);
    }
  }
  public getBotStats(): any {
    const today = new Date().toISOString().split('T')[0];
    const isToday = this.dailyStats.date === today;
    
    return {
      daily: {
        date: this.dailyStats.date || today,
        totalCommands: this.dailyStats.totalCommands,
        isToday: isToday || this.dailyStats.date === '',
        hasStats: this.dailyStats.date !== ''
      },
      commands: Object.fromEntries(this.commandStats),
      rateLimits: {
        activeCooldowns: this.userCooldowns.size,
        activeRateLimits: this.userCommandCounts.size
      },
      bot: {
        isReady: this.isReady,
        connectedGuilds: this.client.guilds.cache.size
      }
    };
  }

  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
      ]
    });

    this.channelService = new DiscordChannelService(this.client);
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.once(Events.ClientReady, (readyClient) => {
      console.log(`Discord Bot is ready! Logged in as ${readyClient.user.tag}`);
      console.log(`Connected to ${readyClient.guilds.cache.size} servers:`);
      readyClient.guilds.cache.forEach(guild => {
        console.log(`  - ${guild.name} (${guild.id})`);
      });
      this.isReady = true;
    });

    this.client.on(Events.MessageCreate, async (message) => {
      if (message.author.bot) return;
      
      if (config.discord.competitionServer.verifyAllowedChannelId && 
          message.channelId === config.discord.competitionServer.verifyAllowedChannelId) {
        
        try {
          await message.delete();
          
          const warningMessage = await message.channel.send({
            content: `🚫 <@${message.author.id}> ห้องนี้ไม่อนุญาตให้พิมพ์ข้อความ\n\nกรุณาใช้คำสั่ง **/verify** (เรียกใช้คำสั่ง Bot) เท่านั้น\n\n💡 **วิธีใช้ที่ถูกต้อง:**\nพิมพ์ \`/verify\` แล้วกด Enter เพื่อเรียกใช้คำสั่ง Bot\n❌ **ห้ามพิมพ์:** \`/verify\` แบบข้อความธรรมดา`
          });
          
          setTimeout(async () => {
            try {
              await warningMessage.delete();
            } catch (error) {
              console.error('Error deleting warning message:', error);
            }
          }, 10000);
          
        } catch (error) {
          console.error('Error handling restricted message:', error);
        }
      }
    });
    this.client.on(Events.InteractionCreate, async (interaction: Interaction) => {
      if (!interaction.isChatInputCommand()) return;

      try {
        if (!(await this.checkUserRateLimit(interaction.user.id))) {
          await interaction.reply({
            content: '⏰ **คำขอมากเกินไป**\nกรุณารอสักครู่ก่อนใช้คำสั่งอีกครั้ง',
            flags: MessageFlags.Ephemeral
          });
          return;
        }

        this.logCommandUsage(interaction.commandName, interaction.user.id, interaction.guild?.id);

        switch (interaction.commandName) {
          case 'verify':
            await this.handleVerifyCommand(interaction);
            break;
          case 'status':
            await this.handleStatusCommand(interaction);
            break;
        case 'help':
          await this.handleHelpCommand(interaction);
          break;
        case 'allhelp':
          await this.handleAllHelpCommand(interaction);
          break;
        case 'clearselectsection':
          await this.handleClearSelectSectionCommand(interaction);
          break;
          case 'givestaff':
            await this.handleGiveStaffCommand(interaction);
            break;
          case 'selectsection':
            await this.handleSelectSectionCommand(interaction);
            break;
          default:
            await interaction.reply({ content: 'คำสั่งไม่ถูกต้อง', ephemeral: true });
        }
      } catch (error) {
        console.error('Error handling interaction:', error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: 'เกิดข้อผิดพลาดในการประมวลผลคำสั่ง', ephemeral: true });
        }
      }
    });

    this.client.on('error', (error) => {
      console.error('Discord Bot Error:', error);
    });

    this.client.on('warn', (warning) => {
      console.warn('Discord Bot Warning:', warning);
    });
  }

  private async handleVerifyCommand(interaction: any): Promise<void> {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      if (config.discord.competitionServer.verifyAllowedChannelId) {
        if (interaction.channelId !== config.discord.competitionServer.verifyAllowedChannelId) {
          const competitionGuild = this.getCompetitionGuild();
          const allowedChannel = competitionGuild?.channels.cache.get(config.discord.competitionServer.verifyAllowedChannelId);
          
          if (allowedChannel) {
            const channelLink = `https://discord.com/channels/${config.discord.competitionServer.guildId}/${config.discord.competitionServer.verifyAllowedChannelId}`;
            await interaction.editReply({
              content: `❌ **ใช้คำสั่งในห้องผิด**\nกรุณาใช้คำสั่ง /verify ใน [${allowedChannel.name}](${channelLink}) เท่านั้น`
            });
          } else {
            await interaction.editReply({
              content: `❌ **ใช้คำสั่งในห้องผิด**\nกรุณาใช้คำสั่ง /verify ในห้องที่กำหนดเท่านั้น`
            });
          }
          return;
        }
      }
      const userId = interaction.user.id;
      const now = Date.now();
      const lastUsed = this.userCooldowns.get(userId) || 0;
      const timeLeft = this.VERIFY_COOLDOWN_MS - (now - lastUsed);

      if (timeLeft > 0) {
        await interaction.editReply({
          content: `⏰ **กรุณารอสักครู่**\nคุณสามารถใช้คำสั่ง /verify ได้อีกครั้งใน **${Math.ceil(timeLeft / 1000)}** วินาที`
        });
        return;
      }

      this.userCooldowns.set(userId, now);
      
      const { v4: uuidv4 } = require('uuid');
      const uuid1 = uuidv4();
      const uuid2 = uuidv4();
      const uuid3 = uuidv4();
      
      const discordId = interaction.user.id;
      const discordUsername = interaction.user.username;
      const discordDisplayName = interaction.user.displayName || interaction.user.username;
      const discordAvatar = interaction.user.avatarURL();

      const { DatabaseService } = await import('./DatabaseService');
      const existingUser = await DatabaseService.query(
        'SELECT id, verification_status, verification_token, verified_at FROM users WHERE discord_id = $1',
        [discordId]
      );

      let verificationToken = '';
      let shouldCreateNewToken = false;

      if (existingUser.rows.length > 0) {
        const currentStatus = existingUser.rows[0].verification_status;
        const existingToken = existingUser.rows[0].verification_token;

        if (currentStatus === 'pending') {
          verificationToken = existingToken;
          
          await DatabaseService.query(
            `UPDATE users SET 
             discord_username = $1, 
             discord_display_name = $2,
             updated_at = CURRENT_TIMESTAMP
             WHERE discord_id = $3`,
            [discordUsername, discordDisplayName, discordId]
          );
        } else if (currentStatus === 'rejected') {
          shouldCreateNewToken = true;
          verificationToken = `${uuid1}-${uuid2}-${uuid3}`.replace(/-/g, '');
          
          await DatabaseService.query(
            `UPDATE users SET 
             discord_username = $1, 
             discord_display_name = $2, 
             verification_token = $3,
             verification_status = 'pending',
             updated_at = CURRENT_TIMESTAMP
             WHERE discord_id = $4`,
            [discordUsername, discordDisplayName, verificationToken, discordId]
          );
        } else if (currentStatus === 'submitted' || currentStatus === 'under_review') {
          await interaction.editReply({
            content: `⚠️ **คุณได้ส่งข้อมูลยืนยันตัวตนไปแล้ว**\n\n**สถานะปัจจุบัน:** ${this.getStatusDisplayName(currentStatus)}\n\n**หากต้องการแก้ไขข้อมูล:**\nกรุณาติดต่อทีมงานผ่านช่องทางต่อไปนี้:\n• 📧 Email: ${config.contact.email}\n• 💬 Discord: ${config.contact.discord}\n• 📞 โทรศัพท์: ${config.contact.phone}\n\n**หมายเหตุ:** ข้อมูลของคุณกำลังอยู่ในขั้นตอนการตรวจสอบ กรุณารอการแจ้งผลจากทีมงาน`
          });
          return;
        } else if (currentStatus === 'verified') {
          const verifiedAt = existingUser.rows[0].verified_at;
          const verifiedDate = verifiedAt 
            ? new Date(verifiedAt).toLocaleDateString('th-TH', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Asia/Bangkok'
              })
            : 'ไม่ระบุ';
            
          await interaction.editReply({
            content: `✅ **คุณได้ยืนยันตัวตนสำเร็จแล้ว**\n\n**สถานะ:** ยืนยันตัวตนแล้ว\n**วันที่ยืนยัน:** ${verifiedDate}\n\nคุณสามารถเข้าถึงระบบได้ตามปกติแล้ว`
          });
          return;
        }
      } else {
        shouldCreateNewToken = true;
        verificationToken = `${uuid1}-${uuid2}-${uuid3}`.replace(/-/g, '');
        
        await DatabaseService.query(
          `INSERT INTO users (discord_id, discord_username, discord_display_name, verification_token, verification_status)
           VALUES ($1, $2, $3, $4, 'pending')`,
          [discordId, discordUsername, discordDisplayName, verificationToken]
        );
      }

      if (verificationToken) {
        const frontendUrl = `${config.frontend.baseUrl}${config.frontend.registerPath}?accesstoken=${verificationToken}`;
        const verifyEmbed = {
          title: shouldCreateNewToken ? '🚀 เริ่มต้นการยืนยันตัวตน' : '🔄 ข้อมูลการยืนยันตัวตน',
          description: shouldCreateNewToken 
            ? 'ข้อมูล Discord ของคุณถูกบันทึกเรียบร้อยแล้ว กรุณาดำเนินการต่อในขั้นตอนถัดไป'
            : 'ข้อมูล Discord ของคุณถูกอัพเดทแล้ว กรุณาดำเนินการต่อในขั้นตอนถัดไป',
          color: shouldCreateNewToken ? 0x0099FF : 0xFFA500,
          thumbnail: {
            url: discordAvatar || 'https://cdn.discordapp.com/embed/avatars/0.png'
          },
          fields: [
            {
              name: '👤 ข้อมูล Discord ที่บันทึก',
              value: `**Username:** ${discordUsername}\n**Display Name:** ${discordDisplayName}\n**ID:** ${discordId}`,
              inline: false
            },
            {
              name: '🔗 ลิงก์ยืนยันตัวตน',
              value: `[คลิกที่นี่เพื่อยืนยันตัวตน](${frontendUrl})`,
              inline: false
            },
            {
              name: '🎫 Verification Token',
              value: `\`${verificationToken}\``,
              inline: false
            }
          ],
          footer: {
            text: 'Bangmod Hackathon 2024 • กรุณาเก็บ Token ไว้สำหรับการยืนยันตัวตน'
          },
          timestamp: new Date().toISOString()
        };

        await this.retryDiscordOperation(
          () => interaction.editReply({ 
            embeds: [verifyEmbed],
            content: '**ขั้นตอนต่อไป:**\n1. คลิกลิงก์เพื่อเข้าสู่ระบบยืนยันตัวตน\n2. กรอกข้อมูลส่วนตัวเพิ่มเติม\n3. รอการตรวจสอบและอนุมัติจากทีมงาน'
          }),
          'verify command reply'
        );
      }
    } catch (error) {
      console.error('Error in verify command:', error);
      await interaction.editReply({
        content: '❌ เกิดข้อผิดพลาดในการตรวจสอบข้อมูล กรุณาลองใหม่อีกครั้ง'
      });
    }
  }

  private async handleStatusCommand(interaction: any): Promise<void> {
    await interaction.reply({
      content: `🤖 **Bot Status**\n✅ Bot กำลังทำงานปกติ\n📊 Server: ${interaction.guild?.name || 'Unknown'}\n⏰ เวลา: ${new Date().toLocaleString('th-TH')}`,
      ephemeral: true
    });
  }

  private async handleHelpCommand(interaction: any): Promise<void> {
    const isStaff = await this.isStaffMember(interaction.user.id);
    const isStaffServer = config.discord.staffServer.guildId && interaction.guild?.id === config.discord.staffServer.guildId;
    
    let helpEmbed;

    if (isStaffServer && isStaff) {
      // Staff server help
      helpEmbed = {
        title: '👑 Bangmod Hackathon Staff Bot',
        description: 'คำสั่งสำหรับ Staff:',
        color: 0xFF6B35,
        fields: [
          {
            name: '/givestaff',
            value: 'ให้ยศ Staff แก่ตัวเองใน Competition Server',
            inline: false
          },
          {
            name: '/help',
            value: 'แสดงคำสั่งทั้งหมด (เห็นแค่ตัวเอง)',
            inline: false
          },
          {
            name: '/allhelp',
            value: 'แสดงคำสั่งทั้งหมดให้ทุกคนเห็น',
            inline: false
          },
          {
            name: '/clearselectsection',
            value: 'ล้างการตั้งค่าหมวดหมู่ที่เลือกไว้ (Staff เท่านั้น)',
            inline: false
          }
        ],
        footer: {
          text: 'Bangmod Hackathon 2024 • Staff Commands'
        },
        timestamp: this.getThaiTime().toISOString()
      };
    } else {
      // Competition server help - get available sections
      const competitionGuild = this.getCompetitionGuild();
      let sectionsInfo = 'ไม่พบหมวดหมู่การแข่งขัน';
      
      if (competitionGuild) {
        const categories = competitionGuild.channels.cache.filter(ch => 
          ch.type === 4 && ch.name.startsWith('การแข่งขันที่') // ChannelType.GuildCategory = 4
        );
        
        if (categories.size > 0) {
          const sectionNumbers = Array.from(categories.values())
            .map(cat => {
              const match = cat.name.match(/การแข่งขันที่ (\d+)/);
              return match ? parseInt(match[1]) : 0;
            })
            .filter(num => num > 0)
            .sort((a, b) => a - b);
          
          if (sectionNumbers.length > 0) {
            const minSection = Math.min(...sectionNumbers);
            const maxSection = Math.max(...sectionNumbers);
            sectionsInfo = `หมวดหมู่ที่ ${minSection} - ${maxSection}`;
          }
        }
      }

      helpEmbed = {
        title: '🤖 Bangmod Hackathon Verification Bot',
        description: 'คำสั่งที่สามารถใช้งานได้:',
        color: 0x0099FF,
        fields: [
          {
            name: '/verify',
            value: 'เริ่มต้นการยืนยันตัวตนด้วยข้อมูล Discord',
            inline: false
          },
          {
            name: '/status',
            value: 'ตรวจสอบสถานะของ Bot',
            inline: false
          },
          {
            name: '/selectsection',
            value: `เลือกหมวดหมู่การแข่งขันและตั้งชื่อเพื่อดูแล (Staff เท่านั้น)\n📋 หมวดหมู่ที่มี: ${sectionsInfo}`,
            inline: false
          },
          {
            name: '/help',
            value: 'แสดงคำสั่งทั้งหมด (เห็นแค่ตัวเอง)',
            inline: false
          },
          {
            name: '/allhelp',
            value: 'แสดงคำสั่งทั้งหมดให้ทุกคนเห็น',
            inline: false
          },
          {
            name: '/clearselectsection',
            value: 'ล้างการตั้งค่าหมวดหมู่ที่เลือกไว้ (Staff เท่านั้น)',
            inline: false
          }
        ],
        footer: {
          text: 'Bangmod Hackathon 2024'
        },
        timestamp: this.getThaiTime().toISOString()
      };
    }

    await interaction.reply({ embeds: [helpEmbed], ephemeral: true });
  }

  private async handleAllHelpCommand(interaction: any): Promise<void> {
    const isStaff = await this.isStaffMember(interaction.user.id);
    const isStaffServer = config.discord.staffServer.guildId && interaction.guild?.id === config.discord.staffServer.guildId;
    
    let helpEmbed;

    if (isStaffServer && isStaff) {
      // Staff server help
      helpEmbed = {
        title: '👑 Bangmod Hackathon Staff Bot',
        description: 'คำสั่งสำหรับ Staff:',
        color: 0xFF6B35,
        fields: [
          {
            name: '/givestaff',
            value: 'ให้ยศ Staff แก่ตัวเองใน Competition Server',
            inline: false
          },
          {
            name: '/help',
            value: 'แสดงคำสั่งทั้งหมด (เห็นแค่ตัวเอง)',
            inline: false
          },
          {
            name: '/allhelp',
            value: 'แสดงคำสั่งทั้งหมดให้ทุกคนเห็น',
            inline: false
          },
          {
            name: '/clearselectsection',
            value: 'ล้างการตั้งค่าหมวดหมู่ที่เลือกไว้ (Staff เท่านั้น)',
            inline: false
          }
        ],
        footer: {
          text: 'Bangmod Hackathon 2024 • Staff Commands'
        },
        timestamp: this.getThaiTime().toISOString()
      };
    } else {
      // Competition server help - get available sections
      const competitionGuild = this.getCompetitionGuild();
      let sectionsInfo = 'ไม่พบหมวดหมู่การแข่งขัน';
      
      if (competitionGuild) {
        const categories = competitionGuild.channels.cache.filter(ch => 
          ch.type === 4 && ch.name.startsWith('การแข่งขันที่') // ChannelType.GuildCategory = 4
        );
        
        if (categories.size > 0) {
          const sectionNumbers = Array.from(categories.values())
            .map(cat => {
              const match = cat.name.match(/การแข่งขันที่ (\d+)/);
              return match ? parseInt(match[1]) : 0;
            })
            .filter(num => num > 0)
            .sort((a, b) => a - b);
          
          if (sectionNumbers.length > 0) {
            const minSection = Math.min(...sectionNumbers);
            const maxSection = Math.max(...sectionNumbers);
            sectionsInfo = `หมวดหมู่ที่ ${minSection} - ${maxSection}`;
          }
        }
      }

      helpEmbed = {
        title: '🤖 Bangmod Hackathon Verification Bot',
        description: 'คำสั่งที่สามารถใช้งานได้:',
        color: 0x0099FF,
        fields: [
          {
            name: '/verify',
            value: 'เริ่มต้นการยืนยันตัวตนด้วยข้อมูล Discord',
            inline: false
          },
          {
            name: '/status',
            value: 'ตรวจสอบสถานะของ Bot',
            inline: false
          },
          {
            name: '/selectsection',
            value: `เลือกหมวดหมู่การแข่งขันและตั้งชื่อเพื่อดูแล (Staff เท่านั้น)\n📋 หมวดหมู่ที่มี: ${sectionsInfo}`,
            inline: false
          },
          {
            name: '/help',
            value: 'แสดงคำสั่งทั้งหมด (เห็นแค่ตัวเอง)',
            inline: false
          },
          {
            name: '/allhelp',
            value: 'แสดงคำสั่งทั้งหมดให้ทุกคนเห็น',
            inline: false
          },
          {
            name: '/clearselectsection',
            value: 'ล้างการตั้งค่าหมวดหมู่ที่เลือกไว้ (Staff เท่านั้น)',
            inline: false
          }
        ],
        footer: {
          text: 'Bangmod Hackathon 2024'
        },
        timestamp: this.getThaiTime().toISOString()
      };
    }

    await interaction.reply({ embeds: [helpEmbed] });
  }

  private async handleClearSelectSectionCommand(interaction: any): Promise<void> {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const competitionGuild = this.getCompetitionGuild();
      if (!competitionGuild) {
        await interaction.editReply({
          content: '❌ **ไม่พบ Competition Server**\nกรุณาตรวจสอบการตั้งค่า'
        });
        return;
      }

      const staffMember = await competitionGuild.members.fetch(interaction.user.id).catch(() => null);
      if (!staffMember) {
        await interaction.editReply({
          content: `❌ **ไม่พบคุณใน Competition Server**\nกรุณาเข้าร่วม Competition Server ก่อน`
        });
        return;
      }

      if (!config.discord.competitionServer.staffRoleId || !staffMember.roles.cache.has(config.discord.competitionServer.staffRoleId)) {
        await interaction.editReply({
          content: '❌ **ไม่มีสิทธิ์ใช้งาน**\nคำสั่งนี้ใช้ได้เฉพาะ Staff ใน Competition Server เท่านั้น'
        });
        return;
      }

      try {
        await staffMember.setNickname(null);
        console.log(`Cleared nickname for ${interaction.user.username}`);
      } catch (error) {
        console.error(`Error clearing nickname:`, error);
      }
      let removedCount = 0;
      let errorCount = 0;

      for (const channel of Array.from(competitionGuild.channels.cache.values())) {
        try {
          if ('permissionOverwrites' in channel) {
            const overwrites = (channel as any).permissionOverwrites.cache;
            const userOverwrite = overwrites.get(interaction.user.id);
            
            if (userOverwrite) {
              await (channel as any).permissionOverwrites.delete(interaction.user.id);
              removedCount++;
            }
          }
        } catch (error) {
          console.error(`Error removing permissions from channel ${channel.name}:`, error);
          errorCount++;
        }
      }
      let responseMessage = `✅ **ล้างการตั้งค่าหมวดหมู่สำเร็จ**\n`;
      responseMessage += `ลบชื่อ: สำเร็จ\n`;
      responseMessage += `ลบสิทธิ์จากช่อง: ${removedCount} ช่อง\n`;
      
      if (errorCount > 0) {
        responseMessage += `เกิดข้อผิดพลาด: ${errorCount} ช่อง\n`;
      }

      responseMessage += `\nคุณได้ล้างการตั้งค่าหมวดหมู่เรียบร้อยแล้ว`;

      await interaction.editReply({
        content: responseMessage
      });

      console.log(`Staff ${interaction.user.username} cleared section selection and removed ${removedCount} permission overwrites`);

    } catch (error) {
      console.error('Error in clearselectsection command:', error);
      await interaction.editReply({
        content: '❌ **เกิดข้อผิดพลาด**\nไม่สามารถล้างการตั้งค่าหมวดหมู่ได้ กรุณาลองใหม่อีกครั้ง'
      });
    }
  }

  private getStatusDisplayName(status: string): string {
    switch (status) {
      case 'pending':
        return 'รอการกรอกข้อมูล';
      case 'submitted':
        return 'ส่งข้อมูลแล้ว - รอการตรวจสอบ';
      case 'under_review':
        return 'กำลังตรวจสอบโดยทีมงาน';
      case 'verified':
        return 'ยืนยันตัวตนสำเร็จ';
      case 'rejected':
        return 'ปฏิเสธการยืนยันตัวตน';
      default:
        return status;
    }
  }

  private async isStaffMember(userId: string): Promise<boolean> {
    if (!config.discord.staffServer.guildId) {
      return false;
    }

    try {
      const staffGuild = this.client.guilds.cache.get(config.discord.staffServer.guildId);
      if (!staffGuild) {
        console.warn('Staff guild not found');
        return false;
      }

      const member = await staffGuild.members.fetch(userId).catch(() => null);
      if (!member) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking staff status:', error);
      return false;
    }
  }

  /**
   * Get staff guild
   */
  private getStaffGuild() {
    if (!config.discord.staffServer.guildId) {
      throw new Error('Staff server not configured');
    }
    return this.client.guilds.cache.get(config.discord.staffServer.guildId);
  }

  public getCompetitionGuild() {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition server not configured');
    }
    return this.client.guilds.cache.get(config.discord.competitionServer.guildId);
  }

  public static getCompetitionGuild() {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition server not configured');
    }
    return DiscordBotService.getInstance().client.guilds.cache.get(config.discord.competitionServer.guildId);
  }


  private async handleGiveStaffCommand(interaction: any): Promise<void> {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      if (!(await this.isStaffMember(interaction.user.id))) {
        await interaction.editReply({
          content: '❌ **ไม่มีสิทธิ์ใช้งาน**\nคำสั่งนี้ใช้ได้เฉพาะ Staff เท่านั้น'
        });
        return;
      }

      if (config.discord.staffServer.allowedChannelId) {
        if (interaction.channelId !== config.discord.staffServer.allowedChannelId) {
          const staffGuild = this.getStaffGuild();
          const allowedChannel = staffGuild?.channels.cache.get(config.discord.staffServer.allowedChannelId);
          
          if (allowedChannel) {
            const channelLink = `https://discord.com/channels/${config.discord.staffServer.guildId}/${config.discord.staffServer.allowedChannelId}`;
            await interaction.editReply({
              content: `❌ **ใช้คำสั่งในห้องผิด**\nกรุณาใช้คำสั่งนี้ใน [${allowedChannel.name}](${channelLink}) เท่านั้น`
            });
          } else {
            await interaction.editReply({
              content: `❌ **ใช้คำสั่งในห้องผิด**\nกรุณาใช้คำสั่งนี้ในห้องที่กำหนดเท่านั้น`
            });
          }
          return;
        }
      }

      if (!config.discord.competitionServer.staffRoleId) {
        await interaction.editReply({
          content: '❌ **การตั้งค่าไม่ครบถ้วน**\nกรุณาตั้งค่า DISCORD_COMPETITION_STAFF_ROLE_ID'
        });
        return;
      }

      const competitionGuild = this.getCompetitionGuild();
      if (!competitionGuild) {
        await interaction.editReply({
          content: '❌ **ไม่พบ Competition Server**\nกรุณาตรวจสอบการตั้งค่า'
        });
        return;
      }

      const staffMember = await competitionGuild.members.fetch(interaction.user.id).catch(() => null);
      if (!staffMember) {
        await interaction.editReply({
          content: `❌ **ไม่พบคุณใน Competition Server**\nกรุณาเข้าร่วม Competition Server ก่อน`
        });
        return;
      }

      const staffRole = competitionGuild.roles.cache.get(config.discord.competitionServer.staffRoleId);
      if (!staffRole) {
        await interaction.editReply({
          content: `❌ **ไม่พบยศ Staff ใน Competition Server**\nกรุณาตรวจสอบ DISCORD_COMPETITION_STAFF_ROLE_ID`
        });
        return;
      }

      if (staffMember.roles.cache.has(staffRole.id)) {
        await interaction.editReply({
          content: `✅ **คุณมียศ Staff อยู่แล้ว**\nคุณมียศ **${staffRole.name}** ใน Competition Server อยู่แล้ว`
        });
        return;
      }

      await staffMember.roles.add(staffRole);

      await interaction.editReply({
        content: `✅ **ให้ยศ Staff สำเร็จ**\nให้ยศ **${staffRole.name}** แก่คุณใน Competition Server แล้ว`
      });

      console.log(`Staff ${interaction.user.username} gave staff role to themselves in competition server`);

    } catch (error) {
      console.error('Error in givestaff command:', error);
      await interaction.editReply({
        content: '❌ **เกิดข้อผิดพลาด**\nไม่สามารถให้ยศ Staff ได้ กรุณาลองใหม่อีกครั้ง'
      });
    }
  }

  private async handleSelectSectionCommand(interaction: any): Promise<void> {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const competitionGuild = this.getCompetitionGuild();
      if (!competitionGuild) {
        await interaction.editReply({
          content: '❌ **ไม่พบ Competition Server**\nกรุณาตรวจสอบการตั้งค่า'
        });
        return;
      }

      const staffMember = await competitionGuild.members.fetch(interaction.user.id).catch(() => null);
      if (!staffMember) {
        await interaction.editReply({
          content: `❌ **ไม่พบคุณใน Competition Server**\nกรุณาเข้าร่วม Competition Server ก่อน`
        });
        return;
      }

      if (!config.discord.competitionServer.staffRoleId || !staffMember.roles.cache.has(config.discord.competitionServer.staffRoleId)) {
        await interaction.editReply({
          content: '❌ **ไม่มีสิทธิ์ใช้งาน**\nคำสั่งนี้ใช้ได้เฉพาะ Staff ใน Competition Server เท่านั้น'
        });
        return;
      }

      const sectionNumber = interaction.options.getInteger('section');
      const staffName = interaction.options.getString('name');

      if (!sectionNumber || sectionNumber < 1) {
        await interaction.editReply({
          content: '❌ **ข้อมูลไม่ถูกต้อง**\nกรุณาระบุหมายเลขหมวดหมู่ที่ถูกต้อง'
        });
        return;
      }

      if (!staffName || staffName.trim().length === 0) {
        await interaction.editReply({
          content: '❌ **ข้อมูลไม่ครบถ้วน**\nกรุณาระบุชื่อของคุณ'
        });
        return;
      }

      const categoryName = `การแข่งขันที่ ${sectionNumber}`;
      const category = competitionGuild.channels.cache.find(ch => 
        ch.type === 4 && ch.name === categoryName
      );

      if (!category) {
        await interaction.editReply({
          content: `❌ **ไม่พบหมวดหมู่**\nไม่พบหมวดหมู่ "${categoryName}" ใน Competition Server`
        });
        return;
      }

      const channelsInCategory = competitionGuild.channels.cache.filter(ch => ch.parentId === category.id);
      
      if (channelsInCategory.size === 0) {
        await interaction.editReply({
          content: `❌ **หมวดหมู่ว่าง**\nหมวดหมู่ "${categoryName}" ไม่มีช่องใดๆ`
        });
        return;
      }

      const newNickname = `หมวดที่ ${sectionNumber} - ${staffName.trim()}`;
      try {
        await staffMember.setNickname(newNickname);
        console.log(`Set nickname for ${interaction.user.username} to: ${newNickname}`);
      } catch (error) {
        console.error(`Error setting nickname:`, error);
      }
      let successCount = 0;
      let errorCount = 0;

      for (const channel of Array.from(channelsInCategory.values())) {
        try {
          if ('permissionOverwrites' in channel) {
            await (channel as any).permissionOverwrites.create(interaction.user.id, {
              ViewChannel: true,
              ManageChannels: true,
              ManageMessages: channel.type === 0,
              SendMessages: channel.type === 0,
              ReadMessageHistory: channel.type === 0,
              Connect: channel.type === 2,
              Speak: channel.type === 2,
              ManageEvents: true,
              UseApplicationCommands: true,
            });
            successCount++;
          } else {
            console.warn(`Channel ${channel.name} does not support permission overwrites`);
            errorCount++;
          }
        } catch (error) {
          console.error(`Error adding permissions to channel ${channel.name}:`, error);
          errorCount++;
        }
      }
      let responseMessage = `✅ **ตั้งค่าสิทธิ์ดูแลหมวดหมู่สำเร็จ**\n`;
      responseMessage += `หมวดหมู่: **${categoryName}**\n`;
      responseMessage += `ชื่อ: **${newNickname}**\n`;
      responseMessage += `จำนวนช่อง: ${channelsInCategory.size} ช่อง\n`;
      responseMessage += `ให้สิทธิ์สำเร็จ: ${successCount} ช่อง\n`;
      
      if (errorCount > 0) {
        responseMessage += `เกิดข้อผิดพลาด: ${errorCount} ช่อง\n`;
      }

      responseMessage += `\nคุณได้รับสิทธิ์ดูแลช่องทั้งหมดในหมวดหมู่นี้แล้ว`;

      await interaction.editReply({
        content: responseMessage
      });

      console.log(`Staff ${interaction.user.username} selected section ${sectionNumber} and got access to ${successCount} channels`);

    } catch (error) {
      console.error('Error in selectsection command:', error);
      await interaction.editReply({
        content: '❌ **เกิดข้อผิดพลาด**\nไม่สามารถให้สิทธิ์เข้าถึงหมวดหมู่ได้ กรุณาลองใหม่อีกครั้ง'
      });
    }
  }

  public async start(): Promise<void> {
    try {
      if (!config.discord.botEnabled) {
        console.log('Discord Bot is disabled in configuration');
        return;
      }

      if (!config.discord.botToken) {
        console.log('Discord Bot Token not provided, skipping Discord Bot initialization');
        return;
      }

      await this.registerSlashCommands();

      await this.client.login(config.discord.botToken);
    } catch (error) {
      console.error('Failed to start Discord Bot:', error);
      throw error;
    }
  }

  private async registerSlashCommands(): Promise<void> {
    if (!config.discord.clientId) {
      console.log('Discord Client ID not provided, skipping slash command registration');
      return;
    }

    const rest = new REST().setToken(config.discord.botToken!);

    try {
      console.log('Started refreshing application (/) commands.');

      if (config.discord.competitionServer.guildId) {
        const competitionCommands = [
          new SlashCommandBuilder()
            .setName('verify')
            .setDescription('ยืนยันตัวตนสำหรับการเข้าร่วม Hackathon'),

          new SlashCommandBuilder()
            .setName('status')
            .setDescription('ตรวจสอบสถานะของ Bot'),

          new SlashCommandBuilder()
            .setName('selectsection')
            .setDescription('เลือกหมวดหมู่การแข่งขันและตั้งชื่อเพื่อดูแล (Staff เท่านั้น)')
            .addIntegerOption(option =>
              option.setName('section')
                .setDescription('หมายเลขหมวดหมู่การแข่งขัน (เช่น 1, 2, 3)')
                .setRequired(true)
                .setMinValue(1)
            )
            .addStringOption(option =>
              option.setName('name')
                .setDescription('ชื่อของคุณ (จะแสดงเป็น "หมวดที่ n - ชื่อ")')
                .setRequired(true)
                .setMaxLength(20)
            ),

          new SlashCommandBuilder()
            .setName('help')
            .setDescription('แสดงคำสั่งทั้งหมด'),

          new SlashCommandBuilder()
            .setName('allhelp')
            .setDescription('แสดงคำสั่งทั้งหมดให้ทุกคนเห็น'),

          new SlashCommandBuilder()
            .setName('clearselectsection')
            .setDescription('ล้างการตั้งค่าหมวดหมู่ที่เลือกไว้ (Staff เท่านั้น)')
        ];

        await rest.put(
          Routes.applicationGuildCommands(config.discord.clientId, config.discord.competitionServer.guildId),
          { body: competitionCommands }
        );

        console.log('Successfully registered competition server commands.');
      }

      if (config.discord.staffServer.guildId) {
        const staffCommands = [
          new SlashCommandBuilder()
            .setName('givestaff')
            .setDescription('ให้ยศ Staff แก่ตัวเองใน Competition Server (Staff เท่านั้น)'),

          new SlashCommandBuilder()
            .setName('help')
            .setDescription('แสดงคำสั่งทั้งหมด'),

          new SlashCommandBuilder()
            .setName('allhelp')
            .setDescription('แสดงคำสั่งทั้งหมดให้ทุกคนเห็น')
        ];

        await rest.put(
          Routes.applicationGuildCommands(config.discord.clientId, config.discord.staffServer.guildId),
          { body: staffCommands }
        );

        console.log('Successfully registered staff server commands.');
      }

      console.log('Successfully reloaded all application (/) commands.');
    } catch (error) {
      console.error('Error registering slash commands:', error);
    }
  }

  public async stop(): Promise<void> {
    if (this.client) {
      await this.client.destroy();
      console.log('Discord Bot stopped');
    }
  }

  public isBotReady(): boolean {
    return this.isReady;
  }

  public getClient(): Client {
    return this.client;
  }

  public async sendDirectMessage(userId: string, message: string | { embeds: any[] }): Promise<void> {
    if (!this.isReady) {
      throw new Error('Discord bot is not ready');
    }

    return this.queueAdminOperation(
      async () => {
        const user = await this.client.users.fetch(userId);
        await user.send(message);
      },
      `sendDirectMessage to ${userId}`
    );
  }

  public static async sendDirectMessage(userId: string, message: string | { embeds: any[] }): Promise<void> {
    const instance = DiscordBotService.getInstance();
    return instance.sendDirectMessage(userId, message);
  }

  public async setUserNickname(userId: string, nickname: string): Promise<void> {
    if (!this.isReady) {
      throw new Error('Discord bot is not ready');
    }

    if (!config.discord.guildId) {
      throw new Error('Discord Guild ID is not configured');
    }

    const truncatedNickname = nickname.length > 32 ? nickname.substring(0, 32) : nickname;
    
    if (truncatedNickname !== nickname) {
      console.warn(`Nickname truncated from "${nickname}" to "${truncatedNickname}" (Discord limit: 32 characters)`);
    }

    return this.queueAdminOperation(
      async () => {
        const guild = this.client.guilds.cache.get(config.discord.guildId!);
        if (!guild) {
          throw new Error('Guild not found');
        }

        const member = await guild.members.fetch(userId);
        if (!member) {
          throw new Error('Member not found');
        }

        await member.setNickname(truncatedNickname);
        console.log(`Successfully set nickname for user ${userId} to: ${truncatedNickname}`);
      },
      `setUserNickname for ${userId}`
    );
  }

  public async addUserRole(userId: string, roleId: string): Promise<void> {
    if (!this.isReady) {
      throw new Error('Discord bot is not ready');
    }

    if (!config.discord.guildId) {
      throw new Error('Discord Guild ID is not configured');
    }

    return this.queueAdminOperation(
      async () => {
        const guild = this.client.guilds.cache.get(config.discord.guildId!);
        if (!guild) {
          throw new Error('Guild not found');
        }

        const member = await guild.members.fetch(userId);
        if (!member) {
          throw new Error('Member not found');
        }

        const role = guild.roles.cache.get(roleId);
        if (!role) {
          throw new Error('Role not found');
        }

        await member.roles.add(role);
        console.log(`Successfully added role ${role.name} to user ${userId}`);
      },
      `addUserRole ${roleId} to ${userId}`
    );
  }

  public static async setUserNickname(userId: string, nickname: string): Promise<void> {
    const instance = DiscordBotService.getInstance();
    return instance.setUserNickname(userId, nickname);
  }

  public static async addUserRole(userId: string, roleId: string): Promise<void> {
    const instance = DiscordBotService.getInstance();
    return instance.addUserRole(userId, roleId);
  }

  public async createTeamChannels(teamName: string, teamNumber: string): Promise<{
    categoryId: string;
    staffChannelId: string;
    chatChannelId: string;
    voiceChannelId: string;
  }> {
    return this.channelService.createTeamChannels(teamName, teamNumber);
  }

  public async deleteTeamChannels(categoryId: string): Promise<void> {
    return this.channelService.deleteTeamChannels(categoryId);
  }

  public async addTeamMembersToChannels(
    channelIds: { categoryId: string; staffChannelId: string; chatChannelId: string; voiceChannelId: string },
    memberDiscordIds: string[]
  ): Promise<void> {
    return this.channelService.addTeamMembersToChannels(channelIds, memberDiscordIds);
  }

  public async removeTeamMembersFromChannels(
    categoryId: string,
    memberDiscordIds: string[]
  ): Promise<void> {
    return this.channelService.removeTeamMembersFromChannels(categoryId, memberDiscordIds);
  }

  public async getTeamChannels(teamNumber: string): Promise<{
    categoryId: string;
    staffChannelId: string;
    chatChannelId: string;
    voiceChannelId: string;
  } | null> {
    return this.channelService.getTeamChannels(teamNumber);
  }

  public static async createTeamChannels(teamName: string, teamNumber: string): Promise<{
    categoryId: string;
    staffChannelId: string;
    chatChannelId: string;
    voiceChannelId: string;
  }> {
    const instance = DiscordBotService.getInstance();
    return instance.createTeamChannels(teamName, teamNumber);
  }

  public static async deleteTeamChannels(categoryId: string): Promise<void> {
    const instance = DiscordBotService.getInstance();
    return instance.deleteTeamChannels(categoryId);
  }

  public static async addTeamMembersToChannels(
    channelIds: { categoryId: string; staffChannelId: string; chatChannelId: string; voiceChannelId: string },
    memberDiscordIds: string[]
  ): Promise<void> {
    const instance = DiscordBotService.getInstance();
    return instance.addTeamMembersToChannels(channelIds, memberDiscordIds);
  }

  public static async removeTeamMembersFromChannels(
    categoryId: string,
    memberDiscordIds: string[]
  ): Promise<void> {
    const instance = DiscordBotService.getInstance();
    return instance.removeTeamMembersFromChannels(categoryId, memberDiscordIds);
  }

  public static async getTeamChannels(teamNumber: string): Promise<{
    categoryId: string;
    staffChannelId: string;
    chatChannelId: string;
    voiceChannelId: string;
  } | null> {
    const instance = DiscordBotService.getInstance();
    return instance.getTeamChannels(teamNumber);
  }

  public static getInstance(): DiscordBotService {
    if (!DiscordBotService.instance) {
      DiscordBotService.instance = new DiscordBotService();
    }
    return DiscordBotService.instance;
  }
}

export default new DiscordBotService();
