import { QueryClient, defaultShouldDehydrateQuery } from '@tanstack/react-query';

/**
 * Shared factory for both the server-side prefetch client and the client-side
 * provider client, so cache/staleness behavior stays identical on both sides
 * of hydration.
 */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Confidential medical data: don't silently re-fetch just because the
        // tab regained focus.
        refetchOnWindowFocus: false,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === 'pending',
      },
    },
  });
}
