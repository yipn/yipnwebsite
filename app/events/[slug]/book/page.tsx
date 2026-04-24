'use client';

import React, { useEffect, useState, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar, MapPin, Clock, Ticket, Check, ChevronRight, X, ArrowLeft,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';

type EventType = 'class' | 'workshop' | 'retreat' | 'meditation' | 'festival';

interface YIPNEvent {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  locationDetail?: string;
  type: EventType;
  capacity: number;
  registered: number;
  prices: { label: string; amount: number }[];
  instructor: string;
  imageUrl: string;
  images?: string[];
  tags: string[];
  featured?: boolean;
}

interface TicketInfo {
  name: string;
  email: string;
  phone: string;
  quantity: number;
  priceTierIdx: number;
}

const generateTicketId = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `YIPN-${seg(4)}-${seg(4)}`;
};

const formatDate = (date: string, endDate?: string) => {
  const fmt = (d: Date) => d.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const d = new Date(date);
  return endDate && endDate !== date ? `${fmt(d)} – ${fmt(new Date(endDate))}` : fmt(d);
};

export default function TicketBookingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();

  const [event, setEvent] = useState<YIPNEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [ticketInfo, setTicketInfo] = useState<TicketInfo>({
    name: '', email: '', phone: '', quantity: 1, priceTierIdx: 0,
  });
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'waiting' | 'success'>('init');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [lastOrderId, setLastOrderId] = useState('');
  const [finalTicketId, setFinalTicketId] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/events');
        if (!res.ok) throw new Error();
        const data = await res.json();
        const found = data.items.find((e: any) => (e.id === slug || (e.title.toLowerCase().replace(/\s+/g, '-') === slug)));
        if (found) setEvent(found);
      } catch (err) { console.error('Error fetching event:', err); }
      finally { setLoading(false); }
    })();
  }, [slug]);

  const currentPrice = event?.prices[ticketInfo.priceTierIdx]?.amount || 0;
  const totalPrice = currentPrice * ticketInfo.quantity;

  const handlePurchase = async () => {
    if (!event || !ticketInfo.name || !ticketInfo.email) return;

    if (totalPrice === 0) {
      setFinalTicketId(generateTicketId());
      setCheckoutStep('success'); // Free event bypasses M-Pesa
      return;
    }

    if (!ticketInfo.phone || ticketInfo.phone.replace(/\D/g, '').length < 9) {
      alert('Please enter a valid M-Pesa phone number.'); return;
    }

    setIsProcessing(true);
    setPaymentStatusMsg('Initiating M-Pesa STK Push...');

    try {
      let num = ticketInfo.phone.replace(/\D/g, '');
      if (num.startsWith('0')) num = '254' + num.slice(1);
      else if (num.length === 9) num = '254' + num;

      const pushRes = await fetch('/api/payhero/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalPrice,
          phone: num,
          type: 'event_ticket',
          meta: { eventId: event.id, ...ticketInfo }
        })
      });
      const pushData = await pushRes.json();

      if (!pushRes.ok || !pushData.success) {
        alert('Payment failed: ' + (pushData.message || 'Unknown error'));
        setIsProcessing(false);
        setPaymentStatusMsg('');
        return;
      }

      setLastOrderId(pushData.reference);
      setCheckoutStep('waiting');
      setIsProcessing(false);

      // Listen for backend webhook updates
      const unsub = onSnapshot(doc(clientDb, 'transactions', pushData.reference), (docSnap) => {
        if (docSnap.exists()) {
          const status = docSnap.data().status;
          if (status === 'success') {
            setFinalTicketId(generateTicketId());
            setCheckoutStep('success');
            unsub();
          } else if (status === 'failed') {
            alert('M-Pesa payment failed or was cancelled. Please try again.');
            setCheckoutStep('init');
            unsub();
          }
        }
      });

    } catch (err) {
      alert('Network error during checkout.');
      setIsProcessing(false);
      setPaymentStatusMsg('');
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-cream)]">
      <div className="w-8 h-8 border-2 border-[var(--color-tan)] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!event) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-cream)] p-6 text-center font-body">
      <h1 className="text-3xl font-bold text-[var(--color-dark)] mb-2 font-heading">Event Not Found</h1>
      <p className="text-[var(--color-muted)] mb-8">The event you are looking for might have moved or ended.</p>
      <Link href="/events" className="px-6 py-3 bg-[var(--color-dark)] text-white rounded-full font-bold transition-all hover:bg-[var(--color-tan)] hover:-translate-y-1">Return to Events</Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-cream)] py-12 px-4 sm:px-6 lg:px-8 font-body">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <button onClick={() => router.back()} className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-sm text-[var(--color-dark)] hover:bg-[var(--color-pale)] transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-[var(--color-dark)] tracking-tight font-heading">Complete Your Booking</h1>
            <p className="text-[var(--color-muted)] text-sm mt-1">{event.title} • {formatDate(event.date)}</p>
          </div>
        </div>

        {checkoutStep === 'success' ? (
          <div className="max-w-3xl mx-auto bg-white rounded-[2.5rem] p-10 md:p-14 text-center shadow-xl border border-[var(--color-pale)]">
            <div className="w-24 h-24 bg-[var(--color-accent)]/20 text-[var(--color-dark)] rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-[var(--color-accent)]/10 animate-bounce">
              <Check size={48} className="text-[var(--color-dark)]" />
            </div>
            <h2 className="text-4xl font-bold text-[var(--color-dark)] mb-4 font-heading">See you in the park!</h2>
            <p className="text-[var(--color-muted)] leading-relaxed mb-10 text-lg">
              Your ticket has been generated. We've sent a confirmation to <span className="font-bold text-[var(--color-dark)]">{ticketInfo.email}</span>. Please present your digital ticket at the entry.
            </p>
            <div className="p-4 bg-[var(--color-cream)] border border-[var(--color-pale)] rounded-xl font-mono text-sm text-[var(--color-tan)] inline-block mb-10">
              Ticket ID: {finalTicketId}
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={() => window.print()} className="px-8 py-4 bg-[var(--color-dark)] text-white rounded-2xl font-bold shadow-lg hover:bg-[var(--color-tan)] transition-all hover:-translate-y-1">
                Save Digital Ticket
              </button>
              <Link href="/events" className="px-8 py-4 bg-[var(--color-cream)] text-[var(--color-dark)] rounded-2xl font-bold hover:bg-[var(--color-pale)] transition-all border border-[var(--color-pale)]">
                More Events
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Column: Event & Attendee Forms */}
            <div className="lg:col-span-7 space-y-8">
              
              {/* Event Card */}
              <div className="bg-white rounded-[2rem] overflow-hidden shadow-lg shadow-[var(--color-dark)]/5 flex flex-col md:flex-row border border-[var(--color-pale)] hover:shadow-xl transition-shadow">
                <div className="relative w-full md:w-56 h-56 md:h-auto">
                  <Image src={event.imageUrl || event.images?.[0] || '/images/fallback.webp'} alt={event.title} fill className="object-cover" />
                </div>
                <div className="p-6 md:p-8 flex-1 flex flex-col justify-center">
                  <span className="inline-block px-3 py-1 bg-[var(--color-cream)] text-[var(--color-tan)] rounded-full text-[10px] font-bold uppercase tracking-widest mb-3 self-start">{event.type}</span>
                  <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-2 font-heading">{event.title}</h3>
                  <div className="space-y-2 mt-4">
                    <div className="flex items-center gap-3 text-sm text-[var(--color-muted)]">
                      <Calendar className="text-[var(--color-tan)] w-4 h-4" /> {formatDate(event.date)}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-[var(--color-muted)]">
                      <Clock className="text-[var(--color-tan)] w-4 h-4" /> {event.time}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-[var(--color-muted)]">
                      <MapPin className="text-[var(--color-tan)] w-4 h-4" /> {event.location}
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendee Form Grid */}
              <div className="bg-white rounded-[2rem] p-8 sm:p-10 shadow-lg shadow-[var(--color-dark)]/5 border border-[var(--color-pale)]">
                {checkoutStep === 'init' ? (
                  <>
                    <h3 className="text-xl font-bold text-[var(--color-dark)] mb-8 flex items-center gap-3">
                      <Ticket className="text-[var(--color-tan)]" size={24} /> Attendee Details
                    </h3>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">Full Name</label>
                        <input 
                          type="text" 
                          placeholder="Jane Doe"
                          className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50"
                          value={ticketInfo.name}
                          onChange={(e) => setTicketInfo({ ...ticketInfo, name: e.target.value })}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">Email Address</label>
                          <input 
                            type="email" 
                            placeholder="jane@example.com"
                            className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50"
                            value={ticketInfo.email}
                            onChange={(e) => setTicketInfo({ ...ticketInfo, email: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">M-Pesa Number</label>
                          <input 
                            type="tel" 
                            placeholder="07XX XXX XXX / 01XX XXX XXX"
                            className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-4 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50"
                            value={ticketInfo.phone}
                            onChange={(e) => setTicketInfo({ ...ticketInfo, phone: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    {event.prices.length > 1 && (
                      <div className="mt-10 pt-8 border-t border-[var(--color-pale)]">
                        <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-4">Select Ticket Type</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {event.prices.map((p, i) => (
                            <button
                              key={p.label}
                              onClick={() => setTicketInfo({ ...ticketInfo, priceTierIdx: i })}
                              className={`p-5 rounded-2xl border-2 text-left transition-all hover:-translate-y-1 ${ticketInfo.priceTierIdx === i ? 'border-[var(--color-tan)] bg-[var(--color-cream)] shadow-md' : 'border-[var(--color-pale)] bg-transparent hover:border-[var(--color-tan)]/30'}`}
                            >
                              <p className="text-sm font-bold text-[var(--color-dark)]">{p.label}</p>
                              <p className="text-lg font-black text-[var(--color-tan)] mt-1">KSh {p.amount.toLocaleString()}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-12 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 border-4 border-[var(--color-pale)] border-t-[var(--color-accent)] rounded-full animate-spin mb-8" />
                    <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-3 font-heading">Waiting for Payment...</h3>
                    <p className="text-[var(--color-muted)] leading-relaxed max-w-sm">
                      We've sent an M-Pesa prompt to <span className="font-bold text-[var(--color-dark)]">{ticketInfo.phone}</span>. Please enter your PIN to confirm your tickets.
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

                <div className="space-y-6 mb-8 relative z-10">
                  <div className="flex justify-between items-center text-white/70 text-sm">
                    <span>{event.prices[ticketInfo.priceTierIdx]?.label || 'Ticket'} × {ticketInfo.quantity}</span>
                    <span className="font-bold text-white">KSh {totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-white/70 text-sm">
                    <span>Platform Fee</span>
                    <span className="font-bold text-[var(--color-accent)] uppercase text-[10px] tracking-widest">Included</span>
                  </div>
                </div>

                <div className="pt-8 border-t border-white/10 mb-8 relative z-10">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-[var(--color-accent)] font-bold mb-1">Total Payable</p>
                      <h4 className="text-4xl font-black font-heading tracking-tight">{totalPrice === 0 ? 'FREE' : `KSh ${totalPrice.toLocaleString()}`}</h4>
                    </div>
                  </div>
                </div>

                {checkoutStep === 'init' && (
                  <div className="relative z-10">
                    <button
                      onClick={handlePurchase}
                      disabled={isProcessing || !ticketInfo.name || !ticketInfo.email}
                      className="w-full py-5 bg-[var(--color-accent)] text-[var(--color-dark)] rounded-2xl font-bold text-lg shadow-[0_8px_30px_rgba(122,204,122,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex justify-center items-center gap-2"
                    >
                      {isProcessing ? 'Processing...' : (totalPrice === 0 ? 'Reserve Ticket' : 'Pay with M-Pesa')}
                    </button>
                    <div className="text-center italic text-white/40 text-[10px] leading-relaxed mt-6">
                      By proceeding, you agree to our terms of booking.<br/>Safe & Secure STK Checkout.
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
