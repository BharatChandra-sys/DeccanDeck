import { z } from 'zod';
import { objectIdSchema, paginationFields } from './commonValidators.js';
import { issueSort, issueState } from './issueValidators.js';

export const summarySchema = z.strictObject({
  today: z.iso.date().transform((value) => new Date(value)),
});

export const listMyIssuesSchema = z.strictObject({
  ...paginationFields,
  relation: z.enum(['assignee', 'reporter']).default('assignee'),
  state: issueState.optional(),
  sort: issueSort,
});

export const searchSchema = z.strictObject({
  ...paginationFields,
  q: z.string().trim().min(2).max(120),
  sort: issueSort,
});

export const listNotificationsSchema = z.strictObject({
  ...paginationFields,
  unread: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export const markAsReadSchema = z.strictObject({ id: objectIdSchema.optional() });
