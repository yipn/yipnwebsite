'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import {
  FaCalendar,
  FaFire,
  FaLeaf,
  FaLightbulb,
  FaPrayingHands,
  FaSearch,
  FaSort,
  FaUser,
} from 'react-icons/fa';
interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  publishDate: Date;
  tags: string[];
  category: string;
  imageUrl?: string;
  isPublished: boolean;
  slug: string;
  readTime: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const categories = [
  'Mindfulness',
  'Yoga',
  'Wellness',
  'Community',
  'Meditation',
  'Fitness',
  'Nutrition',
  'Mental Health',
  'Events',
  'Tips & Tricks',
];

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const toDate = (value: unknown): Date => {
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
};

const buildExcerpt = (content: string) => {
  const clean = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > 155 ? `${clean.slice(0, 155)}...` : clean;
};

export default function BlogPage() {
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('title');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const response = await fetch('/api/blog', { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to load blog posts.');
        const body = (await response.json()) as { items?: Array<Record<string, unknown>> };
        if (!mounted) return;

        const mapped = (body.items ?? []).map((item) => {
          const data = item as Partial<BlogPost> & {
            image?: string | null;
            createdAt?: Timestamp | Date | string;
            updatedAt?: Timestamp | Date | string;
            publishDate?: Timestamp | Date | string;
          };
          const title = (data.title ?? 'Untitled Post').trim();
          const content = (data.content ?? '').trim();
          const publishDate = toDate(data.publishDate ?? data.createdAt);
          const derivedCategory = categories.includes(data.category ?? '')
            ? (data.category as string)
            : 'Wellness';
          const fallbackId = (item.id as string) || title;
          const slug = data.slug?.trim() ? data.slug : toSlug(title || fallbackId);
          const readTime = data.readTime && data.readTime > 0 ? data.readTime : Math.max(2, Math.ceil(content.split(/\s+/).length / 220));

          return {
            id: fallbackId,
            title,
            excerpt: data.excerpt?.trim() || buildExcerpt(content),
            content,
            author: data.author?.trim() || 'YIPN Team',
            publishDate,
            tags: Array.isArray(data.tags) ? data.tags : [derivedCategory],
            category: derivedCategory,
            imageUrl: (data.imageUrl || data.image || undefined) as string | undefined,
            isPublished: data.isPublished ?? true,
            slug,
            readTime,
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
          } satisfies BlogPost;
        });

        const published = mapped
          .filter((post) => post.isPublished)
          .sort((a, b) => b.publishDate.getTime() - a.publishDate.getTime());
        setBlogPosts(published);
      } catch (error) {
        if (mounted) {
          setBlogPosts([]);
          setLoadError(error instanceof Error ? error.message : 'Unable to load blog posts right now.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    const filtered = blogPosts.filter((post) => {
      const queryText = searchTerm.toLowerCase();
      const matchesSearch =
        post.title.toLowerCase().includes(queryText) ||
        post.excerpt.toLowerCase().includes(queryText) ||
        post.author.toLowerCase().includes(queryText);
      const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });

    filtered.sort((a, b) => {
      let aValue: string | number | Date = a.title.toLowerCase();
      let bValue: string | number | Date = b.title.toLowerCase();
      if (sortBy === 'author') {
        aValue = a.author.toLowerCase();
        bValue = b.author.toLowerCase();
      } else if (sortBy === 'date') {
        aValue = a.publishDate;
        bValue = b.publishDate;
      }

      if (sortOrder === 'asc') return aValue > bValue ? 1 : -1;
      return aValue < bValue ? 1 : -1;
    });

    return filtered;
  }, [blogPosts, searchTerm, selectedCategory, sortBy, sortOrder]);

  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    blogPosts.forEach((post) => {
      const key = post.category?.trim() || 'Uncategorized';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [blogPosts]);

  return (
    <div className="bg-[var(--color-cream)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <section className="mb-10 rounded-3xl border border-[var(--color-pale)] bg-white p-6 shadow-[0_20px_50px_rgba(102,55,27,0.08)] sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-tan)]">Blog</p>
          <h1 className="mt-3 text-3xl font-bold text-[var(--color-dark)] sm:text-4xl">Wellness Tips & Stories</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--color-muted)] sm:text-base">
            Practical guides, community stories, and mindful living insights from Yoga in the Park Nairobi.
          </p>
        </section>

        <div className="mb-12 rounded-2xl border border-[var(--color-pale)] bg-white p-6 shadow-[0_12px_36px_rgba(102,55,27,0.08)]">
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
                <input
                  type="text"
                  placeholder="Search blog posts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-pale)] bg-white py-2 pl-10 pr-4 text-sm text-[var(--color-dark)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--color-tan)]"
                />
              </div>
            </div>
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-lg border border-[var(--color-pale)] bg-white px-3 py-2 text-sm text-[var(--color-dark)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--color-tan)]"
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 rounded-lg border border-[var(--color-pale)] bg-white px-3 py-2 text-sm text-[var(--color-dark)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--color-tan)]"
                aria-label="Sort by"
              >
                <option value="date">Date</option>
                <option value="title">Title</option>
                <option value="author">Author</option>
              </select>
              <button
                onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                className="rounded-lg border border-[var(--color-pale)] px-3 py-2 transition-colors hover:bg-[var(--color-light-cream)]"
                title={sortOrder === 'asc' ? 'Sort Descending' : 'Sort Ascending'}
                type="button"
              >
                <FaSort className={`${sortOrder === 'asc' ? 'rotate-180' : ''} text-[var(--color-dark)]`} />
              </button>
            </div>
          </div>
          {searchTerm ? (
            <p className="text-sm text-[var(--color-muted)]">
              {filteredPosts.length} of {blogPosts.length} posts found
            </p>
          ) : null}
        </div>

        <div className="mb-16">
          {loading ? (
            <div className="py-12 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-[var(--color-tan)]" />
              <p className="mt-4 text-[var(--color-muted)]">Loading blog posts...</p>
            </div>
          ) : loadError ? (
            <div className="py-12 text-center">
              <p className="text-[var(--color-muted)]">{loadError}</p>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-[var(--color-muted)]">No blog posts found matching your criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[var(--color-pale)] bg-white p-6 shadow-[0_16px_36px_rgba(102,55,27,0.08)] transition hover:scale-[1.02]"
                >
                  {post.imageUrl ? (
                    <div className="relative mb-4 h-36 overflow-hidden rounded-lg bg-[var(--color-light-cream)]">
                      <Image
                        src={post.imageUrl}
                        alt={post.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    </div>
                  ) : null}
                  <h3 className="mb-3 text-xl font-bold text-[var(--color-dark)]">{post.title}</h3>
                  <p className="mb-4 text-sm leading-relaxed text-[var(--color-muted)]">{post.excerpt}</p>
                  <div className="mb-4 flex items-center text-xs text-[var(--color-muted)]">
                    <span className="mr-3 inline-flex items-center">
                      <FaUser className="mr-1" />
                      {post.author}
                    </span>
                    <span className="inline-flex items-center">
                      <FaCalendar className="mr-1" />
                      {post.publishDate.toLocaleDateString()}
                    </span>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="block w-full rounded border border-[var(--color-tan)] px-4 py-2 font-semibold text-[var(--color-tan)] transition hover:bg-[var(--color-tan)] hover:text-white"
                  >
                    Read More →
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="mx-auto mb-16 max-w-4xl">
          <div className="rounded-2xl border border-[var(--color-pale)] bg-white p-8 text-center shadow-[0_16px_36px_rgba(102,55,27,0.08)]">
            <h2 className="mb-4 text-2xl font-bold text-[var(--color-dark)]">Wellness Categories</h2>
            <p className="mb-6 text-[var(--color-muted)]">Explore different aspects of holistic wellness</p>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {(categoryStats.length > 0
                ? categoryStats.slice(0, 8).map((category, i) => ({
                    name: category.name,
                    icon:
                      i % 4 === 0 ? (
                        <FaPrayingHands className="text-2xl text-[var(--color-tan)]" />
                      ) : i % 4 === 1 ? (
                        <FaFire className="text-2xl text-[var(--color-tan)]" />
                      ) : i % 4 === 2 ? (
                        <FaLeaf className="text-2xl text-[var(--color-tan)]" />
                      ) : (
                        <FaLightbulb className="text-2xl text-[var(--color-tan)]" />
                      ),
                    count: category.count,
                  }))
                : [{ name: 'No categories yet', icon: <FaLeaf className="text-2xl text-[var(--color-tan)]" />, count: 0 }]
              ).map((category) => (
                <button
                  key={category.name}
                  className="flex h-auto flex-col items-center rounded border border-[var(--color-pale)] p-4 transition hover:bg-[var(--color-light-cream)]"
                  type="button"
                >
                  <div className="mb-2">{category.icon}</div>
                  <span className="text-sm font-medium text-[var(--color-dark)]">{category.name}</span>
                  <span className="text-xs text-[var(--color-muted)]">{category.count} articles</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
