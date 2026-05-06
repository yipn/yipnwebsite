'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { clientAuth } from '@/lib/firebase/client';
import { FormField, Button, Card } from '@/components/admin/ui';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/me')
      .then((res) => {
        if (res.ok) router.replace('/admin/dashboard');
      })
      .catch(() => {});
  }, [router]);

  function getReadableAuthError(err: unknown): string {
    if (!(err instanceof FirebaseError)) {
      return err instanceof Error ? err.message : 'Unable to sign in.';
    }

    switch (err.code) {
      case 'auth/invalid-credential':
        return 'Invalid email or password.';
      case 'auth/operation-not-allowed':
        return 'Email/password sign-in is not enabled for this Firebase project.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a moment and try again.';
      default:
        return err.message || 'Unable to sign in.';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const credential = await signInWithEmailAndPassword(clientAuth, email, password);
      const idToken = await credential.user.getIdToken();
      const sessionRes = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      if (!sessionRes.ok) {
        const data = await sessionRes.json().catch(() => ({ error: 'Login failed.' }));
        throw new Error(data.error ?? 'Login failed.');
      }

      router.replace('/admin/dashboard');
    } catch (err) {
      setError(getReadableAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)] px-4 py-16 flex items-center justify-center">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <Card className="p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--color-tan)] m-0">Admin Access</p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--color-dark)] m-0" style={{ fontFamily: 'var(--font-heading)' }}>Sign in to YIPN</h1>
          <p className="mt-2 text-[13px] text-[var(--color-muted)] m-0">Use authorized admin credentials to continue.</p>

          <form onSubmit={handleSubmit} style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <FormField
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@yogaintheparknairobi.com"
            />
            <FormField
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />

            {error ? (
              <div style={{ background: 'rgba(220, 38, 38, 0.1)', padding: '10px 14px', borderRadius: 8, borderLeft: '3px solid var(--color-alert)' }}>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--color-alert)' }}>{error}</p>
              </div>
            ) : null}

            <Button
              type="submit"
              loading={loading}
              variant="primary"
              style={{ marginTop: 8 }}
            >
              Sign in to Admin
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
