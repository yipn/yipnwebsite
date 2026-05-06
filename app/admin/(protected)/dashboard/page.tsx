'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FileText, Image as ImageIcon, ShoppingBag, Mail, Plus, TrendingUp, Users } from 'lucide-react';
import { Card, DashboardSkeleton, ActionBar, Button } from '@/components/admin/ui';
import { useAdminStats, StatPeriod } from '@/hooks/admin/useAdminStats';
import { LineChart, DonutChart } from '@/components/admin/ui/Charts';

const QUICK_LINKS = [
  { label: 'New Gallery Edition', href: '/admin/gallery', icon: <ImageIcon size={20} />, desc: 'Upload a new photo collection' },
  { label: 'New Blog Post', href: '/admin/blog', icon: <FileText size={20} />, desc: 'Publish a wellness article' },
  { label: 'New Product', href: '/admin/shop', icon: <ShoppingBag size={20} />, desc: 'Add a product to the shop' },
  { label: 'New Event', href: '/admin/events', icon: <Plus size={20} />, desc: 'Schedule a yoga session' },
];

const PERIOD_OPTIONS: { label: string; value: StatPeriod }[] = [
  { label: '24H', value: '24h' },
  { label: '7D', value: '7d' },
  { label: '30D', value: '30d' },
  { label: '90D', value: '90d' },
  { label: '1Y', value: '1y' },
];

export default function AdminDashboardPage() {
  const [period, setPeriod] = useState<StatPeriod>('30d');
  const { totalRevenue, subscribers, sales, revenueByDay, revenueByCategory, loading } = useAdminStats(period);

  const STATS = [
    {
      label: 'Revenue',
      value: totalRevenue,
      icon: <TrendingUp size={20} />,
      color: 'var(--color-tan)',
      bg: 'var(--color-light-cream)',
      href: '/admin/payments/tickets',
      isCurrency: true
    },
    {
      label: 'Subscribers',
      value: subscribers,
      icon: <Mail size={20} />,
      color: 'var(--color-dark)',
      bg: 'var(--color-pale)',
      href: '/admin/newsletter',
    },
    {
      label: 'New Sales',
      value: sales,
      icon: <ShoppingBag size={20} />,
      color: 'var(--color-tan)',
      bg: 'var(--color-light-cream)',
      href: '/admin/shop',
    },
    {
      label: 'Active Users',
      value: subscribers + Math.floor(sales * 0.4), // Simulated active users for demo
      icon: <Users size={20} />,
      color: 'var(--color-dark)',
      bg: 'var(--color-pale)',
      href: '/admin/newsletter',
    },
  ];

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <ActionBar
        title="Welcome back"
        description="Here is a high-level summary of your platform's performance."
        actions={
          <div className="flex bg-[var(--color-pale)] p-1 rounded-xl">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                  period === opt.value 
                    ? 'bg-white text-[var(--color-dark)] shadow-sm' 
                    : 'text-[var(--color-muted)] hover:text-[var(--color-dark)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
        {STATS.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="p-6 hover:border-[var(--color-tan)] transition-colors group">
              <div className="flex justify-between items-start mb-4">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                  style={{ background: stat.bg, color: stat.color }}
                >
                  {stat.icon}
                </div>
                <div className="text-[10px] font-bold text-[var(--color-success)] bg-[var(--color-light-cream)] px-2 py-1 rounded-full">+12%</div>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-1">{stat.label}</p>
                <p className="text-[28px] font-bold text-[var(--color-dark)] m-0">
                  {stat.isCurrency ? `KES ${stat.value.toLocaleString()}` : stat.value.toLocaleString()}
                </p>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        {/* Main Chart */}
        <Card className="lg:col-span-2 p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--color-dark)] m-0">Revenue Overview</h3>
              <p className="text-[12px] text-[var(--color-muted)] mt-1">Daily income trends for the selected period.</p>
            </div>
            <div className="text-[20px] font-bold text-[var(--color-dark)]">
              KES {totalRevenue.toLocaleString()}
            </div>
          </div>
          <div className="h-[240px] mt-4">
            <LineChart data={revenueByDay} height={240} />
          </div>
          <div className="flex justify-between mt-4 text-[10px] font-bold text-[var(--color-muted)] uppercase tracking-widest">
            <span>{revenueByDay[0]?.date || ''}</span>
            <span>{revenueByDay[Math.floor(revenueByDay.length / 2)]?.date || ''}</span>
            <span>{revenueByDay[revenueByDay.length - 1]?.date || ''}</span>
          </div>
        </Card>

        {/* Breakdown Chart */}
        <Card className="p-8">
          <h3 className="text-[16px] font-bold text-[var(--color-dark)] mb-6">Revenue Mix</h3>
          <div className="flex justify-center mb-8">
            <DonutChart data={revenueByCategory} size={180} thickness={24} />
          </div>
          <div className="space-y-4">
            {revenueByCategory.map((cat) => (
              <div key={cat.label} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ background: cat.color }} />
                  <span className="text-[13px] font-medium text-[var(--color-dark)]">{cat.label}</span>
                </div>
                <span className="text-[13px] font-bold text-[var(--color-dark)]">
                  {totalRevenue > 0 ? Math.round((cat.amount / totalRevenue) * 100) : 0}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h3 className="text-[14px] font-bold text-[var(--color-dark)] mb-4 ml-1">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {QUICK_LINKS.map((ql) => (
            <Link key={ql.href} href={ql.href}>
              <Card className="p-5 hover:bg-[var(--color-light-cream)] transition-all group border-dashed border-2">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[var(--color-pale)] flex items-center justify-center text-[var(--color-dark)] group-hover:scale-110 transition-transform">
                    {ql.icon}
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[var(--color-dark)] m-0">{ql.label}</p>
                    <p className="text-[11px] text-[var(--color-muted)] mt-0.5">{ql.desc}</p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}