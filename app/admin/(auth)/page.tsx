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
    <div className="min-h-screen relative flex items-center justify-center p-6 overflow-hidden bg-[var(--color-dark)]">
      {/* Background Image Layer */}
      <div 
        className="absolute inset-0 z-0 scale-105"
        style={{ 
          backgroundImage: 'url(/admin/login-bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(4px) brightness(0.8)',
        }}
      />
      
      {/* Decorative Gradient Overlay */}
      <div className="absolute inset-0 z-10 bg-gradient-to-tr from-[var(--color-dark)]/40 via-transparent to-black/20" />

      {/* Login Card */}
      <div className="relative z-20 w-full max-w-[440px]">
        <div 
          className="bg-white/80 backdrop-blur-2xl border border-white/30 rounded-[32px] p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)]"
          style={{ transition: 'all 0.3s ease' }}
        >
          {/* Logo / Branding Area */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center mb-6">
              <img src="/images/logos/logo-black.png" alt="YIPN Logo" className="h-16 w-auto" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--color-tan)] m-0">Secure Admin Gateway</p>
            <h1 className="mt-3 text-3xl font-bold text-[var(--color-dark)] m-0" style={{ fontFamily: 'var(--font-heading)', letterSpacing: '-0.03em' }}>
              Welcome Back
            </h1>
            <p className="mt-2 text-[14px] text-[var(--color-muted)] font-medium">
              Authorized access only.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[var(--color-dark)] uppercase tracking-wider px-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yipn.com"
                className="w-full h-12 bg-white/50 border border-white/40 rounded-xl px-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50 focus:border-[var(--color-accent)] transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[var(--color-dark)] uppercase tracking-wider px-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 bg-white/50 border border-white/40 rounded-xl px-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50 focus:border-[var(--color-accent)] transition-all"
              />
            </div>

            {error ? (
              <div className="bg-red-500/10 border-l-4 border-red-500 p-4 rounded-lg animate-in slide-in-from-top-2 duration-300">
                <p className="text-[13px] text-red-600 font-medium leading-relaxed">{error}</p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 mt-4 bg-[var(--color-dark)] hover:bg-black text-white font-bold rounded-xl shadow-xl shadow-black/10 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign in to Dashboard</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Info */}
          <div className="mt-10 pt-8 border-t border-[var(--color-pale)]/50 text-center">
            <p className="text-[12px] text-[var(--color-muted)]">
              &copy; {new Date().getFullYear()} Yoga in the Park Nairobi
            </p>
          </div>
        </div>
      </div>

      {/* Animation Styles */}
      <style jsx>{`
        .animate-in {
          animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
