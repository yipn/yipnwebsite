import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gallery | Yoga in the Park Nairobi',
  description: 'View photos from our past outdoor events',
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
