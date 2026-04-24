import Link from 'next/link';
import { ReactNode } from 'react';
import AdminLogoutButton from '@/components/admin/AdminLogoutButton';

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/gallery', label: 'Gallery' },
  { href: '/admin/blog', label: 'Blog' },
  { href: '/admin/shop', label: 'Shop' },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--color-cream)] text-[var(--color-dark)]">
      <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="hidden w-64 shrink-0 rounded-3xl border border-[var(--color-pale)] bg-white p-5 shadow-sm md:block">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-tan)]">Admin</p>
          <h1 className="mt-2 text-xl font-bold">YIPN Control</h1>
          <nav className="mt-6 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-[var(--color-light-cream)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-[var(--color-pale)] bg-white px-4 py-3 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">Yoga In The Park Nairobi</p>
              <p className="text-sm font-semibold text-[var(--color-dark)]">Admin Portal</p>
            </div>
            <AdminLogoutButton />
          </div>
          <div className="rounded-3xl border border-[var(--color-pale)] bg-white p-5 shadow-sm sm:p-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
