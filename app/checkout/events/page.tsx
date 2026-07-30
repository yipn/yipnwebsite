'use client';

import React, { useEffect, useState, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Calendar, MapPin, Clock, Ticket, Check, ArrowLeft, Plus, Minus, Loader2
} from 'lucide-react';
import { doc, onSnapshot, query, collection, where } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';
import { useToast } from '@/components/ui/Toast';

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
  type: EventType;
  capacity: number;
  prices: { label: string; amount: number }[];
  pricingOptions?: { label: string; amount: number }[];
  imageUrl: string;
  images?: string[];
}

interface Attendee {
  name: string;
}

interface TicketInfo {
  attendees: Attendee[];
  email: string;
  phone: string;
  priceTierIdx: number;
}

const formatDate = (date: string, endDate?: string) => {
  const fmt = (d: Date) => d.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const d = new Date(date);
  return endDate && endDate !== date ? `${fmt(d)} – ${fmt(new Date(endDate))}` : fmt(d);
};

function TicketBookingPage() {
  const { success, error } = useToast();
  const searchParams = useSearchParams();
  const slug = searchParams.get('slug');
  const router = useRouter();

  const [event, setEvent] = useState<YIPNEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [ticketInfo, setTicketInfo] = useState<TicketInfo>({
    attendees: [{ name: '' }], email: '', phone: '', priceTierIdx: 0,
  });
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'waiting' | 'success'>('init');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [showVerifyBtn, setShowVerifyBtn] = useState(false);
  const [generatedTickets, setGeneratedTickets] = useState<{ticketId: string, attendeeName: string}[]>([]);

  // Auto-fetch tickets when on success screen or when transaction confirms
  useEffect(() => {
    if (checkoutStep === 'success' && lastOrderId) {
      const q = query(collection(clientDb, 'tickets'), where('transactionId', '==', lastOrderId));
      const unsub = onSnapshot(q, (snap) => {
        if (!snap.empty) {
          const tickets = snap.docs.map(d => ({
            ticketId: d.id,
            attendeeName: d.data().attendeeName,
          }));
          setGeneratedTickets(tickets as any);
        }
      });
      return () => unsub();
    }
  }, [checkoutStep, lastOrderId]);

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

  const quantity = ticketInfo.attendees.length;
  const prices = event?.prices || event?.pricingOptions || [];
  const currentPrice = prices[ticketInfo.priceTierIdx]?.amount || 0;
  const totalPrice = currentPrice * quantity;

  const updateQuantity = (newQty: number) => {
    if (newQty < 1 || newQty > 10) return;
    const newAttendees = [...ticketInfo.attendees];
    if (newQty > quantity) {
      for (let i = quantity; i < newQty; i++) newAttendees.push({ name: '' });
    } else {
      newAttendees.splice(newQty);
    }
    setTicketInfo({ ...ticketInfo, attendees: newAttendees });
  };

  const updateAttendeeName = (index: number, name: string) => {
    const newAttendees = [...ticketInfo.attendees];
    const attendee = newAttendees[index];
    if (attendee) attendee.name = name;
    setTicketInfo({ ...ticketInfo, attendees: newAttendees });
  };

  const allNamesFilled = ticketInfo.attendees.every(a => a.name.trim().length > 0);

  const generateTicketsBackend = async (reference?: string) => {
    try {
      const res = await fetch('/api/tickets/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, event, ticketInfo })
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedTickets(data.tickets);
        setCheckoutStep('success');
        success('Tickets have been sent to your email!');
      } else {
        error('Payment confirmed, but ticket generation failed. Please contact support.');
        setCheckoutStep('success');
      }
    } catch (err) {
      error('Error connecting to ticket service.');
    }
  };

  const handlePurchase = async () => {
    if (!event || !allNamesFilled || !ticketInfo.email) return;

    if (totalPrice === 0) {
      setIsProcessing(true);
      await generateTicketsBackend();
      setIsProcessing(false);
      return;
    }

    if (!ticketInfo.phone || ticketInfo.phone.replace(/\D/g, '').length < 9) {
      error('Please enter a valid M-Pesa phone number.'); return;
    }

    setIsProcessing(true);

    try {
      let num = ticketInfo.phone.replace(/\D/g, '');
      if (num.startsWith('0')) num = '254' + num.slice(1);
      else if (num.length === 9) num = '254' + num;

      const pushRes = await fetch('/api/payments/stk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalPrice,
          phone: num,
          type: 'event_ticket',
          meta: { 
            eventId: event.id,
            eventTitle: event.title,
            eventDate: event.date,
            eventTime: event.time,
            eventLocation: event.location,
            ...ticketInfo 
          }
        })
      });
      const pushData = await pushRes.json();

      if (!pushRes.ok || !pushData.success) {
        error('Payment failed: ' + (pushData.message || 'Unknown error'));
        setIsProcessing(false);
        return;
      }

      setLastOrderId(pushData.reference);
      setCheckoutStep('waiting');
      setIsProcessing(false);
      
      // Show verify button after 15 seconds
      setTimeout(() => setShowVerifyBtn(true), 15000);

      // Listen for backend webhook updates
      const unsub = onSnapshot(doc(clientDb, 'transactions', pushData.reference), async (docSnap) => {
        if (docSnap.exists()) {
          const status = docSnap.data().status;
          if (status === 'success') {
            unsub();
            setCheckoutStep('success');
            // Trigger generation in background (it may already be running from callback)
            generateTicketsBackend(pushData.reference);
          } else if (status === 'failed') {
            error('M-Pesa payment failed or was cancelled. Please try again.');
            setCheckoutStep('init');
            unsub();
          }
        }
      });

    } catch (err) {
      error('Network error during checkout.');
      setIsProcessing(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!lastOrderId) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/payments/status?reference=${lastOrderId}`);
      const data = await res.json();
      if (data.success && data.status === 'success') {
        setCheckoutStep('success');
        generateTicketsBackend(lastOrderId);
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
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-cream)]">
      <div className="w-8 h-8 border-2 border-[var(--color-tan)] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!event) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-cream)] p-6 text-center">
      <h1 className="text-3xl font-bold text-[var(--color-dark)] mb-2">Event Not Found</h1>
      <Link href="/events" className="px-6 py-3 bg-[var(--color-dark)] text-white rounded-full font-bold transition-all hover:bg-[var(--color-tan)]">Return to Events</Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-cream)] py-12 px-4 sm:px-6 lg:px-8 font-body relative">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <button onClick={() => router.back()} className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-sm text-[var(--color-dark)] hover:bg-[var(--color-pale)] transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-[var(--color-dark)] tracking-tight font-heading">Complete Your Purchase</h1>
            <p className="text-[var(--color-muted)] text-sm mt-1">{event.title} • {formatDate(event.date)}</p>
          </div>
        </div>

        {checkoutStep === 'success' ? (
          <div className="max-w-3xl mx-auto bg-white rounded-[2.5rem] p-10 md:p-14 text-center shadow-2xl border border-[var(--color-pale)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-[var(--color-accent)]/5 rounded-full -mr-20 -mt-20 blur-3xl" />
            
            <div className="relative z-10">
              <div className="w-24 h-24 bg-[var(--color-accent)]/20 text-[var(--color-dark)] rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-[var(--color-accent)]/10 animate-bounce">
                <Check size={48} className="text-[var(--color-dark)]" />
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-[var(--color-dark)] mb-4 font-heading tracking-tight">See you at {event.title}!</h2>
              <p className="text-[var(--color-muted)] leading-relaxed mb-10 text-lg max-w-md mx-auto">
                Your tickets have been generated and sent to <span className="font-bold text-[var(--color-dark)]">{ticketInfo.email}</span>. Please present the QR codes at the entrance.
              </p>
              
              <div className="mb-12 text-left bg-[var(--color-cream)]/50 p-8 rounded-[2rem] border border-[var(--color-pale)] shadow-inner">
                 <div className="flex justify-between items-center mb-6">
                   <h4 className="font-bold text-[var(--color-dark)] uppercase text-[10px] tracking-widest">Confirmed Attendees</h4>
                   {generatedTickets.length > 0 && (
                     <span className="text-[10px] font-bold text-[var(--color-tan)] bg-white px-3 py-1 rounded-full border border-[var(--color-pale)]">{generatedTickets.length} {generatedTickets.length === 1 ? 'Ticket' : 'Tickets'}</span>
                   )}
                 </div>
                 
                 {generatedTickets.length === 0 ? (
                   <div className="flex flex-col items-center py-10 text-center">
                     <Loader2 className="animate-spin text-[var(--color-tan)] mb-4" size={24} />
                     <p className="text-sm font-medium text-[var(--color-muted)]">Finalizing your tickets and sending email...</p>
                   </div>
                 ) : (
                   <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                     {generatedTickets.map((t, i) => (
                       <div key={i} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-5 rounded-2xl shadow-sm border border-[var(--color-pale)] group hover:border-[var(--color-tan)]/30 transition-colors">
                          <div>
                            <p className="font-bold text-[var(--color-dark)]">{t.attendeeName}</p>
                            <p className="font-mono text-[10px] text-[var(--color-tan)] mt-0.5">{t.ticketId}</p>
                          </div>
                          <a 
                            href={`/api/tickets/${t.ticketId}/pdf`} 
                            download 
                            className="mt-4 sm:mt-0 px-5 py-2.5 bg-[var(--color-dark)] text-white text-[11px] font-bold rounded-xl hover:bg-[var(--color-tan)] transition-all flex items-center gap-2 shadow-md shadow-[var(--color-dark)]/10"
                          >
                            Download PDF
                          </a>
                       </div>
                     ))}
                   </div>
                 )}
              </div>

              <div className="flex flex-col sm:flex-row gap-6 justify-center">
                 <Link 
                   href="/events" 
                   className="px-10 py-4 bg-[var(--color-dark)] text-[var(--color-cream)] rounded-2xl font-bold shadow-xl shadow-[var(--color-dark)]/25 hover:bg-[var(--color-tan)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2"
                 >
                   Browse More Events
                 </Link>
                 <Link 
                   href="/" 
                   className="px-10 py-4 bg-white text-[var(--color-dark)] border-2 border-[var(--color-pale)] rounded-2xl font-bold hover:bg-[var(--color-cream)] transition-all text-center"
                 >
                   Back to Home
                 </Link>
              </div>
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
                    <div className="flex justify-between items-center mb-8 border-b border-[var(--color-pale)] pb-6">
                      <h3 className="text-xl font-bold text-[var(--color-dark)] flex items-center gap-3">
                        <Ticket className="text-[var(--color-tan)]" size={24} /> Ticket Details
                      </h3>
                      <div className="flex items-center gap-3 bg-[var(--color-cream)] p-2 rounded-full border border-[var(--color-pale)]">
                        <button onClick={() => updateQuantity(quantity - 1)} disabled={quantity <= 1} className="w-8 h-8 flex items-center justify-center rounded-full bg-white text-[var(--color-dark)] disabled:opacity-50 hover:bg-[var(--color-pale)] transition-colors"><Minus size={16}/></button>
                        <span className="font-bold w-4 text-[var(--color-dark)] text-center">{quantity}</span>
                        <button onClick={() => updateQuantity(quantity + 1)} disabled={quantity >= 10} className="w-8 h-8 flex items-center justify-center rounded-full bg-white text-[var(--color-dark)] disabled:opacity-50 hover:bg-[var(--color-pale)] transition-colors"><Plus size={16}/></button>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-2">Buyer Email</label>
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
                          {process.env.NEXT_PUBLIC_PAYMENT_RECIPIENT_NAME && (
                            <p className="mt-2 text-xs italic text-[var(--color-muted)]">
                              Note: Your M-Pesa prompt may show <strong>{process.env.NEXT_PUBLIC_PAYMENT_RECIPIENT_NAME}</strong> — this is our official payment partner for Yoga in the Park Nairobi.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 space-y-4">
                        <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Attendee Names</label>
                        {ticketInfo.attendees.map((att, idx) => (
                          <div key={idx} className="flex items-center gap-4">
                             <div className="w-8 h-8 shrink-0 bg-[var(--color-pale)] rounded-full flex items-center justify-center text-xs font-bold text-[var(--color-dark)]">{idx + 1}</div>
                             <input 
                                type="text" 
                                placeholder={`Attendee ${idx + 1} Name`}
                                className="w-full bg-[var(--color-cream)] border-none rounded-2xl px-5 py-3 text-[var(--color-dark)] focus:ring-2 focus:ring-[var(--color-tan)] outline-none transition-all placeholder-[var(--color-muted)]/50"
                                value={att.name}
                                onChange={(e) => updateAttendeeName(idx, e.target.value)}
                             />
                          </div>
                        ))}
                      </div>
                    </div>

                    {prices.length > 1 && (
                      <div className="mt-10 pt-8 border-t border-[var(--color-pale)]">
                        <label className="block text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-widest mb-4">Select Ticket Tier</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {prices.map((p: { label: string; amount: number }, i: number) => (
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
                    <div className="w-16 h-16 border-4 border-[var(--color-pale)] border-t-[var(--color-tan)] rounded-full animate-spin mb-8" />
                    <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-3 font-heading">Confirming Payment...</h3>
                    <p className="text-[var(--color-dark)]/70 leading-relaxed max-w-sm">
                      We've sent an M-Pesa prompt to <span className="font-bold text-[var(--color-dark)]">{ticketInfo.phone}</span>. Please enter your PIN to confirm your tickets.
                    </p>
                    
                    {showVerifyBtn && (
                      <button 
                        onClick={handleVerifyPayment} 
                        disabled={isProcessing}
                        className="mt-8 px-8 py-3 bg-[var(--color-dark)] text-[var(--color-cream)] rounded-xl font-bold text-sm shadow-lg hover:bg-[var(--color-tan)] transition-all flex items-center gap-2"
                      >
                        {isProcessing ? <Loader2 className="animate-spin" size={14} /> : null}
                        Verify Payment
                      </button>
                    )}

                    <button onClick={() => setCheckoutStep('init')} className="mt-10 text-xs font-bold text-[var(--color-dark)]/40 hover:text-[var(--color-dark)] uppercase tracking-widest transition-colors">
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="bg-[var(--color-dark)] text-white rounded-[2.5rem] p-8 sm:p-10 shadow-2xl sticky top-12 overflow-hidden border border-white/10">
                <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-20 -mt-20 blur-2xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-[var(--color-tan)]/10 rounded-full -ml-16 -mb-16 blur-2xl" />

                <h3 className="text-2xl font-bold mb-8 font-heading relative z-10">Order Summary</h3>

                <div className="space-y-6 mb-8 relative z-10">
                  <div className="flex justify-between items-center text-white/70 text-sm">
                    <span>{prices[ticketInfo.priceTierIdx]?.label || 'Ticket'} × {quantity}</span>
                    <span className="font-bold text-white">KSh {totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-white/70 text-sm">
                    <span>Platform Fee</span>
                    <span className="font-bold text-[var(--color-tan)] uppercase text-[10px] tracking-widest">Included</span>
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
                      disabled={isProcessing || !allNamesFilled || !ticketInfo.email}
                      className="w-full py-5 bg-[var(--color-accent)] text-[var(--color-dark)] rounded-2xl font-bold text-lg shadow-[0_8px_30px_rgba(122,204,122,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex justify-center items-center gap-2"
                    >
                      {isProcessing ? 'Processing...' : (totalPrice === 0 ? 'Reserve Ticket' : 'Pay with M-Pesa')}
                    </button>
                    <div className="text-center italic text-white/40 text-[10px] leading-relaxed mt-6">
                      By proceeding, you agree to our terms.<br/>Safe & Secure STK Checkout.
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

export default function TicketBookingPageWrapper() {
  return (
    <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[var(--color-cream)]"><div className="w-8 h-8 border-2 border-[var(--color-tan)] border-t-transparent rounded-full animate-spin" /></div>}>
      <TicketBookingPage />
    </React.Suspense>
  );
}
