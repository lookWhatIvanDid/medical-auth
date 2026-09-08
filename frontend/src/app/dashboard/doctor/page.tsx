'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { LogoutButton } from '@/components/logout-button';

export default function DoctorDashboardPage() {
  const { accessToken } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  if (!accessToken) return null;

  return (
    <main>
      <header>
        <h1>Logged in as Doctor</h1>
        <LogoutButton />
      </header>
    </main>
  );
}
