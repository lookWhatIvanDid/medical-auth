import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const createMedicalRecordSchema = z.object({
  appointmentId: z.string().uuid(),
  symptoms: z.string().min(1).max(4000),
  diagnosis: z.string().min(1).max(4000),
  treatmentPlan: z.string().min(1).max(4000),
});
export class CreateMedicalRecordDto extends createZodDto(
  createMedicalRecordSchema,
) {}
