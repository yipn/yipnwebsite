import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us | Yoga in the Park Nairobi',
  description: 'Reach out to our team for class inquiries, collaborations, or general questions. We typically respond within 24 hours.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
