'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { clientDb as db } from '@/lib/firebase/firestore';
import { Card, ActionBar, DashboardSkeleton } from '@/components/admin/ui';

interface ContactedEntry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  timestamp: any;
  status: string;
}

export default function ContactedPage() {
  const [entries, setEntries] = useState<ContactedEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContacted = async () => {
      try {
        const q = query(collection(db, 'contacted'), orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(q);
        const fetched = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as ContactedEntry[];
        setEntries(fetched);
      } catch (error) {
        console.error('Error fetching contacted entries:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContacted();
  }, []);

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <ActionBar
        title="Contacted Users"
        description="View messages submitted through the contact form."
      />

      <Card className="mt-8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--color-pale)] border-b border-[var(--color-pale)]">
                <th className="px-6 py-4 text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider">Name</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider">Email</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider">Subject</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[var(--color-muted)] uppercase tracking-wider">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-pale)]">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-[var(--color-muted)] text-sm">
                    No messages found.
                  </td>
                </tr>
              ) : (
                entries.map(entry => (
                  <tr key={entry.id} className="hover:bg-[var(--color-light-cream)] transition-colors">
                    <td className="px-6 py-4 text-sm text-[var(--color-dark)]">
                      {entry.timestamp?.toDate ? entry.timestamp.toDate().toLocaleString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-[var(--color-dark)]">{entry.name}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-tan)]">{entry.email}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-dark)]">{entry.subject}</td>
                    <td className="px-6 py-4 text-sm text-[var(--color-muted)] max-w-xs truncate" title={entry.message}>
                      {entry.message}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
