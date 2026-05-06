'use client';

import { useState, useEffect, CSSProperties } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import CountdownTimer from './CountdownTimer';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

// ─── CSS variable fallbacks (guarantees colours on LAN / 192.168.x.x) ────────
const C = {
  dark:       'var(--color-dark,        #66371B)',
  cream:      'var(--color-cream,       #F7F1E1)',
  tan:        'var(--color-tan,         #8A6240)',
  pale:       'var(--color-pale,        #E8DCC8)',
  muted:      'var(--color-muted,       #9B7A5C)',
  lightCream: 'var(--color-light-cream, #F0E8D8)',
} as const;

// ─── Navigation Structure ────────────────────────────────────────────────────
interface SubNavItem {
  href: string;
  label: string;
  desc: string;
}

interface NavItem {
  href?: string;
  label: string;
  external?: boolean;
  children?: SubNavItem[];
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Home' },
  {
    label: 'About',
    children: [
      { href: '/about',        label: 'Our Story',    desc: 'The heart behind the mat' },
      { href: '/instructors',  label: 'Instructors',  desc: 'Meet your guides' },
      { href: '/testimonials', label: 'Testimonials', desc: 'What the community says' },
    ],
  },
  { href: '/events', label: 'Events & Tickets' },
  {
    label: 'Explore',
    children: [
      { href: '/blog',        label: 'Wellness Tips', desc: 'Articles for mind & body' },
      { href: '/meditations', label: 'Meditations',   desc: 'Guided audio sessions' },
      { href: '/gallery',     label: 'Gallery',       desc: 'Moments from the park' },
    ],
  },
  { href: '/shop',      label: 'Shop' },
  { href: '/contact',   label: 'Contact' },
];

// ─── Dropdown ─────────────────────────────────────────────────────────────────
type DropdownItem = { href: string; label: string; desc: string };

function Dropdown({
  items,
  onClose,
}: {
  items: DropdownItem[];
  onClose: () => void;
}) {
  return (
    <div className="relative w-64">
      {/* Arrow tip */}
      <div
        className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 rounded-tl-sm"
        style={{
          backgroundColor: C.cream,
          borderLeft: `1px solid ${C.pale}`,
          borderTop: `1px solid ${C.pale}`,
        }}
      />
      <div
        className="relative rounded-2xl shadow-xl overflow-hidden"
        style={{ backgroundColor: C.lightCream, border: `1px solid ${C.pale}` }}
      >
        <div
          className="h-1 w-full"
          style={{ background: `linear-gradient(to right, ${C.dark}, ${C.tan}, ${C.dark})` }}
        />
        <div className="p-2">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className="group flex items-start gap-3 px-3 py-3 rounded-xl transition-colors duration-150"
              style={{ color: C.dark }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = C.cream)
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = 'transparent')
              }
            >
              <span
                className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                style={{ backgroundColor: C.tan }}
              />
              <div>
                <p className="text-sm font-semibold leading-tight" style={{ color: C.dark }}>
                  {item.label}
                </p>
                <p className="text-xs mt-0.5 leading-snug" style={{ color: C.muted }}>
                  {item.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Mobile Drawer ────────────────────────────────────────────────────────────
function MobileMenu({
  isOpen,
  onClose,
  pathname,
}: {
  isOpen: boolean;
  onClose: () => void;
  pathname: string;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[80] backdrop-blur-sm transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          backgroundColor: 'rgba(102,55,27,0.30)',
        }}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-[90] w-80 max-w-[88vw] flex flex-col shadow-2xl transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
        }`}
        style={{
          backgroundColor: '#F7F1E1',
        }}
      >
        {/* Header — close button only */}
        <div
          className="flex items-center justify-end px-6 py-5"
          style={{ borderBottom: '1px solid #E8DCC8' }}
        >
          <button
            onClick={onClose}
            type="button"
            aria-label="Close menu"
            className="w-11 h-11 flex items-center justify-center rounded-full"
            style={{
              backgroundColor: '#E8DCC8',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              userSelect: 'none',
              cursor: 'pointer',
            } as CSSProperties}
          >
            <svg
              className="w-4 h-4"
              style={{ color: '#66371B', pointerEvents: 'none' }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            if ('children' in item) {
              const isExpanded = expanded === item.label;
              return (
                <div key={item.label}>
                  <button
                    onClick={() => setExpanded(isExpanded ? null : item.label)}
                    type="button"
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium"
                    style={{
                      color: '#66371B',
                      backgroundColor: 'transparent',
                      touchAction: 'manipulation',
                      WebkitTapHighlightColor: 'transparent',
                      userSelect: 'none',
                      cursor: 'pointer',
                    } as CSSProperties}
                  >
                    <span style={{ pointerEvents: 'none' }}>{item.label}</span>
                    <svg
                      className="w-4 h-4"
                      style={{
                        color: '#66371B',
                        pointerEvents: 'none',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                      }}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {isExpanded && (
                    <div
                      className="ml-4 mt-1 space-y-1 pl-3 pb-2"
                      style={{ borderLeft: '2px solid rgba(138,98,64,0.2)' }}
                    >
                      {(item.children ?? []).map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={onClose}
                          className="block px-3 py-2.5 rounded-lg text-sm"
                          style={{
                            color: pathname === child.href ? '#8A6240' : '#66371B',
                            backgroundColor:
                              pathname === child.href ? '#E8DCC8' : 'transparent',
                            fontWeight: pathname === child.href ? 600 : 400,
                            touchAction: 'manipulation',
                          }}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href || '#'}
                onClick={onClose}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noopener noreferrer" : undefined}
                className="block px-4 py-3 rounded-xl text-sm font-medium"
                style={{
                  color: pathname === item.href ? '#8A6240' : '#66371B',
                  backgroundColor: pathname === item.href ? '#E8DCC8' : 'transparent',
                  fontWeight: pathname === item.href ? 600 : 500,
                  touchAction: 'manipulation',
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* CTA */}
        <div className="px-4 py-5" style={{ borderTop: '1px solid #E8DCC8' }}>
          <Link
            href="/classes"
            onClick={onClose}
            className="block w-full text-center py-3 px-4 rounded-xl text-sm font-semibold"
            style={{
              backgroundColor: '#66371B',
              color: '#F7F1E1',
              boxShadow: '0 4px 14px rgba(102,55,27,0.25)',
            }}
          >
            Join our classes
          </Link>
        </div>
      </div>
    </>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [announcement, setAnnouncement] = useState<{
    enabled: boolean;
    text: string;
    linkText: string;
    linkUrl: string;
    showCountdown: boolean;
    targetDate: string;
  } | null>(null);
  const pathname = usePathname();

  // Fetch settings
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch('/api/admin/settings?key=home');
        const json = await res.json();
        if (json.data?.announcement) {
          setAnnouncement(json.data.announcement);
        }
      } catch (err) {
        console.error('Failed to fetch navbar settings:', err);
      }
    }
    fetchSettings();
  }, []);

  // Scroll shadow
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body when drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  if (pathname?.startsWith('/admin')) return null;

  const isActive = (href: string) => pathname === href;
  const isGroupActive = (children: { href: string }[]) =>
    children.some((c) => pathname === c.href);
  const openMobileMenu = () => setMobileOpen(true);

  return (
    <>
      {/* ── Inline keyframes for mobile drawer (no framer-motion dependency) ── */}
      <style>{`
        @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>

      {/* ── Announcement Bar ── */}
      {announcement?.enabled && (
        <div
          className="py-2.5 px-4 text-center text-[11px] sm:text-xs font-medium tracking-wide animate-in fade-in slide-in-from-top duration-700"
          style={{
            backgroundColor: 'var(--color-dark, #66371B)',
            color: 'var(--color-cream, #F7F1E1)',
          }}
        >
          {announcement.text}{' '}
          {announcement.showCountdown && announcement.targetDate && (
            <>
              Starts in <CountdownTimer targetDate={announcement.targetDate} />.{' '}
            </>
          )}
          {announcement.linkUrl && (
            <a
              href={announcement.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold border-b border-transparent hover:border-current transition-all duration-200 inline-flex items-center gap-1 ml-1"
            >
              {announcement.linkText || 'Learn more'}
              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
          )}
        </div>
      )}

      {/* ── Main Navbar (plain <nav>, NO motion wrapper) ── */}
      <nav
        className="sticky top-0 z-40"
        style={{
          backgroundColor: '#F7F1E1',
          borderBottom: '1px solid #E8DCC8',
          boxShadow: scrolled
            ? '0 2px 32px 0 rgba(60,50,30,0.10)'
            : '0 1px 0 0 rgba(0,0,0,0.06)',
          transition: 'box-shadow 0.25s ease',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 lg:h-[4.125rem]">

            {/* ── Logo ── */}
            <Link href="/" className="relative flex-shrink-0 group">
              <Image
                src="/images/logos/logo-black.png"
                alt="Yoga in the Park Nairobi"
                width={40}
                height={40}
                className="w-10 h-10 object-contain"
                sizes="40px"
              />
              <div
                className="absolute inset-0 rounded-full scale-0 group-hover:scale-110 transition-transform duration-300 pointer-events-none"
                style={{ backgroundColor: 'rgba(138,98,64,0.15)' }}
              />
            </Link>

            {/* ── Desktop Nav ── */}
            <div className="hidden lg:flex items-center gap-1 ml-auto mr-4">
              {NAV_ITEMS.map((item) => {
                if ('children' in item) {
                  const children = item.children ?? [];
                  const active = isGroupActive(children);
                  return (
                    <div
                      key={item.label}
                      className="relative group"
                    >
                      <button
                        type="button"
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150"
                        style={{
                          color: active ? C.tan : C.dark,
                          backgroundColor:
                            active ? C.pale : 'transparent',
                          touchAction: 'manipulation',
                          WebkitTapHighlightColor: 'transparent',
                          userSelect: 'none',
                          cursor: 'pointer',
                        } as CSSProperties}
                      >
                        <span style={{ pointerEvents: 'none' }}>{item.label}</span>
                        <svg
                          className="w-3 h-3 opacity-60"
                          style={{
                            pointerEvents: 'none',
                            transition: 'transform 0.2s ease, color 0.2s ease',
                          }}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      <div className="pointer-events-none absolute top-full left-1/2 z-50 mt-3 -translate-x-1/2 translate-y-1 opacity-0 transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100">
                        <Dropdown items={children} onClose={() => setMobileOpen(false)} />
                      </div>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href || '#'}
                    onClick={() => {
                      setMobileOpen(false);
                    }}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className="relative flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150"
                    style={{
                      color: isActive(item.href || '') ? C.tan : C.dark,
                      backgroundColor: isActive(item.href || '') ? C.pale : 'transparent',
                    }}
                  >
                    {item.label}
                    {isActive(item.href || '') && (
                      <span
                        className="absolute bottom-1 left-3.5 right-3.5 h-0.5 rounded-full"
                        style={{ backgroundColor: C.tan }}
                      />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* ── Desktop CTA ── */}
            <Link
              href="/classes"
              className="hidden lg:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:-translate-y-px active:translate-y-0"
              style={{
                backgroundColor: C.dark,
                color: C.cream,
                boxShadow: '0 4px 14px rgba(102,55,27,0.25)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = C.tan)}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = C.dark)}
            >
              <span>Join our classes</span>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>

            {/* ── Mobile Hamburger ──
                 Uses a ref + native DOM listener (useEffect above) as the
                 primary touch handler. The onClick is a secondary fallback. */}
            <button
              onClick={openMobileMenu}
              onPointerDown={openMobileMenu}
              onTouchStart={openMobileMenu}
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden ml-auto flex items-center justify-center rounded-xl"
              style={{
                width: 48,
                height: 48,
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
                userSelect: 'none',
                cursor: 'pointer',
                border: 'none',
                backgroundColor: 'transparent',
              } as CSSProperties}
            >
              {/* All children are pointer-events:none so they cannot steal the tap */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, pointerEvents: 'none' }}>
                <span style={{ width: 20, height: 2, borderRadius: 2, backgroundColor: '#66371B', display: 'block' }} />
                <span style={{ width: 20, height: 2, borderRadius: 2, backgroundColor: '#66371B', display: 'block' }} />
                <span style={{ width: 20, height: 2, borderRadius: 2, backgroundColor: '#66371B', display: 'block' }} />
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* ── Mobile Drawer (NO framer-motion, uses CSS animations) ── */}
      <MobileMenu
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        pathname={pathname}
      />
    </>
  );
};

export default Navbar;