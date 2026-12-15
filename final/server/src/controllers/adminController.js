import { ok } from '../utils/response.js';
import { listStudents, getStudent, updateStudent } from '../services/adminService.js';
import { getActivities } from '../services/activityService.js';

export function students(req, res) {
  ok(res, listStudents(req.query));
}

export function studentDetail(req, res) {
  ok(res, getStudent(req.params.id));
}

export function updateStudentAccount(req, res) {
  ok(res, updateStudent(req.params.id, req.body, req.user), 'Student account updated');
}

export function activityLogs(req, res) {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  ok(res, { activities: getActivities({ limit }) });
}
