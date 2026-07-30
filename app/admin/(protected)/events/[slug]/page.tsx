'use client';

import { useEffect, useState, useMemo, use } from 'react';
import { 
  ArrowLeft, 
  Download, 
  Scan, 
  CheckSquare, 
  Square, 
  Loader2, 
  Calendar, 
  MapPin, 
  Edit, 
  TrendingUp, 
  Users, 
  CheckCircle2,
  Filter,
  CreditCard,
  UserCheck
} from 'lucide-react';
import Link from 'next/link';
import { YIPNEvent, Ticket, Transaction, Serialized } from '@/types/firestore';
import { ActionBar, Card, DataTable, Button, StatusBadge, RadioPillGroup } from '@/components/admin/ui';
import { getEventPayments } from '@/lib/admin/actions/payments';
import { toggleTicketCheckIn } from '@/lib/admin/actions/tickets';
import { getEvents } from '@/lib/admin/actions/events';
import { useAdminToast } from '@/components/admin/ui';

export default function EventDashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { showToast } = useAdminToast();
  
  const [eventData, setEventData] = useState<YIPNEvent | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [payments, setPayments] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'attendees' | 'payments'>('attendees');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'scanned' | 'not_scanned'>('all');

  const loadData = async () => {
    try {
      const events = await getEvents();
      const event = (events as unknown as YIPNEvent[]).find(e => e.slug === slug || e.id === slug);
      
      if (!event) {
        setLoading(false);
        return;
      }

      setEventData(event);

      const [ticketsRes, paymentsData] = await Promise.all([
        fetch(`/api/admin/events/${event.id}/tickets`).then(res => res.json()),
        getEventPayments(event.id)
      ]);
      
      if (ticketsRes.items) setTickets(ticketsRes.items);
      if (paymentsData) setPayments(paymentsData as unknown as Transaction[]);
      
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [slug]);

  const handleToggleCheckIn = async (ticketId: string) => {
    if (!eventData) return;
    try {
      const res = await toggleTicketCheckIn(ticketId, eventData.id);
      if (res.success) {
        setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, isCheckedIn: res.isCheckedIn } : t));
        showToast(res.isCheckedIn ? 'Attendee checked in' : 'Check-in removed', 'success');
      }
    } catch (err) {
      showToast('Action failed', 'error');
    }
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      const matchesSearch = (t.attendeeName || '').toLowerCase().includes(search.toLowerCase()) ||
                            (t.customerEmail || '').toLowerCase().includes(search.toLowerCase()) ||
                            (t.id || '').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || 
                            (statusFilter === 'scanned' && t.isCheckedIn) || 
                            (statusFilter === 'not_scanned' && !t.isCheckedIn);
      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, statusFilter]);

  const totalRevenue = useMemo(() => payments.reduce((acc, p) => acc + (p.amount || 0), 0), [payments]);
  const scannedCount = useMemo(() => tickets.filter(t => t.isCheckedIn).length, [tickets]);

  const exportCSV = () => {
    const headers = ['Ticket ID', 'Attendee Name', 'Buyer Email', 'Phone', 'Status', 'Checked In At'];
    const rows = filteredTickets.map(t => [
      t.id,
      t.attendeeName || t.customerName || '',
      t.customerEmail || '',
      t.customerPhone || '',
      t.status,
      t.isCheckedIn ? 'Checked In' : 'Not Checked In'
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendees_${eventData?.title || slug}.csv`);
    link.click();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-[var(--color-muted)]">
        <Loader2 className="animate-spin mb-4" size={40} />
        <p className="font-medium">Orchestrating event data...</p>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="text-center py-40">
        <h2 className="text-2xl font-bold mb-4 text-[var(--color-dark)]">Event Not Found</h2>
        <Link href="/admin/events">
          <Button variant="ghost">Return to Events</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <Link href="/admin/events" className="inline-flex items-center gap-2 text-[var(--color-muted)] hover:text-[var(--color-dark)] transition-colors text-sm font-medium">
            <ArrowLeft size={16} /> Back to Events
          </Link>
          <div className="flex items-center gap-4">
            <h1 className="text-[36px] font-black text-[var(--color-dark)] leading-none m-0">{eventData.title}</h1>
            <StatusBadge status={eventData.status || (eventData.isActive ? 'Active' : 'Draft')} />
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-[var(--color-muted)] font-medium">
            <span className="flex items-center gap-1.5"><Calendar size={16} className="text-[var(--color-tan)]" /> {eventData.date} • {eventData.time}</span>
            <span className="flex items-center gap-1.5"><MapPin size={16} className="text-[var(--color-tan)]" /> {eventData.location}</span>
          </div>
        </div>
        
        <div className="flex gap-3">
          <Link href={`/admin/events/${slug}/edit`}>
            <Button variant="ghost" icon={<Edit size={16} />}>Edit Details</Button>
          </Link>
          <Link href={`/admin/events/${slug}/scan`}>
            <Button variant="primary" icon={<Scan size={16} />}>Scan Tickets</Button>
          </Link>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-[var(--color-white)] border-l-4 border-l-[var(--color-tan)]">
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Revenue</span>
            <TrendingUp size={18} className="text-[var(--color-tan)]" />
          </div>
          <p className="text-[28px] font-black text-[var(--color-dark)]">KES {totalRevenue.toLocaleString()}</p>
        </Card>
        
        <Card className="p-6 bg-[var(--color-white)] border-l-4 border-l-[#D98D5E]">
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Attendance</span>
            <Users size={18} className="text-[#D98D5E]" />
          </div>
          <p className="text-[28px] font-black text-[var(--color-dark)]">{tickets.length}{eventData.totalTickets ? <span className="text-lg opacity-40"> / {eventData.totalTickets}</span> : ''}</p>
        </Card>

        <Card className="p-6 bg-[var(--color-white)] border-l-4 border-l-[var(--color-success)]">
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Checked In</span>
            <CheckCircle2 size={18} className="text-[var(--color-success)]" />
          </div>
          <p className="text-[28px] font-black text-[var(--color-dark)]">{scannedCount}</p>
        </Card>

        <Card className="p-6 bg-[var(--color-dark)] text-white">
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold opacity-60 uppercase tracking-widest">Rate</span>
            <UserCheck size={18} className="text-[var(--color-accent)]" />
          </div>
          <p className="text-[28px] font-black">{tickets.length > 0 ? Math.round((scannedCount / tickets.length) * 100) : 0}%</p>
        </Card>
      </div>

      {/* Tabs Selection */}
      <div className="flex justify-between items-center border-b border-[var(--color-pale)] pb-1">
        <div className="flex gap-8">
          <button 
            onClick={() => setActiveTab('attendees')}
            className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all relative ${activeTab === 'attendees' ? 'text-[var(--color-dark)]' : 'text-[var(--color-muted)] opacity-60'}`}
          >
            Attendees
            {activeTab === 'attendees' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[var(--color-tan)] rounded-t-full" />}
          </button>
          <button 
            onClick={() => setActiveTab('payments')}
            className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all relative ${activeTab === 'payments' ? 'text-[var(--color-dark)]' : 'text-[var(--color-muted)] opacity-60'}`}
          >
            Payments
            {activeTab === 'payments' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[var(--color-tan)] rounded-t-full" />}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'attendees' ? (
          <>
            <ActionBar
              title="Manage Guests"
              description={`Viewing ${filteredTickets.length} of ${tickets.length} attendees.`}
              search={{ value: search, onChange: setSearch, placeholder: 'Search name, email or ticket ID...' }}
              filters={
                <RadioPillGroup
                  options={[
                    { label: 'All', value: 'all' },
                    { label: 'Scanned', value: 'scanned' },
                    { label: 'Pending', value: 'not_scanned' }
                  ]}
                  value={statusFilter}
                  onChange={(v) => setStatusFilter(v as any)}
                />
              }
              actions={
                <Button variant="ghost" onClick={exportCSV} icon={<Download size={16} />}>
                  Export CSV
                </Button>
              }
            />
            
            <Card className="overflow-hidden">
              <DataTable
                data={filteredTickets}
                keyExtractor={(item) => item.id}
                columns={[
                  {
                    header: 'Check-in',
                    accessor: (item: Ticket) => (
                      <button 
                        onClick={() => handleToggleCheckIn(item.id)}
                        className={`p-2 rounded-lg transition-colors ${item.isCheckedIn ? 'text-[var(--color-success)] bg-green-50' : 'text-[var(--color-pale)] hover:bg-[var(--color-light-cream)]'}`}
                      >
                        {item.isCheckedIn ? <CheckSquare size={20} /> : <Square size={20} />}
                      </button>
                    ),
                    className: 'w-16 text-center'
                  },
                  {
                    header: 'Attendee',
                    accessor: (item: Ticket) => (
                      <div className="flex flex-col">
                        <span className="font-bold text-[var(--color-dark)]">{item.attendeeName || item.customerName}</span>
                        <span className="text-[11px] text-[var(--color-muted)] flex items-center gap-1">
                          {item.id} • {item.type || 'Standard'}
                        </span>
                      </div>
                    )
                  },
                  {
                    header: 'Contact Info',
                    accessor: (item: Ticket) => (
                      <div className="flex flex-col">
                        <span className="text-[13px] text-[var(--color-dark)]">{item.customerEmail}</span>
                        <span className="text-[11px] text-[var(--color-muted)]">{item.customerPhone || 'No phone'}</span>
                      </div>
                    )
                  },
                  {
                    header: 'Status',
                    accessor: (item: Ticket) => (
                      <div className="flex items-center gap-2">
                        {item.isCheckedIn ? (
                          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-[var(--color-success)] bg-green-50 px-2 py-1 rounded-full border border-green-100">
                            <UserCheck size={12} /> Checked In
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-[var(--color-muted)] bg-gray-50 px-2 py-1 rounded-full border border-gray-100">
                            <Filter size={12} /> Pending
                          </div>
                        )}
                      </div>
                    )
                  }
                ]}
              />
            </Card>
          </>
        ) : (
          <>
            <ActionBar
              title="Event Transactions"
              description={`Found ${payments.length} successful payments for this event.`}
              actions={
                <Button variant="ghost" icon={<Download size={16} />}>
                  Export Statement
                </Button>
              }
            />
            
            <Card className="overflow-hidden">
              <DataTable
                data={payments}
                keyExtractor={(item) => item.id}
                columns={[
                  {
                    header: 'Date',
                    accessor: (item: Transaction) => (
                      <span className="text-[13px] text-[var(--color-muted)]">
                        {item.createdAt ? new Date(item.createdAt as any).toLocaleDateString() : 'N/A'}
                      </span>
                    )
                  },
                  {
                    header: 'Customer',
                    accessor: (item: Transaction) => (
                      <div className="flex flex-col">
                        <span className="font-bold text-[var(--color-dark)]">{item.customerName}</span>
                        <span className="text-[11px] text-[var(--color-muted)]">{item.customerEmail}</span>
                      </div>
                    )
                  },
                  {
                    header: 'Payment Method',
                    accessor: (item: Transaction) => (
                      <div className="flex items-center gap-2 text-[13px] text-[var(--color-muted)]">
                        <CreditCard size={14} /> M-Pesa {item.mpesaReceiptId}
                      </div>
                    )
                  },
                  {
                    header: 'Amount',
                    accessor: (item: Transaction) => (
                      <span className="font-black text-[var(--color-dark)]">
                        KES {item.amount.toLocaleString()}
                      </span>
                    )
                  },
                  {
                    header: 'Status',
                    accessor: (item: Transaction) => <StatusBadge status="Paid" />
                  }
                ]}
              />
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
