'use client';

import Link from 'next/link';
import { FaHome, FaBug, FaArrowLeft } from 'react-icons/fa';
import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--color-cream)] flex items-center justify-center px-4 py-24">
      <div className="w-full max-w-3xl rounded-[2rem] border border-[var(--color-pale)] bg-white p-10 text-center shadow-[0_30px_80px_rgba(102,55,27,0.14)]">
        <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#DC2626] text-white shadow-lg">
          <FaBug className="h-10 w-10" />
        </div>
        <h1 className="text-6xl font-bold text-[var(--color-dark)]">500</h1>
        <p className="mt-5 text-base leading-8 text-[var(--color-muted)]">
          Something went wrong. Refresh the page or return to the homepage.
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link href="/" className="inline-flex items-center justify-center rounded-full bg-[var(--color-tan)] px-7 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#9e7149]">
            <FaHome className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-full border border-[var(--color-pale)] bg-[var(--color-cream)] px-7 py-3 text-sm font-semibold text-[var(--color-dark)] transition hover:bg-[var(--color-light-cream)]"
          >
            <FaArrowLeft className="mr-2 h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
