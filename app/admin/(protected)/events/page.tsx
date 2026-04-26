'use client';

import { useEffect, useMemo, useState } from 'react';
import { Calendar, Search, Plus, MapPin, CalendarX2, ArrowRight } from 'lucide-react';
import { normalizeImageUrl } from '@/lib/media';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type YIPNEvent = {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  type: string;
  images: string[];
  status?: string;
  isActive?: boolean;
};

const EVENT_TYPES = ['class', 'workshop', 'retreat', 'meditation', 'festival'];

export default function AdminEventsPage() {
  const [items, setItems] = useState<YIPNEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const router = useRouter();

  async function loadItems() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/events');
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      const bySearch = !q || item.title?.toLowerCase().includes(q);
      const byType = typeFilter === 'all' || item.type === typeFilter;
      return bySearch && byType;
    });
  }, [items, search, typeFilter]);

  async function updateStatus(id: string, newStatus: string) {
    // Optimistic UI update
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: newStatus, isActive: newStatus === 'active' } : i));
    
    try {
      await fetch('/api/admin/events', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus, isActive: newStatus === 'active' }),
      });
    } catch (e) {
      // Revert on error
      loadItems();
    }
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('Permanently delete this event?')) return;
    try {
      const res = await fetch(`/api/admin/events?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems(prev => prev.filter(i => i.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Management
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Events & Tickets</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Manage your events, scan tickets, and view attendees.
          </p>
        </div>
        <Link href="/admin/events/new" className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Event
        </Link>
      </div>

      <div className="admin-card mb-8 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] pointer-events-none" size={16} />
            <input className="field-input pl-10 w-full" placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="field-select w-full sm:w-auto" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All event types</option>
            {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--admin-muted)]">Loading events...</div>
      ) : filteredItems.length === 0 ? (
        <div className="empty-state">
          <CalendarX2 size={40} className="text-[var(--admin-accent)] mb-4 opacity-80" />
          <p className="font-bold text-[var(--admin-text)] mb-1">No events found</p>
          <p className="text-sm text-[var(--admin-muted)] mb-4">No events match your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map(item => {
            const currentStatus = item.status || (item.isActive ? 'active' : 'inactive');
            const imageUrl = item.images?.[0] ? normalizeImageUrl(item.images[0]) : '/images/fallback.webp';
            
            return (
              <div 
                key={item.id} 
                className="admin-card flex flex-col overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
                onClick={() => router.push(`/admin/events/${item.id}`)}
              >
                <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
                  <img src={imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                  <div className="absolute top-3 left-3">
                    <span className="badge bg-white/90 text-gray-900 border-none shadow-sm uppercase text-[9px] tracking-wider font-bold">
                      {item.type}
                    </span>
                  </div>
                </div>
                
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-lg text-[var(--admin-text)] mb-2 group-hover:text-[var(--admin-accent)] transition-colors line-clamp-1">{item.title}</h3>
                  <div className="space-y-1.5 mb-6 text-sm text-[var(--admin-muted)] flex-1">
                    <div className="flex items-center gap-2"><Calendar size={14} className="text-[var(--admin-accent)]" /> {item.date} • {item.time}</div>
                    <div className="flex items-center gap-2"><MapPin size={14} className="text-[var(--admin-accent)]" /> <span className="line-clamp-1">{item.location}</span></div>
                  </div>

                  <div className="border-t border-[var(--admin-border)] pt-4 mt-auto" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <select 
                        className="text-xs py-1.5 px-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-md outline-none focus:border-[var(--admin-accent)] font-semibold text-[var(--admin-text)] w-full"
                        value={currentStatus}
                        onChange={(e) => updateStatus(item.id, e.target.value)}
                      >
                        <option value="active">🟢 Active (Live)</option>
                        <option value="inactive">⚪ Inactive (Draft)</option>
                        <option value="done">🏁 Done (Past Event)</option>
                      </select>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <Link href={`/admin/events/${item.id}/edit`} className="text-xs font-bold text-[var(--admin-text)] bg-[var(--admin-surface)] px-3 py-1.5 rounded-md hover:bg-gray-200 transition-colors">
                          Edit
                        </Link>
                        <button onClick={(e) => handleDelete(item.id, e)} className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-md hover:bg-red-100 transition-colors">
                          Delete
                        </button>
                      </div>
                      <div className="flex items-center gap-1 text-[var(--admin-accent)] text-xs font-bold group-hover:translate-x-1 transition-transform">
                        Manage <ArrowRight size={14} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
