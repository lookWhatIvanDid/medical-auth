import { API_URL } from './env';
import { medicalRecordListSchema, type MedicalRecord } from './schemas';

export async function fetchMedicalRecordsServer(
  patientId: string,
  accessToken: string,
): Promise<MedicalRecord[]> {
  const res = await fetch(`${API_URL}/medical-records/patient/${patientId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    // Confidential medical data must never be cached by Next's data cache.
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Failed to load medical records: ${res.status}`);
  }
  return medicalRecordListSchema.parse(await res.json());
}
