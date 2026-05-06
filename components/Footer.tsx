'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { FaCheckCircle, FaWhatsapp } from 'react-icons/fa';
import {
  WHATSAPP_COMMUNITY_URL,
  CONTACT_EMAIL,
  PARTNERSHIP_EMAIL
} from '@/lib/constants';

// ─── CSS variable fallbacks (guarantees colours on LAN / 192.168.x.x) ────────
const C = {
  dark: 'var(--color-dark,        #66371B)',
  cream: 'var(--color-cream,       #F7F1E1)',
  tan: 'var(--color-tan,         #8A6240)',
  pale: 'var(--color-pale,        #E8DCC8)',
  muted: 'var(--color-muted,       #9B7A5C)',
  lightCream: 'var(--color-light-cream, #F0E8D8)',
} as const;

// Convenience rgba helpers
const creamAlpha = (a: number) => `rgba(247,241,225,${a})`;
const darkAlpha = (a: number) => `rgba(102,55,27,${a})`;

// ─── Data ─────────────────────────────────────────────────────────────────────
const FOOTER_LINKS = [
  {
    heading: 'Explore',
    links: [
      { href: '/events', label: 'Events & Tickets' },
      { href: '/shop', label: 'Merchandise' },
      { href: '/gallery', label: 'Gallery' },
      { href: WHATSAPP_COMMUNITY_URL, label: 'Community', external: true },
    ],
  },
  {
    heading: 'Wellness',
    links: [
      { href: '/blog', label: 'Wellness Tips' },
      { href: '/meditations', label: 'Meditations' },
      { href: '/testimonials', label: 'Testimonials' },
      { href: '/about', label: 'Our Mission' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { href: '/about', label: 'About Us' },
      { href: '/instructors', label: 'Instructors' },
      { href: '/contact', label: 'Contact' },
      { href: '/faq', label: 'FAQ' },
    ],
  },
];

const SOCIALS = [
  {
    label: 'Instagram',
    href: 'https://instagram.com/yogaintheparknairobi',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
      </svg>
    ),
  },
  {
    label: 'Pinterest',
    href: 'https://www.pinterest.com/yogaintheparknairobi/?invite_code=64bedc3988444f9baa03fe20c7',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.965 1.406-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146 1.124.347 2.317.535 3.554.535 6.607 0 11.985-5.365 11.985-11.987C24.02 5.367 18.624 0 12.017 0z" />
      </svg>
    ),
  },
  {
    label: 'Threads',
    href: 'https://www.threads.net/@yogaintheparknairobi',
    icon: (
      <svg viewBox="0 0 878 1000" fill="currentColor" className="w-4 h-4">
        <path d="M446.7,1000h-0.3c-149.2-1-263.9-50.2-341-146.2C36.9,768.3,1.5,649.4,0.3,500.4v-0.7c1.2-149.1,36.6-267.9,105.2-353.4C182.5,50.2,297.3,1,446.4,0h0.3h0.3c114.4,0.8,210.1,30.2,284.4,87.4c69.9,53.8,119.1,130.4,146.2,227.8l-85,23.7c-46-165-162.4-249.3-346-250.6c-121.2,0.9-212.9,39-272.5,113.2C118.4,271,89.6,371.4,88.5,500c1.1,128.6,29.9,229,85.7,298.5c59.6,74.3,151.3,112.4,272.5,113.2c109.3-0.8,181.6-26.3,241.7-85.2c68.6-67.2,67.4-149.7,45.4-199.9c-12.9-29.6-36.4-54.2-68.1-72.9c-8,56.3-25.9,101.9-53.5,136.3c-36.9,45.9-89.2,71-155.4,74.6c-50.1,2.7-98.4-9.1-135.8-33.4c-44.3-28.7-70.2-72.5-73-123.5c-2.7-49.6,17-95.2,55.4-128.4c36.7-31.7,88.3-50.3,149.3-53.8c44.9-2.5,87-0.5,125.8,5.9c-5.2-30.9-15.6-55.5-31.2-73.2c-21.4-24.4-54.5-36.8-98.3-37.1c-0.4,0-0.8,0-1.2,0c-35.2,0-83,9.7-113.4,55L261.2,327c40.8-60.6,107-94,186.6-94c0.6,0,1.2,0,1.8,0c133.1,0.8,212.4,82.3,220.3,224.5c4.5,1.9,9,3.9,13.4,5.9c62.1,29.2,107.5,73.4,131.4,127.9c33.2,75.9,36.3,199.6-64.5,298.3C673.1,965,579.6,999.1,447,1000L446.7,1000L446.7,1000z M488.5,512.9c-10.1,0-20.3,0.3-30.8,0.9c-76.5,4.3-124.2,39.4-121.5,89.3c2.8,52.3,60.5,76.6,116,73.6c51-2.7,117.4-22.6,128.6-154.6C552.6,516,521.7,512.9,488.5,512.9z" />
      </svg>
    ),
  },
  {
    label: 'WhatsApp',
    href: WHATSAPP_COMMUNITY_URL,
    icon: <FaWhatsapp className="w-4 h-4" />,
  },
];

// ─── Newsletter Section ───────────────────────────────────────────────────────
function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;

    setStatus('loading');
    setMessage('');

    try {
      const res = await fetch('/api/course/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || data.message || 'Something went wrong');

      setStatus('success');
      setMessage(data.message || 'Day 1 is in your inbox! ✨');
      setEmail('');
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message);
    }
  };

  return (
    <div
      className="relative overflow-hidden rounded-2xl px-6 py-8 md:px-10 md:py-10"
      style={{ backgroundColor: C.cream }}
    >
      {/* Decorative blobs */}
      <div
        className="absolute -top-10 -right-10 w-48 h-48 rounded-full"
        style={{ backgroundColor: darkAlpha(0.08) }}
      />
      <div
        className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full"
        style={{ backgroundColor: darkAlpha(0.05) }}
      />

      <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs uppercase tracking-widest font-semibold mb-1" style={{ color: C.muted }}>
            Free 5-Day Course
          </p>
          <h3 className="text-xl md:text-2xl font-bold leading-snug" style={{ color: C.dark }}>
            Feel calmer in 5 days — without long meditation sessions
          </h3>
          <p className="text-sm mt-2" style={{ color: C.muted }}>
            Join a free 5-day email course that helps you reduce stress, clear your mind, and build a simple daily routine — even if you’ve never tried mindfulness before.
          </p>
          <p className="text-[11px] mt-2 opacity-70" style={{ color: C.muted }}>
            Plus get weekly tips, session updates, and real stories from our community.
          </p>
        </div>

        <form onSubmit={handleSubscribe} className="flex w-full md:w-auto flex-col sm:flex-row gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === 'loading'}
            placeholder="your@email.com"
            className="w-full sm:flex-1 md:w-64 px-6 py-3 rounded-full text-sm outline-none transition-all shadow-inner"
            style={{
              backgroundColor: darkAlpha(0.06),
              border: `1px solid ${status === 'error' ? 'rgba(239, 68, 68, 0.4)' : darkAlpha(0.08)}`,
              color: C.dark,
              opacity: status === 'loading' ? 0.6 : 1,
            }}
            required
          />
          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full sm:w-auto px-8 py-3 rounded-full text-sm font-bold transition-all shadow-md hover:shadow-lg active:scale-95 flex items-center justify-center"
            style={{
              backgroundColor: C.dark,
              color: C.cream,
              opacity: status === 'loading' ? 0.8 : 1
            }}
            onMouseEnter={(e) => {
              if (status !== 'loading') e.currentTarget.style.backgroundColor = C.tan;
            }}
            onMouseLeave={(e) => {
              if (status !== 'loading') e.currentTarget.style.backgroundColor = C.dark;
            }}
          >
            {status === 'success' ? 'Subscribed!' : 'Start Free Course'}
          </button>
        </form>
      </div>

      {status === 'success' && (
        <p className="relative z-10 text-[11px] font-semibold mt-3 flex items-center gap-1.5 text-green-600">
          <FaCheckCircle size={12} />
          {message}
        </p>
      )}

      {status === 'error' && (
        <p className="relative z-10 text-[11px] font-semibold mt-3 flex items-center gap-1.5" style={{ color: '#EF4444' }}>
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
          {message}
        </p>
      )}
    </div>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;
  return (
    <footer style={{ backgroundColor: C.dark, color: C.cream }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">

        <div>
          <Newsletter />
        </div>

        {/* ── Main Grid ── */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">

          {/* Brand Column — spans 2 cols on lg */}
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="flex items-center gap-3 group w-fit">
              <div className="relative">
                <Image
                  src="/images/logos/logo-white.png"
                  alt="YIPN Logo"
                  width={40}
                  height={40}
                  className="w-10 h-10 object-contain opacity-95"
                  sizes="40px"
                />
                <div
                  className="absolute inset-0 rounded-full scale-0 group-hover:scale-125 transition-transform duration-300"
                  style={{ backgroundColor: creamAlpha(0.2) }}
                />
              </div>
              <div>
                <p className="text-sm font-bold leading-none tracking-tight" style={{ color: C.cream }}>
                  Yoga in the Park
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-widest mt-0.5" style={{ color: C.tan }}>
                  Nairobi™
                </p>
              </div>
            </Link>

            <p className="text-sm leading-relaxed max-w-xs" style={{ color: creamAlpha(0.8) }}>
              Building community through wellness, mindfulness, and a deep connection
              with nature — one session at a time, right here in Nairobi.
            </p>

            {/* Contact info */}
            <div className="space-y-2.5 text-sm">
              {[
                {
                  href: `mailto:${CONTACT_EMAIL}`,
                  text: CONTACT_EMAIL,
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  ),
                },
                {
                  href: `mailto:${PARTNERSHIP_EMAIL}`,
                  text: PARTNERSHIP_EMAIL,
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  ),
                },
                {
                  href: 'tel:+254733334041',
                  text: '+254 733 334 041',
                  icon: (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  ),
                },
              ].map(({ href, text, icon }) => (
                <a
                  key={href}
                  href={href}
                  className="flex items-center gap-2.5 transition-colors"
                  style={{ color: creamAlpha(0.8) }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = C.tan)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = creamAlpha(0.8))}
                >
                  <span
                    className="w-7 h-7 flex items-center justify-center rounded-lg flex-shrink-0"
                    style={{ backgroundColor: creamAlpha(0.1) }}
                  >
                    {icon}
                  </span>
                  {text}
                </a>
              ))}

              {/* Location (non-link) */}
              <div className="flex items-center gap-2.5" style={{ color: creamAlpha(0.8) }}>
                <span
                  className="w-7 h-7 flex items-center justify-center rounded-lg flex-shrink-0"
                  style={{ backgroundColor: creamAlpha(0.1) }}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </span>
                Nairobi, Kenya
              </div>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-4 pt-1">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex items-center transition-all duration-200 hover:-translate-y-0.5"
                  style={{ color: C.cream }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = C.tan)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = C.cream)}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link Columns */}
          {FOOTER_LINKS.map((col, i) => (
            <div key={col.heading} className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest" style={{ color: creamAlpha(0.8) }}>
                {col.heading}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      target={(link as any).external ? "_blank" : undefined}
                      rel={(link as any).external ? "noopener noreferrer" : undefined}
                      className="group flex items-center gap-1.5 text-sm transition-colors duration-150"
                      style={{ color: C.cream }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = C.tan)}
                      onMouseLeave={(e) => (e.currentTarget.style.color = C.cream)}
                    >
                      <span
                        className="w-0 overflow-hidden group-hover:w-3 transition-all duration-200"
                        style={{ color: C.tan }}
                      >
                        →
                      </span>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Divider + Bottom Bar ── */}
        <div>
          <div
            className="mt-14 pt-7 flex flex-col sm:flex-row items-center justify-between gap-4"
            style={{ borderTop: `1px solid ${creamAlpha(0.2)}` }}
          >
            <p className="text-xs" style={{ color: creamAlpha(0.75) }}>
              © {new Date().getFullYear()} Yoga in the Park Nairobi™. All rights reserved.
            </p>

            <div className="flex items-center gap-5">
              {[
                { href: '/privacy', label: 'Privacy Policy' },
                { href: '/terms', label: 'Terms of Use' },
                { href: '/cookies', label: 'Cookies' },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-xs transition-colors"
                  style={{ color: creamAlpha(0.75) }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = C.tan)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = creamAlpha(0.75))}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Scroll to top */}
            <a
              href="#top"
              aria-label="Scroll back to top of page"
              className="flex items-center gap-1.5 text-xs transition-colors group"
              style={{ color: creamAlpha(0.75) }}
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = C.tan)}
              onMouseLeave={(e) => (e.currentTarget.style.color = creamAlpha(0.75))}
            >
              Back to top
              <span
                className="w-5 h-5 flex items-center justify-center rounded-full transition-colors"
                style={{ border: `1px solid ${creamAlpha(0.3)}` }}
              >
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                </svg>
              </span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}