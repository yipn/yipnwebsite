import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Community | Yoga in the Park Nairobi',
  description: 'Join the Yoga in the Park Nairobi community',
};

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
