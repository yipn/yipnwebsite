'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  FaLeaf, FaHeart, FaHandshake, FaSeedling, FaCalendarAlt,
  FaUsers, FaArrowRight, FaStar, FaQuoteLeft, FaArrowLeft,
  FaSun, FaMountain, FaShieldAlt, FaLayerGroup,
} from 'react-icons/fa';
import { normalizeImageUrl } from '@/lib/media';

// ─── Types ─────────────────────────────────────────────────────────────────
interface Review {
  name: string;
  role: string;
  text: string;
  rating: number;
}

// ─── Static data ────────────────────────────────────────────────────────────
const SPONSORS = [
  { name: 'Muva', src: '/images/cards/sponsor-muva.png', href: '#' },
  { name: 'KenyaBuzz', src: '/images/cards/sponsor-kenyabuzz.svg', href: 'https://kenyabuzz.com' },
  { name: 'Bio Foods', src: '/images/cards/sponsor-bio.png', href: 'https://www.instagram.com/biofoodproducts/' },
  { name: 'Crimson', src: '/images/cards/sponsor-crimson.png', href: '#' },
];

const DEFAULT_REVIEWS: Review[] = [
  { name: 'Sarah M.', role: 'Yoga Enthusiast', rating: 4.7, text: 'YIPN has transformed my wellness journey. The outdoor sessions and community energy are absolutely magical!' },
  { name: 'David K.', role: 'Beginner Yogi', rating: 3.8, text: "As a complete beginner I was nervous, but the instructors made me feel so welcome. Now I can't imagine my weekends without YIPN!" },
  { name: 'Grace W.', role: 'Wellness Coach', rating: 4.2, text: "The fresh-air yoga experience and genuine community connection here is exactly what Nairobi needed. Pure magic!" },
  { name: 'Michael O.', role: 'Meditation Practitioner', rating: 4.9, text: 'Finding inner peace in the heart of the city is possible thanks to YIPN. The natural setting adds so much to the practice.' },
];

const PILLARS = [
  { icon: FaHeart, label: 'Rejuvenate', body: 'Restore your energy and find inner peace through mindful movement and breathwork.' },
  { icon: FaHandshake, label: 'Connect', body: 'Build meaningful relationships with like-minded individuals in our wellness community.' },
  { icon: FaSeedling, label: 'Learn', body: 'Discover new practices, techniques, and insights to enhance your holistic journey.' },
];

// ─── Star Rating Component ───────────────────────────────────────────────────
// For a rating like 2.3:
//   • Stars 0 & 1 → fill = 1   → fully colored
//   • Star  2     → fill = 0.3 → clipped 30% from the left via overflow-hidden
//   • Stars 3 & 4 → fill = 0   → empty (white/20)
//
// The key is that the colored <FaStar> inside the clip container is absolutely
// positioned at full size (w-5 h-5), so overflow-hidden creates a clean
// *vertical line* cut rather than shrinking the star icon.
function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex justify-center mb-5 gap-1">
      {[...Array(5)].map((_, i) => {
        // How much of this star should be filled (0–1)
        const fill = Math.max(0, Math.min(1, rating - i));
        return (
          <div key={i} className="relative w-5 h-5 shrink-0">
            {/* Empty/background star */}
            <FaStar className="absolute inset-0 w-5 h-5 text-white/20" />

            {/* Colored overlay — clipped at a vertical line at `fill * 100%` */}
            {fill > 0 && (
              <div
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                {/*
                  This star is absolutely positioned at full size (w-5 = 20px).
                  The parent container is narrower (e.g. 30% = 6px), so
                  overflow-hidden clips it at a clean vertical line — not a
                  star-shaped mask. Result: the star looks like it's been split
                  down the middle by a straight vertical divider.
                */}
                <FaStar className="absolute left-0 top-0 w-5 h-5 text-yellow-300" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Scroll-reveal hook ──────────────────────────────────────────────────────
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!els.length) return;

    // Keep sections visible if IntersectionObserver is unavailable.
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('revealed'));
      return;
    }

    els.forEach((el) => el.classList.add('reveal-ready'));

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          (e.target as HTMLElement).classList.add('revealed');
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [homeData, setHomeData] = useState<any>(null);

  useEffect(() => {
    async function loadHome() {
      try {
        const res = await fetch('/api/admin/settings?key=home');
        const json = await res.json();
        if (json.data) setHomeData(json.data);
      } catch (err) { }
    }
    loadHome();
  }, []);

  useReveal();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    async function loadReviews() {
      try {
        const res = await fetch('/api/testimonials');
        const data = await res.json();
        if (Array.isArray(data)) {
          const topReviews = data
            .map((t: any) => ({
              name: t.name,
              role: t.role,
              text: t.content,
              rating: Number(t.rating)
            }))
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 4);

          setReviews(topReviews.length > 0 ? topReviews : DEFAULT_REVIEWS);
        }
      } catch {
        // Silently fall back to static default reviews
        setReviews(DEFAULT_REVIEWS);
      } finally {
        setLoadingReviews(false);
      }
    }
    loadReviews();
  }, []);

  useEffect(() => {
    if (!isAutoPlaying || !reviews.length) return;
    const t = setInterval(() => setCurrentIdx((p) => (p + 1) % reviews.length), 5000);
    return () => clearInterval(t);
  }, [isAutoPlaying, reviews.length]);

  const prev = useCallback(() => { setCurrentIdx((p) => (p - 1 + reviews.length) % reviews.length); setIsAutoPlaying(false); }, [reviews.length]);
  const next = useCallback(() => { setCurrentIdx((p) => (p + 1) % reviews.length); setIsAutoPlaying(false); }, [reviews.length]);

  const marqueeSponsors = [...SPONSORS, ...SPONSORS, ...SPONSORS];

  return (
    <>
      {/* Styles are served from globals.css — no inline <style> block needed */}
      <div className="w-full overflow-x-hidden">

        {/* ══════════════════════════════════════════════════
            1 · HERO
        ══════════════════════════════════════════════════ */}
        <section
          className="relative h-screen min-h-[620px] flex flex-col items-center justify-center overflow-hidden grain"
          style={{ backgroundSize: 'cover', backgroundPosition: 'center' }}
        >
          <Image
            src={normalizeImageUrl(homeData?.hero?.imageUrl || "/images/hero/hero-yoga-park-real-std.webp")}
            alt="Yoga in the Park Nairobi hero"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[rgba(102,55,27,0.50)] via-[rgba(138,98,64,0.34)] to-[rgba(102,55,27,0.72)]" />
          {/* Decorative leaf */}
          <div className="absolute top-12 right-8 opacity-[0.06] pointer-events-none hidden lg:block">
            <FaLeaf style={{ fontSize: '16rem', color: '#d6b896', transform: 'rotate(28deg)' }} />
          </div>
          <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto">
            <p className="h-anim text-[11px] uppercase tracking-[0.44em] text-[#d6b896] mb-5 font-semibold">
              Yoga in the Park Nairobi
            </p>
            <h1 className="h-anim h-d1 text-5xl sm:text-6xl lg:text-[5.5rem] font-bold leading-[1.04] mb-6"
              style={{ textShadow: '0 2px 30px rgba(0,0,0,0.4)' }}>
              {homeData?.hero?.title || 'Find Your Flow'}
            </h1>
            <p className="h-anim h-d2 text-lg sm:text-xl text-white/78 mb-10 max-w-2xl mx-auto leading-relaxed">
              {homeData?.hero?.subtitle || 'Transformative yoga, meditation, and wellness experiences in the heart of Nairobi\'s green spaces.'}
            </p>
            <div className="h-anim h-d3 flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/events"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-tan)] px-9 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[rgba(138,98,64,0.38)] transition-all duration-300 hover:bg-[#A5794D] hover:scale-[1.04] hover:shadow-xl"
              >
                <FaCalendarAlt className="w-4 h-4" /> Buy Tickets
              </Link>
              <Link href="/shop"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/42 bg-white/10 backdrop-blur-sm px-9 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-white/20 hover:border-white hover:scale-[1.04]"
              >
                Explore Merch <FaArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          <div className="h-anim h-d4 absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-white/40">
            <span className="text-[9px] uppercase tracking-[0.38em]">Scroll</span>
            <div className="w-px h-10 bg-gradient-to-b from-white/35 to-transparent" />
          </div>
        </section>


        {/* ══════════════════════════════════════════════════
            2 · SPONSOR MARQUEE
        ══════════════════════════════════════════════════ */}
        <div
          className="relative border-y border-[var(--color-pale)] py-7 overflow-hidden"
          style={{ background: 'linear-gradient(180deg, #F9F4EA 0%, #F3EADD 100%)' }}
        >
          <div className="absolute left-0 inset-y-0 w-24 z-10 pointer-events-none"
            style={{ background: 'linear-gradient(to right, var(--color-cream), transparent)' }} />
          <div className="absolute right-0 inset-y-0 w-24 z-10 pointer-events-none"
            style={{ background: 'linear-gradient(to left, var(--color-cream), transparent)' }} />
          <p className="text-center text-[10px] uppercase tracking-[0.4em] text-[var(--color-tan)] mb-2 font-semibold">
            Our Partners &amp; Sponsors
          </p>
          <p className="text-center text-xs text-[var(--color-muted)] mb-5">
            Powered by brands that believe in movement, wellness, and community.
          </p>
          <div className="flex overflow-hidden">
            <div className="marquee-track flex shrink-0 items-center gap-12 md:gap-20 px-8" style={{ minWidth: 'max-content' }}>
              {marqueeSponsors.map((s, i) => (
                <a key={i} href={s.href} target="_blank" rel="noopener noreferrer" title={s.name}
                  className="flex items-center justify-center h-12 md:h-16 shrink-0 transition-transform duration-300 hover:scale-105"
                >
                  <Image
                    src={s.src}
                    alt={s.name}
                    width={132}
                    height={48}
                    className="w-auto h-full object-contain mix-blend-multiply grayscale opacity-60 transition-all duration-300 hover:grayscale-0 hover:opacity-100"
                    sizes="132px"
                  />
                </a>
              ))}
            </div>
          </div>
        </div>


        {/* ══════════════════════════════════════════════════
            3 · AWAKEN YOUR SPIRIT
        ══════════════════════════════════════════════════ */}
        <section className="relative px-4 py-20 sm:py-28 overflow-hidden"
          style={{ background: 'linear-gradient(160deg,#fdf8f2 0%,#f5ede1 100%)' }}>
          <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full pointer-events-none opacity-[0.07]"
            style={{ background: 'radial-gradient(circle, var(--color-tan) 0%, transparent 70%)' }} />
          <div className="relative mx-auto max-w-4xl text-center">
            <div data-reveal className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-tan)] text-white mb-7 shadow-lg shadow-[rgba(138,98,64,0.22)] float">
              <FaSun className="w-6 h-6" />
            </div>
            <h2 data-reveal data-delay="100" className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--color-dark)] leading-tight mb-6">
              Awaken Your Spirit<br />
              <span style={{ color: 'var(--color-tan)' }}>in the Heart of Nairobi</span>
            </h2>
            <p data-reveal data-delay="200" className="text-base sm:text-lg text-[var(--color-muted)] leading-relaxed max-w-3xl mx-auto mb-10">
              At YIPN, wellness is more than physical exercise — it's about meaningful connections,
              inner peace, and a community that supports your holistic health. We bring the
              transformative power of yoga and mindfulness to Nairobi's vibrant green spaces,
              creating sacred spaces where movement, community, and stillness converge.
            </p>
            <div data-reveal data-delay="300" className="flex flex-wrap justify-center gap-3">
              {['Fresh-air Yoga', 'Community Energy', 'Mindful Movement', 'Nature Connection'].map((tag) => (
                <span key={tag}
                  className="px-5 py-2 rounded-full text-sm font-medium border border-[var(--color-tan)] text-[var(--color-tan)] bg-white/70 backdrop-blur-sm transition-all duration-200 hover:bg-[var(--color-tan)] hover:text-white cursor-default"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>


        {/* ══════════════════════════════════════════════════
            4 · WHY JOIN YIPN — BENTO GRID
        ══════════════════════════════════════════════════ */}
        <section className="relative py-16 sm:py-20 lg:py-24 overflow-hidden"
          style={{ background: 'linear-gradient(180deg,#faf5ee 0%,#ede4d4 100%)' }}>

          {/* Animated topographic SVG */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <path className="topo-1" d="M-100,160 C150,60  350,280 550,150 C750,20  950,250 1150,120 C1280,50 1380,180 1450,100"
                stroke="#c4955a" strokeWidth="1.5" fill="none" opacity="0.28" />
              <path className="topo-1" d="M-100,280 C200,170 420,380 650,260 C860,140 1050,350 1300,220"
                stroke="#c4955a" strokeWidth="1" fill="none" opacity="0.18" style={{ animationDelay: '-5s' }} />
              <path className="topo-2" d="M-100,420 C250,320 500,510 760,400 C970,300 1160,470 1450,370"
                stroke="#a07840" strokeWidth="1" fill="none" opacity="0.13" />
              <path className="topo-3" d="M-100,560 C300,460 580,630 850,520 C1060,430 1250,590 1500,490"
                stroke="#c4955a" strokeWidth="0.8" fill="none" opacity="0.09" />
            </svg>
          </div>

          <div className="container mx-auto px-4 relative">

            {/* Section header */}
            <div className="text-center mb-10 md:mb-12">
              <div data-reveal className="text-[11px] tracking-[0.4em] text-[var(--color-tan)] font-bold mb-2 uppercase">
                Rooted in Nature · Driven by Community
              </div>
              <h2 data-reveal data-delay="100" className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--color-dark)]">
                Why Join YIPN?
              </h2>
              <p data-reveal data-delay="200" className="mt-3 text-[var(--color-muted)] max-w-xl mx-auto text-base sm:text-lg">
                Discover the unique benefits that make our community truly special.
              </p>
            </div>

            <div className="grid gap-4 md:gap-5
              grid-cols-1 sm:grid-cols-2
              lg:grid-cols-12 lg:auto-rows-[minmax(220px,auto)] lg:grid-flow-row-dense">

              {/* A · Outdoor Yoga — hero image */}
              <div
                data-reveal
                className="bento-card shadow-lg border border-[rgba(98,63,37,0.08)]
                  sm:col-span-2 lg:col-span-5 lg:row-span-2"
                style={{ minHeight: 360 }}
              >
                <Image
                  src={normalizeImageUrl(homeData?.bento?.outdoor?.imageUrl || "/images/cards/card-outdoor-yoga-real-sm.webp")}
                  alt="Outdoor yoga in Nairobi park"
                  fill
                  className="bento-img w-full h-full object-cover absolute inset-0"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(18,9,3,0.74)] via-[rgba(18,9,3,0.16)] to-transparent" />
                {/* Badge */}
                <div className="absolute top-5 left-5 z-10">
                  <span className="badge-pulse inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-tan)]/90 backdrop-blur-sm text-white text-[11px] font-bold uppercase tracking-wider shadow-lg">
                    <FaLeaf className="w-3 h-3" /> Outdoor Yoga
                  </span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6 z-10 bento-text">
                  <h3 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                    {homeData?.bento?.outdoor?.title || 'Outdoor Yoga Experience'}
                  </h3>
                  <p className="mt-2 text-sm text-white/78 leading-relaxed max-w-xs">
                    Practice in nature's embrace — fresh air, natural sounds, and the healing energy of Nairobi's green spaces.
                  </p>
                </div>
              </div>

              {/* B · Certified Instructors */}
              <div
                data-reveal data-delay="100"
                className="bento-card bento-plain border border-[rgba(98,63,37,0.10)] bg-white/82 backdrop-blur-sm shadow-md
                  flex flex-col justify-between p-7
                  lg:col-span-4 lg:col-start-6 lg:row-start-1"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-light-cream)] text-[var(--color-tan)] shadow-sm mb-2">
                  <FaShieldAlt className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-[var(--color-dark)] mb-2">Certified Instructors</h4>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">
                    Learn from experienced, certified yoga teachers who genuinely care about your safety and growth.
                  </p>
                </div>
                <div className="mt-5 h-1 rounded-full bg-gradient-to-r from-[var(--color-tan)] to-[var(--color-light-cream)]" style={{ width: '42%' }} />
              </div>

              {/* C · Community Vibe */}
              <div
                data-reveal data-delay="150"
                className="bento-card shadow-md border border-[rgba(98,63,37,0.08)]
                  sm:row-span-2 lg:col-span-3 lg:col-start-10 lg:row-span-2 lg:row-start-1"
                style={{ minHeight: 300 }}
              >
                <Image
                  src={normalizeImageUrl(homeData?.bento?.community?.imageUrl || "/images/sections/section-community-real.webp")}
                  alt="Community vibe in Nairobi"
                  fill
                  className="bento-img absolute inset-0 w-full h-full object-cover"
                  sizes="(max-width: 1024px) 100vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(18,9,3,0.8)] via-transparent to-[rgba(18,9,3,0.14)]" />
                <div className="absolute bottom-0 left-0 right-0 p-5 z-10 bento-text">
                  <div className="inline-flex items-center gap-1.5 mb-1.5">
                    <FaUsers className="w-3 h-3 text-[#d6b896]" />
                    <span className="text-[10px] uppercase tracking-wider text-[#d6b896] font-bold">Community</span>
                  </div>
                  <h4 className="text-lg font-bold text-white leading-tight">
                    {homeData?.bento?.community?.title || 'Community Vibe'}
                  </h4>
                  <p className="mt-1 text-xs text-white/72 leading-relaxed">Shared stories, support &amp; celebration.</p>
                </div>
              </div>

              {/* D · All Levels Welcome */}
              <div
                data-reveal data-delay="200"
                className="bento-card bento-plain border border-[rgba(98,63,37,0.10)] bg-white/82 backdrop-blur-sm shadow-md
                  flex flex-col justify-between p-7
                  lg:col-span-4 lg:col-start-6 lg:row-start-2"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-light-cream)] text-[var(--color-tan)] shadow-sm mb-2">
                  <FaLayerGroup className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-[var(--color-dark)] mb-2">All Levels Welcome</h4>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">
                    Whether brand new or deeply seasoned, our classes meet you exactly where you are.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {['Beginner', 'Intermediate', 'Advanced'].map((l) => (
                    <span key={l} className="px-2.5 py-1 rounded-full bg-[var(--color-light-cream)] text-[var(--color-tan)] text-[10px] font-bold">
                      {l}
                    </span>
                  ))}
                </div>
              </div>

              {/* E · Holistic Wellness — wide image */}
              <div
                data-reveal data-delay="300"
                className="bento-card shadow-md border border-[rgba(98,63,37,0.08)]
                  sm:col-span-2 lg:col-span-9 lg:col-start-1 lg:row-start-3"
                style={{ minHeight: 200 }}
              >
                <Image
                  src={normalizeImageUrl(homeData?.bento?.holistic?.imageUrl || "/images/sections/section-holistic-real.webp")}
                  alt="Holistic wellness in Nairobi"
                  fill
                  className="bento-img absolute inset-0 w-full h-full object-cover object-[center_30%]"
                  sizes="(max-width: 1024px) 100vw, 70vw"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[rgba(18,9,3,0.80)] via-[rgba(18,9,3,0.45)] to-[rgba(18,9,3,0.08)]" />
                <div className="absolute inset-0 flex flex-col justify-center px-8 md:px-12 z-10 bento-text">
                  <div className="inline-flex items-center gap-2 mb-2.5">
                    <FaHeart className="w-3.5 h-3.5 text-[#d6b896]" />
                    <span className="text-[10px] uppercase tracking-wider text-[#d6b896] font-bold">Holistic Wellness</span>
                  </div>
                  <h4 className="text-xl sm:text-2xl font-bold text-white max-w-md leading-tight">
                    {homeData?.bento?.holistic?.title || 'Yoga, breathwork, mindfulness — tools for whole-person health.'}
                  </h4>
                  <div className="mt-5">
                    <Link href="/about"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--color-tan)] text-white text-sm font-semibold shadow-lg transition-all duration-300 hover:bg-[#A5794D] hover:scale-[1.04] hover:shadow-xl"
                    >
                      Learn More <FaArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* F · Stats — dark accent card */}
              <div
                data-reveal data-delay="400"
                className="bento-card bento-plain shadow-md border border-[rgba(98,63,37,0.12)]
                  flex flex-col justify-center items-center text-center gap-4 p-7
                  sm:col-span-2 lg:col-span-3 lg:col-start-10 lg:row-start-3"
                style={{ background: 'linear-gradient(140deg,#8a6240 0%,#4e3018 100%)' }}
              >
                <div className="float">
                  <FaLeaf className="w-8 h-8 text-[#d6b896]" />
                </div>
                <div>
                  <div className="text-4xl font-bold text-white leading-none">
                    500<span className="text-3xl" style={{ color: '#d6b896' }}>+</span>
                  </div>
                  <div className="text-[11px] text-white/60 font-semibold uppercase tracking-wider mt-1">Community Members</div>
                </div>
                <div className="h-px w-10 bg-white/18" />
                <div>
                  <div className="text-3xl font-bold text-white leading-none">
                    20<span className="text-2xl" style={{ color: '#d6b896' }}>+</span>
                  </div>
                  <div className="text-[11px] text-white/60 font-semibold uppercase tracking-wider mt-1">Events Hosted</div>
                </div>
              </div>

            </div>
          </div>
        </section>


        {/* ══════════════════════════════════════════════════
            5 · THREE PILLARS
        ══════════════════════════════════════════════════ */}
        <section className="px-4 py-20 sm:py-24"
          style={{ background: 'linear-gradient(180deg,#fdf8f2 0%,#ffffff 100%)' }}>
          <div className="mx-auto max-w-5xl">
            <div className="mb-14 text-center">
              <p data-reveal className="text-[11px] uppercase tracking-[0.42em] text-[var(--color-tan)] mb-3 font-semibold">
                Your Journey Starts Here
              </p>
              <h2 data-reveal data-delay="100" className="text-3xl sm:text-4xl font-bold text-[var(--color-dark)]">
                Welcome to Your Wellness Journey
              </h2>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {PILLARS.map(({ icon: Icon, label, body }, i) => (
                <div
                  key={label}
                  data-reveal
                  data-delay={String((i + 1) * 150)}
                  className="group relative flex flex-col items-center text-center rounded-3xl border border-[var(--color-pale)] bg-white p-10 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-xl hover:shadow-[rgba(138,98,64,0.10)]"
                >
                  <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{ background: 'radial-gradient(circle at 50% 0%, rgba(138,98,64,0.06) 0%, transparent 70%)' }} />
                  <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-light-cream)] text-[var(--color-tan)] group-hover:bg-[var(--color-tan)] group-hover:text-white transition-all duration-300 shadow-sm group-hover:shadow-lg group-hover:shadow-[rgba(138,98,64,0.25)]">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="mb-3 text-xl font-bold text-[var(--color-dark)]">{label}</h3>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>


        {/* ══════════════════════════════════════════════════
            6 · TESTIMONIALS
        ══════════════════════════════════════════════════ */}
        <section
          className="relative px-4 py-20 sm:py-28 overflow-hidden"
          style={{ background: 'linear-gradient(135deg,#8a6240 0%,#5c3d1e 100%)' }}
          aria-label="Testimonials from our community"
          role="region"
        >
          <div className="absolute right-[-6rem] bottom-[-5rem] opacity-[0.05] pointer-events-none select-none">
            <FaLeaf style={{ fontSize: '28rem', color: '#fff', transform: 'rotate(-18deg)' }} />
          </div>
          <div className="relative mx-auto max-w-3xl text-center text-white">
            <p data-reveal className="text-[11px] uppercase tracking-[0.44em] text-[#d6b896] mb-3 font-semibold">
              Community Voices
            </p>
            <h2 data-reveal data-delay="100" className="text-3xl sm:text-4xl font-bold mb-12">
              What Our Community Says
            </h2>
            <div className="relative rounded-3xl border border-white/10 bg-white/10 backdrop-blur-md p-8 sm:p-12 shadow-2xl min-h-[350px] flex flex-col justify-center">
              <FaQuoteLeft className="absolute top-6 left-7 w-7 h-7 text-white/14" />

              {!loadingReviews && reviews.length > 0 ? (
                <div key={currentIdx} className="t-fade">

                  {/* ── Fixed star rating ── */}
                  <StarRating rating={reviews[currentIdx]?.rating ?? 0} />

                  <p className="text-base sm:text-lg leading-relaxed italic text-white/90 mb-7">
                    &ldquo;{reviews[currentIdx]?.text}&rdquo;
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <p className="font-bold text-white">{reviews[currentIdx]?.name}</p>
                    <span className="w-1 h-1 rounded-full bg-white/30" />
                    <p className="text-sm text-white/70">{reviews[currentIdx]?.role}</p>
                  </div>
                  <p className="text-[10px] text-yellow-300/80 mt-2 font-bold tracking-widest uppercase">
                    Rating: {(reviews[currentIdx]?.rating ?? 0).toFixed(1)}
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-center py-10">
                  <div className="w-8 h-8 border-2 border-white/20 border-t-white/80 rounded-full animate-spin" />
                </div>
              )}
              <div className="mt-8 flex items-center justify-center gap-4">
                <button onClick={prev} aria-label="Previous testimonial"
                  className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/24 flex items-center justify-center transition-colors">
                  <FaArrowLeft className="w-3.5 h-3.5 text-white" />
                </button>
                <div className="flex gap-2">
                  {reviews.map((_, i) => (
                    <button key={i} onClick={() => { setCurrentIdx(i); setIsAutoPlaying(false); }}
                      className={`rounded-full transition-all duration-300 ${i === currentIdx ? 'w-6 h-2.5 bg-white' : 'w-2.5 h-2.5 bg-white/30 hover:bg-white/55'}`} />
                  ))}
                </div>
                <button onClick={next} aria-label="Next testimonial"
                  className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/24 flex items-center justify-center transition-colors">
                  <FaArrowRight className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          </div>
        </section>


        {/* ══════════════════════════════════════════════════
            7 · FINAL CTA
        ══════════════════════════════════════════════════ */}
        <section className="px-4 py-20 sm:py-28"
          style={{ background: 'linear-gradient(160deg,#fdf8f2 0%,#f5ede1 100%)' }}>
          <div className="mx-auto max-w-3xl text-center">
            <div data-reveal className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-tan)] text-white mb-7 shadow-lg shadow-[rgba(138,98,64,0.22)] float">
              <FaMountain className="w-6 h-6" />
            </div>
            <h2 data-reveal data-delay="100" className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--color-dark)] mb-5 leading-tight">
              Ready to Begin Your<br />
              <span style={{ color: 'var(--color-tan)' }}>Wellness Journey?</span>
            </h2>
            <p data-reveal data-delay="200" className="text-base sm:text-lg text-[var(--color-muted)] leading-relaxed mb-10 max-w-xl mx-auto">
              Join our vibrant community and experience the transformative power of yoga in nature.
              Take the first step towards holistic wellness today.
            </p>
            <div data-reveal data-delay="300" className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/events"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-tan)] px-9 py-4 text-sm font-semibold text-white shadow-lg shadow-[rgba(138,98,64,0.26)] transition-all duration-300 hover:bg-[#A5794D] hover:scale-[1.04] hover:shadow-xl"
              >
                <FaCalendarAlt className="w-4 h-4" /> Buy Tickets
              </Link>
              <Link href="/classes"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-tan)] px-9 py-4 text-sm font-semibold text-[var(--color-tan)] transition-all duration-300 hover:bg-[var(--color-tan)] hover:text-white hover:scale-[1.04]"
              >
                <FaUsers className="w-4 h-4" /> Browse Classes
              </Link>
              <Link href="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-pale)] bg-white px-9 py-4 text-sm font-semibold text-[var(--color-dark)] transition-all duration-300 hover:bg-[var(--color-light-cream)] hover:scale-[1.04]"
              >
                Explore Merch <FaArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

      </div>
    </>
  );
}