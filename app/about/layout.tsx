import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About YIPN | Yoga in the Park Nairobi',
  description: 'Learn more about Yoga in the Park Nairobi',
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
