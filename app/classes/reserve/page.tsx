'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { 
  FaArrowLeft, 
  FaArrowRight, 
  FaCalendarAlt, 
  FaClock, 
  FaMapMarkerAlt, 
  FaTag, 
  FaYinYang 
} from 'react-icons/fa';

interface ClassItem {
  id: string;
  title: string;
  description: string;
  schedule: string;
  price: number;
  level: string;
  category: string;
  slug: string;
  duration?: number;
  location?: string;
  isActive: boolean;
}

const defaultClasses: ClassItem[] = [
  {
    id: 'foundation-alignment',
    title: 'Foundation & Alignment',
    description: 'Perfect for those new to yoga or looking to refine their form. Focus on basic postures and breathing.',
    schedule: 'Saturday & Sunday — Morning',
    price: 1500,
    level: 'Beginner Friendly',
    category: 'Grounding',
    slug: 'foundation-alignment',
    isActive: true,
  },
  {
    id: 'vinyasa-flow',
    title: 'Vinyasa Flow',
    description: 'Movement synchronized with breath. Classes build strength, flexibility, and internal heat.',
    schedule: 'Saturday & Sunday — Morning',
    price: 1500,
    level: 'All Levels',
    category: 'Dynamic',
    slug: 'vinyasa-flow',
    isActive: true,
  },
];

export default function ReserveClassPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/classes', { cache: 'no-store' });
        if (!res.ok) throw new Error();
        const body = await res.json();
        const items = (body.items ?? []).map((item: any) => ({
          ...item,
          id: item.id || item.title,
        })).filter((c: any) => c.isActive);
        
        setClasses(items.length > 0 ? items : defaultClasses);
      } catch {
        setClasses(defaultClasses);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-[var(--color-cream)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        
        {/* Header */}
        <div className="mb-12 text-center">
          <Link
            href="/classes"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--color-muted)] transition hover:text-[var(--color-dark)]"
          >
            <FaArrowLeft className="text-xs" /> Back to Classes
          </Link>
          <h1 className="mt-4 font-serif text-4xl font-bold text-[var(--color-dark)] sm:text-5xl">
            Choose Your <em className="italic text-[var(--color-tan)]">Session</em>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-8 text-[var(--color-muted)] sm:text-base">
            Select the class that resonates with your energy today. All sessions at Karen Village help you build a consistent movement ritual.
          </p>
        </div>

        {/* Classes List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--color-tan)]" />
            <p className="mt-4 text-sm text-[var(--color-muted)]">Looking for available mats...</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {classes.map((cls) => (
              <Link
                key={cls.slug}
                href={`/classes/${cls.slug}`}
                className="group relative overflow-hidden rounded-3xl border border-[var(--color-pale)] bg-white p-1 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:shadow-[rgba(102,55,27,0.12)]"
              >
                <div className="p-6 sm:p-8">
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-light-cream)] text-xl text-[var(--color-tan)] transition-colors group-hover:bg-[var(--color-dark)] group-hover:text-white">
                      <FaYinYang />
                    </div>
                    <span className="rounded-full bg-[var(--color-light-cream)] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--color-tan)]">
                      {cls.level}
                    </span>
                  </div>
                  
                  <h2 className="font-serif text-2xl font-bold text-[var(--color-dark)] group-hover:text-[var(--color-tan)] transition-colors">
                    {cls.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                    {cls.description}
                  </p>
                  
                  <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-[var(--color-dark)]">
                    <div className="flex items-center gap-2">
                      <FaCalendarAlt className="text-[var(--color-tan)]" /> {cls.schedule}
                    </div>
                    <div className="flex items-center gap-2">
                      <FaTag className="text-[var(--color-tan)]" /> Ksh {cls.price.toLocaleString()}
                    </div>
                  </div>
                  
                  <div className="mt-8 flex items-center justify-between border-t border-[var(--color-pale)] pt-6">
                    <span className="text-sm font-semibold text-[var(--color-dark)]">Reserve Mat</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-dark)] text-white transition-transform duration-300 group-hover:translate-x-1">
                      <FaArrowRight className="text-xs" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Footer Note */}
        <div className="mt-16 text-center">
          <p className="text-sm text-[var(--color-muted)]">
            Questions about booking? <Link href="/contact" className="font-semibold text-[var(--color-tan)] underline">Contact us</Link> or join our <a href="#" className="font-semibold text-[var(--color-tan)] underline">WhatsApp community</a>.
          </p>
        </div>

      </div>
    </div>
  );
}
