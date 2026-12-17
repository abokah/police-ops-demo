import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  createPersonController,
  searchPersonsController
} from '../controllers/personController';
import {
  advancedPersonSearchController
} from '../controllers/advancedPersonSearchController';

const router = Router();

router.get('/advanced-search', requireAuth, advancedPersonSearchController);
router.get('/search', requireAuth, searchPersonsController);
router.post('/', requireAuth, createPersonController);

export default router;