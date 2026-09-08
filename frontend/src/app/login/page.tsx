import Link from 'next/link';
import { LoginForm } from '@/components/login-form';
import styles from './page.module.css';

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <h1>Sign in to SafeTeleHealth</h1>
      <LoginForm />
      <Link href="/">Back to home</Link>
    </main>
  );
}
