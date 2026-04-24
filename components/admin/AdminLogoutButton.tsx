'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AdminLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await fetch('/api/admin/logout', { method: 'POST' });
        router.replace('/admin');
      }}
      className="rounded-xl bg-[var(--color-dark)] px-4 py-2 text-sm font-semibold text-[var(--color-cream)] transition hover:bg-[var(--color-tan)] disabled:opacity-70"
    >
      {loading ? 'Signing out...' : 'Sign Out'}
    </button>
  );
}
