'use client';

import React, { useEffect, useState, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaClock,
  FaUsers,
  FaTicketAlt,
  FaCheck,
  FaChevronRight,
  FaArrowLeft,
  FaWhatsapp,
  FaLeaf,
} from 'react-icons/fa';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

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
  type: string;
  capacity: number;
  registered: number;
  prices: { label: string; amount: number }[];
  instructor: string;
  imageUrl: string;
  tags: string[];
  featured?: boolean;
  externalLink?: string;
  useExternalLink?: boolean;
  includes?: string[];
}

const C = {
  cream: '#F7F1E1',
  dark: '#66371B',
  tan: '#8A6240',
  accent: '#7ACC7A',
  pale: '#E8DCC8',
  white: '#FFFFFF',
};

export default function EventSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const [event, setEvent] = useState<YIPNEvent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/events');
        const data = await res.json();
        const found = data.items.find((e: YIPNEvent) => (e.id === slug || (e.title.toLowerCase().replace(/\s+/g, '-') === slug)));
        setEvent(found || null);
      } catch (e) {
        console.error('Failed to load event:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F1E1]">
      <div className="w-8 h-8 border-2 border-[#8A6240] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!event) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F1E1] p-6 text-center">
      <h1 className="text-4xl font-bold text-[#66371B] mb-2 font-serif">Event Not Found</h1>
      <p className="text-[#9B7A5C] mb-8">The event you are looking for might have moved or ended.</p>
      <Link href="/events" className="px-8 py-3 bg-[#66371B] text-white rounded-full font-bold shadow-lg">Return to Events</Link>
    </div>
  );

  const lowestPrice = event.prices.length ? Math.min(...event.prices.map(p => p.amount)) : 0;
  const formatDate = (date: string, endDate?: string) => {
    const fmt = (d: Date) => d.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const d = new Date(date);
    return endDate && endDate !== date ? `${fmt(d)} – ${fmt(new Date(endDate))}` : fmt(d);
  };

  const bookingUrl = event.useExternalLink && event.externalLink ? event.externalLink : `/events/${slug}/book`;
  const isExternal = event.useExternalLink && !!event.externalLink;

  return (
    <div className="min-h-screen bg-[#F7F1E1]">
      {/* Hero Section */}
      <section className="relative h-[65vh] min-h-[500px] w-full overflow-hidden">
        <Image src={event.imageUrl || '/images/hero/hero-yoga-park-real-std.webp'} alt={event.title} fill className="object-cover" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-[#66371B]/90 via-[#66371B]/30 to-transparent" />
        
        <div className="absolute top-8 left-8 z-10">
          <button onClick={() => router.back()} className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20 transition-all">
            <FaArrowLeft />
          </button>
        </div>

        <div className="absolute bottom-12 left-0 right-0 z-10 px-8">
          <div className="max-w-6xl mx-auto">
             <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#7ACC7A] text-[#66371B] text-[10px] font-bold uppercase tracking-widest mb-6 shadow-lg">
               <FaLeaf /> {event.type}
             </div>
             <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-4 font-serif leading-tight max-w-4xl">{event.title}</h1>
             <p className="text-xl text-white/80 max-w-2xl font-light italic">{event.subtitle}</p>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="max-w-6xl mx-auto px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          
          {/* Main Info */}
          <div className="lg:col-span-7 space-y-12">
            <div>
              <h2 className="text-2xl font-bold text-[#66371B] mb-6 flex items-center gap-3">
                <span className="w-8 h-px bg-[#8A6240]" /> The Experience
              </h2>
              <p className="text-[#624632] text-lg leading-relaxed whitespace-pre-wrap">{event.description}</p>
            </div>

            {event.includes && event.includes.length > 0 && (
              <div className="bg-white/50 rounded-3xl p-8 border border-[#E8DCC8]">
                <h3 className="text-lg font-bold text-[#66371B] mb-6">What's Included</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {event.includes.map(item => (
                    <div key={item} className="flex items-start gap-3 text-sm text-[#8A6240]">
                      <div className="mt-1 w-5 h-5 flex items-center justify-center rounded-full bg-[#7ACC7A] text-[#66371B] shrink-0">
                        <FaCheck size={10} />
                      </div>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-8 bg-[#66371B] text-white rounded-[2.5rem] shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10" />
               <h3 className="text-xl font-bold mb-6">Join the YIPN Community</h3>
               <p className="text-white/70 text-sm mb-8 leading-relaxed">Stay updated on future editions, wellness tips, and pop-up sessions across Nairobi's green spaces.</p>
               <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 px-8 py-4 bg-[#7ACC7A] text-[#66371B] rounded-2xl font-bold hover:scale-[1.03] transition-transform">
                 <FaWhatsapp size={18} /> Join WhatsApp Family
               </a>
            </div>
          </div>

          {/* Sidebar: Logistics & CTA */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-8">
              <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-[#E8DCC8]">
                <div className="space-y-6 mb-10">
                  <div className="flex items-center gap-4 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[#F0E8D8] text-[#8A6240] shrink-0"><FaCalendarAlt /></div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[#9B7A5C] tracking-widest mb-0.5">When</p>
                      <p className="font-bold text-sm">{formatDate(event.date, event.endDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[#F0E8D8] text-[#8A6240] shrink-0"><FaClock /></div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[#9B7A5C] tracking-widest mb-0.5">Time</p>
                      <p className="font-bold text-sm">{event.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[#F0E8D8] text-[#8A6240] shrink-0"><FaMapMarkerAlt /></div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[#9B7A5C] tracking-widest mb-0.5">Where</p>
                      <p className="font-bold text-sm">{event.location}</p>
                      <p className="text-xs text-[#9B7A5C] font-medium">{event.locationDetail}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[#F0E8D8] text-[#8A6240] shrink-0"><FaUsers /></div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[#9B7A5C] tracking-widest mb-0.5">Guide</p>
                      <p className="font-bold text-sm">{event.instructor}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-[#E8DCC8]">
                  <div className="flex justify-between items-end mb-6">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[#9B7A5C] tracking-widest mb-1">Tickets from</p>
                      <p className="text-3xl font-black text-[#66371B]">KSh {lowestPrice.toLocaleString()}</p>
                    </div>
                    <FaTicketAlt className="text-4xl text-[#E8DCC8]" />
                  </div>

                  <Link 
                    href={bookingUrl}
                    target={isExternal ? "_blank" : undefined}
                    className="w-full py-5 flex items-center justify-center gap-3 bg-[#66371B] text-white rounded-2xl font-bold text-lg shadow-xl shadow-[#66371B]/20 hover:bg-[#8A6240] hover:scale-[1.02] transition-all"
                  >
                    {isExternal ? 'Get Tickets Externally' : 'Get Tickets Now'} <FaChevronRight size={14} />
                  </Link>
                  <p className="text-center text-[10px] text-[#9B7A5C] mt-4 font-medium italic">Secure checkout via M-Pesa</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
