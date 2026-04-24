'use client';

import Image from 'next/image';
import { FaInstagram, FaQuoteLeft, FaUserTie } from 'react-icons/fa';

const instructors = [
  {
    id: 1,
    name: 'Zep Ouma',
    title: 'Wellness Guide & Breathwork Mentor',
    location: 'Nairobi, Kenya',
    bio: 'Zep, full name Zepline Ouma, is a certified yoga teacher and wellness guide based in Nairobi. Her approach blends fluid movement with mindful awareness, offering a nurturing space for body and mind.',
    specialties: [
      'Vinyasa, Yin Yang, Prenatal and Postnatal Yoga',
      'Breathwork, Meditation, and Kids Yoga',
    ],
    level: 'All levels, beginner through intermediate',
    quote: 'A comfort zone is a beautiful place but nothing ever grows.',
    social: { instagram: ['@resetyogaretreat', '@zouma_garden_yoga'] },
  },
  {
    id: 2,
    name: 'Candy Ndeti',
    title: 'Yoga & Pilates Specialist',
    location: 'Nairobi, Kenya',
    bio: 'Candy Ndeti is a dedicated yoga teacher whose journey began in 2017. She has grown into a trusted instructor known for accessible classes and energetic Pilates sessions.',
    specialties: ['Yoga foundations', 'Pilates flow', 'Beginner-friendly wellness'],
    level: 'Beginner to intermediate',
    quote: 'Consistency in movement creates confidence in life.',
    social: { instagram: '@candyndeti' },
  },
];

const stats = [
  { label: 'Sessions hosted', value: '120+' },
  { label: 'Active community', value: '3k+' },
  { label: 'Teacher experience', value: '8+ years' },
];

export default function InstructorsPage() {
  return (
    <div className="bg-[var(--color-cream)] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-[var(--color-pale)] bg-white">
          <div className="relative h-56 sm:h-72">
            <Image
              src="/images/hero/wellfest-poster.webp"
              alt="Yoga instructors in the park"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 1200px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[rgba(102,55,27,0.50)] via-[rgba(138,98,64,0.34)] to-[rgba(102,55,27,0.72)]" />
          </div>
          <div className="relative -mt-16 px-6 pb-8 sm:px-10 sm:pb-10">
            <div className="rounded-3xl border border-[var(--color-pale)] bg-white p-6 shadow-[0_20px_60px_rgba(102,55,27,0.08)] sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--color-tan)]">Meet The Team</p>
              <h1 className="mt-4 text-3xl font-bold text-[var(--color-dark)] sm:text-5xl">
                Instructors shaping our movement culture
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--color-muted)] sm:text-lg">
                Discover the teachers who lead with heart, skill and the grounded energy of Yoga in the Park Nairobi.
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="rounded-3xl border border-[var(--color-pale)] bg-[var(--color-light-cream)] p-6 shadow-sm shadow-[rgba(102,55,27,0.06)]"
            >
              <p className="text-3xl font-bold tracking-tight text-[var(--color-dark)]">{stat.value}</p>
              <p className="mt-3 text-sm uppercase tracking-[0.26em] text-[var(--color-tan)]">{stat.label}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          {instructors.map((instructor) => (
            <article
              key={instructor.id}
              className="rounded-3xl border border-[var(--color-pale)] bg-white p-7 shadow-[0_20px_60px_rgba(102,55,27,0.08)]"
            >
              <div className="flex items-start gap-4">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--color-dark)] text-[var(--color-cream)]">
                  <FaUserTie className="text-xl" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.3em] text-[var(--color-tan)]">{instructor.title}</p>
                  <h2 className="mt-2 text-2xl font-bold text-[var(--color-dark)]">{instructor.name}</h2>
                  <p className="mt-1 text-sm text-[var(--color-muted)]">{instructor.location}</p>
                  {instructor.social?.instagram && (
                    <p className="mt-2 inline-flex items-center gap-2 text-sm text-[var(--color-dark)]/80">
                      <FaInstagram />
                      {Array.isArray(instructor.social.instagram)
                        ? instructor.social.instagram.join(' and ')
                        : instructor.social.instagram}
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-5 text-sm leading-7 text-[var(--color-muted)]">{instructor.bio}</p>

              <div className="mt-5 rounded-2xl border border-[var(--color-pale)] bg-[var(--color-light-cream)] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-tan)]">Specialties</p>
                <ul className="mt-3 space-y-2 text-sm text-[var(--color-dark)]/90">
                  {instructor.specialties.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--color-pale)] p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-tan)]">Level</p>
                  <p className="mt-2 text-sm text-[var(--color-dark)]">{instructor.level}</p>
                </div>
                <div className="rounded-2xl border border-[var(--color-pale)] p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-tan)]">Guiding Quote</p>
                  <p className="mt-2 text-sm italic text-[var(--color-dark)]/90">{instructor.quote}</p>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="rounded-3xl border border-[var(--color-pale)] bg-white p-8 shadow-[0_20px_60px_rgba(102,55,27,0.08)] sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--color-tan)]">Instructor Spotlight</p>
              <h2 className="mt-4 text-3xl font-bold text-[var(--color-dark)] sm:text-4xl">
                What makes Yoga in the Park instructors different
              </h2>
              <p className="mt-4 text-base leading-8 text-[var(--color-muted)]">
                Our instructors are rooted in local culture, committed to inclusive teaching, and guided by practical
                mindfulness. Every offering is designed to leave you stronger, calmer, and more connected.
              </p>
            </div>
            <div className="rounded-3xl bg-[var(--color-dark)] p-6 text-[var(--color-cream)]">
              <FaQuoteLeft className="text-3xl text-[var(--color-cream)]/80" />
              <p className="mt-4 leading-8">
                Teaching yoga is about holding space for transformation, creating community, and helping each student
                discover their own inner wisdom.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
