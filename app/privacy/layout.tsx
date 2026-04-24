import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Yoga in the Park Nairobi',
  description: 'Privacy details for Yoga in the Park Nairobi',
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
