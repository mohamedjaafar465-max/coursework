import { Router } from 'express';
import * as controller from '../controllers/eventController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate, rule } from '../middleware/validate.js';

const router = Router();
const STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled'];

const eventRules = [
  rule.requiredString('body.title', 'Event title', 3, 120),
  rule.requiredString('body.description', 'Description', 10, 2000),
  rule.integer('body.categoryId', 'Category', 1),
  rule.requiredString('body.location', 'Location', 2, 120),
  rule.isoDate('body.startAt', 'Start date and time'),
  rule.isoDate('body.endAt', 'End date and time'),
  rule.integer('body.capacity', 'Capacity', 1, 10000),
  rule.oneOf('body.status', STATUSES, 'Status'),
  rule.optionalString('body.imageUrl', 'Image URL', 300)
];

router.get(
  '/',
  validate(
    rule.optionalString('query.search', 'Search term', 100),
    rule.optionalInteger('query.category', 'Category', 1),
    rule.optionalOneOf('query.status', STATUSES, 'Status'),
    rule.optionalOneOf('query.date', ['today', 'week', 'month', 'past'], 'Date filter'),
    rule.optionalOneOf('query.sort', ['upcoming', 'newest', 'oldest', 'title', 'seats'], 'Sort'),
    rule.optionalDate('query.dateFrom', 'From date'),
    rule.optionalDate('query.dateTo', 'To date'),
    rule.optionalInteger('query.page', 'Page', 1),
    rule.optionalInteger('query.limit', 'Limit', 1, 50)
  ),
  controller.index
);

router.get('/categories', controller.categories);

router.get('/:id/participants', requireAuth, requireAdmin, controller.participants);
router.get('/:id', controller.show);

router.post('/', requireAuth, requireAdmin, validate(...eventRules), controller.store);
router.put('/:id', requireAuth, requireAdmin, validate(...eventRules), controller.update);
router.delete('/:id', requireAuth, requireAdmin, controller.destroy);

export default router;
