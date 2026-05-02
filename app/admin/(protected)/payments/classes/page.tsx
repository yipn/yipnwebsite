'use client';

import { useEffect, useState } from 'react';
import { Download, Search, UserCheck, Loader2 } from 'lucide-react';

interface ClassRegistration {
  id: string;
  date: string;
  customerName: string;
  email: string;
  phone: string;
  itemName: string;
  classSchedule: string;
  status: string;
  experience: string;
  mpesaReceiptNumber?: string;
}

export default function ClassesPaymentsPage() {
  const [items, setItems] = useState<ClassRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('/api/admin/payments?type=class')
      .then(res => res.json())
      .then(data => {
        setItems(data.items || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = items.filter(i => 
    i.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.mpesaReceiptNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportCSV = () => {
    const headers = ['Date', 'Student', 'Email', 'Phone', 'Class', 'Schedule', 'Experience', 'Status', 'M-Pesa Code'];
    const rows = filtered.map(i => [
      new Date(i.date).toLocaleDateString(),
      i.customerName,
      i.email,
      i.phone,
      i.itemName,
      i.classSchedule,
      i.experience,
      i.status,
      i.mpesaReceiptNumber || ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `yipn_classes_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmManual = async (id: string) => {
    if (!confirm('Are you sure you want to manually confirm this payment?')) return;
    try {
      const res = await fetch('/api/admin/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: id })
      });
      if (res.ok) {
        setItems(prev => prev.map(item => item.id === id ? { ...item, status: 'success' } : item));
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to confirm');
      }
    } catch (err) {
      alert('Error confirming payment');
    }
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Bookings & Revenue
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Classes Payments</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Manage transactions for yoga classes and sessions.
          </p>
        </div>
      </div>
      <div className="admin-card overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-surface)]/30">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)]" size={16} />
          <input
            type="text"
            placeholder="Search students..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="field-input pl-10 w-full"
          />
        </div>
        <button
          onClick={exportCSV}
          disabled={filtered.length === 0}
          className="btn-primary"
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>Class</th>
              <th>Status</th>
              <th>M-Pesa Code</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-[var(--admin-muted)]"><Loader2 className="animate-spin mx-auto mb-2" /> Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-[var(--admin-muted)]">No registrations found.</td></tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--admin-surface)]/50 transition-colors">
                  <td className="px-6 py-4 text-[var(--admin-muted)] text-[13px]">{new Date(item.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-[var(--admin-text)]">{item.customerName}</div>
                    <div className="text-[11px] text-[var(--admin-muted)]">{item.email}</div>
                    <div className="text-[11px] text-[var(--admin-muted)]">{item.phone}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                      <UserCheck size={14} className="text-[var(--admin-accent)]" />
                      {item.itemName}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`badge ${
                      item.status === 'success' || item.status === 'confirmed'
                        ? 'badge-green' 
                        : item.status === 'failed' ? 'badge-red' : 'badge-accent'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {item.mpesaReceiptNumber ? (
                      <span className="text-xs font-mono font-bold text-green-700 bg-green-50 px-2 py-1 rounded border border-green-100">
                        {item.mpesaReceiptNumber}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[var(--admin-muted)] italic">N/A</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {item.status === 'pending' && (
                      <button 
                        onClick={() => handleConfirmManual(item.id)}
                        className="text-[10px] font-bold text-green-600 hover:text-green-800 uppercase tracking-wider"
                      >
                        Confirm
                      </button>
                    )}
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
