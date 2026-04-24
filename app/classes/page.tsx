'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaClock, 
  FaTag, 
  FaMapMarkerAlt, 
  FaCheckCircle, 
  FaChevronRight, 
  FaLeaf, 
  FaWind, 
  FaSun, 
  FaHandHoldingHeart 
} from 'react-icons/fa';
import { normalizeImageUrl } from '@/lib/media';

interface ClassItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: string;
  schedule: string;
  duration: string | number;
  location: string;
  price: number;
}

interface PricingPlan {
  id: string;
  label: string;
  price: number;
  period: string;
  features: string[];
  highlight: boolean;
  order: number;
}

const C = {
  cream: 'var(--color-cream)',
  dark: 'var(--color-dark)',
  tan: 'var(--color-tan)',
  accent: 'var(--color-accent)',
  sage: 'var(--color-light-cream)', // Using light-cream as a sage-like alternative
  white: 'var(--color-white)',
  muted: 'var(--color-muted)',
  pale: 'var(--color-pale)',
};

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [clsRes, planRes, setRes] = await Promise.all([
          fetch('/api/classes'),
          fetch('/api/pricing-plans'),
          fetch('/api/admin/settings?key=home')
        ]);
        const clsData = await clsRes.json();
        const planData = await planRes.json();
        const setData = await setRes.json();
        
        setClasses(clsData.items || []);
        setPlans(planData.items || []);
        if (setData.data) setSettings(setData.data);
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.cream }}>
      <motion.div 
        animate={{ rotate: 360 }} 
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className="w-12 h-12 border-4 rounded-full"
        style={{ borderColor: C.tan, borderTopColor: 'transparent' }}
      />
    </div>
  );

  return (
    <div className="min-h-screen font-sans selection:bg-[var(--color-tan)] selection:text-white" style={{ backgroundColor: C.cream }}>
      
      {/* ── 1. HERO SECTION ─────────────────────────────────────────────────── */}
      <section className="relative h-[40vh] min-h-[400px] w-full overflow-hidden flex items-center justify-center">
        <Image 
          src={normalizeImageUrl(settings?.classes?.heroUrl || "/images/hero/hero-yoga-park-real-std.webp")}
          alt="Boutique Studio Hero"
          fill
          priority
          placeholder="blur"
          blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1.6px]" />
        
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-[var(--color-cream)] text-[10px] font-bold uppercase tracking-[0.3em] mb-6 border border-white/20">
              The Artisan Sanctuary
            </span>
            <h1 className="serif text-5xl md:text-7xl font-bold text-white mb-4 tracking-tight leading-none">
              Yoga inside the <span className="text-[var(--color-accent)]">Studio</span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 font-light max-w-2xl mx-auto leading-relaxed">
              Premium wellness experiences curated for modern life, nestled in the artistic heart of Karen Village.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── 2. CLASS GRID (SESSIONS) ────────────────────────────────────────── */}
      <section id="sessions" className="py-20 px-6 max-w-7xl mx-auto">
        <div className="mb-16 text-center">
          <h2 className="serif text-4xl font-bold text-[var(--color-dark)] mb-4">Curated Sessions</h2>
          <div className="w-12 h-1 bg-[var(--color-tan)] mx-auto rounded-full" />
        </div>

        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: { staggerChildren: 0.1 }
            }
          }}
        >
          {classes.map((cls) => (
            <motion.div 
              key={cls.id}
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0 }
              }}
              style={{ backgroundColor: C.white }}
              className="p-8 rounded-[2rem] border border-black/5 flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-[rgba(138,98,64,0.06)] group"
            >
              <div>
                <span className="text-[10px] font-bold text-[var(--color-tan)] uppercase tracking-widest mb-4 block">
                  {cls.level}
                </span>
                <h3 className="serif text-2xl font-bold text-[var(--color-dark)] mb-3 group-hover:text-[var(--color-tan)] transition-colors">
                  {cls.title}
                </h3>
                <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-8 line-clamp-3">
                  {cls.description}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between py-4 border-y border-black/5">
                  <div className="flex items-center gap-1.5 text-[var(--color-dark)]">
                    <FaClock size={12} className="opacity-40" />
                    <span className="text-[11px] font-bold">{cls.duration} min</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--color-dark)]">
                    <FaTag size={12} className="opacity-40" />
                    <span className="text-[11px] font-bold">KSh {cls.price.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--color-dark)]">
                    <FaMapMarkerAlt size={12} className="opacity-40" />
                    <span className="text-[11px] font-bold">Studio</span>
                  </div>
                </div>

                <Link 
                  href={`/classes/${cls.slug}`} 
                  style={{ backgroundColor: C.tan }}
                  className="w-full py-4 rounded-2xl text-white text-xs font-black uppercase tracking-widest text-center block transition-all hover:opacity-90 shadow-sm"
                >
                  Book Your Mat →
                </Link>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── 3. EXPERIENCE SECTION ───────────────────────────────────────────── */}
      <section id="experience" className="py-24 bg-white px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative aspect-video md:aspect-[4/5] rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl group"
            >
              <Image 
                src={normalizeImageUrl(settings?.classes?.studioHeroUrl || "/images/cards/studio-hero.jpg")}
                alt="Studio Sanctuary"
                fill
                className="object-cover transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="absolute inset-0 ring-1 ring-inset ring-black/10 rounded-[3rem]" />
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-[0.3em] text-[var(--color-tan)] mb-4 block">
                  Location & Amenities
                </span>
                <h2 className="serif text-4xl md:text-5xl font-bold text-[var(--color-dark)] leading-tight">
                  A Sanctuary in the <br /> Heart of Karen
                </h2>
              </div>
              
              <p className="text-lg text-[var(--color-muted)] leading-relaxed">
                Our studio at Karen Village is more than just a room. It is a curated space where art meets wellness, providing a grounded environment for your practice.
              </p>

              <div className="space-y-5">
                {[
                  { icon: FaLeaf, text: "Natural airflow and garden views" },
                  { icon: FaWind, text: "Artisan-crafted props and mats" },
                  { icon: FaSun, text: "Beautiful natural lighting" },
                  { icon: FaHandHoldingHeart, text: "Complimentary detox tea after sessions" },
                  { icon: FaCheckCircle, text: "Safe & ample parking at Karen Village" }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-4 group">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-sage)] flex items-center justify-center text-[var(--color-tan)] transition-colors group-hover:bg-[var(--color-tan)] group-hover:text-white">
                      <item.icon size={16} />
                    </div>
                    <span className="text-sm font-bold text-[var(--color-dark)] opacity-80">{item.text}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── 4. PRICING PLANS ────────────────────────────────────────────────── */}
      <section id="pricing" className="py-32 px-6 max-w-6xl mx-auto">
        <div className="mb-20 text-center">
          <h2 className="serif text-4xl font-bold text-[var(--color-dark)] mb-4">Pricing Plans</h2>
          <p className="text-[var(--color-muted)]">Flexible memberships designed for consistent practice.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          {plans.map((plan) => (
            <motion.div 
              key={plan.id}
              whileHover={{ y: -10 }}
              style={{ 
                backgroundColor: plan.highlight ? C.dark : C.white,
                color: plan.highlight ? C.cream : C.dark
              }}
              className={`relative rounded-[2.5rem] p-10 flex flex-col justify-between transition-all duration-500 ${
                plan.highlight ? 'shadow-2xl scale-105 z-10' : 'border border-black/5 shadow-sm'
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[var(--color-accent)] text-[var(--color-dark)] text-[10px] font-black uppercase tracking-widest shadow-lg">
                  Most Popular
                </div>
              )}

              <div>
                <p className={`text-[10px] font-black uppercase tracking-[0.3em] mb-4 ${plan.highlight ? 'text-[var(--color-accent)]' : 'text-[var(--color-tan)]'}`}>
                  {plan.period}
                </p>
                <h3 className="serif text-3xl font-bold mb-6">{plan.label}</h3>
                
                <div className="mb-10 flex items-baseline gap-1">
                  <span className="text-4xl font-black">KSh {plan.price.toLocaleString()}</span>
                  <span className={`text-xs opacity-60`}>/ {plan.period}</span>
                </div>

                <ul className="space-y-4 mb-12">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <FaCheckCircle className={`mt-1 flex-shrink-0 ${plan.highlight ? 'text-[var(--color-accent)]' : 'text-[var(--color-tan)]'}`} size={14} />
                      <span className="text-sm leading-snug opacity-80">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link 
                href={`/checkout/classes?planId=${plan.id}`}
                style={{ 
                  backgroundColor: plan.highlight ? C.accent : C.tan,
                  color: plan.highlight ? C.dark : C.white
                }}
                className="w-full py-5 rounded-2xl text-xs font-black uppercase tracking-[0.2em] text-center block transition-all hover:scale-[1.02] shadow-lg"
              >
                Purchase Plan
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FOOTER CTA ──────────────────────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div 
          className="max-w-5xl mx-auto rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden"
          style={{ backgroundColor: C.dark }}
        >
          <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-[var(--color-accent)]/10 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />
          
          <div className="relative z-10">
            <h2 className="serif text-4xl md:text-5xl font-bold text-white mb-8">Ready to Find Your Flow?</h2>
            <p className="text-white/70 max-w-2xl mx-auto mb-12 text-lg leading-relaxed">
              Join us this Saturday and experience the transformative power of boutique yoga in the heart of Nairobi.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
                style={{ backgroundColor: C.accent, color: C.dark }}
                className="inline-flex items-center gap-3 px-10 py-5 rounded-full font-black text-xs uppercase tracking-widest transition-all hover:scale-105 hover:shadow-xl hover:shadow-[var(--color-accent)]/20"
              >
                Get Started <FaChevronRight size={10} />
              </button>
              <Link 
                href="/events" 
                style={{ backgroundColor: 'transparent', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)' }}
                className="inline-flex items-center gap-3 px-10 py-5 rounded-full border font-black text-xs uppercase tracking-widest transition-all hover:bg-white/10"
              >
                Browse Events
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}