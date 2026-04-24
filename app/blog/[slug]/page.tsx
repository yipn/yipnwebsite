'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import {
  FaArrowLeft,
  FaBookOpen,
  FaCalendar,
  FaCheck,
  FaClock,
  FaShare,
  FaUser,
} from 'react-icons/fa';
interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  publishDate: Date;
  category: string;
  imageUrl?: string;
  slug: string;
  readTime: number;
  tags: string[];
  isPublished: boolean;
}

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

const extractExcerpt = (content: string) => {
  const clean = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > 160 ? `${clean.slice(0, 160)}...` : clean;
};

export default function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const slug = (params?.slug ?? '').toString();
  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/blog', { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to load blog posts.');
        const body = (await response.json()) as { items?: Array<Record<string, unknown>> };
        if (!mounted) return;

        const mapped = (body.items ?? []).map((item) => {
          const data = item as Partial<BlogPost> & {
            image?: string | null;
            createdAt?: Timestamp | Date | string;
            publishDate?: Timestamp | Date | string;
          };

          const title = (data.title ?? 'Untitled Post').trim();
          const content = (data.content ?? '').trim();
          const category = data.category?.trim() || 'Wellness';
          const fallbackId = (item.id as string) || title;
          const generatedSlug = data.slug?.trim() || toSlug(title || fallbackId);

          return {
            id: fallbackId,
            title,
            excerpt: data.excerpt?.trim() || extractExcerpt(content),
            content,
            author: data.author?.trim() || 'YIPN Team',
            publishDate: toDate(data.publishDate ?? data.createdAt),
            category,
            imageUrl: (data.imageUrl || data.image || undefined) as string | undefined,
            slug: generatedSlug,
            readTime: data.readTime && data.readTime > 0 ? data.readTime : Math.max(2, Math.ceil(content.split(/\s+/).length / 220)),
            tags: Array.isArray(data.tags) ? data.tags : [category],
            isPublished: data.isPublished ?? true,
          } satisfies BlogPost;
        });

        const published = mapped.filter((p) => p.isPublished);
        setAllPosts(published);
        setPost(published.find((p) => p.slug === slug) ?? null);
      } catch {
        if (mounted) {
          setAllPosts([]);
          setPost(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [slug]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const sameCategory = allPosts
      .filter((p) => p.slug !== post.slug && p.category === post.category)
      .slice(0, 3);
    if (sameCategory.length >= 3) return sameCategory;
    const fill = allPosts
      .filter((p) => p.slug !== post.slug && p.category !== post.category)
      .slice(0, 3 - sameCategory.length);
    return [...sameCategory, ...fill];
  }, [allPosts, post]);

  if (loading) {
    return (
      <div className="bg-[var(--color-cream)] px-4 py-20 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-[var(--color-tan)]" />
        <p className="mt-4 text-[var(--color-muted)]">Loading article...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="bg-[var(--color-cream)] px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-bold text-[var(--color-dark)]">Article Not Found</h1>
          <p className="mb-8 mt-4 text-[var(--color-muted)]">
            The article you&apos;re looking for doesn&apos;t exist or has been removed.
          </p>
          <Link href="/blog" className="inline-flex items-center gap-2 text-[var(--color-tan)] hover:opacity-80">
            <FaArrowLeft />
            <span>Read others?</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-cream)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <Link href="/blog" className="inline-flex items-center gap-2 text-[var(--color-tan)] hover:opacity-80">
            <FaArrowLeft />
            <span>Back to Blog</span>
          </Link>
        </div>

        <article className="overflow-hidden rounded-2xl border border-[var(--color-pale)] bg-white shadow-[0_16px_36px_rgba(102,55,27,0.08)]">
          <div className="relative h-64 w-full bg-[var(--color-light-cream)] md:h-80">
            {post.imageUrl ? (
              <Image src={post.imageUrl} alt={post.title} fill className="object-cover" sizes="100vw" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-[rgba(102,55,27,0.38)] via-[rgba(138,98,64,0.28)] to-[rgba(102,55,27,0.56)]" />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(20,10,5,0.72)] to-transparent p-6 text-white">
              <p className="text-xs uppercase tracking-[0.2em] text-white/80">
                {post.imageUrl ? 'Featured Image' : 'Image Placeholder'}
              </p>
              {!post.imageUrl ? <p className="mt-1 text-sm text-white/90">Add an image for this blog post from admin.</p> : null}
            </div>
          </div>

          <div className="p-8">
            <div className="mb-6 flex flex-wrap items-center gap-4 text-sm text-[var(--color-muted)]">
              <span className="inline-flex items-center gap-2">
                <FaUser />
                {post.author}
              </span>
              <span className="inline-flex items-center gap-2">
                <FaCalendar />
                {post.publishDate.toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-2">
                <FaClock />
                {post.readTime} min read
              </span>
              <span className="inline-flex items-center gap-2">
                <FaBookOpen />
                {post.category}
              </span>
            </div>

            <h1 className="mb-4 text-3xl font-bold text-[var(--color-dark)] md:text-4xl">{post.title}</h1>
            <p className="mb-8 text-lg text-[var(--color-muted)]">{post.excerpt}</p>

            {post.tags?.length ? (
              <div className="mb-8 flex flex-wrap gap-2">
                {post.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="rounded-full bg-[var(--color-light-cream)] px-3 py-1 text-sm text-[var(--color-dark)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div
              className="prose prose-lg max-w-none"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-pale)] pt-8">
              <button
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: post.title,
                      text: post.excerpt,
                      url: window.location.href,
                    });
                  } else {
                    navigator.clipboard.writeText(window.location.href);
                    alert('Link copied to clipboard!');
                  }
                }}
                className="inline-flex items-center gap-2 text-[var(--color-muted)] hover:text-[var(--color-tan)]"
                type="button"
              >
                <FaShare />
                <span>Share</span>
              </button>

              <div className="inline-flex items-center gap-2 text-sm text-[var(--color-muted)]">
                <FaCheck className="text-green-600" />
                <span>Published</span>
              </div>
            </div>
          </div>
        </article>

        <section className="mt-16">
          <h2 className="mb-8 text-2xl font-bold text-[var(--color-dark)]">
            Related Articles
            {post.category ? <span className="ml-2 text-lg font-normal text-[var(--color-muted)]">in {post.category}</span> : null}
          </h2>

          {relatedPosts.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((relatedPost) => (
                <article
                  key={relatedPost.id}
                  className="overflow-hidden rounded-xl border border-[var(--color-pale)] bg-white shadow-[0_10px_24px_rgba(102,55,27,0.08)]"
                >
                  {relatedPost.imageUrl ? (
                    <div className="relative h-44 w-full bg-[var(--color-light-cream)]">
                      <Image src={relatedPost.imageUrl} alt={relatedPost.title} fill className="object-cover" sizes="33vw" />
                    </div>
                  ) : null}
                  <div className="p-6">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        relatedPost.category === post.category
                          ? 'bg-[var(--color-light-cream)] text-[var(--color-tan)]'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {relatedPost.category}
                    </span>
                    <h3 className="mt-3 line-clamp-2 text-lg font-semibold text-[var(--color-dark)]">{relatedPost.title}</h3>
                    <p className="mt-2 line-clamp-3 text-sm text-[var(--color-muted)]">{relatedPost.excerpt}</p>
                    <div className="mb-4 mt-4 flex items-center justify-between text-sm text-[var(--color-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <FaUser className="text-xs" />
                        {relatedPost.author}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FaCalendar className="text-xs" />
                        {relatedPost.publishDate.toLocaleDateString()}
                      </span>
                    </div>
                    <Link href={`/blog/${relatedPost.slug}`} className="font-medium text-[var(--color-tan)] hover:opacity-80">
                      Read More →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-[var(--color-pale)] bg-white py-12 text-center">
              <p className="mb-4 text-[var(--color-muted)]">No related articles found in the same category.</p>
              <Link href="/blog" className="inline-flex items-center gap-2 text-[var(--color-tan)] hover:opacity-80">
                <span>Browse all articles</span>
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
