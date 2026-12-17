import { z } from 'zod';

// bcrypt ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z
  .string()
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'Password is too long');

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2).max(80),
  email,
  password: password
    .refine((value) => value.length >= 8, 'Password must be at least 8 characters')
    .refine(
      (value) => /[A-Za-z]/.test(value) && /\d/.test(value),
      'Password must contain a letter and a number',
    ),
});

export const loginSchema = z.strictObject({ email, password: password.min(1) });
