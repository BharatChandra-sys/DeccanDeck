import { z } from 'zod';
import { paginationFields } from './commonValidators.js';

export const createCommentSchema = z.strictObject({
  content: z.string().trim().min(1).max(2000),
});

export const listCommentsSchema = z.strictObject(paginationFields);
