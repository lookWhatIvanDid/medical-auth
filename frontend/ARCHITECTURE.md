# SafeTeleHealth Frontend — Architecture

Next.js 14 (App Router) telemedicine frontend. Shows patient medical records behind auth. Talks to separate backend API (`NEXT_PUBLIC_API_URL`).

## Auth model (read this first)

Two tokens, two storage locations, by design:

- **Refresh token** — long-lived, HttpOnly cookie (`refresh_token`), set by backend. Never touched by JS.
- **Access token** — short-lived, kept only in React state (JS heap), never localStorage/sessionStorage/readable cookie. Lost on page reload by design (XSS can't read heap or steal it via storage/cookie access).

Flow:
1. Login (`login-form.tsx`) POSTs credentials + optional TOTP to `/auth/login`. Backend sets refresh cookie; response body returns access token, stored in `AuthProvider` state.
2. Server Components (e.g. patient detail page) can't read React state, so they mint their own access token per-request via `getServerAccessToken()` — trades the refresh cookie for an access token server-side.
3. Client components that need a token after a reload (state wiped) call `refreshAccessTokenClient()`, same trade but from the browser using `credentials: 'include'`.
4. Logout clears server session, drops the in-memory token, and wipes the React Query cache (`queryClient.clear()`) so decrypted medical data doesn't linger.

## File map

### `src/app/` — routes

- **`layout.tsx`** — root layout. Loads Geist fonts, wraps app in `<Providers>`.
- **`page.tsx`** — default create-next-app landing page (unmodified boilerplate, not part of the product).
- **`login/page.tsx`** — renders `<LoginForm>`.
- **`dashboard/patients/[id]/page.tsx`** — Server Component. Redirects to `/login` if no server-side access token. Otherwise prefetches medical records via `fetchMedicalRecordsServer`, dehydrates the query into a `HydrationBoundary`, and renders `<PatientRecordsView>` (client) + `<LogoutButton>`.

### `src/components/`

- **`providers.tsx`** — top-level client provider tree: `QueryClientProvider` + `AuthProvider` (+ React Query Devtools in dev). `QueryClient` is created via `useState(() => ...)` per mount, not a module singleton — otherwise SSR would leak one user's cache into another's response.
- **`auth-provider.tsx`** — `AuthContext`/`useAuth()`. Holds `accessToken` in `useState` only. Throws if `useAuth()` called outside the provider.
- **`login-form.tsx`** — controlled form: email, password, optional 6-digit TOTP (doctors). Posts to `/auth/login` with `credentials: 'include'`. On success stores access token in context and routes to `/dashboard/patients/{userId}`.
- **`logout-button.tsx`** — calls `logoutClient()`, clears access token, clears entire React Query cache, routes to `/login`.
- **`patient-records-view.tsx`** — client component, `useQuery(['medical-records', patientId])`. If no in-memory access token (e.g. after hard reload), silently calls `refreshAccessTokenClient()` first even though the server already prefetched this same query — the server's prefetch doesn't survive a client remount without a token. Renders loading / error / list states.

### `src/lib/`

- **`env.ts`** — `API_URL`, from `NEXT_PUBLIC_API_URL` env var, defaults to `http://localhost:3000`.
- **`schemas.ts`** — Zod schema `medicalRecordSchema` / `medicalRecordListSchema` and inferred `MedicalRecord` type. Single source of truth for the shape of a medical record; both server and client fetchers validate responses against it.
- **`query-client.ts`** — `makeQueryClient()` factory shared by server prefetch and client provider so cache/staleness behavior matches on both sides of hydration. `staleTime: 30s`, `refetchOnWindowFocus: false` (don't silently refetch confidential data on tab focus).
- **`api-client.ts`** — browser-side fetchers, all `credentials: 'include'`: `refreshAccessTokenClient()` (trade refresh cookie for access token), `fetchMedicalRecordsClient()` (Bearer auth, validates via schema, throws `'FORBIDDEN'` on 403), `logoutClient()`.
- **`api-server.ts`** — `fetchMedicalRecordsServer()`, same shape as the client version but for Server Components; forces `cache: 'no-store'` so Next's data cache never persists PHI.
- **`server-auth.ts`** — `getServerAccessToken()`. Reads the `refresh_token` HttpOnly cookie from the incoming request (via `next/headers`), exchanges it for an access token server-side. Returns `null` if no cookie or exchange fails.

## Key invariants (don't break these)

- Access token must never be written to storage or a JS-readable cookie — only `AuthProvider` state.
- Medical record fetches (client and server) must stay `cache: 'no-store'` / non-persisted — PHI.
- `makeQueryClient()` must stay a factory, never a module-level singleton — SSR cross-request leak risk.
- Logout must call `queryClient.clear()`, not just drop the token.
