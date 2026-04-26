'use client';

import { useEffect, useState, use } from 'react';
import { ArrowLeft, Search, Download, Scan, CheckSquare, Square, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function EventDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [eventData, setEventData] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/events').then(res => res.json()),
      fetch(`/api/admin/events/${id}/tickets`).then(res => res.json())
    ])
    .then(([eventsData, ticketsData]) => {
      const found = eventsData.items?.find((i: any) => i.id === id);
      if (found) setEventData(found);
      if (ticketsData.items) setTickets(ticketsData.items);
      setLoading(false);
    })
    .catch(() => setLoading(false));
  }, [id]);

  const filteredTickets = tickets.filter(t => 
    t.attendeeName?.toLowerCase().includes(search.toLowerCase()) ||
    t.buyerEmail?.toLowerCase().includes(search.toLowerCase()) ||
    t.ticketId?.toLowerCase().includes(search.toLowerCase())
  );

  const exportCSV = () => {
    const headers = ['Ticket ID', 'Attendee Name', 'Buyer Email', 'Phone', 'Status', 'Checked In At'];
    const rows = filteredTickets.map(t => [
      t.ticketId,
      t.attendeeName,
      t.buyerEmail,
      t.buyerPhone || '',
      t.status,
      t.checkedInAt ? new Date(t.checkedInAt).toLocaleString() : ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendees_${eventData?.slug || id}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--admin-muted)]">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p>Loading attendees...</p>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-4">Event Not Found</h2>
        <Link href="/admin/events" className="text-[var(--admin-accent)] hover:underline">Return to Events</Link>
      </div>
    );
  }

  const scannedCount = tickets.filter(t => t.status === 'used').length;

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/events" className="w-10 h-10 rounded-full bg-[var(--admin-surface)] flex items-center justify-center text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-border)] transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">{eventData.title}</h1>
            <p className="text-sm text-[var(--admin-muted)] mt-1.5">{tickets.length} Tickets Sold • {scannedCount} Checked In</p>
          </div>
        </div>
        
        <Link href={`/admin/events/${id}/scan`} className="btn-primary flex items-center gap-2">
          <Scan size={16} /> Scan Tickets
        </Link>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-surface)]/30">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)]" size={16} />
            <input
              type="text"
              placeholder="Search attendees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field-input pl-10 w-full"
            />
          </div>
          <button
            onClick={exportCSV}
            disabled={filteredTickets.length === 0}
            className="btn-secondary flex items-center gap-2"
          >
            <Download size={16} /> Export List
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="admin-table w-full">
            <thead>
              <tr>
                <th className="w-10 text-center">Scanned</th>
                <th>Attendee</th>
                <th>Contact</th>
                <th>Ticket ID</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredTickets.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-[var(--admin-muted)]">No attendees found.</td></tr>
              ) : (
                filteredTickets.map((ticket) => (
                  <tr key={ticket.id} className={`hover:bg-[var(--admin-surface)]/50 transition-colors ${ticket.status === 'used' ? 'bg-[#7ACC7A]/5' : ''}`}>
                    <td className="px-6 py-4 text-center">
                      {ticket.status === 'used' ? (
                        <CheckSquare className="text-[#7ACC7A] mx-auto" size={20} />
                      ) : (
                        <Square className="text-[var(--admin-border)] mx-auto" size={20} />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-[var(--admin-text)]">{ticket.attendeeName}</div>
                      {ticket.status === 'used' && <div className="text-[10px] text-[#7ACC7A] font-bold uppercase mt-1">Checked In</div>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[13px] text-[var(--admin-muted)]">{ticket.buyerEmail}</div>
                      <div className="text-[11px] text-[var(--admin-muted)]">{ticket.buyerPhone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-mono text-xs text-[var(--admin-muted)] bg-[var(--admin-surface)] px-2 py-1 rounded inline-block">
                        {ticket.ticketId}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[12px] text-[var(--admin-muted)]">
                      {ticket.checkedInAt ? new Date(ticket.checkedInAt).toLocaleTimeString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
