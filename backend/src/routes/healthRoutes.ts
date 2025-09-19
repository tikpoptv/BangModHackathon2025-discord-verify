import { Router, Request, Response } from 'express';
import { HealthController } from '../controllers/HealthController';

const router: Router = Router();
const healthController = new HealthController();

// GET /health
router.get('/', (req: Request, res: Response) => {
  healthController.getStatus(req, res);
});

export default router;
