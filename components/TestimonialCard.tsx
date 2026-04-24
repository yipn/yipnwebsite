'use client';

import { FaStar } from 'react-icons/fa';
import Image from 'next/image';

interface TestimonialCardProps {
  testimonial: {
    id: string;
    name: string;
    role?: string;
    rating: number;
    content: string;
    image?: string | null;
  };
}

export default function TestimonialCard({ testimonial }: TestimonialCardProps) {
  const { name, role, rating, content, image } = testimonial;

  // Get first letter for fallback avatar
  const firstLetter = name.charAt(0).toUpperCase();

  return (
    <div 
      className="relative break-inside-avoid mb-6 p-6 rounded-3xl border border-[rgba(102,55,27,0.08)] shadow-[0_12px_32px_rgba(102,55,27,0.04)] transition-all duration-300 hover:shadow-[0_20px_48px_rgba(102,55,27,0.08)] hover:-translate-y-1"
      style={{ 
        backgroundColor: '#F9F4EA', // Soft cream (non-white)
      }}
    >
      {/* Floating Rating Badge */}
      <div className="absolute top-6 right-6 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/60 backdrop-blur-sm border border-[rgba(138,98,64,0.1)] shadow-sm">
        <FaStar className="w-3.5 h-3.5 text-yellow-500" />
        <span className="text-xs font-bold text-[var(--color-dark)]">{rating.toFixed(1)}</span>
      </div>

      <div className="flex items-start gap-4 mb-6">
        {/* Avatar */}
        <div className="relative w-12 h-12 flex-shrink-0">
          {image ? (
            <Image
              src={image}
              alt={name}
              fill
              className="rounded-full object-cover border-2 border-white shadow-sm"
            />
          ) : (
            <div 
              className="w-full h-full rounded-full flex items-center justify-center text-lg font-bold text-white border-2 border-white shadow-sm"
              style={{ backgroundColor: '#8A6240' }}
            >
              {firstLetter}
            </div>
          )}
        </div>

        <div className="flex-1 pr-14">
          <h4 className="font-bold text-[var(--color-dark)] text-base leading-tight">{name}</h4>
          <p className="text-xs text-[var(--color-muted)] mt-1 font-medium">{role || 'Yoga Enthusiast'}</p>
        </div>
      </div>

      <div className="relative">
        <p className="text-[var(--color-muted)] text-sm leading-relaxed italic">
          &ldquo;{content}&rdquo;
        </p>
      </div>

      {/* Decorative dot */}
      <div className="mt-6 flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-tan)]/20" />
        <div className="flex-1 h-px bg-gradient-to-r from-[var(--color-tan)]/10 to-transparent" />
      </div>
    </div>
  );
}
