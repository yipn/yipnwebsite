'use client';

import Link from 'next/link';

type Section = {
  title: string;
  body: string;
};

type ContentPageProps = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: Section[];
  ctaLabel?: string;
  ctaHref?: string;
};

export default function ContentPage({
  eyebrow,
  title,
  intro,
  sections,
  ctaLabel,
  ctaHref,
}: ContentPageProps) {
  return (
    <div className="bg-[var(--color-cream)] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-[2rem] border border-[var(--color-pale)] bg-white p-8 shadow-[0_20px_60px_rgba(102,55,27,0.08)] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--color-tan)]">{eyebrow}</p>
          <h1 className="mt-4 text-3xl font-bold text-[var(--color-dark)] sm:text-5xl">{title}</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--color-muted)] sm:text-lg">{intro}</p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {sections.map((section) => (
            <article
              key={section.title}
              className="rounded-3xl border border-[var(--color-pale)] bg-[var(--color-light-cream)] p-6 shadow-sm shadow-[rgba(102,55,27,0.06)]"
            >
              <h2 className="text-lg font-semibold text-[var(--color-dark)]">{section.title}</h2>
              <p className="mt-2 text-sm leading-7 text-[var(--color-muted)]">{section.body}</p>
            </article>
          ))}
        </div>

        {ctaLabel && ctaHref ? (
          <div className="mt-10 text-center">
            <Link
              href={ctaHref}
              className="inline-flex rounded-full bg-[var(--color-tan)] px-8 py-3 text-sm font-semibold text-[var(--color-cream)] transition hover:bg-[#9e7149]"
            >
              {ctaLabel}
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
