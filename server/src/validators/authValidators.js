import { z } from 'zod';

// bcrypt ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z
  .string()
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'Password is too long');

const name = z.string().trim().min(2).max(80);
const newPassword = password
  .refine((value) => value.length >= 8, 'Password must be at least 8 characters')
  .refine(
    (value) => /[A-Za-z]/.test(value) && /\d/.test(value),
    'Password must contain a letter and a number',
  );

export const registerSchema = z.strictObject({ name, email, password: newPassword });

export const loginSchema = z.strictObject({ email, password: password.min(1) });

export const profileSchema = z.strictObject({ name });

export const changePasswordSchema = z.strictObject({
  currentPassword: password.min(1).optional(),
  newPassword,
});
