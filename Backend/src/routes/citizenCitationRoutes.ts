import { Router } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import {
  getCitizenCitationController,
  searchCitizenCitationsController
} from '../controllers/citizenCitationController';

const router = Router();

router.use(requireCitizenAuth);
router.get('/search', searchCitizenCitationsController);
router.get('/:citationNumber', getCitizenCitationController);

export default router;