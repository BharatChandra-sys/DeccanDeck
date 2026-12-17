import { z } from 'zod';
import { LEVELS, STATUSES } from '../models/Issue.js';
import { objectIdSchema, paginationFields } from './commonValidators.js';

const title = z.string().trim().min(3).max(120);
const description = z.string().trim().max(5000);
const level = z.enum(LEVELS);
const assignee = objectIdSchema.nullable();
const dueDate = z.iso
  .date()
  .transform((value) => new Date(value))
  .nullable();
const version = z.number().int().min(0);

export const createIssueSchema = z.strictObject({
  title,
  description: description.default(''),
  severity: level.default('MEDIUM'),
  priority: level.default('MEDIUM'),
  assignee: assignee.default(null),
  dueDate: dueDate.default(null),
});

export const updateIssueSchema = z
  .strictObject({
    version,
    title: title.optional(),
    description: description.optional(),
    severity: level.optional(),
    priority: level.optional(),
    assignee: assignee.optional(),
    dueDate: dueDate.optional(),
  })
  .refine((input) => Object.keys(input).length > 1, 'Provide at least one field to update');

export const transitionSchema = z.strictObject({
  version,
  status: z.enum(STATUSES),
  reason: z.string().trim().min(3).max(1000).optional(),
});

export const archiveIssueSchema = z.strictObject({ version });

export const listIssuesSchema = z.strictObject({
  ...paginationFields,
  search: z.string().trim().max(120).optional(),
  state: z.enum(['open', 'finished']).optional(),
  status: z.enum(STATUSES).optional(),
  severity: level.optional(),
  priority: level.optional(),
  assignee: z.union([z.literal('unassigned'), objectIdSchema]).optional(),
  archived: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  sort: z.enum(['-createdAt', 'createdAt', '-priority', 'priority']).default('-createdAt'),
});

export const listActivitySchema = z.strictObject(paginationFields);
