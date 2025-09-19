import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import routes from './routes';
import { config, validateConfig, validateDiscordConfig } from './config/env';
import { DatabaseService } from './services/DatabaseService';
import DiscordBotService from './services/DiscordBotService';

class App {
  public app: express.Application;
  private port: number;

  constructor() {
    // Validate required environment variables
    validateConfig();
    
    this.app = express();
    this.port = config.server.port;
    
    this.initializeMiddlewares();
    this.initializeRoutes();
  }

  private initializeMiddlewares(): void {
    this.app.set('trust proxy', 1);
    const limiter = rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.max,
      message: {
        success: false,
        message: `คำขอมากเกินไป กรุณาลองใหม่อีกครั้งใน ${Math.ceil(config.rateLimit.windowMs / 1000)} วินาที`,
        retryAfter: Math.ceil(config.rateLimit.windowMs / 1000)
      },
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => {
        const skipPaths = [
          '/',
          '/api/verification/check',
          '/api/verification/check/',
          '/api/verification/schools-teams',
          '/api/verification/submit',
          '/api/admin/',
          '/api/schools/',
          '/api/teams/',
          '/api/students/',
          '/api/import/',
          '/api/discord/status',
          '/api/discord/stats',
          '/api/discord/guilds',
          '/api/discord/guilds/',
          '/api/discord/send-message',
          '/api/discord/team-channels/status'
        ];
        
        return skipPaths.some(path => req.path.startsWith(path));
      }
    });

    this.app.use(limiter);
    
    this.app.use(cors({
      origin: config.cors.origin,
      credentials: config.cors.credentials,
    }));
    this.app.use(express.json());
    
    this.app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - IP: ${req.ip}`);
      next();
    });
  }

  private initializeRoutes(): void {
    this.app.get('/', (req, res) => {
      res.json({ 
        status: 'ok',
        environment: config.server.nodeEnv,
        timestamp: new Date(Date.now() + (7 * 60 * 60 * 1000)).toISOString()
      });
    });

    this.app.use('/api', routes);
  }

  public async listen(): Promise<void> {
    // Test database connection before starting server
    console.log('Testing database connection...');
    const dbConnected = await DatabaseService.testConnection();
    
    if (dbConnected) {
      console.log('Database connection successful');
      console.log(`Database: ${config.database.host}:${config.database.port}/${config.database.name}`);
    } else {
      console.log('Database connection failed');
      console.log('Warning: Server will start but database operations may fail');
    }

    // Start Discord Bot (only if enabled and configured)
    if (config.discord.botEnabled && validateDiscordConfig()) {
      try {
        console.log('Starting Discord Bot...');
        await DiscordBotService.start();
      } catch (error) {
        console.error('Failed to start Discord Bot:', error);
        console.log('Warning: Server will start without Discord Bot');
      }
    } else {
      console.log('Discord Bot is disabled or not properly configured');
    }

    this.app.listen(this.port, config.server.host, () => {
      console.log(`Server is running on ${config.server.host}:${this.port}`);
      console.log(`Environment: ${config.server.nodeEnv}`);
      console.log(`CORS Origin: ${Array.isArray(config.cors.origin) ? config.cors.origin.join(', ') : config.cors.origin}`);
      console.log(`Discord Bot: ${DiscordBotService.isBotReady() ? 'Ready' : 'Not Ready'}`);
    });
  }
}

// Start server
const app = new App();
app.listen().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nReceived SIGINT. Gracefully shutting down...');
  try {
    await DiscordBotService.stop();
    console.log('Discord Bot stopped');
  } catch (error) {
    console.error('Error stopping Discord Bot:', error);
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nReceived SIGTERM. Gracefully shutting down...');
  try {
    await DiscordBotService.stop();
    console.log('Discord Bot stopped');
  } catch (error) {
    console.error('Error stopping Discord Bot:', error);
  }
  process.exit(0);
});
