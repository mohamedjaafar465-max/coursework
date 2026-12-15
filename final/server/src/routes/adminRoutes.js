import { Router } from 'express';
import * as controller from '../controllers/adminController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate, rule } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get(
  '/students',
  validate(
    rule.optionalString('query.search', 'Search term', 100),
    rule.optionalOneOf('query.status', ['active', 'inactive'], 'Account status'),
    rule.optionalOneOf('query.role', ['student', 'admin'], 'Role'),
    rule.optionalInteger('query.page', 'Page', 1),
    rule.optionalInteger('query.limit', 'Limit', 1, 50)
  ),
  controller.students
);

router.get('/students/:id', controller.studentDetail);

router.patch(
  '/students/:id',
  validate(
    rule.requiredString('body.name', 'Full name', 2, 80),
    rule.email('body.email'),
    rule.optionalString('body.studentId', 'Student ID', 40),
    rule.optionalString('body.phone', 'Phone number', 30),
    rule.optionalString('body.department', 'Department', 80),
    rule.optionalOneOf('body.role', ['student', 'admin'], 'Role'),
    rule.optionalOneOf('body.status', ['active', 'inactive'], 'Account status')
  ),
  controller.updateStudentAccount
);

router.get('/activity-logs', controller.activityLogs);

export default router;
