'use client';
import { useEffect, useState, use } from 'react';
import EventForm from '@/components/admin/EventForm';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [eventData, setEventData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/events')
      .then(res => res.json())
      .then(data => {
        const found = data.items?.find((i: any) => i.id === id);
        if (found) setEventData(found);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--admin-muted)]">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p>Loading event details...</p>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-4">Event Not Found</h2>
        <Link href="/admin/events" className="text-[var(--admin-accent)] hover:underline">Return to Events</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/admin/events" className="w-10 h-10 rounded-full bg-[var(--admin-surface)] flex items-center justify-center text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-border)] transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Edit Event</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">{eventData.title}</p>
        </div>
      </div>
      <EventForm initialData={eventData} />
    </div>
  );
}
