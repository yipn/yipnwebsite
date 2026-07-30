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
import { normalizeImageUrl } from '@/lib/media';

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
  pricingOptions?: { label: string; amount: number }[];
  instructor: string;
  imageUrl: string;
  images?: string[];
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

  const prices = event.prices || event.pricingOptions || [];
  const lowestPrice = prices.length ? Math.min(...prices.map(p => p.amount)) : 0;
  const formatDate = (date: string, endDate?: string) => {
    const fmt = (d: Date) => d.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const d = new Date(date);
    return endDate && endDate !== date ? `${fmt(d)} – ${fmt(new Date(endDate))}` : fmt(d);
  };

  const bookingUrl = event.useExternalLink && event.externalLink ? event.externalLink : `/checkout/events?slug=${slug}`;
  const isExternal = event.useExternalLink && !!event.externalLink;

  return (
    <div className="min-h-screen bg-[#F7F1E1]">
      {/* Top Section */}
      <div className="max-w-6xl mx-auto px-8 pt-12 pb-8">
        <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm text-[#66371B] border border-[#E8DCC8] hover:bg-[#F0E8D8] transition-all mb-8">
          <FaArrowLeft size={14} />
        </button>

        <div className="flex flex-col md:flex-row gap-10">
          <div className="w-full md:w-1/3 shrink-0">
            <div className="relative aspect-[3/4] rounded-[2rem] overflow-hidden shadow-2xl">
              <Image src={normalizeImageUrl(event.imageUrl || event.images?.[0])} alt={event.title} fill className="object-cover" priority />
            </div>
          </div>
          
          <div className="w-full md:w-2/3 flex flex-col justify-end pb-4">
             <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#7ACC7A] text-[#66371B] text-[10px] font-bold uppercase tracking-widest mb-4 w-fit shadow-sm">
               <FaLeaf /> {event.type}
             </div>
             <h1 className="text-4xl md:text-6xl font-bold text-[#66371B] mb-4 font-serif leading-tight">{event.title}</h1>
             <p className="text-xl text-[#9B7A5C] font-light italic">{event.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <section className="max-w-6xl mx-auto px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          
          {/* Main Info */}
          <div className="lg:col-span-7 space-y-12">
            <div>
              <h2 className="text-2xl font-bold text-[#66371B] mb-6 flex items-center gap-3">
                <span className="w-8 h-px bg-[#8A6240]" /> The Experience
              </h2>
              <div 
                className="text-[#624632] text-lg leading-relaxed whitespace-pre-wrap [&>p]:mb-4 [&>ul]:list-disc [&>ul]:ml-6 [&>ul]:mb-4" 
                dangerouslySetInnerHTML={{ __html: event.description }} 
              />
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
              <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
                <div className="space-y-8 mb-8">
                  <div className="flex items-center gap-5 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#F0E8D8] text-[#66371B] shrink-0"><FaCalendarAlt size={18} /></div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-[#9B7A5C] tracking-[0.15em] mb-1">When</p>
                      <p className="font-bold text-[15px]">{formatDate(event.date, event.endDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#F0E8D8] text-[#66371B] shrink-0"><FaClock size={18} /></div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-[#9B7A5C] tracking-[0.15em] mb-1">Time</p>
                      <p className="font-bold text-[15px]">{event.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#F0E8D8] text-[#66371B] shrink-0"><FaMapMarkerAlt size={18} /></div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-[#9B7A5C] tracking-[0.15em] mb-1">Where</p>
                      <p className="font-bold text-[15px] leading-snug">{event.location}</p>
                      <p className="text-[13px] text-[#9B7A5C] font-medium leading-snug mt-0.5">{event.locationDetail}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 text-[#66371B]">
                    <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#F0E8D8] text-[#66371B] shrink-0"><FaUsers size={18} /></div>
                    <div>
                      <p className="text-[10px] uppercase font-black text-[#9B7A5C] tracking-[0.15em] mb-1">Guide</p>
                      <p className="font-bold text-[15px]">{event.instructor}</p>
                    </div>
                  </div>
                </div>

                <hr className="border-t border-[#E8DCC8] my-8" />

                <div>
                  <p className="text-[10px] uppercase font-black text-[#9B7A5C] tracking-[0.15em] mb-2">Tickets From</p>
                  <div className="flex justify-between items-center mb-6">
                    <p className="text-4xl font-black text-[#4A2612] tracking-tight">KSh {lowestPrice.toLocaleString()}</p>
                    <FaTicketAlt className="text-3xl text-[#E8DCC8]" />
                  </div>

                  <Link 
                    href={bookingUrl}
                    target={isExternal ? "_blank" : undefined}
                    className="w-full py-4 flex items-center justify-center bg-[var(--color-dark)] text-[var(--color-cream)] rounded-[1.25rem] font-bold text-lg shadow-lg shadow-[var(--color-dark)]/20 hover:bg-[var(--color-tan)] hover:-translate-y-0.5 transition-all"
                  >
                    {isExternal ? 'Get Tickets Externally' : 'Get Tickets Now'}
                  </Link>
                  <p className="text-center text-[11px] text-[#9B7A5C] mt-4 font-medium italic">Secure checkout via M-Pesa</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
