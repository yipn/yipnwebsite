import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Testimonials | Yoga in the Park Nairobi',
  description: 'Hear what our community says about YIPN',
};

export default function TestimonialsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
