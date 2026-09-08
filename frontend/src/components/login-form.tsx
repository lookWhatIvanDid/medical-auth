'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './auth-provider';
import { API_URL } from '@/lib/env';
import styles from './login-form.module.css';

interface LoginResponse {
  accessToken: string;
  user: { id: string; email: string; role: 'PATIENT' | 'DOCTOR' | 'ADMIN' };
}

export function LoginForm() {
  const { setAccessToken } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // lets the backend set the HttpOnly refresh cookie
        body: JSON.stringify({
          email,
          password,
          ...(totpCode ? { totpCode } : {}),
        }),
      });
      if (!res.ok) {
        setError(res.status === 401 ? 'Invalid credentials or TOTP code.' : 'Login failed.');
        return;
      }
      const body = (await res.json()) as LoginResponse;
      setAccessToken(body.accessToken);
      router.push(
        body.user.role === 'PATIENT'
          ? `/dashboard/patients/${body.user.id}`
          : '/dashboard/doctor',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <label className={styles.label}>
        Email
        <input
          className={styles.input}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
        />
      </label>
      <label className={styles.label}>
        Password
        <input
          className={styles.input}
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </label>
      <label className={styles.label}>
        TOTP code (doctors only)
        <input
          className={styles.input}
          type="text"
          inputMode="numeric"
          pattern="\d{6}"
          value={totpCode}
          onChange={(e) => setTotpCode(e.target.value)}
          autoComplete="one-time-code"
        />
      </label>
      <button type="submit" className={styles.button} disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </button>
      {error && (
        <div role="alert" className={styles.toast}>
          {error}
        </div>
      )}
    </form>
  );
}
