# TECHNICAL SPECIFICATION (AI GENERATION PROMPT)
## Project: SafeTeleHealth — Secure Telemedicine Platform

You are a Lead Fullstack Architect specializing in information security, strict TypeScript, and modern web technologies. Your task is to design and write the codebase for a highly secure medical web application based on the requirements provided below.

---

### 1. CORE TECHNOLOGY STACK
*   **Frontend & SSR:** Next.js 14 (App Router), React 18.
*   **State Management & Caching:** TanStack React Query v5 (with SSR hydration via `<HydrationBoundary>`).
*   **Language:** TypeScript (configured with strict compiler flags: `strict: true`, `noImplicitAny: true`, `exactOptionalPropertyTypes: true` in `tsconfig.json`).
*   **Runtime Validation:** Zod.
*   **Backend (Dedicated API Server):** Node.js v22+ (built using NestJS or Fastify).
*   **Database & ORM:** PostgreSQL + Drizzle ORM (or Prisma) for strictly typed SQL queries.
*   **Session Store & Cache:** Redis.

---

### 2. SECURITY ARCHITECTURE (HIGHEST PRIORITIES)

#### A. Authentication & Session Management
1.  **Dual-token System:** Token-based authorization using a short-lived JWT Access Token (stored strictly in client memory/state) + a long-lived Refresh Token.
2.  **Cookie Protection:** The Refresh Token must be set by the server only via `HttpOnly`, `Secure`, and `SameSite=Strict` cookies to fully mitigate XSS and CSRF vectors.
3.  **Instant Session Revocation:** Active tokens/sessions must be registered in Redis. Upon Logout or a password change, the session must be completely invalidated inside Redis.
4.  **Two-Factor Authentication (2FA):** A second factor using TOTP (implemented via the `otplib` library) is strictly mandatory for accounts with the `DOCTOR` role.

#### B. Access Control & Cryptography (Data Security)
1.  **ABAC (Attribute-Based Access Control):** Row-level data restriction. A doctor can access a patient's `MedicalRecord` ONLY if an active or completed `Appointment` relationship exists between that specific doctor and patient. Otherwise, the backend must immediately return `403 Forbidden`.
2.  **Field-Level Encryption (Data at Rest):** The `diagnosis` and `treatmentPlan` fields in the `MedicalRecord` table must be encrypted on the Node.js application layer before saving to PostgreSQL. Use the **AES-256-GCM** algorithm (with a unique Initialization Vector (IV) and authentication tag per entry). These fields are stored as encrypted blobs/strings in the DB. Decryption happens on the backend only after passing the ABAC validation checks.
3.  **Network Layer Defense:** The backend must implement `helmet` middleware to enforce secure CSP and HSTS headers, maintain a strict CORS whitelist (allowing only the Next.js origin), and utilize Rate Limiting on authentication endpoints.

---

### 3. DATABASE SCHEMA (CORE ENTITIES)
*   **User:** id (UUID), email, passwordHash (hashed via `argon2id`), role (`PATIENT`, `DOCTOR`, `ADMIN`), twoFactorSecret (encrypted string), createdAt.
*   **PatientProfile:** id (UUID), userId (FK), fullName, dateOfBirth.
*   **DoctorProfile:** id (UUID), userId (FK), fullName, specialization, licenseNumber, isVerified (Boolean).
*   **Appointment:** id (UUID), patientId (FK), doctorId (FK), scheduledAt (DateTime), status (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`).
*   **MedicalRecord:** id (UUID), appointmentId (FK), patientId (FK), symptoms (Text), diagnosis (Encrypted Text), treatmentPlan (Encrypted Text), createdAt.

---

### 4. TANSTACK QUERY (REACT QUERY) & NEXT.JS 14 INTEGRATION
1.  **Server-Side Prefetching:** The patient medical history route `/dashboard/patients/[id]` must be a Server Component. It verifies the session, performs a `prefetchQuery` fetching data from the Node.js API on the Next.js server side, and then passes the dehydrated state to the client using `<HydrationBoundary>`.
2.  **Client Configuration:** The client-side `QueryClient` must be initialized inside a React 18 custom provider using `useState` (to prevent cache sharing across isolated SSR requests on the server). Set `refetchOnWindowFocus` to `false` to avoid unintentional exposure of confidential data.
3.  **Secure Logout:** The client-side logout action must execute `queryClient.clear()` to completely purge medical cache data from the browser memory.

---

### EXPECTED OUTPUT
Implement the application logic. Please generate:
1.  The database schema formatted for Prisma or Drizzle ORM.
2.  A cryptographic Node.js module for secure encryption/decryption of the diagnosis fields using `crypto.createCipheriv` (AES-256-GCM).
3.  A Next.js 14 Server Component implementing secure server-side prefetching (`prefetchQuery`) and runtime data validation via Zod.
4.  A React 18 Client Component handling a secure logout with full query cache invalidation.
