import Link from 'next/link';
import styles from './page.module.css';

export default function Home() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1>SafeTeleHealth</h1>
        <p>Secure telemedicine platform.</p>

        <div className={styles.ctas}>
          <Link className={styles.primary} href="/login">
            Sign in
          </Link>
        </div>
      </main>
    </div>
  );
}
