'use client';
import EventForm from '@/components/admin/EventForm';

export default function NewEventPage() {
  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <div className="mb-8">
        <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Create New Event</h1>
        <p className="text-sm text-[var(--admin-muted)] mt-1.5">Schedule a new festival, workshop, or retreat.</p>
      </div>
      <EventForm />
    </div>
  );
}
