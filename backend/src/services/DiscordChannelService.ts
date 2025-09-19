import { Client, ChannelType, PermissionFlagsBits, OverwriteType } from 'discord.js';
import { config } from '../config/env';

export class DiscordChannelService {
  private client: Client;

  constructor(client: Client) {
    this.client = client;
  }

  public async createTeamChannels(teamName: string, teamNumber: string): Promise<{
    categoryId: string;
    staffChannelId: string;
    chatChannelId: string;
    voiceChannelId: string;
  }> {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition Server Guild ID is not configured');
    }

    const guild = this.client.guilds.cache.get(config.discord.competitionServer.guildId);
    if (!guild) {
      throw new Error('Guild not found');
    }

    try {
      const category = await guild.channels.create({
        name: `ทีม ${teamNumber} - ${teamName}`,
        type: ChannelType.GuildCategory,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            type: OverwriteType.Role,
            deny: [PermissionFlagsBits.ViewChannel],
          },
        ],
      });

      const staffChannel = await guild.channels.create({
        name: `ติดต่อ-staff-${teamNumber}`,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `ช่องติดต่อ Staff สำหรับทีม ${teamNumber} - ${teamName}`,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            type: OverwriteType.Role,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          // Add staff role permissions here if needed
          // {
          //   id: config.discord.staffRoleId,
          //   type: OverwriteType.Role,
          //   allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
          // },
        ],
      });

      const chatChannel = await guild.channels.create({
        name: `ห้องแชท-${teamNumber}`,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `ห้องแชทสำหรับทีม ${teamNumber} - ${teamName}`,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            type: OverwriteType.Role,
            deny: [PermissionFlagsBits.ViewChannel],
          },
        ],
      });

      const voiceChannel = await guild.channels.create({
        name: `พูด-${teamNumber}`,
        type: ChannelType.GuildVoice,
        parent: category.id,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            type: OverwriteType.Role,
            deny: [PermissionFlagsBits.ViewChannel],
          },
        ],
      });

      console.log(`Created team channels for team ${teamNumber} - ${teamName}:`, {
        category: category.name,
        staffChannel: staffChannel.name,
        chatChannel: chatChannel.name,
        voiceChannel: voiceChannel.name,
      });

      return {
        categoryId: category.id,
        staffChannelId: staffChannel.id,
        chatChannelId: chatChannel.id,
        voiceChannelId: voiceChannel.id,
      };

    } catch (error) {
      console.error(`Error creating team channels for team ${teamNumber} - ${teamName}:`, error);
      throw error;
    }
  }

  public async deleteTeamChannels(categoryId: string): Promise<void> {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition Server Guild ID is not configured');
    }

    const guild = this.client.guilds.cache.get(config.discord.competitionServer.guildId);
    if (!guild) {
      throw new Error('Guild not found');
    }

    try {
      const category = guild.channels.cache.get(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      const channels = guild.channels.cache.filter(channel => channel.parentId === categoryId);
      
      for (const channel of Array.from(channels.values())) {
        await channel.delete();
        console.log(`Deleted channel: ${channel.name}`);
      }

      await category.delete();
      console.log(`Deleted category: ${category.name}`);

    } catch (error) {
      console.error(`Error deleting team channels for category ${categoryId}:`, error);
      throw error;
    }
  }

  public async addTeamMembersToChannels(
    channelIds: { categoryId: string; staffChannelId: string; chatChannelId: string; voiceChannelId: string },
    memberDiscordIds: string[]
  ): Promise<void> {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition Server Guild ID is not configured');
    }

    const guild = this.client.guilds.cache.get(config.discord.competitionServer.guildId);
    if (!guild) {
      throw new Error('Guild not found');
    }

    try {
      const permissions = [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.Connect,
        PermissionFlagsBits.Speak,
      ];

      for (const discordId of memberDiscordIds) {
        const member = await guild.members.fetch(discordId);
        if (!member) {
          console.warn(`Member ${discordId} not found in guild`);
          continue;
        }

        const category = guild.channels.cache.get(channelIds.categoryId);
        if (category && category.type === ChannelType.GuildCategory) {
          await category.permissionOverwrites.create(member, {
            ViewChannel: true,
          });
        }

        console.log(`Added member ${member.user.username} to team channels`);
      }

    } catch (error) {
      console.error('Error adding team members to channels:', error);
      throw error;
    }
  }

  public async removeTeamMembersFromChannels(
    categoryId: string,
    memberDiscordIds: string[]
  ): Promise<void> {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition Server Guild ID is not configured');
    }

    const guild = this.client.guilds.cache.get(config.discord.competitionServer.guildId);
    if (!guild) {
      throw new Error('Guild not found');
    }

    try {
      const category = guild.channels.cache.get(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      for (const discordId of memberDiscordIds) {
        const member = await guild.members.fetch(discordId);
        if (!member) {
          console.warn(`Member ${discordId} not found in guild`);
          continue;
        }

        if (category.type === ChannelType.GuildCategory) {
          await category.permissionOverwrites.delete(member);
        }
        console.log(`Removed member ${member.user.username} from team channels`);
      }

    } catch (error) {
      console.error('Error removing team members from channels:', error);
      throw error;
    }
  }

  public async getTeamChannels(teamNumber: string): Promise<{
    categoryId: string;
    staffChannelId: string;
    chatChannelId: string;
    voiceChannelId: string;
  } | null> {
    if (!config.discord.competitionServer.guildId) {
      throw new Error('Competition Server Guild ID is not configured');
    }

    const guild = this.client.guilds.cache.get(config.discord.competitionServer.guildId);
    if (!guild) {
      throw new Error('Guild not found');
    }

    try {
      const category = guild.channels.cache.find(
        channel => channel.type === ChannelType.GuildCategory && 
        channel.name.includes(`ทีม ${teamNumber}`)
      );

      if (!category) {
        return null;
      }

      const channels = guild.channels.cache.filter(channel => channel.parentId === category.id);
      
      const staffChannel = channels.find(ch => ch.name.includes('ติดต่อ-staff'));
      const chatChannel = channels.find(ch => ch.name.includes('ห้องแชท'));
      const voiceChannel = channels.find(ch => ch.name.includes('พูด'));

      if (!staffChannel || !chatChannel || !voiceChannel) {
        return null;
      }

      return {
        categoryId: category.id,
        staffChannelId: staffChannel.id,
        chatChannelId: chatChannel.id,
        voiceChannelId: voiceChannel.id,
      };

    } catch (error) {
      console.error(`Error getting team channels for team ${teamNumber}:`, error);
      throw error;
    }
  }
}
