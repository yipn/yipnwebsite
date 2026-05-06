'use client';

import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/admin/ui';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service here if needed
    console.error('Admin Panel Error:', error);
  }, [error]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
      <div style={{ background: 'rgba(220, 38, 38, 0.1)', width: 64, height: 64, borderRadius: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
        <AlertCircle size={32} style={{ color: 'var(--color-alert)' }} />
      </div>
      <h2 style={{ fontSize: 24, fontWeight: 500, color: 'var(--color-dark)', margin: '0 0 12px' }}>Something went wrong</h2>
      <p style={{ fontSize: 14, color: 'var(--color-muted)', maxWidth: 400, margin: '0 0 24px' }}>
        We encountered an error while loading this page. Please try again.
      </p>
      {process.env.NODE_ENV === 'development' && (
        <div style={{ background: 'var(--color-white)', padding: 16, borderRadius: 8, border: '1px solid var(--color-pale)', textAlign: 'left', maxWidth: 600, width: '100%', marginBottom: 24, overflowX: 'auto' }}>
          <p style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--color-alert)', margin: 0 }}>{error.message}</p>
        </div>
      )}
      <Button onClick={() => reset()} variant="primary">
        Try Again
      </Button>
    </div>
  );
}
