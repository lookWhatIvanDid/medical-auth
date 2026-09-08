import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(12).max(128),
  role: z.enum(['PATIENT', 'DOCTOR']).default('PATIENT'),
  fullName: z.string().min(1).max(200),
});
export class RegisterDto extends createZodDto(registerSchema) {}

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  // required only when the account role is DOCTOR (enforced in AuthService, not statically)
  totpCode: z.string().length(6).regex(/^\d+$/).optional(),
});
export class LoginDto extends createZodDto(loginSchema) {}
