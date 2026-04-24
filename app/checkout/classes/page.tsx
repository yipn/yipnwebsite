'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check, Loader2, ShieldCheck, MapPin, User, Mail, Phone, CreditCard } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';

interface PricingPlan {
  id: string;
  label: string;
  price: number;
  period: string;
  features: string[];
}

function ClassesCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planId = searchParams.get('planId');

  const [plan, setPlan] = useState<PricingPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutInfo, setCheckoutInfo] = useState({ name: '', email: '', phone: '' });
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'waiting' | 'success'>('init');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastOrderId, setLastOrderId] = useState('');

  useEffect(() => {
    async function fetchPlan() {
      try {
        const res = await fetch('/api/pricing-plans');
        const data = await res.json();
        const found = (data.items || []).find((p: any) => p.id === planId);
        if (found) {
          setPlan(found);
        } else if (data.items?.length > 0) {
          setPlan(data.items[0]); // Default to first plan if ID not found
        }
      } catch (err) {
        console.error('Failed to fetch plan', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPlan();
  }, [planId]);

  const formatPhone = (p: string) => {
    const num = p.replace(/\D/g, '');
    if (num.startsWith('0')) return '254' + num.slice(1);
    if (num.length === 9) return '254' + num;
    return num;
  };

  const handlePay = async () => {
    if (!plan || !checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone) return;
    
    setIsProcessing(true);
    try {
      const formattedPhone = formatPhone(checkoutInfo.phone);
      const res = await fetch('/api/payhero/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: plan.price,
          phone: formattedPhone,
          type: 'class_subscription',
          meta: { 
            ...checkoutInfo, 
            planId: plan.id, 
            planLabel: plan.label 
          }
        })
      });
      const data = await res.json();
      
      if (!res.ok || !data.success) throw new Error(data.message || 'Push failed');
      
      setLastOrderId(data.reference);
      setCheckoutStep('waiting');
      setIsProcessing(false);

      // Real-time listener for payment success
      const unsub = onSnapshot(doc(clientDb, 'transactions', data.reference), (docSnap) => {
        if (docSnap.exists()) {
          const status = docSnap.data().status;
          if (status === 'success') {
            setCheckoutStep('success');
            unsub();
          } else if (status === 'failed') {
            alert('Payment failed. Please try again.');
            setCheckoutStep('init');
            unsub();
          }
        }
      });

    } catch (err) {
      alert(err instanceof Error ? err.message : 'Payment error');
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F1E1]">
        <Loader2 className="animate-spin text-[#8A6240]" size={40} />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F1E1] p-6 text-center">
        <h1 className="text-2xl font-bold text-[#66371B] mb-4">Plan not found</h1>
        <Link href="/classes" className="btn-primary px-8 py-3 rounded-full">Back to Classes</Link>
      </div>
    );
  }

  if (checkoutStep === 'success') {
    return (
      <div className="min-h-screen py-24 px-6 flex flex-col items-center justify-center text-center bg-[#F7F1E1]">
        <div className="w-24 h-24 rounded-full bg-[#7ACC7A]/20 text-[#66371B] flex items-center justify-center mb-8 animate-bounce">
          <Check size={48} />
        </div>
        <h1 className="text-4xl font-bold mb-4 text-[#66371B]">Subscription Active!</h1>
        <p className="max-w-md text-[#9B7A5C] mb-10 leading-relaxed text-lg">
          Welcome to the family! Your <strong>{plan.label}</strong> is now active. We've sent a confirmation to <strong>{checkoutInfo.email}</strong>.
        </p>
        <div className="p-4 rounded-xl border border-dashed border-[#E8DCC8] font-mono text-sm mb-12 bg-white/50 text-[#8A6240]">
          Ref: {lastOrderId}
        </div>
        <Link href="/classes" className="btn-primary px-10 py-4 rounded-2xl">
          View Classes
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F1E1] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm hover:bg-[#E8DCC8] transition-colors">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-2xl font-bold text-[#66371B]">Class Subscription</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-8 border border-[#E8DCC8] shadow-sm">
              {checkoutStep === 'init' ? (
                <>
                  <h3 className="text-lg font-bold text-[#66371B] mb-8 flex items-center gap-2">
                    <User className="text-[#8A6240]" size={20} /> Your Details
                  </h3>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-bold text-[#9B7A5C] uppercase tracking-widest mb-2">Full Name</label>
                      <input 
                        type="text" 
                        value={checkoutInfo.name} 
                        onChange={e => setCheckoutInfo(p => ({ ...p, name: e.target.value }))} 
                        className="w-full bg-[#F0E8D8] border-none rounded-xl px-5 py-4 text-[#66371B] outline-none focus:ring-2 focus:ring-[#8A6240]" 
                        placeholder="Jane Doe" 
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#9B7A5C] uppercase tracking-widest mb-2">Email Address</label>
                      <input 
                        type="email" 
                        value={checkoutInfo.email} 
                        onChange={e => setCheckoutInfo(p => ({ ...p, email: e.target.value }))} 
                        className="w-full bg-[#F0E8D8] border-none rounded-xl px-5 py-4 text-[#66371B] outline-none focus:ring-2 focus:ring-[#8A6240]" 
                        placeholder="jane@example.com" 
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#9B7A5C] uppercase tracking-widest mb-2">M-Pesa Number</label>
                      <input 
                        type="tel" 
                        value={checkoutInfo.phone} 
                        onChange={e => setCheckoutInfo(p => ({ ...p, phone: e.target.value }))} 
                        className="w-full bg-[#F0E8D8] border-none rounded-xl px-5 py-4 text-[#66371B] outline-none focus:ring-2 focus:ring-[#8A6240]" 
                        placeholder="07XX XXX XXX" 
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 border-4 border-[#E8DCC8] border-t-[#7ACC7A] rounded-full animate-spin mb-8" />
                  <h3 className="text-xl font-bold text-[#66371B] mb-2">Confirming Payment</h3>
                  <p className="text-[#9B7A5C] text-sm max-w-xs">
                    Please check your phone for the M-Pesa prompt and enter your PIN.
                  </p>
                  <button onClick={() => setCheckoutStep('init')} className="mt-8 text-xs font-bold text-[#9B7A5C] hover:text-[#66371B]">
                    Cancel & Edit Info
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="lg:col-span-5">
            <div className="bg-[#66371B] text-white rounded-3xl p-8 shadow-xl sticky top-8">
              <h3 className="text-xl font-bold mb-6">Plan Summary</h3>
              
              <div className="bg-white/10 rounded-2xl p-6 mb-8 border border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#E8DCC8] mb-1">{plan.period}</p>
                <h4 className="text-2xl font-bold mb-4">{plan.label}</h4>
                <div className="text-3xl font-black text-[#7ACC7A]">
                  Ksh {plan.price.toLocaleString()}
                </div>
              </div>

              <ul className="space-y-3 mb-10">
                {plan.features.slice(0, 3).map((f, i) => (
                  <li key={i} className="text-sm text-white/70 flex gap-3">
                    <Check size={16} className="text-[#7ACC7A] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {checkoutStep === 'init' && (
                <button 
                  onClick={handlePay}
                  disabled={!checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone || isProcessing}
                  className="w-full py-4 bg-[#7ACC7A] text-[#66371B] rounded-xl font-bold text-lg hover:scale-[1.02] transition-all disabled:opacity-50 shadow-lg shadow-[#7ACC7A]/20"
                >
                  {isProcessing ? 'Processing...' : 'Complete Purchase'}
                </button>
              )}

              <div className="mt-6 flex items-center justify-center gap-2 text-white/40 text-[10px] uppercase font-bold tracking-widest">
                <ShieldCheck size={14} /> Secure M-Pesa Checkout
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ClassesCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#F7F1E1]"><Loader2 className="animate-spin text-[#8A6240]" size={40} /></div>}>
      <ClassesCheckoutContent />
    </Suspense>
  );
}
