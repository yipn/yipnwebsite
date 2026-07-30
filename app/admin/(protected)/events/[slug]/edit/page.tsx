'use client';
import { useEffect, useState, use } from 'react';
import EventForm from '@/components/admin/EventForm';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { RevenuePanel } from '@/components/admin/ui/RevenuePanel';
import { getEvents } from '@/lib/admin/actions/events';
import { YIPNEvent } from '@/types/firestore';

export default function EditEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [eventData, setEventData] = useState<YIPNEvent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const events = await getEvents();
        const found = (events as YIPNEvent[]).find(i => i.slug === slug || i.id === slug);
        if (found) setEventData(found);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--color-muted)]">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p className="text-[13px]">Loading event details...</p>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="text-center py-20 bg-[var(--color-cream)] rounded-[14px] border border-[var(--color-pale)]">
        <h2 className="text-[16px] font-bold text-[var(--color-dark)] mb-4">Event Not Found</h2>
        <Link href="/admin/events" className="text-[var(--color-tan)] hover:underline text-[13px]">Return to Events</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto">
      <div className="mb-8 flex items-center gap-4">
        <Link 
          href="/admin/events" 
          className="w-10 h-10 rounded-full bg-[var(--color-white)] border border-[var(--color-pale)] flex items-center justify-center text-[var(--color-tan)] hover:text-[var(--color-dark)] hover:bg-[var(--color-light-cream)] transition-all"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-[22px] font-medium text-[var(--color-dark)] m-0">Edit Event</h1>
          <p className="text-[13px] text-[var(--color-muted)] mt-1">{eventData.title}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2">
          <EventForm initialData={eventData} />
        </div>
        <div className="lg:col-span-1">
          <RevenuePanel 
            entityType="event" 
            entityId={eventData.id} 
            entityName={eventData.title} 
            capacity={Number(eventData.totalTickets || 0)} 
          />
        </div>
      </div>
    </div>
  );
}
