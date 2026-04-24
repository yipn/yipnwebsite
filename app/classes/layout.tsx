import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Classes | Yoga in the Park Nairobi',
  description:
    'Join Saturday yoga sessions at Karen Village Artisan Studio — Foundation Flow, Vinyasa, Challenge & Calm, and more. All levels welcome.',
};

export default function ClassesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}