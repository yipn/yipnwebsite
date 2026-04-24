'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { clientAuth } from '@/lib/firebase/client';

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
    <div className="min-h-screen bg-[var(--color-cream)] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-[var(--color-pale)] bg-white p-8 shadow-[0_20px_60px_rgba(102,55,27,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-tan)]">Admin Access</p>
        <h1 className="mt-3 text-3xl font-bold text-[var(--color-dark)]">Sign in</h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">Use authorized admin credentials to continue.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[var(--color-dark)]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--color-tan)]"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[var(--color-dark)]">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--color-tan)]"
            />
          </label>

          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[var(--color-dark)] px-4 py-2.5 text-sm font-semibold text-[var(--color-cream)] transition hover:bg-[var(--color-tan)] disabled:opacity-70"
          >
            {loading ? 'Signing in...' : 'Sign in to Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
