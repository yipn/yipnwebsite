'use client';

import { useEffect, useState } from 'react';
import { Download, Package, Loader2 } from 'lucide-react';
import { getPayments } from '@/lib/admin/actions/payments';
import { ActionBar, Card, DataTable, StatusBadge, Button } from '@/components/admin/ui';
import TransactionDetailDrawer from '@/components/admin/TransactionDetailDrawer';
import { Transaction, TransactionItem } from '@/types/firestore';

export default function MerchandisePaymentsPage() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  useEffect(() => {
    getPayments('merchandise')
      .then(data => {
        setItems(data as Transaction[]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = items.filter(i => 
    (i.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.customerEmail || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (String(i.meta?.address || '')).toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.mpesaReceiptId || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportCSV = () => {
    const headers = ['Date', 'Customer', 'Email', 'Phone', 'Address', 'Items', 'Amount', 'Status', 'M-Pesa Code'];
    const rows = filtered.map(i => [
      new Date(i.date).toLocaleDateString(),
      i.customerName || '',
      i.customerEmail || '',
      i.customerPhone || '',
      `"${String(i.meta?.address || '')}"`,
      (i.items || []).map((it: TransactionItem) => `${it.quantity}x ${it.name}`).join('; '),
      i.amount,
      i.status,
      i.mpesaReceiptId || ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yipn_shop_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <ActionBar
        title="Merchandise Payments"
        description="Track product orders and equipment sales."
        search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search by customer, product or code...' }}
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
            <p>Fetching orders...</p>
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
                accessor: (item) => <span className="text-[var(--color-muted)] text-[13px] whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</span> 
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
                header: 'Items', 
                accessor: (item) => (
                  <div className="flex flex-col gap-1.5 max-w-[200px]">
                    {(item.items || []).slice(0, 2).map((it: TransactionItem, idx: number) => (
                      <div key={idx} className="flex items-center gap-1.5 text-[12px] text-[var(--color-muted)] truncate">
                        <Package className="text-[var(--color-tan)] shrink-0" size={12} />
                        <span className="font-bold text-[var(--color-dark)] shrink-0">{it.quantity}x</span> {it.name}
                      </div>
                    ))}
                    {(item.items?.length || 0) > 2 && (
                      <span className="text-[10px] text-[var(--color-tan)] font-bold">+{item.items.length - 2} more items</span>
                    )}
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
        type="merchandise"
      />
    </div>
  );
}
