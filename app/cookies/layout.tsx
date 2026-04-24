import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy | Yoga in the Park Nairobi',
  description: 'Our cookie policy',
};

export default function CookiesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
