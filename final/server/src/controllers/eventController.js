import { ok, created } from '../utils/response.js';
import {
  listEvents,
  getEvent,
  getCategories,
  getParticipants,
  createEvent,
  updateEvent,
  deleteEvent
} from '../services/eventService.js';

export function index(req, res) {
  ok(res, listEvents(req.query));
}

export function show(req, res) {
  ok(res, { event: getEvent(req.params.id) });
}

export function categories(req, res) {
  ok(res, { categories: getCategories() });
}

export function participants(req, res) {
  ok(res, { participants: getParticipants(req.params.id) });
}

export function store(req, res) {
  created(res, { event: createEvent(req.body, req.user.id) }, 'Event created successfully');
}

export function update(req, res) {
  ok(res, { event: updateEvent(req.params.id, req.body, req.user.id) }, 'Event updated successfully');
}

export function destroy(req, res) {
  ok(res, { result: deleteEvent(req.params.id, req.user.id) }, 'Event deleted successfully');
}
