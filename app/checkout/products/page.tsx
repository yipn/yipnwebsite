'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, ShoppingBag, X, Minus, Plus, Trash2, Check, Leaf, Box, LocateIcon, MapPin, Loader2, Download
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';
import { useToast } from '@/components/ui/Toast';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  variants?: any[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariants?: { [key: string]: string };
  totalPrice?: number;
}

const getCartFromStorage = (): CartItem[] => {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem('yitp_cart') || '[]'); } catch { return []; }
};

const saveCartToStorage = (cart: CartItem[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('yitp_cart', JSON.stringify(cart));
};

export default function MerchandiseCheckoutPage() {
  const { success, error } = useToast();
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutInfo, setCheckoutInfo] = useState({ name: '', email: '', phone: '', address: '' });
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'waiting' | 'success'>('init');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [showVerifyBtn, setShowVerifyBtn] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{items: CartItem[], total: number, orderId: string, date: string} | null>(null);

  useEffect(() => {
    setCart(getCartFromStorage());
  }, []);

  const total = cart.reduce((sum, i) => sum + (i.totalPrice || i.product.price) * i.quantity, 0);

  const updateQty = (item: CartItem, qty: number) => {
    let next: CartItem[];
    if (qty <= 0) next = cart.filter(i => i !== item);
    else next = cart.map(i => i === item ? { ...i, quantity: qty } : i);
    setCart(next);
    saveCartToStorage(next);
  };

  const remove = (item: CartItem) => {
    const next = cart.filter(i => i !== item);
    setCart(next);
    saveCartToStorage(next);
  };

  const formatPhone = (p: string) => {
    const num = p.replace(/\D/g, '');
    if (num.startsWith('0')) return '254' + num.slice(1);
    if (num.length === 9) return '254' + num;
    return num;
  };

  const handlePay = async () => {
    if (!checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone) return;
    if (total === 0) return;
    
    setIsProcessing(true);
    setPaymentStatusMsg('Initiating M-Pesa...');
    
    try {
      const formattedPhone = formatPhone(checkoutInfo.phone);
      const res = await fetch('/api/payments/stk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: total,
          phone: formattedPhone,
          type: 'shop_order',
          meta: { 
            ...checkoutInfo, 
            items: cart.map(i => ({ 
              id: i.product.id, 
              name: i.product.name, 
              quantity: i.quantity,
              price: i.product.price 
            })) 
          }
        })
      });
      const data = await res.json();
      
      if (!res.ok || !data.success) throw new Error(data.message || 'Push failed');
      
      setLastOrderId(data.reference);
      setCheckoutStep('waiting');
      setIsProcessing(false);
      
      // Show verify button after 15 seconds if still waiting
      setTimeout(() => setShowVerifyBtn(true), 15000);

      // Start Real-Time Listener
      const unsub = onSnapshot(doc(clientDb, 'transactions', data.reference), (docSnap) => {
        if (docSnap.exists()) {
          const status = docSnap.data().status;
          if (status === 'success') {
            setCompletedOrder({
              items: [...cart],
              total: total,
              orderId: data.reference,
              date: new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
            });
            setCheckoutStep('success');
            setCart([]);
            saveCartToStorage([]);
            unsub();
          } else if (status === 'failed') {
            error('M-Pesa payment failed or was cancelled. Please try again.');
            setCheckoutStep('init');
            unsub();
          }
        }
      });

    } catch (err) {
      error(err instanceof Error ? err.message : 'Payment error');
      setIsProcessing(false);
      setPaymentStatusMsg('');
    }
  };

  const handleVerifyPayment = async () => {
    if (!lastOrderId) return;
    setIsProcessing(true);
    setPaymentStatusMsg('Verifying payment...');
    try {
      const res = await fetch(`/api/payments/status?reference=${lastOrderId}`);
      const data = await res.json();
      if (data.success && data.status === 'success') {
        setCompletedOrder({
          items: [...cart],
          total: total,
          orderId: lastOrderId,
          date: new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
        });
        setCheckoutStep('success');
        setCart([]);
        saveCartToStorage([]);
      } else if (data.status === 'failed') {
        error('Payment failed. Please try again.');
        setCheckoutStep('init');
      } else {
        error('Payment still pending. If you have entered your PIN, please wait a few more seconds.');
      }
    } catch (err) {
      console.error('Verify error:', err);
    } finally {
      setIsProcessing(false);
      setPaymentStatusMsg('');
    }
  };

  if (checkoutStep === 'success' && completedOrder) {
    return (
      <div className="min-h-screen py-24 px-6 flex flex-col items-center justify-center bg-[var(--color-cream)]">
        {/* Confetti-like success animation would go here, but using premium static UI */}
        
        <div className="w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl shadow-[var(--color-dark)]/5 overflow-hidden border border-[var(--color-pale)]">
          {/* Header */}
          <div className="bg-[var(--color-dark)] p-10 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 blur-2xl" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-[var(--color-tan)]/20 rounded-full -ml-12 -mb-12 blur-2xl" />
            
            <div className="relative z-10">
              <div className="w-16 h-16 rounded-full bg-[var(--color-accent)]/20 text-[var(--color-accent)] flex items-center justify-center mx-auto mb-6">
                <Check size={32} />
              </div>
              <h1 className="text-3xl font-bold text-[var(--color-cream)] font-heading tracking-tight">Order Confirmed!</h1>
              <p className="text-[var(--color-cream)]/70 text-sm mt-2">We've sent a receipt to {checkoutInfo.email}</p>
            </div>
          </div>

          {/* Receipt Content */}
          <div className="p-8 md:p-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 pb-8 border-b border-[var(--color-pale)]">
              <div>
                <p className="text-[10px] uppercase font-bold text-[var(--color-muted)] tracking-widest mb-1">Order Number</p>
                <div className="flex items-center gap-3">
                   <span className="text-lg font-mono font-bold text-[var(--color-dark)]">{completedOrder.orderId}</span>
                   <span className="px-3 py-1 bg-[var(--color-cream)] text-[var(--color-tan)] rounded-full text-[10px] font-bold">PAID</span>
                </div>
              </div>
              <div className="mt-4 md:mt-0 text-left md:text-right">
                <p className="text-[10px] uppercase font-bold text-[var(--color-muted)] tracking-widest mb-1">Date</p>
                <p className="font-bold text-[var(--color-dark)]">{completedOrder.date}</p>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-6 mb-10">
              {completedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-[var(--color-cream)]/30 p-4 rounded-2xl border border-[var(--color-pale)]/50">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-white border border-[var(--color-pale)] overflow-hidden shrink-0">
                      {item.product.imageUrl && (
                        <Image src={item.product.imageUrl} alt={item.product.name} width={56} height={56} className="object-cover w-full h-full" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-[var(--color-dark)] text-sm">{item.product.name}</p>
                      <p className="text-[10px] text-[var(--color-muted)] mt-0.5">
                        {item.selectedVariants ? Object.values(item.selectedVariants).join(' / ') : 'Standard'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[var(--color-dark)]">KSh {item.product.price.toLocaleString()}</p>
                    <p className="text-[10px] text-[var(--color-muted)]">Qty: {item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Total Section */}
            <div className="pt-8 border-t border-[var(--color-pale)] flex justify-between items-end">
              <div>
                <p className="text-[10px] uppercase font-bold text-[var(--color-muted)] tracking-widest mb-1">Subtotal</p>
                <p className="text-sm font-bold text-[var(--color-dark)]">KSh {completedOrder.total.toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase font-bold text-[var(--color-tan)] tracking-widest mb-1">Total Amount</p>
                <p className="text-4xl font-black text-[var(--color-dark)] font-heading">KSh {completedOrder.total.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="bg-[var(--color-cream)] p-8 flex flex-col sm:flex-row gap-6 justify-between items-center border-t border-[var(--color-pale)]">
             <a 
               href={`/api/receipts/${completedOrder.orderId}/pdf`} 
               download
               className="flex items-center gap-3 px-6 py-3 bg-[var(--color-tan)] text-white rounded-2xl text-xs font-bold shadow-lg shadow-[var(--color-tan)]/10 hover:brightness-110 transition-all group"
             >
               <Download size={14} />
               Download Receipt (PDF)
             </a>
             <Link 
               href="/shop" 
               className="w-full sm:w-auto px-10 py-4 bg-[var(--color-dark)] text-[var(--color-cream)] rounded-2xl text-sm font-bold shadow-xl shadow-[var(--color-dark)]/25 hover:bg-[var(--color-tan)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2"
             >
               Return to Shop
             </Link>
          </div>
        </div>
        
        <p className="mt-12 text-[var(--color-muted)] text-xs italic">
           Need help? Contact us at support@yogaintheparknairobi.com
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)] py-12 px-4 sm:px-6 lg:px-8 font-body">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <button onClick={() => router.push('/shop')} className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-sm text-[var(--color-dark)] hover:bg-[var(--color-pale)] transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-[var(--color-dark)] tracking-tight font-heading">Secure Checkout</h1>
            <p className="text-[var(--color-muted)] text-sm mt-1">Complete your order details below</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Delivery & Payment Details */}
          <div className="lg:col-span-7 space-y-8">
            <div className="bg-white rounded-[2rem] p-8 sm:p-10 border border-[var(--color-pale)] shadow-lg shadow-[var(--color-dark)]/5">
              
              {checkoutStep === 'init' ? (
                <>
                  <h3 className="text-xl font-bold text-[var(--color-dark)] mb-8 flex items-center gap-3">
                    <MapPin className="text-[var(--color-tan)]" size={24} /> Delivery Details
                  </h3>
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">Full Name</label>
                        <input type="text" value={checkoutInfo.name} onChange={e => setCheckoutInfo(p => ({ ...p, name: e.target.value }))} className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50" placeholder="Jane Doe" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">Email Address</label>
                        <input type="email" value={checkoutInfo.email} onChange={e => setCheckoutInfo(p => ({ ...p, email: e.target.value }))} className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50" placeholder="jane@example.com" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">M-Pesa Number</label>
                      <input type="tel" placeholder="07XX XXX XXX / 01XX XXX XXX" value={checkoutInfo.phone} onChange={e => setCheckoutInfo(p => ({ ...p, phone: e.target.value }))} className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50" />
                      {process.env.NEXT_PUBLIC_PAYMENT_RECIPIENT_NAME && (
                        <p className="mt-2 text-xs italic text-[var(--color-muted)]">
                          Note: Your M-Pesa prompt may show <strong>{process.env.NEXT_PUBLIC_PAYMENT_RECIPIENT_NAME}</strong> — this is our official payment partner for Yoga in the Park Nairobi.
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">Delivery Address</label>
                      <textarea rows={3} value={checkoutInfo.address} onChange={e => setCheckoutInfo(p => ({ ...p, address: e.target.value }))} className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all resize-none placeholder-[var(--color-muted)]/50" placeholder="Estate, Apartment, Door Number..." />
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 border-4 border-[var(--color-pale)] border-t-[var(--color-accent)] rounded-full animate-spin mb-8" />
                  <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-3 font-heading">Waiting for Payment...</h3>
                  <p className="text-[var(--color-muted)] leading-relaxed max-w-sm">
                    We've sent an M-Pesa prompt to <span className="font-bold text-[var(--color-dark)]">{checkoutInfo.phone}</span>. Please enter your PIN to confirm.
                  </p>
                  <p className="text-xs text-[var(--color-tan)] mt-6 animate-pulse">Waiting for M-Pesa confirmation...</p>
                  
                  {showVerifyBtn && (
                    <button 
                      onClick={handleVerifyPayment} 
                      disabled={isProcessing}
                      className="mt-6 px-6 py-2 border-2 border-[var(--color-accent)] text-[var(--color-dark)] rounded-xl font-bold text-sm hover:bg-[var(--color-accent)] transition-all flex items-center gap-2"
                    >
                      {isProcessing ? <Loader2 className="animate-spin" size={14} /> : null}
                      Verify Payment
                    </button>
                  )}
                  
                   <button onClick={() => setCheckoutStep('init')} className="mt-8 text-sm font-bold text-[var(--color-muted)] hover:text-[var(--color-dark)] transition-colors">
                     Cancel payment
                   </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-[var(--color-dark)] text-white rounded-[2.5rem] p-8 sm:p-10 shadow-2xl sticky top-12 overflow-hidden border border-white/10">
              <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-20 -mt-20 blur-2xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-[var(--color-accent)]/10 rounded-full -ml-16 -mb-16 blur-2xl" />

              <h3 className="text-2xl font-bold mb-8 font-heading relative z-10">Order Summary</h3>

              <div className="space-y-6 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar relative z-10">
                {cart.length === 0 ? (
                  <p className="text-white/50 text-sm">Your cart is empty.</p>
                ) : cart.map((item, idx) => (
                  <div key={idx} className="flex gap-4 items-center bg-white/5 p-4 rounded-2xl border border-white/5">
                    <div className="w-16 h-16 bg-white/10 rounded-xl overflow-hidden relative flex-shrink-0">
                      {item.product.imageUrl ? <Image src={item.product.imageUrl} alt={item.product.name} fill className="object-cover" sizes="64px" /> : <Box className="m-auto mt-4 text-white/50" size={24} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold truncate text-white">{item.product.name}</h4>
                      {item.selectedVariants && (
                        <p className="text-xs text-white/60 mb-2 truncate">{Object.entries(item.selectedVariants).map(([k,v]) => `${k}: ${v}`).join(' · ')}</p>
                      )}
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3 bg-white/10 rounded-full px-2 py-1">
                          <button onClick={() => updateQty(item, item.quantity - 1)} className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"><Minus size={10} /></button>
                          <span className="text-xs font-bold w-3 text-center text-white">{item.quantity}</span>
                          <button onClick={() => updateQty(item, item.quantity + 1)} className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"><Plus size={10} /></button>
                        </div>
                        <p className="font-black text-[var(--color-accent)] text-sm">KSh {((item.totalPrice || item.product.price) * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-8 border-t border-white/10 relative z-10">
                <div className="flex justify-between items-center text-white/70 mb-4 text-sm">
                  <span>Subtotal</span>
                  <span className="font-bold text-white">KSh {total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-white/70 mb-6 text-sm">
                  <span>Delivery</span>
                  <span className="font-bold text-white">Calculated later</span>
                </div>
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <p className="text-[10px] font-bold text-[var(--color-accent)] uppercase tracking-widest mb-1">Total Payable</p>
                    <h3 className="text-4xl font-black font-heading tracking-tight">KSh {total.toLocaleString()}</h3>
                  </div>
                </div>

                {checkoutStep === 'init' && (
                  <button 
                    onClick={handlePay} 
                    disabled={!checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone || isProcessing || cart.length === 0} 
                    className="w-full py-5 bg-[var(--color-accent)] text-[var(--color-dark)] rounded-2xl font-bold text-lg hover:scale-[1.02] transition-all shadow-[0_8px_30px_rgba(122,204,122,0.3)] disabled:opacity-50 flex justify-center items-center gap-2"
                  >
                    {isProcessing ? 'Processing...' : 'Pay with M-Pesa'}
                  </button>
                )}
                
                <div className="flex items-center justify-center gap-2 mt-6 text-white/60">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-accent)] animate-pulse" />
                  <p className="text-[10px] font-bold uppercase tracking-widest">Secure STK Checkout</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
