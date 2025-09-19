import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server settings
  server: {
    port: parseInt(process.env.PORT || '3000'),
    nodeEnv: process.env.NODE_ENV || 'development',
    host: process.env.HOST || '0.0.0.0',
  },

  // Database connection
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    name: process.env.DB_NAME || 'bangmodhackathon',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
  },

  // Discord bot and API
  discord: {
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
    redirectUri: process.env.DISCORD_REDIRECT_URI,
    botToken: process.env.DISCORD_BOT_TOKEN,
    guildId: process.env.DISCORD_GUILD_ID,
    participantRoleId: process.env.DISCORD_PARTICIPANT_ROLE_ID,
    botEnabled: process.env.DISCORD_BOT_ENABLED === 'true',
    botPrefix: process.env.DISCORD_BOT_PREFIX || '!',
    
    // Staff server config
    staffServer: {
      guildId: process.env.DISCORD_STAFF_GUILD_ID,
      staffRoleId: process.env.DISCORD_STAFF_ROLE_ID,
      allowedChannelId: process.env.DISCORD_STAFF_ALLOWED_CHANNEL_ID,
    },
    // Competition server config
    competitionServer: {
      guildId: process.env.DISCORD_COMPETITION_GUILD_ID || process.env.DISCORD_GUILD_ID,
      participantRoleId: process.env.DISCORD_PARTICIPANT_ROLE_ID,
      staffRoleId: process.env.DISCORD_COMPETITION_STAFF_ROLE_ID,
      verifyAllowedChannelId: process.env.DISCORD_VERIFY_ALLOWED_CHANNEL_ID,
    },
  },

  // Frontend URL
  frontend: {
    baseUrl: process.env.FRONTEND_BASE_URL || 'http://localhost:5173',
    registerPath: process.env.FRONTEND_REGISTER_PATH || '/register',
  },

  // Contact info
  contact: {
    email: process.env.CONTACT_EMAIL || 'admin@bangmodhackathon.com',
    discord: process.env.CONTACT_DISCORD || 'ส่งข้อความหา Admin',
    phone: process.env.CONTACT_PHONE || '02-xxx-xxxx',
  },

  // JWT authentication
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  // CORS settings
  cors: {
    origin: process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
      : ['http://localhost:5173'],
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },

  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
    max: parseInt(process.env.RATE_LIMIT_MAX || '1000'),
    verify: {
      windowMs: parseInt(process.env.VERIFY_RATE_LIMIT_WINDOW_MS || '30000'),
      max: parseInt(process.env.VERIFY_RATE_LIMIT_MAX || '50'),
    }
  },

  // Logging config
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'combined',
  },
};

// Check required environment variables
export const validateConfig = () => {
  const required = [
    'DB_HOST',
    'DB_NAME', 
    'DB_USER',
    'DB_PASSWORD',
  ];

  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

// Check Discord bot configuration
export const validateDiscordConfig = () => {
  const discordRequired = [
    'DISCORD_BOT_TOKEN',
    'DISCORD_CLIENT_ID',
    'DISCORD_GUILD_ID',
  ];

  const missing = discordRequired.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.warn(`Discord Bot configuration incomplete. Missing: ${missing.join(', ')}`);
    console.warn('Discord Bot will be disabled');
    return false;
  }
  
  return true;
};
export const {
  server,
  database,
  discord,
  frontend,
  contact,
  jwt,
  cors,
  rateLimit,
  logging,
} = config;
