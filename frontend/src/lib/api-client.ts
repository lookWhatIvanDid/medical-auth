import { API_URL } from './env';
import { medicalRecordListSchema, type MedicalRecord } from './schemas';

const REFRESH_URL = `${API_URL}/auth/refresh`;

/** Browser sends the HttpOnly refresh cookie automatically via credentials: 'include'. */
export async function refreshAccessTokenClient(): Promise<string | null> {
  const res = await fetch(REFRESH_URL, { method: 'POST', credentials: 'include' });
  if (!res.ok) return null;
  const body = (await res.json()) as { accessToken: string };
  return body.accessToken;
}

export async function fetchMedicalRecordsClient(
  patientId: string,
  accessToken: string,
): Promise<MedicalRecord[]> {
  const res = await fetch(`${API_URL}/medical-records/patient/${patientId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(res.status === 403 ? 'FORBIDDEN' : `Failed to load medical records: ${res.status}`);
  }
  return medicalRecordListSchema.parse(await res.json());
}

export async function logoutClient(accessToken: string): Promise<void> {
  await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: 'include',
  });
}
