'use client';

import { useEffect, useState } from 'react';
import { Download, Search, Package, Loader2 } from 'lucide-react';

interface ShopOrder {
  id: string;
  date: string;
  customerName: string;
  email: string;
  phone: string;
  itemName: string;
  amount: number;
  paymentStatus: string;
  orderNumber?: string;
  mpesaMessage?: string;
  mpesaReceiptNumber?: string;
  meta: {
    address?: string;
    items?: Array<{ name: string; qty: number; id: string }>;
    name?: string;
    email?: string;
    phone?: string;
  };
}

export default function MerchandisePaymentsPage() {
  const [items, setItems] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('/api/admin/payments?type=merchandise')
      .then(res => res.json())
      .then(data => {
        setItems(data.items || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = items.filter(i => 
    i.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.meta?.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.mpesaReceiptNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportCSV = () => {
    const headers = ['Date', 'Customer', 'Email', 'Phone', 'Address', 'Items', 'Amount', 'Status', 'M-Pesa Code'];
    const rows = filtered.map(i => [
      new Date(i.date).toLocaleDateString(),
      i.customerName,
      i.email || i.meta?.email || '',
      i.phone || i.meta?.phone || '',
      `"${i.meta?.address || ''}"`,
      i.meta?.items?.map(it => `${it.qty}x ${it.name}`).join('; ') || '',
      i.amount,
      i.paymentStatus,
      i.mpesaReceiptNumber || ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `yipn_shop_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Orders & Revenue
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Merchandise Payments</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Manage transactions for shop orders and inventory.
          </p>
        </div>
      </div>
      <div className="admin-card overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-surface)]/30">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)]" size={16} />
          <input
            type="text"
            placeholder="Search orders..."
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
              <th>Customer</th>
              <th>Items</th>
              <th>Delivery</th>
              <th>Amount</th>
              <th>Status</th>
              <th>M-Pesa Code</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-12 text-center text-[var(--admin-muted)]"><Loader2 className="animate-spin mx-auto mb-2" /> Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-12 text-center text-[var(--admin-muted)]">No orders found.</td></tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--admin-surface)]/50 transition-colors">
                  <td className="px-6 py-4 text-[var(--admin-muted)] text-[13px] whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-[var(--admin-text)]">{item.customerName}</div>
                    <div className="text-[11px] text-[var(--admin-muted)]">{item.email || item.meta?.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1.5">
                      {item.meta?.items?.map((it, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-[12px] text-[var(--admin-muted)]">
                          <Package className="text-[var(--admin-accent)] shrink-0" size={12} />
                          <span className="font-bold text-[var(--admin-text)]">{it.qty}x</span> {it.name}
                        </div>
                      ))}
                    </div>
                    {item.orderNumber && <div className="text-[10px] font-mono text-blue-600 mt-2 bg-blue-50 w-fit px-1.5 py-0.5 rounded border border-blue-100">{item.orderNumber}</div>}
                  </td>
                  <td className="px-6 py-4 text-[var(--admin-muted)] text-[11px] italic max-w-[150px] truncate">
                    {item.meta?.address || 'Pickup'}
                  </td>
                  <td className="px-6 py-4 font-bold text-[var(--admin-text)]">KSh {item.amount.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`badge ${
                      item.paymentStatus === 'success' 
                        ? 'badge-green' 
                        : item.paymentStatus === 'pending_verification' 
                        ? 'badge-accent'
                        : item.paymentStatus === 'failed' ? 'badge-red' : 'badge-gray'
                    }`}>
                      {item.paymentStatus}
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
