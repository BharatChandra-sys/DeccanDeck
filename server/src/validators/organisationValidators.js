import { z } from 'zod';
import { ORGANISATION_ROLES } from '../models/Membership.js';
import { paginationFields } from './commonValidators.js';

const title = z.string().trim().max(60);

export const organisationSchema = z.strictObject({ name: z.string().trim().min(2).max(100) });

export const changePersonSchema = z
  .strictObject({ role: z.enum(ORGANISATION_ROLES).optional(), title: title.optional() })
  .refine((changes) => Object.keys(changes).length > 0, 'Provide at least one field to update');

export const createInviteSchema = z.strictObject({
  role: z.enum(['admin', 'employee', 'guest']).default('employee'),
  title: title.default(''),
});

export const inviteTokenSchema = z.strictObject({ token: z.string().min(20).max(100) });

export const listHistorySchema = z.strictObject(paginationFields);
