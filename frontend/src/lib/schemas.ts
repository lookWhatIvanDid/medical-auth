import { z } from 'zod';

export const medicalRecordSchema = z.object({
  id: z.string().uuid(),
  appointmentId: z.string().uuid(),
  patientId: z.string().uuid(),
  symptoms: z.string(),
  diagnosis: z.string(),
  treatmentPlan: z.string(),
  createdAt: z.coerce.date(),
});
export type MedicalRecord = z.infer<typeof medicalRecordSchema>;

export const medicalRecordListSchema = z.array(medicalRecordSchema);
