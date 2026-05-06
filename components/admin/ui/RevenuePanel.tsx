'use client';

import { useEffect, useState } from 'react';
import { getEntityRevenue, EntityRevenue } from '@/lib/admin/actions/revenue';
import { Skeleton } from './Skeleton';
import { Card } from './Card';
import { ArrowRight, TrendingUp, Users, ShoppingCart } from 'lucide-react';
import Link from 'next/link';

interface RevenuePanelProps {
  entityType: 'event' | 'product' | 'class';
  entityId: string;
  entityName: string;
  capacity?: number;
}

export function RevenuePanel({ entityType, entityId, entityName, capacity }: RevenuePanelProps) {
  const [data, setData] = useState<EntityRevenue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!entityId) return;
      setLoading(true);
      try {
        const res = await getEntityRevenue(entityType, entityId);
        setData(res);
      } catch (err) {
        setError('Revenue data unavailable');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [entityType, entityId]);

  if (loading) {
    return (
      <Card className="p-6">
        <div className="space-y-4">
          <Skeleton height={20} width="60%" />
          <Skeleton height={40} width="80%" />
          <Skeleton height={60} className="rounded-xl" />
          <div className="space-y-2">
            <Skeleton height={12} />
            <Skeleton height={12} />
            <Skeleton height={12} />
          </div>
        </div>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <div className="text-[12px] text-[var(--color-muted)] p-4 text-center">
        {error || 'No revenue data found'}
      </div>
    );
  }

  const isEvent = entityType === 'event';
  const progress = capacity && capacity > 0 ? (data.totalSold / capacity) * 100 : 0;

  return (
    <Card className="p-6 sticky top-24">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-muted)] m-0">
          {isEvent ? 'Ticket Revenue' : entityType === 'product' ? 'Sales Performance' : 'Class Revenue'}
        </h2>
        <div className="p-2 rounded-lg bg-[var(--color-light-cream)] text-[var(--color-tan)]">
          <TrendingUp size={16} />
        </div>
      </div>

      <div className="mb-6">
        <div className="text-[28px] font-medium text-[var(--color-dark)]">
          KES {data.totalRevenue.toLocaleString()}
        </div>
        <p className="text-[13px] text-[var(--color-muted)] mt-1">Total collected to date</p>
      </div>

      {isEvent && capacity && (
        <div className="mb-6">
          <div className="flex justify-between text-[12px] mb-2">
            <span className="text-[var(--color-muted)]">Attendance</span>
            <span className="font-medium text-[var(--color-dark)]">{data.totalSold} / {capacity} tickets</span>
          </div>
          <div className="h-1.5 w-full bg-[var(--color-pale)] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[var(--color-accent)] transition-all duration-500" 
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="p-3 rounded-xl bg-[var(--color-light-cream)]">
          <div className="text-[var(--color-tan)] mb-1">
            {isEvent ? <Users size={14} /> : <ShoppingCart size={14} />}
          </div>
          <div className="text-[15px] font-bold text-[var(--color-dark)]">{data.totalSold}</div>
          <div className="text-[11px] text-[var(--color-muted)] uppercase">{isEvent ? 'Sold' : 'Units'}</div>
        </div>
        <div className="p-3 rounded-xl bg-[var(--color-light-cream)]">
          <div className="text-[var(--color-tan)] mb-1">
            <TrendingUp size={14} />
          </div>
          <div className="text-[15px] font-bold text-[var(--color-dark)]">{Math.round(data.averageValue).toLocaleString()}</div>
          <div className="text-[11px] text-[var(--color-muted)] uppercase">Avg Val</div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-muted)]">Latest Transactions</div>
        <div className="space-y-3">
          {data.recentTransactions.length > 0 ? data.recentTransactions.map(tx => (
            <div key={tx.id} className="flex justify-between items-center text-[12px]">
              <div className="truncate pr-4">
                <div className="font-medium text-[var(--color-dark)] truncate">{tx.customer}</div>
                <div className="text-[10px] text-[var(--color-muted)]">
                  {new Date(tx.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                </div>
              </div>
              <div className="font-bold text-[var(--color-dark)] whitespace-nowrap">
                KES {tx.amount.toLocaleString()}
              </div>
            </div>
          )) : (
            <div className="text-[12px] text-[var(--color-muted)] italic">No transactions yet</div>
          )}
        </div>
      </div>

      <Link 
        href={`/admin/payments/${isEvent ? 'tickets' : entityType === 'product' ? 'merchandise' : 'classes'}?filter=${entityId}`}
        className="mt-8 flex items-center justify-center gap-2 w-full py-3 rounded-lg border border-[var(--color-pale)] text-[12px] font-medium text-[var(--color-tan)] hover:bg-[var(--color-light-cream)] transition-all"
      >
        View all {isEvent ? 'ticket' : entityType === 'product' ? 'order' : 'class'} payments
        <ArrowRight size={14} />
      </Link>
    </Card>
  );
}
