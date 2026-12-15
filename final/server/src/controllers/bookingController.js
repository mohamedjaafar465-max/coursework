import { ok, created } from '../utils/response.js';
import { listBookings, getBooking, createBooking, cancelBooking } from '../services/bookingService.js';

export function index(req, res) {
  ok(res, listBookings(req.user, req.query));
}

export function show(req, res) {
  ok(res, { booking: getBooking(req.params.id, req.user) });
}

export function store(req, res) {
  created(
    res,
    { booking: createBooking(req.user.id, req.body.eventId, req.body.notes) },
    'You are registered for this event'
  );
}

export function cancel(req, res) {
  ok(res, { booking: cancelBooking(req.params.id, req.user) }, 'Booking cancelled successfully');
}
