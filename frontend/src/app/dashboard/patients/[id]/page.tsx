import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { redirect } from 'next/navigation';
import { getServerAccessToken } from '@/lib/server-auth';
import { fetchMedicalRecordsServer } from '@/lib/api-server';
import { makeQueryClient } from '@/lib/query-client';
import { PatientRecordsView } from '@/components/patient-records-view';
import { LogoutButton } from '@/components/logout-button';

interface PatientDetailPageProps {
  params: { id: string };
}

export default async function PatientDetailPage({ params }: PatientDetailPageProps) {
  const accessToken = await getServerAccessToken();
  if (!accessToken) redirect('/login');

  const queryClient = makeQueryClient();
  await queryClient.prefetchQuery({
    queryKey: ['medical-records', params.id],
    queryFn: () => fetchMedicalRecordsServer(params.id, accessToken),
  });

  return (
    <main>
      <header>
        <h1>Patient medical history</h1>
        <LogoutButton />
      </header>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PatientRecordsView patientId={params.id} />
      </HydrationBoundary>
    </main>
  );
}
