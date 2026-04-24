import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQs | Yoga in the Park Nairobi',
  description: 'Frequently asked questions about our sessions',
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
