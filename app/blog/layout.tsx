import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Journal | Yoga in the Park Nairobi',
  description: 'Read our latest posts on wellness, yoga and mindfulness',
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
