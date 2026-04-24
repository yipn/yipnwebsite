'use client';

/**
 * YIPN — Yoga in the Park Nairobi · Events & Tickets Page
 * ─────────────────────────────────────────────────────────────────────────────────────
 * Requires: npm install jspdf
 * Uses brand colours from globals.css via CSS vars & the C{} constant map.
 */

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar, MapPin, Clock, Users,
  Ticket, Check, Search,
  ChevronRight, Star, X, Download
} from 'lucide-react';
import { FaWhatsapp, FaInstagram } from 'react-icons/fa';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';
import { normalizeImageUrl } from '@/lib/media';

// ─── Brand Colour Map (mirrors globals.css) ─────────────────────────────────────────────────────────
const C = {
  cream: '#F7F1E1',
  dark: '#66371B',
  tan: '#8A6240',
  accent: '#7ACC7A',
  lightCream: '#F0E8D8',
  muted: '#9B7A5C',
  pale: '#E8DCC8',
  alert: '#DC2626',
  white: '#FFFFFF',
} as const;

// ——— Types ——————————————————————————————————————————————————————————————————————————————————————
type EventType = 'class' | 'workshop' | 'retreat' | 'meditation' | 'festival';

interface YIPNEvent {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  whatToKnow?: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  locationDetail?: string;
  type: EventType;
  capacity: number;
  registered: number;
  prices: { label: string; amount: number }[];
  instructor: string;
  imageUrl?: string;
  images?: string[];
  tags: string[];
  featured?: boolean;
  externalLink?: string;
  includes?: string[];
  isActive?: boolean;
}

// ——— Constants & Helpers ——————————————————————————————————————————————————————
const TYPE_COLORS: Record<string, string> = {
  class: '#A8D5BA',
  workshop: '#F3A683',
  retreat: '#546E7A',
  meditation: '#786FA6',
  festival: '#E15F41',
};

const TYPE_LABELS: Record<string, string> = {
  all: 'All Events',
  class: 'Class',
  workshop: 'Workshop',
  retreat: 'Retreat',
  meditation: 'Meditation',
  festival: 'Festival',
};

const formatDate = (date: string, endDate?: string): string => {
  const fmt = (d: Date) => d.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const d = new Date(date);
  return endDate && endDate !== date ? `${fmt(d)} – ${fmt(new Date(endDate))}` : fmt(d);
};

const spotsLeft = (event: YIPNEvent) => event.capacity - event.registered;
const spotsPercent = (event: YIPNEvent) => Math.min(100, Math.round((event.registered / event.capacity) * 100));

// ————————————————————————————————————————————————————————————————————————————————————————————————————
export default function EventsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [editions, setEditions] = useState<any[]>([]);
  const [loadingEditions, setLoadingEditions] = useState(true);

  const [adminEvents, setAdminEvents] = useState<YIPNEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

      useEffect(() => {
  async function loadEditions() {
    try {
      const res = await fetch('/api/gallery');
      const data = await res.json();
      setEditions(data.editions || []);
    } catch (err) { }
    finally { setLoadingEditions(false); }
  }
  loadEditions();
}, []);

useEffect(() => {
  let mounted = true;
  (async () => {
    try {
      const res = await fetch('/api/events');
      if (!res.ok) throw new Error('Failed to fetch events');
      const data = await res.json();
      if (mounted) {
        setAdminEvents(data.items ?? []);
      }
    } catch {
      // Silently ignore — empty state is shown below
    } finally {
      if (mounted) setLoadingEvents(false);
    }
  })();
  return () => {
    mounted = false;
  };
}, []);

// ─── Skeleton loader — shown while Firebase data is in flight ────────────
if (loadingEvents) {
  return (
    <div className="yipn-events" style={{ backgroundColor: C.cream, minHeight: '100vh', padding: '80px 24px' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 40 }}>
          <div style={{ height: 40, width: 280, borderRadius: 12, background: C.pale, marginBottom: 12 }} />
          <div style={{ height: 18, width: 420, maxWidth: '100%', borderRadius: 8, background: C.pale, opacity: 0.6 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.pale}`, background: C.white }}>
              <div style={{ height: 200, background: `linear-gradient(90deg, ${C.pale} 25%, ${C.lightCream} 50%, ${C.pale} 75%)` }} />
              <div style={{ padding: 20 }}>
                <div style={{ height: 24, width: '70%', borderRadius: 8, background: C.pale, marginBottom: 10 }} />
                <div style={{ height: 14, width: '90%', borderRadius: 6, background: C.pale, opacity: 0.6, marginBottom: 6 }} />
                <div style={{ height: 14, width: '60%', borderRadius: 6, background: C.pale, opacity: 0.6 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ——— Filtering ———
const now = new Date();
const upcoming = adminEvents
  .filter((e) => new Date(e.endDate || e.date) >= now)
  .sort((a, b) => +new Date(a.date) - +new Date(b.date));

const filtered = upcoming.filter(e => {
  const byType = filter === 'all' || e.type === filter;
  const q = search.toLowerCase();
  const bySearch =
    !q ||
    e.title.toLowerCase().includes(q) ||
    e.location.toLowerCase().includes(q) ||
    e.tags?.some(t => t.includes(q)) ||
    e.instructor.toLowerCase().includes(q);
  return byType && bySearch;
});

const featuredEvent = adminEvents.find((e) => e.featured) || upcoming[0];
const regularEvents = filtered.filter(e => e.id !== featuredEvent?.id);


return (
  <>
    {/* Styles served from globals.css - no inline style block needed */}

    <div className="yipn-events" style={{ backgroundColor: C.cream, minHeight: '100vh' }}>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
            HERO
        â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section style={{
        background: `linear-gradient(130deg, ${C.dark} 0%, #7A4020 55%, #9B6032 100%)`,
        position: 'relative', overflow: 'hidden',
        padding: '90px 24px 80px',
      }}>
        {/* Decorative blobs */}
        <div style={{
          position: 'absolute', top: '-80px', right: '-80px',
          width: 320, height: 320, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(122,204,122,0.12) 0%, transparent 70%)',
        }} />
        <div style={{
          position: 'absolute', bottom: '-40px', left: '15%',
          width: 200, height: 200, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(247,241,225,0.06) 0%, transparent 70%)',
        }} />

        {/* Floating botanicals */}
        <div className="floatA" style={{
          position: 'absolute', top: '12%', right: '6%',
          fontSize: 100, opacity: 0.10, userSelect: 'none', pointerEvents: 'none',
        }}>🌿</div>
        <div className="floatB" style={{
          position: 'absolute', bottom: '20%', left: '3%',
          fontSize: 64, opacity: 0.07, userSelect: 'none', pointerEvents: 'none',
        }}>🪷</div>

        <div style={{ maxWidth: 1180, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          {/* Eyebrow */}
          <div className="fu0" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            backgroundColor: 'rgba(122,204,122,0.18)',
            border: '1px solid rgba(122,204,122,0.35)',
            borderRadius: 100, padding: '7px 18px', marginBottom: 24,
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: C.accent, display: 'inline-block' }} />
            <span style={{ color: C.accent, fontSize: 12, fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase' }}>
              Nairobi Wellness Events
            </span>
          </div>

          {/* Title */}
          <h1
            className="fu1 serif hero-title"
            style={{
              color: C.cream,
              fontSize: 'clamp(2.4rem,6vw,4.8rem)',
              fontWeight: 700, lineHeight: 1.08,
              margin: '0 0 18px 0', letterSpacing: '-0.5px',
              maxWidth: 640,
            }}
          >
            Find Your Flow<br />
            <em style={{ color: C.accent }}>in Nairobi</em>
          </h1>

          {/* Sub */}
          <p className="fu2" style={{
            color: 'rgba(247,241,225,0.72)', fontSize: '1.1rem',
            lineHeight: 1.75, margin: '0 0 38px 0', fontWeight: 300, maxWidth: 520,
          }}>
            Join YIPN for transformative yoga, meditation & wellness experiences
            in nature — from sunrise flows to full festival weekends.
          </p>

          {/* CTAs */}
          <div className="fu3 hero-actions" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className="btn-accent"
              onClick={() => document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth' })}
              style={{ padding: '14px 32px', borderRadius: 100, fontSize: 15 }}
            >
              Browse Events ↓
            </button>
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank" rel="noopener noreferrer"
              className="btn-ghost"
              style={{
                padding: '14px 28px', borderRadius: 100, fontSize: 15,
                display: 'inline-flex', alignItems: 'center', gap: 8,
                textDecoration: 'none',
              }}
            >
              <FaWhatsapp /> Join Community
            </a>
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
            STATS BAR
        â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section style={{ backgroundColor: C.lightCream, borderBottom: `1px solid ${C.pale}` }}>
        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '24px' }}>
          <div
            className="stats-bar-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', textAlign: 'center' }}
          >
            {[
              { v: '350+', l: 'Community Members' },
              { v: '2', l: 'Editions Held' },
              { v: '6', l: 'Upcoming Events' },
              { v: '100%', l: 'Outdoor Sessions' },
            ].map(({ v, l }, i) => (
              <div key={i} style={{ padding: '16px 8px' }}>
                <div className="serif" style={{ fontSize: '2rem', fontWeight: 700, color: C.dark, lineHeight: 1 }}>{v}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase' }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
            EVENTS SECTION
        â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section id="events-section" style={{ padding: '64px 24px', maxWidth: 1180, margin: '0 auto' }}>

        {/* Section heading */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', marginBottom: 6 }}>
            <h2 className="serif" style={{ fontSize: 'clamp(1.8rem,4vw,3rem)', fontWeight: 700, color: C.dark, margin: 0 }}>
              Upcoming Events
            </h2>
            <span style={{ backgroundColor: C.pale, color: C.muted, padding: '4px 14px', borderRadius: 100, fontSize: 13, fontWeight: 700 }}>
              {upcoming.length} events
            </span>
          </div>
          <p style={{ color: C.muted, fontSize: 15, margin: 0 }}>
            Gather your mat and join us — in Nairobi's greenest spaces and beyond.
          </p>
        </div>

        {/* Search + Filters */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 36, alignItems: 'center' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: C.muted, fontSize: 13 }} />
            <input
              className="t-input"
              type="text"
              aria-label="Search events"
              placeholder="Search events, locations, tags…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 40, borderRadius: 100 }}
            />
          </div>

          {/* Type pills */}
          <div className="filter-row" style={{ display: 'flex', gap: 8, paddingBottom: 2 }}>
            {(['all', 'class', 'workshop', 'retreat', 'meditation', 'festival'] as const).map(t => (
              <button
                key={t}
                className="filter-btn"
                onClick={() => setFilter(t)}
                aria-pressed={filter === t}
                style={{
                  padding: '10px 18px', fontSize: 13,
                  fontWeight: filter === t ? 800 : 500,
                  backgroundColor: filter === t ? C.dark : C.pale,
                  color: filter === t ? C.cream : C.muted,
                }}
              >
                {TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        {/* â”€â”€ Featured Card (WellFest) â”€â”€ */}
        {featuredEvent && (
          <div style={{ marginBottom: 44 }}>
            <div
              className="ecard featured-card"
              onClick={() => router.push(`/events/${featuredEvent.id}`)}
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', minHeight: 380, border: 'none', cursor: 'pointer' }}
            >
              {/* Image half */}
              <div style={{ position: 'relative', overflow: 'hidden', minHeight: 280 }}>
                <Image
                  src={normalizeImageUrl(featuredEvent.imageUrl || featuredEvent.images?.[0])}
                  alt={featuredEvent.title}
                  fill
                  className="ecard-img"
                  style={{ objectFit: 'cover', display: 'block' }}
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(0,0,0,0.08) 0%, transparent)' }} />

                {/* Featured badge */}
                <div style={{
                  position: 'absolute', top: 18, left: 18,
                  backgroundColor: C.accent, color: C.dark,
                  padding: '6px 14px', borderRadius: 100,
                  fontSize: 11, fontWeight: 800, letterSpacing: '0.8px', textTransform: 'uppercase',
                  display: 'flex', alignItems: 'center', gap: 5,
                }}>
                  <Star style={{ fontSize: 9 }} /> Featured
                </div>
              </div>

              {/* Content half */}
              <div style={{
                padding: '40px 36px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                backgroundColor: C.white,
              }}>
                <div>
                  <span style={{
                    display: 'inline-block',
                    backgroundColor: C.lightCream, color: C.tan,
                    padding: '4px 13px', borderRadius: 100,
                    fontSize: 10, fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase',
                    marginBottom: 14,
                  }}>Festival</span>

                  <h3 className="serif" style={{ fontSize: '2.4rem', fontWeight: 700, color: C.dark, margin: '0 0 6px 0', lineHeight: 1.08 }}>
                    {featuredEvent.title}
                  </h3>
                  <p style={{ color: C.tan, fontStyle: 'italic', margin: '0 0 14px 0', fontSize: 15 }}>{featuredEvent.subtitle}</p>
                  <p style={{ color: C.muted, lineHeight: 1.75, fontSize: 14, margin: '0 0 18px 0' }}>
                    {featuredEvent.description}
                  </p>

                  {/* Details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
                    {[
                      { icon: <Calendar />, text: formatDate(featuredEvent.date, featuredEvent.endDate) },
                      { icon: <Clock />, text: featuredEvent.time },
                      { icon: <MapPin />, text: `${featuredEvent.location} · ${featuredEvent.locationDetail}` },
                    ].map(({ icon, text }, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: C.muted, fontSize: 13 }}>
                        <span style={{ color: C.tan, flexShrink: 0 }}>{icon}</span>
                        {text}
                      </div>
                    ))}
                  </div>

                  {/* Includes pills */}
                  {featuredEvent.includes && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
                      {featuredEvent.includes.slice(0, 5).map((item, i) => (
                        <span key={i} style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          backgroundColor: C.lightCream, color: C.muted,
                          padding: '4px 10px', borderRadius: 100,
                          fontSize: 11, fontWeight: 600,
                        }}>
                          <Check style={{ color: C.accent, fontSize: 9 }} /> {item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 12, color: C.muted }}>Tickets from</div>
                    <div className="serif" style={{ fontSize: '2rem', fontWeight: 700, color: C.dark, lineHeight: 1 }}>
                      KSh {(featuredEvent.prices?.length ? Math.min(...featuredEvent.prices.map(p => p.amount)) : 0).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); router.push(`/events/${featuredEvent.id}`); }}
                      style={{ padding: '14px 20px', borderRadius: 100, fontSize: 13, color: C.dark, border: `1.5px solid ${C.pale}`, background: 'transparent', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', transition: 'all 0.2s' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = C.lightCream}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      More info <ChevronRight style={{ fontSize: 10, marginLeft: 6 }} />
                    </button>
                    <button
                      className="btn-accent"
                      onClick={(e) => { e.stopPropagation(); router.push(`/events/${featuredEvent.id}/book`); }}
                      style={{ padding: '14px 28px', borderRadius: 100, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}
                    >
                      <Ticket /> Buy Tickets
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* â”€â”€ Regular Events Grid â”€â”€ */}
        {regularEvents.length > 0 && (
          <>
            <h3 className="serif" style={{ fontSize: '1.7rem', color: C.dark, margin: '0 0 24px 0' }}>
              More Events
            </h3>
            <div
              className="events-grid"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 24 }}
            >
              {regularEvents.map((event, i) => (
                <div
                  key={event.id}
                  className="ecard"
                  onClick={() => router.push(`/events/${event.id}`)}
                  style={{ animationDelay: `${i * 70}ms`, cursor: 'pointer' }}
                >
                  {/* Image */}
                  <div style={{ position: 'relative', paddingTop: '62%', overflow: 'hidden', backgroundColor: C.lightCream }}>
                    <Image
                      src={normalizeImageUrl(event.imageUrl || event.images?.[0])}
                      alt={event.title}
                      fill
                      className="ecard-img"
                      style={{ position: 'absolute', inset: 0, objectFit: 'cover', display: 'block' }}
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />

                    {/* Type badge */}
                    <div style={{
                      position: 'absolute', top: 12, left: 12,
                      backgroundColor: TYPE_COLORS[event.type], color: C.cream,
                      padding: '4px 12px', borderRadius: 100,
                      fontSize: 10, fontWeight: 800, letterSpacing: '0.5px', textTransform: 'uppercase',
                    }}>
                      {TYPE_LABELS[event.type]}
                    </div>

                    {/* Alert badges */}
                    {(() => {
                      const curLowest = event.prices.length ? Math.min(...event.prices.map(p => p.amount)) : 0;
                      return curLowest === 0 ? (
                        <div style={{
                          position: 'absolute', top: 12, right: 12,
                          backgroundColor: C.accent, color: C.dark,
                          padding: '4px 10px', borderRadius: 100, fontSize: 10, fontWeight: 900,
                        }}>FREE</div>
                      ) : (spotsLeft(event) <= 5 ? (
                        <div style={{
                          position: 'absolute', top: 12, right: 12,
                          backgroundColor: C.alert, color: C.white,
                          padding: '4px 10px', borderRadius: 100, fontSize: 10, fontWeight: 700,
                        }}>{spotsLeft(event)} left!</div>
                      ) : null);
                    })()}
                  </div>

                  {/* Card body */}
                  <div style={{ padding: 20, display: 'flex', flexDirection: 'column', height: 'calc(100% - 62%)' }}>
                    <h3 className="serif" style={{ fontSize: '1.25rem', fontWeight: 700, color: C.dark, margin: '0 0 4px 0', lineHeight: 1.2 }}>
                      {event.title}
                    </h3>
                    <p style={{ color: C.tan, fontSize: 12, fontStyle: 'italic', margin: '0 0 12px 0' }}>{event.subtitle}</p>

                    {/* Meta */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                      {[
                        { icon: <Calendar />, text: formatDate(event.date) },
                        { icon: <Clock />, text: event.time },
                        { icon: <MapPin />, text: event.location },
                      ].map(({ icon, text }, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.muted }}>
                          <span style={{ color: C.tan, fontSize: 11, flexShrink: 0 }}>{icon}</span>
                          {text}
                        </div>
                      ))}
                    </div>

                    {/* Capacity bar */}
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: C.muted, fontWeight: 600 }}>
                          <Users style={{ marginRight: 3, verticalAlign: 'middle' }} />
                          {spotsLeft(event)} spots left
                        </span>
                        <span style={{ fontSize: 11, color: C.muted }}>{spotsPercent(event)}% full</span>
                      </div>
                      <div style={{ height: 4, backgroundColor: C.pale, borderRadius: 100, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${spotsPercent(event)}%`,
                          backgroundColor: spotsPercent(event) > 80 ? C.alert : C.accent,
                          borderRadius: 100,
                          transition: 'width 0.8s ease',
                        }} />
                      </div>
                    </div>

                    {/* Price + CTA */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                      <div>
                        {event.prices && event.prices.length > 0 ? (
                          <>
                            {event.prices.length > 1 && (
                              <div style={{ fontSize: 11, color: C.muted }}>From</div>
                            )}
                            <span className="serif" style={{ fontSize: '1.5rem', fontWeight: 700, color: C.dark }}>
                              KSh {Math.min(...event.prices.map(p => p.amount)).toLocaleString()}
                            </span>
                          </>
                        ) : (
                          <span className="serif" style={{ fontSize: '1.4rem', fontWeight: 700, color: C.accent }}>Free</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); router.push(`/events/${event.slug}`); }}
                          style={{
                            padding: '8px 14px', borderRadius: 100, fontSize: 12,
                            color: C.dark, backgroundColor: C.pale, border: 'none', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', fontWeight: 700, transition: 'all 0.2s',
                          }}
                        >
                          Info <ChevronRight style={{ fontSize: 9, marginLeft: 4 }} />
                        </button>
                        <button
                          className="btn-primary"
                          onClick={(e) => { e.stopPropagation(); router.push(`/events/${event.slug}/book`); }}
                          style={{
                            padding: '8px 16px', borderRadius: 100, fontSize: 12,
                            display: 'flex', alignItems: 'center', gap: 6,
                          }}
                        >
                          <Ticket />
                          {(event.prices[0]?.amount ?? 0) === 0 ? 'Register' : 'Buy'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Empty state */}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 24px', color: C.muted }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>🧘‍♀️</div>
            <p className="serif" style={{ fontSize: '1.6rem', color: C.dark, margin: '0 0 8px 0' }}>No events found</p>
            <p style={{ fontSize: 14, marginBottom: 24 }}>Try adjusting your search or filters.</p>
            <button
              className="btn-primary"
              onClick={() => { setFilter('all'); setSearch(''); }}
              style={{ padding: '11px 28px', borderRadius: 100, fontSize: 14 }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
            PAST EDITIONS
        â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section style={{ backgroundColor: C.dark, borderTop: `1px solid ${C.pale}`, borderBottom: `1px solid ${C.pale}`, padding: '96px 24px' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <h2 className="serif" style={{ fontSize: '2.5rem', fontWeight: 700, color: C.cream, marginBottom: 12 }}>Our Story So Far</h2>
            <p style={{ color: 'rgba(247,241,225,0.6)', fontSize: 16 }}>Relive the magic of our past editions.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 48 }} className="edition-grid">
            {loadingEditions ? (
              [1, 2, 3].map(i => (
                <div key={i} style={{ height: 420, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, animation: 'pulse 1.5s infinite' }} />
              ))
            ) : editions.map(ed => (
              <div key={ed.id} className="group" style={{ cursor: 'pointer' }}>
                <div style={{ position: 'relative', height: 320, borderRadius: 24, overflow: 'hidden', marginBottom: 24 }}>
                  <Image src={normalizeImageUrl(ed.coverUrl || ed.imageUrl)} alt={ed.title} fill style={{ objectFit: 'cover', transition: 'transform 0.7s ease' }} className="edition-img" />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(102,55,27,0.85) 0%, transparent 60%)' }} />
                  <div style={{ position: 'absolute', bottom: 24, left: 24 }}>
                    <p style={{ color: C.accent, fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 6 }}>{ed.date || 'Past Event'}</p>
                    <p style={{ color: C.white, fontWeight: 700, fontSize: '1.4rem', margin: 0 }}>{ed.title}</p>
                  </div>
                </div>
                <p style={{ color: 'rgba(247,241,225,0.7)', fontSize: 14, lineHeight: 1.65, marginBottom: 22, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {ed.description}
                </p>
                <Link href={`/gallery/${ed.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: C.accent, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
                  Relive the magic <ChevronRight style={{ fontSize: 10 }} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
            COMMUNITY CTA
        â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section style={{
        background: `linear-gradient(135deg, ${C.lightCream} 0%, ${C.cream} 100%)`,
        padding: '80px 24px', textAlign: 'center',
      }}>
        <div style={{ maxWidth: 580, margin: '0 auto' }}>
          <div style={{ fontSize: 48, marginBottom: 20 }}>🌿</div>
          <h2 className="serif" style={{
            fontSize: 'clamp(1.8rem,4vw,2.8rem)', fontWeight: 700, color: C.dark,
            margin: '0 0 14px 0',
          }}>
            Stay Connected to Your Community
          </h2>
          <p style={{ color: C.muted, lineHeight: 1.75, marginBottom: 36, fontSize: 16 }}>
            Join our WhatsApp community for event updates, wellness tips, shared stories,
            and connection with fellow yogis across Nairobi.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a
              href="https://chat.whatsapp.com/BOpAhahjb834DLsnirdxax"
              target="_blank" rel="noopener noreferrer"
              style={{
                padding: '14px 26px', borderRadius: 100,
                backgroundColor: '#25D366', color: C.white,
                fontFamily: "var(--font-body),sans-serif", fontWeight: 800, fontSize: 15,
                display: 'inline-flex', alignItems: 'center', gap: 8,
                textDecoration: 'none',
                boxShadow: '0 4px 16px rgba(37,211,102,0.32)',
              }}
            >
              <FaWhatsapp /> Join WhatsApp Community
            </a>
            <a
              href="https://www.instagram.com/yogaintheparknairobi"
              target="_blank" rel="noopener noreferrer"
              style={{
                padding: '14px 24px', borderRadius: 100,
                backgroundColor: C.pale, color: C.dark,
                fontFamily: "var(--font-body),sans-serif", fontWeight: 600, fontSize: 15,
                display: 'inline-flex', alignItems: 'center', gap: 8,
                textDecoration: 'none',
              }}
            >
              <FaInstagram /> Follow on Instagram
            </a>
          </div>

        </div>
      </section>

    </div>
  </>
);
}
