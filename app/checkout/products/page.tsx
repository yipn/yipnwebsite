'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, ShoppingBag, X, Minus, Plus, Trash2, Check, Leaf, Box, LocateIcon, MapPin
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';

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
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutInfo, setCheckoutInfo] = useState({ name: '', email: '', phone: '', address: '' });
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'waiting' | 'success'>('init');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [lastOrderId, setLastOrderId] = useState('');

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
      const res = await fetch('/api/payhero/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: total,
          phone: formattedPhone,
          type: 'shop_order',
          meta: { ...checkoutInfo, items: cart.map(i => ({ id: i.product.id, name: i.product.name, qty: i.quantity })) }
        })
      });
      const data = await res.json();
      
      if (!res.ok || !data.success) throw new Error(data.message || 'Push failed');
      
      setLastOrderId(data.reference);
      setCheckoutStep('waiting');
      setIsProcessing(false);

      // Start Real-Time Listener
      const unsub = onSnapshot(doc(clientDb, 'transactions', data.reference), (docSnap) => {
        if (docSnap.exists()) {
          const status = docSnap.data().status;
          if (status === 'success') {
            setCheckoutStep('success');
            setCart([]);
            saveCartToStorage([]);
            unsub();
          } else if (status === 'failed') {
            alert('M-Pesa payment failed or was cancelled. Please try again.');
            setCheckoutStep('init');
            unsub();
          }
        }
      });

    } catch (err) {
      alert(err instanceof Error ? err.message : 'Payment error');
      setIsProcessing(false);
      setPaymentStatusMsg('');
    }
  };

  if (checkoutStep === 'success') {
    return (
      <div className="min-h-screen py-24 px-6 flex flex-col items-center justify-center text-center bg-[var(--color-cream)]">
        <div className="w-24 h-24 rounded-full bg-[var(--color-accent)]/20 text-[var(--color-dark)] flex items-center justify-center mb-8 shadow-xl shadow-[var(--color-accent)]/10 animate-bounce">
          <Check size={48} className="text-[var(--color-dark)]" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold mb-4 font-heading text-[var(--color-dark)] tracking-tight">Order Confirmed!</h1>
        <p className="max-w-md text-[var(--color-muted)] mb-10 leading-relaxed text-lg">
           Your mindful gear is being prepared. We have sent a receipt to <span className="font-bold text-[var(--color-dark)]">{checkoutInfo.email}</span>.
        </p>
        <div className="p-5 rounded-2xl border border-dashed border-[var(--color-pale)] font-mono text-sm mb-12 bg-white/50 text-[var(--color-tan)] shadow-sm">
           Order Reference: {lastOrderId}
        </div>
        <Link href="/shop" className="px-10 py-5 bg-[var(--color-dark)] text-white rounded-2xl font-bold hover:bg-[var(--color-tan)] transition-all shadow-xl hover:-translate-y-1">
           Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)] py-12 px-4 sm:px-6 lg:px-8 font-body">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <button onClick={() => router.back()} className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-sm text-[var(--color-dark)] hover:bg-[var(--color-pale)] transition-colors">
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
