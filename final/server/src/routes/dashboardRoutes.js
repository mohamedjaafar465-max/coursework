import { Router } from 'express';
import * as controller from '../controllers/dashboardController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/student', requireAuth, controller.student);
router.get('/admin', requireAuth, requireAdmin, controller.admin);

export default router;
