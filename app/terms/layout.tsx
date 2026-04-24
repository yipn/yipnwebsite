import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service | Yoga in the Park Nairobi',
  description: 'Terms and conditions',
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
