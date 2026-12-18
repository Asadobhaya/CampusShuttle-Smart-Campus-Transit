import { Router } from 'express';
import { getDriverDirectory } from '../controllers/driverController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/directory', authenticate, getDriverDirectory);

export default router;
