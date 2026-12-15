import { ok, created } from '../utils/response.js';
import {
  registerStudent,
  login,
  signToken,
  toPublicUser,
  updateProfile,
  changePassword,
  verifyEmail,
  resendVerification,
  requestPasswordReset,
  resetPassword,
  getMyMailbox
} from '../services/authService.js';

export function register(req, res) {
  const user = registerStudent(req.body);
  created(res, { user, token: signToken(user) }, 'Your account has been created');
}

export function loginUser(req, res) {
  ok(res, login(req.body.email, req.body.password), 'Login successful');
}

export function me(req, res) {
  ok(res, { user: toPublicUser(req.user) });
}

export function getProfile(req, res) {
  ok(res, { user: toPublicUser(req.user) });
}

export function updateMyProfile(req, res) {
  ok(res, { user: updateProfile(req.user.id, req.body) }, 'Profile updated successfully');
}

export function updateMyPassword(req, res) {
  changePassword(req.user.id, req.body);
  ok(res, {}, 'Password changed successfully');
}

export function verifyEmailAddress(req, res) {
  const user = verifyEmail(req.body.token);
  ok(res, { user }, 'Your email address has been verified');
}

export function resendVerificationEmail(req, res) {
  resendVerification(req.user.id);
  ok(res, {}, 'A new verification email has been sent');
}

export function forgotPassword(req, res) {
  requestPasswordReset(req.body.email);
  ok(res, {}, 'If this email belongs to an account, a reset link has been sent');
}

export function resetPasswordWithToken(req, res) {
  resetPassword(req.body.token, req.body.password);
  ok(res, {}, 'Your password has been reset. Please sign in.');
}

export function myMailbox(req, res) {
  ok(res, { messages: getMyMailbox(req.user.id, req.query.limit) }, 'Development mailbox');
}
