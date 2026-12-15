import { Router } from 'express';
import * as controller from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate, rule } from '../middleware/validate.js';

const router = Router();

router.post(
  '/register',
  validate(
    rule.requiredString('body.name', 'Full name', 2, 80),
    rule.email('body.email'),
    rule.password('body.password'),
    rule.optionalString('body.studentId', 'Student ID', 40),
    rule.optionalString('body.phone', 'Phone number', 30),
    rule.optionalString('body.department', 'Department', 80)
  ),
  controller.register
);

router.post(
  '/login',
  validate(rule.email('body.email'), rule.requiredString('body.password', 'Password')),
  controller.loginUser
);

router.post(
  '/verify-email',
  validate(rule.requiredString('body.token', 'Verification token', 10, 200)),
  controller.verifyEmailAddress
);

router.post(
  '/forgot-password',
  validate(rule.email('body.email')),
  controller.forgotPassword
);

router.post(
  '/reset-password',
  validate(
    rule.requiredString('body.token', 'Reset token', 10, 200),
    rule.password('body.password', 'New password')
  ),
  controller.resetPasswordWithToken
);

router.get('/me', requireAuth, controller.me);
router.get('/profile', requireAuth, controller.getProfile);

router.patch(
  '/profile',
  requireAuth,
  validate(
    rule.requiredString('body.name', 'Full name', 2, 80),
    rule.email('body.email'),
    rule.optionalString('body.phone', 'Phone number', 30),
    rule.optionalString('body.department', 'Department', 80),
    rule.optionalString('body.studentId', 'Student ID', 40),
    rule.optionalString('body.avatarUrl', 'Avatar URL', 300)
  ),
  controller.updateMyProfile
);

router.patch(
  '/password',
  requireAuth,
  validate(
    rule.requiredString('body.currentPassword', 'Current password'),
    rule.password('body.newPassword', 'New password')
  ),
  controller.updateMyPassword
);

router.post('/resend-verification', requireAuth, controller.resendVerificationEmail);

router.get(
  '/mailbox',
  requireAuth,
  validate(rule.optionalInteger('query.limit', 'Limit', 1, 100)),
  controller.myMailbox
);

export default router;
