'use client';

import { X, User, Mail, Phone, Calendar, CreditCard, ShoppingBag, MapPin, ExternalLink, Printer } from 'lucide-react';
import { Button, StatusBadge, Card } from '@/components/admin/ui';
import Link from 'next/link';

interface TransactionDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: any;
  type: 'ticket' | 'merchandise' | 'class';
}

export default function TransactionDetailDrawer({ isOpen, onClose, transaction, type }: TransactionDetailDrawerProps) {
  if (!transaction) return null;

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEntityLink = () => {
    if (type === 'ticket') return `/admin/events`;
    if (type === 'merchandise') return `/admin/shop`;
    if (type === 'class') return `/admin/classes`;
    return '#';
  };

  const getEntityLabel = () => {
    if (type === 'ticket') return 'View Event';
    if (type === 'merchandise') return 'View Product';
    if (type === 'class') return 'View Class';
    return 'View Details';
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[100] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div 
        className={`fixed top-0 right-0 bottom-0 w-full max-w-[450px] bg-[var(--color-cream)] border-l border-[var(--color-pale)] z-[101] shadow-2xl transition-transform duration-500 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-[var(--color-pale)] flex items-center justify-between bg-white">
            <div>
              <h2 className="text-[18px] font-bold text-[var(--color-dark)] m-0">Transaction Details</h2>
              <p className="text-[12px] text-[var(--color-muted)] mt-1 font-mono uppercase tracking-widest">{transaction.mpesaReceiptNumber || transaction.id}</p>
            </div>
            <button 
              onClick={onClose}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--color-cream)] transition-colors"
            >
              <X size={20} className="text-[var(--color-dark)]" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Status Section */}
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-[var(--color-pale)]">
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider mb-1">Status</span>
                <StatusBadge status={transaction.paymentStatus} />
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider mb-1 block">Amount</span>
                <span className="text-[20px] font-black text-[var(--color-dark)]">KSh {transaction.amount?.toLocaleString()}</span>
              </div>
            </div>

            {/* Customer Info */}
            <div className="space-y-3">
              <h3 className="text-[13px] font-bold text-[var(--color-dark)] uppercase tracking-wider px-1">Customer Information</h3>
              <Card className="p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] shrink-0">
                    <User size={16} />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[var(--color-dark)] m-0">{transaction.customerName || transaction.meta?.name}</p>
                    <p className="text-[12px] text-[var(--color-muted)]">Customer Name</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] shrink-0">
                    <Mail size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[var(--color-dark)] m-0 truncate">{transaction.email || transaction.meta?.email}</p>
                    <p className="text-[12px] text-[var(--color-muted)]">Email Address</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] shrink-0">
                    <Phone size={16} />
                  </div>
                  <div>
                    <p className="text-[14px] font-medium text-[var(--color-dark)] m-0">{transaction.phone || transaction.meta?.phone || 'N/A'}</p>
                    <p className="text-[12px] text-[var(--color-muted)]">Phone Number</p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Order/Item Info */}
            <div className="space-y-3">
              <h3 className="text-[13px] font-bold text-[var(--color-dark)] uppercase tracking-wider px-1">Order Details</h3>
              <Card className="p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] shrink-0">
                    <ShoppingBag size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[14px] font-bold text-[var(--color-dark)] m-0">{transaction.itemName}</p>
                    <div className="mt-2 flex flex-col gap-1">
                      {type === 'merchandise' && transaction.meta?.items?.map((it: any, i: number) => (
                        <div key={i} className="text-[12px] text-[var(--color-muted)] flex justify-between">
                          <span>{it.qty}x {it.name}</span>
                          <span className="font-medium">KSh {(it.price * it.qty).toLocaleString()}</span>
                        </div>
                      ))}
                      {type === 'ticket' && (
                        <div className="text-[12px] text-[var(--color-muted)]">
                          {transaction.meta?.quantity || transaction.meta?.attendees?.length || 1} Tickets purchased
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                {transaction.meta?.address && (
                  <div className="flex items-start gap-3 pt-3 border-t border-[var(--color-pale)]">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] shrink-0">
                      <MapPin size={16} />
                    </div>
                    <div>
                      <p className="text-[12px] leading-relaxed text-[var(--color-dark)] m-0">{transaction.meta.address}</p>
                      <p className="text-[11px] text-[var(--color-muted)] mt-1 uppercase">Shipping Address</p>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {/* Payment Audit */}
            <div className="space-y-3">
              <h3 className="text-[13px] font-bold text-[var(--color-dark)] uppercase tracking-wider px-1">Payment Audit</h3>
              <Card className="p-4 space-y-4 bg-[var(--color-light-cream)]/50">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] text-[var(--color-muted)] uppercase block mb-1">M-Pesa Receipt</span>
                    <span className="text-[13px] font-bold text-[var(--color-dark)] font-mono">{transaction.mpesaReceiptNumber || '---'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--color-muted)] uppercase block mb-1">Date & Time</span>
                    <span className="text-[13px] font-medium text-[var(--color-dark)]">{formatDate(transaction.date)}</span>
                  </div>
                </div>
                {transaction.orderNumber && (
                  <div className="pt-3 border-t border-[var(--color-pale)]">
                    <span className="text-[10px] text-[var(--color-muted)] uppercase block mb-1">Internal Reference</span>
                    <span className="text-[13px] font-bold text-blue-600 font-mono">{transaction.orderNumber}</span>
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-[var(--color-pale)] bg-white space-y-3">
            <div className="flex gap-3">
              <Link href={getEntityLink()} className="flex-1">
                <Button variant="ghost" icon={<ExternalLink size={16} />} className="w-full">
                  {getEntityLabel()}
                </Button>
              </Link>
              <Button variant="ghost" icon={<Printer size={16} />} onClick={() => window.print()}>
                Print
              </Button>
            </div>
            {transaction.paymentStatus === 'pending' && (
              <Button variant="primary" className="w-full bg-green-600 border-green-700 hover:bg-green-700 text-white">
                Confirm Manually
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
