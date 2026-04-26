'use client';

import Link from 'next/link';
import { ReactNode, useMemo, useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Image as ImageIcon, 
  CalendarDays, 
  Dumbbell, 
  CreditCard, 
  FileText, 
  ShoppingBag, 
  Mail, 
  ChevronDown, 
  Menu,
  Layout,
  Layers,
  X,
  ExternalLink,
  LogOut
} from 'lucide-react';

const NAV = [
  { href: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/shop', label: 'Merchandise', icon: ShoppingBag },
  { href: '/admin/events', label: 'Events', icon: CalendarDays },
  { href: '/admin/classes', label: 'Classes', icon: Dumbbell },
  { href: '/admin/media', label: 'Media Library', icon: Layers },
  { href: '/admin/gallery', label: 'Gallery', icon: ImageIcon },
  { href: '/admin/blog', label: 'Blog', icon: FileText },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Mail },
];

const PAYMENTS_NAV = [
  { href: '/admin/payments/merchandise', label: 'Merchandise' },
  { href: '/admin/payments/tickets', label: 'Tickets' },
  { href: '/admin/payments/classes', label: 'Classes' },
];

function getSectionLabel(pathname: string) {
  if (pathname.includes('/payments/')) return 'Payments';
  const current = NAV.find((item) => pathname.startsWith(item.href));
  return current?.label ?? 'Admin Dashboard';
}

export default function AdminShellClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [paymentsOpen, setPaymentsOpen] = useState(false);
  const section = useMemo(() => getSectionLabel(pathname), [pathname]);

  // Auto-open payments dropdown if active
  useEffect(() => {
    if (pathname.includes('/payments/')) setPaymentsOpen(true);
  }, [pathname]);

  async function signOut() {
    await fetch('/api/admin/session', { method: 'DELETE' });
    router.replace('/admin');
  }

  // Lock body scroll on mobile when menu opens
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
  }, [open]);

  return (
    <div className="admin-root flex min-h-screen w-full bg-[var(--admin-bg)]">
      {/* Overlay for mobile */}
      {open && (
        <div 
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-[270px] transform flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: '#2C1A0D' }}
        aria-label="Admin Navigation"
        role="navigation"
      >
        <div className="p-6">
          <p className="text-[10px] uppercase tracking-[0.4em] mb-1 font-bold text-white/40">Admin Portal</p>
          <div className="flex items-center justify-between">
            <h1 className="admin-serif text-2xl m-0 font-bold tracking-tight text-white">YIPN Control</h1>
            <button className="lg:hidden text-white/50 hover:text-white" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-1 hide-scrollbar">
          {/* Main Links */}
          {NAV.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all group ${
                  isActive 
                    ? 'bg-white/20 text-white shadow-sm' 
                    : 'text-white hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-[var(--admin-accent)]' : 'text-white group-hover:opacity-80 transition-colors'} />
                {item.label}
              </Link>
            );
          })}

          {/* Payments Dropdown */}
          <div className="pt-2">
            <button
              onClick={() => setPaymentsOpen(!paymentsOpen)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                pathname.includes('/payments/') ? 'bg-white/20 text-white shadow-sm' : 'text-white hover:text-white hover:bg-white/10'
              }`}
              aria-expanded={paymentsOpen}
            >
              <div className="flex items-center gap-3">
                <CreditCard size={18} className={pathname.includes('/payments/') ? 'text-[var(--admin-accent)]' : 'text-white group-hover:opacity-80 transition-colors'} />
                Payments
              </div>
              <ChevronDown size={14} className={`transition-transform duration-200 ${paymentsOpen ? 'rotate-180' : ''}`} />
            </button>
            <div 
              className={`overflow-hidden transition-all duration-300 ease-in-out ${paymentsOpen ? 'max-h-[200px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}
            >
              <div className="flex flex-col ml-[38px] pl-3 border-l border-white/10 space-y-1 py-1">
                {PAYMENTS_NAV.map((subItem) => {
                  const isSubActive = pathname === subItem.href;
                  return (
                    <Link
                      key={subItem.href}
                      href={subItem.href}
                      onClick={() => setOpen(false)}
                      className={`text-xs block py-2 px-3 rounded-lg transition-colors ${
                        isSubActive 
                          ? 'bg-white/20 text-white font-semibold' 
                          : 'text-white hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {subItem.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/10">
          <button 
            onClick={signOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300/80 hover:text-red-300 hover:bg-red-400/10 transition-colors"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 max-h-screen overflow-y-auto">
        <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-white/70 backdrop-blur-md border-b border-[var(--admin-border)] transition-all">
          <div className="flex items-center gap-4">
            <button className="lg:hidden text-[var(--admin-text)] hover:opacity-70 transition-opacity" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu size={22} />
            </button>
            <h2 className="text-lg font-bold text-[var(--admin-text)] hidden sm:block">{section}</h2>
          </div>
          <div className="flex items-center gap-3">
            <Link 
              href="/" 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-[7px] min-h-[32px] rounded-lg border border-[var(--admin-border)] bg-gray-50 text-[var(--admin-text-light)] hover:bg-white hover:text-[var(--admin-text)] hover:border-gray-300 transition-all shadow-sm"
            >
              <ExternalLink size={12} />
              <span className="hidden sm:inline">Live Site</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
