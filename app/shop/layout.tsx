import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shop | Yoga in the Park Nairobi',
  description: 'Shop mindfulness goods, merchandise and organic yoga gear',
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
