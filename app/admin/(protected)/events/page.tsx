'use client';

import { useEffect, useMemo, useState } from 'react';
import { Calendar, Plus, MapPin, CalendarX2, ArrowRight, TrendingUp, Users, QrCode } from 'lucide-react';
import { normalizeImageUrl } from '@/lib/media';
import { useAdminToast, ActionBar, Card, Button, StatusBadge, Skeleton, RadioPillGroup } from '@/components/admin/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getEvents, deleteEvent } from '@/lib/admin/actions/events';
import { getEventsSummaryRevenue } from '@/lib/admin/actions/revenue';
import { YIPNEvent } from '@/types/firestore';

const EVENT_TYPES = ['All', 'Event', 'Festival'];

export default function AdminEventsPage() {
  const { showToast } = useAdminToast();
  const [items, setItems] = useState<YIPNEvent[]>([]);
  const [revenue, setRevenue] = useState<Record<string, { sold: number, revenue: number }>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const router = useRouter();

  async function loadItems() {
    setLoading(true);
    try {
      const [events, rev] = await Promise.all([
        getEvents(),
        getEventsSummaryRevenue()
      ]);
      setItems(events as unknown as YIPNEvent[]);
      setRevenue(rev);
    } catch (err) {
      showToast('Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      const bySearch = !q || item.title?.toLowerCase().includes(q);
      const byType = typeFilter === 'all' || item.type?.toLowerCase() === typeFilter;
      return bySearch && byType;
    });
  }, [items, search, typeFilter]);

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    const confirmed = window.confirm('Are you sure you want to delete this event? This action cannot be undone.');
    if (!confirmed) return;
    try {
      await deleteEvent(id);
      setItems(prev => prev.filter(i => i.id !== id));
      showToast('Event deleted', 'success');
    } catch (err) {
      showToast('Failed to delete event', 'error');
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto pb-12 animate-in fade-in duration-500">
      <ActionBar
        title="Events & Tickets"
        description="Manage your events, scan tickets, and view attendees."
        search={{ value: search, onChange: setSearch, placeholder: 'Search events...' }}
        actions={
          <Link href="/admin/events/new">
            <Button variant="primary" icon={<Plus size={18} />}>Create Event</Button>
          </Link>
        }
        filters={
          <RadioPillGroup
            options={EVENT_TYPES.map(t => ({ label: t, value: t.toLowerCase() }))}
            value={typeFilter}
            onChange={setTypeFilter}
          />
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Skeleton height={380} className="rounded-[14px]" />
          <Skeleton height={380} className="rounded-[14px]" />
          <Skeleton height={380} className="rounded-[14px]" />
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="p-20 text-center border-dashed border-2 bg-[var(--color-light-cream)]/30">
          <CalendarX2 size={40} className="text-[var(--color-tan)] mx-auto mb-4 opacity-50" />
          <h3 className="text-[18px] font-bold text-[var(--color-dark)] mb-1">No events found</h3>
          <p className="text-[14px] text-[var(--color-muted)]">Try adjusting your search or filters.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredItems.map(item => {
            const currentStatus = item.status || (item.isActive ? 'Active' : 'Draft');
            const imageUrl = item.images?.[0] ? normalizeImageUrl(item.images[0]) : '/images/fallback.webp';
            const rev = revenue[item.id] || { sold: 0, revenue: 0 };
            
            return (
              <Card 
                key={item.id} 
                className="group flex flex-col cursor-pointer overflow-hidden transition-all hover:border-[var(--color-tan)]"
                onClick={() => router.push(`/admin/events/${item.slug}/edit`)}
                noPadding
              >
                <div className="relative h-[200px] w-full overflow-hidden bg-[var(--color-pale)]">
                  <img 
                    src={imageUrl} 
                    alt={item.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                  />
                  <div className="absolute top-3 right-3">
                    <span className="bg-white/90 backdrop-blur-sm text-[var(--color-dark)] px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm">
                      {item.type}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3">
                    <StatusBadge status={currentStatus} />
                  </div>
                </div>
                
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-[18px] font-bold text-[var(--color-dark)] mb-2 truncate group-hover:text-[var(--color-tan)] transition-colors">
                    {item.title}
                  </h3>
                  
                  <div className="space-y-2 mb-6">
                    <div className="flex items-center gap-2 text-[13px] text-[var(--color-muted)] font-medium">
                      <Calendar size={14} className="text-[var(--color-tan)]" />
                      {item.date} • {item.time}
                    </div>
                    <div className="flex items-center gap-2 text-[13px] text-[var(--color-muted)] font-medium">
                      <MapPin size={14} className="text-[var(--color-tan)]" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-6">
                    <div className="bg-[var(--color-light-cream)] text-[var(--color-tan)] px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-2">
                      <Users size={12} />
                      {rev.sold}{item.totalTickets ? ` / ${item.totalTickets}` : ''}
                    </div>
                    <div className="bg-[var(--color-light-cream)] text-[var(--color-tan)] px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-2">
                      <TrendingUp size={12} />
                      KES {rev.revenue.toLocaleString()}
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-4 border-t border-[var(--color-pale)] flex items-center justify-between">
                    <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                      <Link href={`/admin/events/${item.slug}/scan`}>
                        <Button variant="ghost" size="sm" icon={<QrCode size={14} />}>Scan</Button>
                      </Link>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={(e) => handleDelete(item.id, e)}
                      >
                        Delete
                      </Button>
                    </div>
                    
                    <Link 
                      href={`/admin/events/${item.slug}`}
                      className="text-[var(--color-tan)] text-[12px] font-bold flex items-center gap-1 hover:text-[var(--color-dark)] transition-all group/link"
                      onClick={e => e.stopPropagation()}
                    >
                      Manage <ArrowRight size={14} className="group-hover/link:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
