import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Events | Yoga in the Park Nairobi',
  description: 'Join our upcoming outdoor yoga events and workshops',
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
