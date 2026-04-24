import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Meditations | Yoga in the Park Nairobi',
  description: 'Explore mindful meditations in nature',
};

export default function MeditationsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
