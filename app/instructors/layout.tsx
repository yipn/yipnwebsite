import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Instructors | Yoga in the Park Nairobi',
  description: 'Meet the team guiding your practice',
};

export default function InstructorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
