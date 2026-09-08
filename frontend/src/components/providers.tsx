'use client';

import { useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { makeQueryClient } from '@/lib/query-client';
import { AuthProvider } from './auth-provider';

export function Providers({ children }: { children: ReactNode }) {
  // useState (not a module-level singleton) so each browser tab/SSR request
  // gets its own QueryClient instance — sharing one across requests on the
  // server would leak one user's cached queries into another's response.
  const [queryClient] = useState(() => makeQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
