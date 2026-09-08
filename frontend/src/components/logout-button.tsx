'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-provider';
import { logoutClient } from '@/lib/api-client';

export function LogoutButton() {
  const queryClient = useQueryClient();
  const { accessToken, setAccessToken } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    if (accessToken) {
      await logoutClient(accessToken);
    }
    setAccessToken(null);
    // Purge every cached query so decrypted medical data doesn't linger in
    // browser memory (React Query cache) past logout.
    queryClient.clear();
    router.push('/login');
  }

  return (
    <button type="button" onClick={handleLogout}>
      Log out
    </button>
  );
}
