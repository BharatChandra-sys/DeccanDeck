import { z } from 'zod';
import { paginationFields } from './commonValidators.js';

const name = z.string().trim().min(3).max(100);
const description = z.string().trim().max(1000);

export const createProjectSchema = z.strictObject({ name, description: description.default('') });

export const updateProjectSchema = z
  .strictObject({ name: name.optional(), description: description.optional() })
  .refine((changes) => Object.keys(changes).length > 0, 'Provide at least one field to update');

export const listProjectsSchema = z.strictObject({
  ...paginationFields,
  archived: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export const addMemberSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
