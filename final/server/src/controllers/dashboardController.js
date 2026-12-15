import { ok } from '../utils/response.js';
import { getStudentDashboard, getAdminDashboard } from '../services/dashboardService.js';

export function student(req, res) {
  ok(res, getStudentDashboard(req.user.id));
}

export function admin(req, res) {
  ok(res, getAdminDashboard());
}
