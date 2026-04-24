'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FaHeart, FaHandshake, FaSeedling, FaGlobeAfrica, FaArrowRight, FaLeaf } from 'react-icons/fa';
import { normalizeImageUrl } from '@/lib/media';

// ─── Scroll-reveal hook (Enhanced for About Page) ───────────────────────────
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!els.length) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('revealed'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            (e.target as HTMLElement).classList.add('revealed');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

const VALUES = [
  {
    icon: FaHeart,
    title: "Wellness First",
    description: "We prioritize holistic well-being, creating spaces where mind, body, and spirit can flourish together."
  },
  {
    icon: FaHandshake,
    title: "Community Connection",
    description: "Building meaningful relationships and fostering a supportive network of wellness enthusiasts in Nairobi."
  },
  {
    icon: FaSeedling,
    title: "Nature Integration",
    description: "Connecting with the natural world as an essential part of our wellness practice and environmental consciousness."
  },
  {
    icon: FaGlobeAfrica,
    title: "Accessibility",
    description: "Making yoga and wellness practices accessible to everyone, regardless of experience level or background."
  }
];

export default function AboutPage() {
  const [homeData, setHomeData] = useState<any>(null);

  useEffect(() => {
    async function loadHome() {
      try {
        const res = await fetch('/api/admin/settings?key=home');
        const json = await res.json();
        if (json.data) setHomeData(json.data);
      } catch (err) {}
    }
    loadHome();
  }, []);

  useReveal();

  return (
    <div className="w-full overflow-x-hidden bg-[var(--color-cream)]">
      <style>{`
        [data-reveal] {
          opacity: 0;
          transition: all 0.8s cubic-bezier(0.22, 1, 0.36, 1);
        }
        [data-reveal="fade-up"] { transform: translateY(40px); }
        [data-reveal="slide-left"] { transform: translateX(-60px); }
        [data-reveal="slide-right"] { transform: translateX(60px); }
        
        [data-reveal].revealed {
          opacity: 1;
          transform: translate(0, 0);
        }
        
        /* Fixed reveal-delay classes for tailwind-v4 context */
        .reveal-delay-1 { transition-delay: 0.1s !important; }
        .reveal-delay-2 { transition-delay: 0.2s !important; }
        .reveal-delay-3 { transition-delay: 0.3s !important; }
        .reveal-delay-4 { transition-delay: 0.4s !important; }

        .hero-grain::after {
          content: '';
          position: absolute;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          opacity: 0.5;
          pointer-events: none;
        }
      `}</style>

      {/* ── Hero Section ── */}
      <section className="relative h-[60vh] min-h-[400px] flex items-center justify-center overflow-hidden hero-grain">
        <Image
          src={normalizeImageUrl(homeData?.hero?.imageUrl || "/images/hero/hero-yoga-park-real-std.webp")}
          alt="Yoga in the Park Nairobi Community"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[rgba(102,55,27,0.6)] to-[rgba(102,55,27,0.8)]" />
        <div className="relative z-10 text-center px-4 max-w-4xl">
          <span 
            data-reveal="fade-up" 
            className="inline-block px-4 py-1.5 rounded-full bg-[var(--color-tan)] text-white text-xs font-bold uppercase tracking-widest mb-6"
          >
            Our Story
          </span>
          <h1 
            data-reveal="fade-up" 
            className="reveal-delay-1 text-5xl md:text-7xl font-bold text-white mb-6 leading-tight"
          >
            About YIPN
          </h1>
          <p 
            data-reveal="fade-up" 
            className="reveal-delay-2 text-xl text-white/80 max-w-2xl mx-auto leading-relaxed"
          >
            Discover the heart and soul behind Yoga in the Park Nairobi — where community, wellness, and nature unite.
          </p>
        </div>
      </section>

      {/* ── Our Story ── */}
      <section className="py-24 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div data-reveal="slide-left" className="relative aspect-[4/5] rounded-[2.5rem] overflow-hidden shadow-2xl">
              <Image
                src={normalizeImageUrl(homeData?.about?.storyImageUrl || "/images/sections/section-community-real.webp")}
                alt="Our community practicing yoga"
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 ring-1 ring-inset ring-black/10 rounded-[2.5rem]" />
            </div>
            <div data-reveal="slide-right" className="space-y-8">
              <div>
                <h2 className="text-4xl font-bold text-[var(--color-dark)] mb-4">How it All Began</h2>
                <div className="w-20 h-1 bg-[var(--color-tan)] rounded-full" />
              </div>
              <div className="text-lg text-[var(--color-muted)] leading-relaxed space-y-6">
                <p>
                  Yoga in the Park Nairobi (YIPN) was born from a simple yet powerful vision: to create accessible, transformative wellness experiences in the heart of Kenya&apos;s capital. Founded by a group of passionate yoga practitioners and wellness enthusiasts, YIPN emerged from the recognition that our fast-paced urban lives often disconnect us from nature, community, and our inner selves.
                </p>
                <p>
                  Our journey began with small gatherings in Nairobi&apos;s green spaces, where friends would come together to practice yoga, share meditation sessions, and simply connect with one another. What started as intimate circles has grown into a vibrant community movement that attracts hundreds of wellness seekers from all walks of life.
                </p>
                <p>
                  Today, YIPN represents more than just yoga sessions. We are a community dedicated to holistic wellness, environmental consciousness, and the belief that when we come together with intention and mindfulness, we create positive ripples that extend far beyond our mats.
                </p>
                <p>
                  Every YIPN gathering is an invitation to slow down, breathe deeply, move mindfully, and remember that wellness is not a destination but a journey we can take together.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Mission & Vision ── */}
      <section className="py-24 px-4 bg-[var(--color-light-cream)] relative overflow-hidden">
        {/* Decorative Leaf */}
        <div className="absolute -left-20 top-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none">
          <FaLeaf className="text-[30rem] -rotate-45" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-8">
            <div 
              data-reveal="fade-up" 
              className="bg-white p-12 rounded-[2.5rem] shadow-[0_20px_50px_rgba(102,55,27,0.05)] border border-[var(--color-pale)]"
            >
              <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-6">Our Mission</h3>
              <p className="text-[var(--color-muted)] leading-relaxed text-lg">
                Yoga in the Park will expand from Nairobi to the world. We will create spaces where people gather to breathe, flow, and heal together. We are building a global movement of wellness, one park, one mat, one soul at a time.
              </p>
            </div>
            <div 
              data-reveal="fade-up" 
              className="reveal-delay-1 bg-white p-12 rounded-[2.5rem] shadow-[0_20px_50px_rgba(102,55,27,0.05)] border border-[var(--color-pale)]"
            >
              <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-6">Our Vision</h3>
              <p className="text-[var(--color-muted)] leading-relaxed text-lg">
                We begin in Nairobi — transforming it into a wellness city, a sanctuary where people can pause, breathe, and zone out from the demands of their busy lives. Cities connected through stillness, beauty, and mindful community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Core Values ── */}
      <section className="py-24 px-4 bg-white">
        <div className="max-w-6xl mx-auto text-center">
          <div data-reveal="fade-up" className="mb-16">
            <h2 className="text-4xl font-bold text-[var(--color-dark)] mb-4">Our Core Values</h2>
            <p className="text-[var(--color-muted)] max-w-2xl mx-auto">
              These values guide everything we do, from planning our events to building our community.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {VALUES.map((val, i) => (
              <div 
                key={val.title}
                data-reveal="fade-up"
                className={`reveal-delay-${i+1} group p-8 rounded-3xl bg-[var(--color-cream)] hover:bg-[var(--color-tan)] transition-all duration-500 hover:-translate-y-2`}
              >
                <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center mx-auto mb-6 shadow-sm group-hover:scale-110 transition-transform">
                  <val.icon className="text-2xl text-[var(--color-tan)]" />
                </div>
                <h4 className="text-xl font-bold text-[var(--color-dark)] mb-3 group-hover:text-white transition-colors">{val.title}</h4>
                <p className="text-sm text-[var(--color-muted)] group-hover:text-white/80 transition-colors leading-relaxed">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="py-24 px-4">
        <div data-reveal="fade-up" className="max-w-5xl mx-auto rounded-[3rem] overflow-hidden relative group">
          <div className="absolute inset-0">
            <Image
              src={normalizeImageUrl(homeData?.about?.ctaImageUrl || "/images/sections/section-holistic-real.webp")}
              alt="Join our community"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-1000"
            />
            <div className="absolute inset-0 bg-[var(--color-dark)]/85" />
          </div>
          <div className="relative z-10 py-20 px-8 text-center text-white">
            <h2 className="text-3xl md:text-5xl font-bold mb-8">Ready to Join the Movement?</h2>
            <p className="text-lg text-white/80 max-w-2xl mx-auto mb-10 leading-relaxed">
              Experience the transformative power of wellness in nature. Check out our upcoming events and find your flow with us.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/events"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[var(--color-tan)] hover:bg-[#a5794d] text-white font-bold transition-all hover:scale-105"
              >
                View Upcoming Events <FaArrowRight />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-white hover:bg-white hover:text-[var(--color-dark)] text-white font-bold transition-all"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
