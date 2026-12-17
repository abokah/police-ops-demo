import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { createTrafficStopController } from '../controllers/trafficStopController';

const router = Router();

router.post('/', requireAuth, createTrafficStopController);

export default router;