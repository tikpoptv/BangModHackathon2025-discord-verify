import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { DiscordController } from '../controllers/DiscordController';
import { authenticateToken } from '../middleware/auth';
import { config } from '../config/env';

const router = Router();
const discordController = new DiscordController();

const discordHeavyRateLimit = rateLimit({
  windowMs: 300000,
  max: 3,
  message: {
    success: false,
    message: 'คำขอจัดการ Discord มากเกินไป กรุณารอ 5 นาทีก่อนลองใหม่',
    retryAfter: 300
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const discordModerateRateLimit = rateLimit({
  windowMs: 60000,
  max: 10,
  message: {
    success: false,
    message: 'คำขอจัดการ Discord มากเกินไป กรุณารอ 1 นาทีก่อนลองใหม่',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// @route GET /api/discord/status
// @access Private (Admin only)
router.get('/status', authenticateToken, discordController.getBotStatus);

// @route GET /api/discord/stats
// @access Private (Admin only)
router.get('/stats', authenticateToken, discordController.getBotStats);

// @route GET /api/discord/guilds
// @access Private (Admin only)
router.get('/guilds', authenticateToken, discordController.getGuilds);

// @route GET /api/discord/guilds/:guildId/channels
// @access Private (Admin only)
router.get('/guilds/:guildId/channels', authenticateToken, discordController.getGuildChannels);

// @route POST /api/discord/send-message
// @access Private (Admin only)
router.post('/send-message', authenticateToken, discordController.sendMessage);

// @route GET /api/discord/team-channels/status
// @access Private (Admin only)
router.get('/team-channels/status', authenticateToken, discordController.getTeamChannelsStatus);

// @route DELETE /api/discord/team-channels/reset
// @access Private (Admin only)
router.delete('/team-channels/reset', discordHeavyRateLimit, authenticateToken, discordController.resetAllTeamChannels);

// @route POST /api/discord/team-channels/recreate
// @access Private (Admin only)
router.post('/team-channels/recreate', discordHeavyRateLimit, authenticateToken, discordController.recreateAllTeamChannels);

// @route POST /api/discord/team-channels/create
// @access Private (Admin only)
router.post('/team-channels/create', discordHeavyRateLimit, authenticateToken, discordController.createTeamChannels);

export default router;
