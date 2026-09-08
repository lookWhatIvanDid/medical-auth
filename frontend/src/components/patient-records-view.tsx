'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from './auth-provider';
import { fetchMedicalRecordsClient, refreshAccessTokenClient } from '@/lib/api-client';

interface PatientRecordsViewProps {
  patientId: string;
}

export function PatientRecordsView({ patientId }: PatientRecordsViewProps) {
  const { accessToken, setAccessToken } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ['medical-records', patientId],
    queryFn: async () => {
      // A hard page reload wipes in-memory state, so the client may need to
      // mint its own access token via the httpOnly refresh cookie even
      // though the server already prefetched this same query once.
      let token = accessToken;
      if (!token) {
        token = await refreshAccessTokenClient();
        if (!token) throw new Error('UNAUTHORIZED');
        setAccessToken(token);
      }
      return fetchMedicalRecordsClient(patientId, token);
    },
  });

  if (isLoading) return <p>Loading medical history…</p>;
  if (error) return <p role="alert">Unable to load medical records.</p>;

  return (
    <ul>
      {data?.map((record) => (
        <li key={record.id}>
          <p>
            <strong>Symptoms:</strong> {record.symptoms}
          </p>
          <p>
            <strong>Diagnosis:</strong> {record.diagnosis}
          </p>
          <p>
            <strong>Treatment plan:</strong> {record.treatmentPlan}
          </p>
          <p>
            <small>{record.createdAt.toLocaleString()}</small>
          </p>
        </li>
      ))}
    </ul>
  );
}
