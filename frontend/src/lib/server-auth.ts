import { cookies } from 'next/headers';
import { API_URL } from './env';

const REFRESH_COOKIE_NAME = 'refresh_token';

/**
 * Exchanges the incoming request's HttpOnly refresh cookie for a short-lived
 * access token, entirely server-side. This is what lets a Server Component
 * call the authenticated API during SSR even though the access token itself
 * only ever lives in browser memory (never in a cookie, never on disk).
 */
export async function getServerAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (!refreshToken) return null;

  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { Cookie: `${REFRESH_COOKIE_NAME}=${refreshToken}` },
    cache: 'no-store',
  });
  if (!res.ok) return null;

  const body = (await res.json()) as { accessToken: string };
  return body.accessToken;
}
