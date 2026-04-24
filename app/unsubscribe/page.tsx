'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  // If success or error came from GET redirect
  useEffect(() => {
    if (searchParams.get('success')) {
      setStatus('success');
      setMessage('You have been unsubscribed successfully.');
    } else if (searchParams.get('error')) {
      setStatus('error');
      setMessage('Failed to unsubscribe. Please try again or contact support.');
    }
  }, [searchParams]);

  const handleUnsubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error('Failed to unsubscribe');
      setStatus('success');
      setMessage('You have been unsubscribed successfully.');
    } catch (err) {
      setStatus('error');
      setMessage('Failed to unsubscribe. Please try again or contact support.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F1E1] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center">
        <h1 className="text-3xl font-bold mb-4" style={{ color: '#66371B', fontFamily: "'Cormorant Garamond', serif" }}>
          Unsubscribe
        </h1>
        
        {status === 'success' ? (
          <div className="space-y-6">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-[#9B7A5C]">{message}</p>
            <Link 
              href="/"
              className="inline-block px-8 py-3 bg-[#66371B] text-[#F7F1E1] rounded-xl font-bold transition-transform hover:scale-105"
            >
              Back to Website
            </Link>
          </div>
        ) : (
          <form onSubmit={handleUnsubscribe} className="space-y-6">
            <p className="text-[#9B7A5C] text-sm leading-relaxed">
              We're sorry to see you go! Please confirm your email address below to stop receiving our updates.
            </p>
            
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-4 py-3 rounded-xl border border-[#E8DCC8] outline-none focus:border-[#8A6240] transition-colors"
              required
            />
            
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full py-4 bg-[#66371B] text-[#F7F1E1] rounded-xl font-bold disabled:opacity-50 transition-all hover:bg-[#8A6240]"
            >
              {status === 'loading' ? 'Processing...' : 'Confirm Unsubscribe'}
            </button>
            
            {status === 'error' && (
              <p className="text-red-500 text-xs font-semibold">{message}</p>
            )}
            
            <Link href="/" className="block text-xs text-[#9B7A5C] hover:underline">
              Changed your mind? Return home
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <UnsubscribeContent />
    </Suspense>
  );
}
