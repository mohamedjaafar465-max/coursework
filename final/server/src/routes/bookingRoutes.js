import { Router } from 'express';
import * as controller from '../controllers/bookingController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate, rule } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  validate(
    rule.optionalOneOf('query.status', ['confirmed', 'cancelled'], 'Booking status'),
    rule.optionalInteger('query.eventId', 'Event', 1),
    rule.optionalString('query.search', 'Search term', 100),
    rule.optionalInteger('query.page', 'Page', 1),
    rule.optionalInteger('query.limit', 'Limit', 1, 50)
  ),
  controller.index
);

router.post(
  '/',
  validate(rule.integer('body.eventId', 'Event', 1), rule.optionalString('body.notes', 'Notes', 500)),
  controller.store
);

router.patch('/:id/cancel', controller.cancel);
router.get('/:id', controller.show);

export default router;
