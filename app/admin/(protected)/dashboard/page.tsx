'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FileText, Image as ImageIcon, ShoppingBag, Mail, Plus, TrendingUp } from 'lucide-react';

type Counts = { blogs: number; gallery: number; products: number; editions: number; subscribers: number };

function useCountUp(end: number, duration = 1200) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (end === 0) return;
    let startTime: number;
    let animationFrame: number;
    const animate = (time: number) => {
      if (!startTime) startTime = time;
      // Use easeOutExpo easing for a snappy, smooth finish
      const progress = Math.min((time - startTime) / duration, 1);
      const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(easeOut * end));
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(end); // Ensure we hit the exact end value
      }
    };
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration]);
  return count;
}

const QUICK_LINKS = [
  { label: 'New Gallery Edition', href: '/admin/gallery', icon: <ImageIcon size={20} />, desc: 'Upload a new photo collection' },
  { label: 'New Blog Post', href: '/admin/blog', icon: <FileText size={20} />, desc: 'Publish a wellness article' },
  { label: 'New Product', href: '/admin/shop', icon: <ShoppingBag size={20} />, desc: 'Add a product to the shop' },
  { label: 'New Event', href: '/admin/events', icon: <Plus size={20} />, desc: 'Schedule a yoga session' },
];

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState<Counts>({ blogs: 0, gallery: 0, products: 0, editions: 0, subscribers: 0 });
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState<any[]>([]);
  const [loadingRevenue, setLoadingRevenue] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [blogsRes, galleryRes, productsRes, newsletterRes] = await Promise.all([
          fetch('/api/admin/blog'),
          fetch('/api/admin/gallery'),
          fetch('/api/admin/products'),
          fetch('/api/admin/newsletter'),
        ]);
        if (!mounted) return;
        const blogs = blogsRes.ok ? ((await blogsRes.json()).items?.length ?? 0) : 0;
        const galleryData = galleryRes.ok ? await galleryRes.json() : {};
        const gallery = galleryData.images?.length ?? galleryData.items?.length ?? 0;
        const editions = galleryData.editions?.length ?? 0;
        const products = productsRes.ok ? ((await productsRes.json()).items?.length ?? 0) : 0;
        const subscribers = newsletterRes.ok ? ((await newsletterRes.json()).subscribers?.length ?? 0) : 0;
        setCounts({ blogs, gallery, products, editions, subscribers });
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    
    (async () => {
      try {
        const res = await fetch('/api/admin/payments?type=dashboard');
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        if (mounted) setRevenue(data.items || []);
      } catch (err) {
      } finally {
        if (mounted) setLoadingRevenue(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const STATS = [
    {
      label: 'Products',
      value: counts.products,
      icon: <ShoppingBag size={20} />,
      color: '#7c3aed',
      bg: '#f5f3ff',
      href: '/admin/shop',
    },
    {
      label: 'Blog Posts',
      value: counts.blogs,
      icon: <FileText size={20} />,
      color: '#c9854a',
      bg: '#fff3e8',
      href: '/admin/blog',
    },
    {
      label: 'Subscribers',
      value: counts.subscribers,
      icon: <Mail size={20} />,
      color: '#0ea5e9',
      bg: '#f0f9ff',
      href: '/admin/newsletter',
    },
    {
      label: 'Total Revenue',
      value: revenue.reduce((acc, curr) => acc + curr.products + curr.tickets + curr.classes, 0),
      icon: <TrendingUp size={20} />,
      color: '#059669',
      bg: '#ecfdf5',
      href: '/admin/payments/tickets',
      isCurrency: true
    },
  ];

  function Counter({ value, isCurrency }: { value: number; isCurrency?: boolean }) {
    const count = useCountUp(value);
    return isCurrency ? <>KSh {count.toLocaleString()}</> : <>{count}</>;
  }

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="mb-10">
        <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
          Overview
        </p>
        <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0 flex items-center gap-2">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-[var(--admin-muted)]">
          Here is a high-level summary of your platform's performance today.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {STATS.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="admin-card p-5 group flex flex-col justify-between h-full hover:-translate-y-0.5"
          >
            <div className="flex justify-between items-start mb-4">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                style={{ background: stat.bg, color: stat.color }}
              >
                {stat.icon}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-1 uppercase tracking-wide">{stat.label}</p>
              {loading ? (
                <div className="h-9 w-16 rounded-lg admin-skeleton mt-1" />
              ) : (
                <p className="admin-serif text-4xl text-[var(--admin-text)] m-0 leading-none">
                  <Counter value={stat.value} isCurrency={stat.isCurrency} />
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>

      {/* Main Grid: Revenue & Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Graph */}
        <div className="admin-card p-6 lg:col-span-2">
          <div className="flex justify-between items-center mb-8 flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-[var(--admin-muted)]" size={18} />
              <h2 className="text-base font-bold text-[var(--admin-text)] m-0">Revenue Overview</h2>
            </div>
            <div className="flex gap-4 text-xs font-semibold text-[var(--admin-muted)]">
              <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-[#7c3aed]"/> Products</span>
              <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-[#c9854a]"/> Tickets</span>
              <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-[#059669]"/> Classes</span>
            </div>
          </div>
          
          <div className="flex items-end gap-2 h-[260px] w-full border-b border-[var(--admin-border)] pb-2 pt-4 relative">
            {loadingRevenue ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="admin-skeleton w-full h-[220px] rounded-xl opacity-30" />
              </div>
            ) : revenue.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center flex-col gap-2">
                <TrendingUp size={24} className="text-[var(--admin-muted)] opacity-50" />
                <p className="text-sm font-semibold text-[var(--admin-muted)]">No transaction data yet.</p>
              </div>
            ) : (
              revenue.map(item => {
                const total = item.products + item.tickets + item.classes;
                const maxVal = Math.max(...revenue.map(r => r.products + r.tickets + r.classes), 1000);
                const heightPct = Math.min((total / maxVal) * 100, 100);
                
                const hP = total ? (item.products / total) * 100 : 0;
                const hT = total ? (item.tickets / total) * 100 : 0;
                const hC = total ? (item.classes / total) * 100 : 0;
                const label = new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' });

                return (
                  <div key={item.date} className="flex-1 flex flex-col items-center gap-3 h-full justify-end relative group">
                    <div className="absolute -top-12 bg-white border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-bold px-3 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap pointer-events-none shadow-xl transform group-hover:-translate-y-1">
                      KSh {total.toLocaleString()}
                    </div>
                    <div 
                      className="w-full max-w-[50px] flex flex-col overflow-hidden rounded-t-xl bg-[var(--color-cream)] transition-all duration-500 ease-out group-hover:brightness-110" 
                      style={{ height: `${heightPct}%` }}
                    >
                      <div className="w-full transition-all duration-700 ease-out" style={{ height: `${hC}%`, backgroundColor: '#059669' }}></div>
                      <div className="w-full transition-all duration-700 ease-out" style={{ height: `${hP}%`, backgroundColor: '#7c3aed' }}></div>
                      <div className="w-full rounded-t-sm transition-all duration-700 ease-out" style={{ height: `${hT}%`, backgroundColor: '#c9854a' }}></div>
                    </div>
                    <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--admin-muted)]">{label}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Quick Actions Array */}
        <div className="flex flex-col gap-4">
          <h2 className="text-sm font-bold text-[var(--admin-text)] ml-1">Quick Actions</h2>
          <div className="flex flex-col gap-3 flex-1">
            {QUICK_LINKS.map((ql) => (
              <Link key={ql.href} href={ql.href}>
                <div className="admin-card p-4 flex items-center gap-4 hover:-translate-y-0.5 group">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[var(--admin-text)] border border-[var(--admin-border)] group-hover:bg-[var(--color-cream)] transition-colors">
                    {ql.icon}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[var(--admin-text)] m-0">{ql.label}</p>
                    <p className="text-xs text-[var(--admin-muted)] mt-0.5">{ql.desc}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}