import { Request, Response } from 'express';
import { HealthService } from '../services/HealthService';

export class HealthController {
  private healthService: HealthService;

  constructor() {
    this.healthService = new HealthService();
  }

  async getStatus(req: Request, res: Response) {
    try {
      const status = await this.healthService.getStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
