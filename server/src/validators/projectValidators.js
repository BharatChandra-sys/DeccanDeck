import { z } from 'zod';
import { LABEL_COLORS } from '../models/Project.js';
import { ASSIGNABLE_ROLES } from '../services/permissions.js';
import { objectIdSchema, paginationFields } from './commonValidators.js';

const name = z.string().trim().min(3).max(100);
const description = z.string().trim().max(1000);

export const createProjectSchema = z.strictObject({
  name,
  description: description.default(''),
  organisation: objectIdSchema.optional(),
});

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
  role: z.enum(ASSIGNABLE_ROLES).default('member'),
});

const labelName = z.string().trim().min(1).max(30);
const labelColor = z.enum(LABEL_COLORS);

export const createLabelSchema = z.strictObject({ name: labelName, color: labelColor });

export const updateLabelSchema = z
  .strictObject({ name: labelName.optional(), color: labelColor.optional() })
  .refine((changes) => Object.keys(changes).length > 0, 'Provide at least one field to update');

export const changeRoleSchema = z.strictObject({ role: z.enum(ASSIGNABLE_ROLES) });

export const listProjectActivitySchema = z.strictObject({
  ...paginationFields,
  about: z.enum(['issues', 'project']).optional(),
  actor: objectIdSchema.optional(),
});
