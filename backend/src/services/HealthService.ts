import { DatabaseService } from './DatabaseService';

export class HealthService {
  async getStatus() {
    const dbStatus = await this.checkDatabase();
    
    return {
      status: dbStatus.connected ? 'ok' : 'error',
      timestamp: new Date(Date.now() + (7 * 60 * 60 * 1000)).toISOString(),
      uptime: process.uptime(),
      database: dbStatus
    };
  }

  private async checkDatabase() {
    try {
      const isConnected = await DatabaseService.testConnection();
      
      if (isConnected) {
        return {
          connected: true,
          status: 'healthy'
        };
      } else {
        return {
          connected: false,
          status: 'disconnected',
          error: 'Database connection failed'
        };
      }
    } catch (error) {
      return {
        connected: false,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown database error'
      };
    }
  }
}
