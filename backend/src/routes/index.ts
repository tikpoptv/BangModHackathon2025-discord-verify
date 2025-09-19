import { Router } from 'express';
import healthRoutes from './healthRoutes';
import adminRoutes from './adminRoutes';
import importRoutes from './importRoutes';
import schoolRoutes from './schoolRoutes';
import teamRoutes from './teamRoutes';
import studentRoutes from './studentRoutes';
import discordRoutes from './discordRoutes';
import verificationRoutes from './verificationRoutes';

const router: Router = Router();

// Mount routes
router.use('/health', healthRoutes);
router.use('/admin', adminRoutes);
router.use('/import', importRoutes);
router.use('/schools', schoolRoutes);
router.use('/teams', teamRoutes);
router.use('/students', studentRoutes);
router.use('/discord', discordRoutes);
router.use('/verification', verificationRoutes);

export default router;
