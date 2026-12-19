import { z } from 'zod';
import { LEVELS } from '../models/Issue.js';
import { MAX_PAGE, PAGE_SIZE } from '../services/githubClient.js';
import { objectIdSchema } from './commonValidators.js';

const repo = z
  .string()
  .trim()
  .max(200)
  .transform((value) =>
    value
      .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
      .replace(/[?#].*$/, '')
      .replace(/^([^/]+\/[^/]+)\/.*$/, '$1')
      .replace(/\.git$/i, ''),
  )
  .refine(
    (value) => /^[a-z\d](?:[a-z\d-]{0,38})\/(?!\.{1,2}$)[\w.-]{1,100}$/i.test(value),
    'Write it as owner/repository, or paste the GitHub link',
  );

const searchFields = {
  repo,
  search: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
};

export const callbackSchema = z.object({
  code: z.string().min(1).max(200),
  state: z.string().min(1).max(200),
});

export const previewSchema = z.strictObject(searchFields);

export const importSchema = z.strictObject({
  ...searchFields,
  numbers: z.array(z.number().int().positive()).min(1).max(PAGE_SIZE),
  assignee: objectIdSchema.nullable().default(null),
  priority: z.enum(LEVELS).default('MEDIUM'),
  severity: z.enum(LEVELS).default('MEDIUM'),
});
