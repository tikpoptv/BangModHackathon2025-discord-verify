import { api } from './api';
import type { ApiResponse } from './api';

// Discord Bot Status Types
export interface DiscordBotUser {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
}

export interface DiscordBotStatus {
  isReady: boolean;
  botUser: DiscordBotUser | null;
  guilds: number;
  uptime: number;
}

// Discord Bot Statistics Types
export interface DiscordBotDailyStats {
  date: string;
  totalCommands: number;
  isToday: boolean;
}

export interface DiscordBotCommandStats {
  [key: string]: {
    count: number;
    lastUsed: number;
  };
}

export interface DiscordBotRateLimitStats {
  activeCooldowns: number;
  activeRateLimits: number;
}

export interface DiscordBotBotStats {
  isReady: boolean;
  connectedGuilds: number;
}

export interface DiscordBotStats {
  daily: DiscordBotDailyStats;
  commands: DiscordBotCommandStats;
  rateLimits: DiscordBotRateLimitStats;
  bot: DiscordBotBotStats;
}

export interface DiscordGuild {
  id: string;
  name: string;
  memberCount: number;
  icon: string | null;
  joinedAt: string | null;
}

export interface DiscordChannel {
  id: string;
  name: string;
  type: number;
  parentId: string | null;
}

export interface SendMessageRequest {
  channelId: string;
  message?: string;
  embed?: {
    title?: string;
    description?: string;
    color?: number;
    fields?: Array<{
      name: string;
      value: string;
      inline?: boolean;
    }>;
    footer?: {
      text: string;
    };
    timestamp?: string;
  };
}

export interface SendMessageResponse {
  messageId: string;
  channelId: string;
  timestamp: number;
}

// Team Channels Management Types
export interface TeamChannelInfo {
  categoryId: string;
  categoryExists: boolean;
  categoryName: string;
  staffChannelId: string;
  staffChannelExists: boolean;
  staffChannelName: string;
  chatChannelId: string;
  chatChannelExists: boolean;
  chatChannelName: string;
  voiceChannelId: string;
  voiceChannelExists: boolean;
  voiceChannelName: string;
  systemType: 'old' | 'new' | 'unknown';
}

export interface TeamChannelStatus {
  teamId: number;
  teamName: string;
  teamNumber: string;
  schoolName: string;
  memberCount: number;
  hasChannels: boolean;
  channelInfo: TeamChannelInfo | null;
  isComplete: boolean;
  error?: string;
}

export interface TeamChannelsSummary {
  totalTeams: number;
  teamsWithChannels: number;
  completeTeams: number;
  incompleteTeams: number;
  teamsWithoutChannels: number;
}

export interface TeamChannelsStatusResponse {
  summary: TeamChannelsSummary;
  teams: TeamChannelStatus[];
}

export interface ResetChannelsResponse {
  totalChannels: number;
  deletedChannels: number;
  errors: string[];
}

export interface RecreateChannelsResponse {
  totalTeams: number;
  createdChannels: number;
  skippedChannels: number;
  errors: string[];
}

// Discord Service
export class DiscordService {
  // GET /api/discord/status
  async getBotStatus(): Promise<ApiResponse<DiscordBotStatus>> {
    return api.get<DiscordBotStatus>('/discord/status');
  }

  // GET /api/discord/stats
  async getBotStats(): Promise<ApiResponse<DiscordBotStats>> {
    return api.get<DiscordBotStats>('/discord/stats');
  }

  // GET /api/discord/guilds
  async getGuilds(): Promise<ApiResponse<DiscordGuild[]>> {
    return api.get<DiscordGuild[]>('/discord/guilds');
  }

  // GET /api/discord/guilds/:guildId/channels
  async getGuildChannels(guildId: string): Promise<ApiResponse<DiscordChannel[]>> {
    return api.get<DiscordChannel[]>(`/discord/guilds/${guildId}/channels`);
  }

  // POST /api/discord/send-message
  async sendMessage(messageData: SendMessageRequest): Promise<ApiResponse<SendMessageResponse>> {
    return api.post<SendMessageResponse>('/discord/send-message', messageData);
  }

  // GET /api/discord/team-channels/status
  async getTeamChannelsStatus(): Promise<ApiResponse<TeamChannelsStatusResponse>> {
    return api.get<TeamChannelsStatusResponse>('/discord/team-channels/status');
  }

  // DELETE /api/discord/team-channels/reset
  async resetAllTeamChannels(): Promise<ApiResponse<ResetChannelsResponse>> {
    // 10 minutes timeout for reset operation
    return api.delete<ResetChannelsResponse>('/discord/team-channels/reset', 600000);
  }

  // POST /api/discord/team-channels/recreate
  async recreateAllTeamChannels(): Promise<ApiResponse<RecreateChannelsResponse>> {
    // 15 minutes timeout for recreate operation
    return api.post<RecreateChannelsResponse>('/discord/team-channels/recreate', undefined, 900000);
  }

  // POST /api/discord/team-channels/create
  async createTeamChannels(teamCount: number, competitionName?: string, useOldSystem?: boolean): Promise<ApiResponse<RecreateChannelsResponse>> {
    // 15 minutes timeout for create operation
    return api.post<RecreateChannelsResponse>('/discord/team-channels/create', {
      teamCount,
      competitionName,
      useOldSystem
    }, 900000);
  }
}

// Create discord service instance
export const discordService = new DiscordService();
