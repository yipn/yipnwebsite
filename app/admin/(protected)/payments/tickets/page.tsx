'use client';

import { useEffect, useState } from 'react';
import { Download, Search, Ticket, Loader2 } from 'lucide-react';
import { getPayments } from '@/lib/admin/actions/payments';
import { ActionBar, Card, DataTable, StatusBadge, Button } from '@/components/admin/ui';
import TransactionDetailDrawer from '@/components/admin/TransactionDetailDrawer';
import { Transaction } from '@/types/firestore';

export default function TicketsPaymentsPage() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  useEffect(() => {
    getPayments('ticket')
      .then(data => {
        setItems(data as Transaction[]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = items.filter(i => 
    (i.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.eventTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.customerEmail || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.mpesaReceiptId || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportCSV = () => {
    const headers = ['Date', 'Customer', 'Email', 'Phone', 'Event', 'Quantity', 'Amount', 'Status', 'M-Pesa Code'];
    const rows = filtered.map(i => [
      new Date(i.date).toLocaleDateString(),
      i.customerName || '',
      i.customerEmail || '',
      i.customerPhone || '',
      i.eventTitle || '',
      1,
      i.amount,
      i.status,
      i.mpesaReceiptId || ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yipn_tickets_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <ActionBar
        title="Tickets Payments"
        description="Monitor festival bookings and seat reservations."
        search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search by customer, event or code...' }}
        actions={
          <Button variant="ghost" onClick={exportCSV} icon={<Download size={16} />}>
            Export CSV
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-[var(--color-muted)]">
            <Loader2 className="animate-spin mb-4" size={32} />
            <p>Fetching transactions...</p>
          </div>
        ) : (
          <DataTable
            data={filtered}
            keyExtractor={(item) => item.id}
            onRowClick={(item) => setSelectedTx(item)}
            columns={[
              { 
                header: 'Date', 
                hideOnMobile: true,
                accessor: (item) => <span className="text-[var(--color-muted)] text-[13px]">{new Date(item.date).toLocaleDateString()}</span> 
              },
              { 
                header: 'Customer', 
                accessor: (item) => (
                  <div>
                    <div className="font-bold text-[var(--color-dark)]">{item.customerName}</div>
                    <div className="text-[11px] text-[var(--color-muted)]">{item.customerEmail}</div>
                  </div>
                )
              },
              { 
                header: 'Event', 
                accessor: (item) => (
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-[var(--color-cream)] rounded-md text-[var(--color-tan)]">
                      <Ticket size={14} />
                    </div>
                    <span className="font-medium text-[var(--color-dark)]">{item.eventTitle}</span>
                  </div>
                )
              },
              { 
                header: 'Amount', 
                accessor: (item) => <span className="font-bold text-[var(--color-dark)]">KSh {item.amount.toLocaleString()}</span> 
              },
              { 
                header: 'Status', 
                accessor: (item) => <StatusBadge status={item.status} /> 
              },
              { 
                header: 'M-Pesa Code', 
                hideOnMobile: true,
                accessor: (item) => item.mpesaReceiptId ? (
                  <span className="text-xs font-mono font-bold text-green-700 bg-green-50 px-2 py-1 rounded border border-green-100">
                    {item.mpesaReceiptId}
                  </span>
                ) : <span className="text-[10px] text-[var(--color-muted)] italic">N/A</span>
              }
            ]}
          />
        )}
      </Card>

      <TransactionDetailDrawer 
        isOpen={!!selectedTx} 
        onClose={() => setSelectedTx(null)} 
        transaction={selectedTx} 
        type="ticket"
      />
    </div>
  );
}
