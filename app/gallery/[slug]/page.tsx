import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAdminDb } from '@/lib/firebase/admin';
import { normalizeImageUrl } from '@/lib/media';
import GalleryEditionClient from '@/components/gallery/GalleryEditionClient';

export const revalidate = 60;

type EditionImage = {
  id: string;
  url: string;
  caption?: string;
  order?: number;
};

type Edition = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  date?: string;
  coverUrl?: string;
  images: EditionImage[];
};

async function getEdition(slug: string): Promise<Edition | null> {
  if (slug === 'site-assets') return null;
  try {
    const adminDb = getAdminDb();
    const snap = await adminDb
      .collection('galleryEditions')
      .where('slug', '==', slug)
      .where('isPublished', '==', true)
      .limit(1)
      .get();

    if (snap.empty) return null;

    const doc = snap.docs[0];
    if (!doc) return null;
    const data = doc.data() as Record<string, unknown>;

    const imagesSnap = await adminDb
      .collection('galleryEditions')
      .doc(doc.id)
      .collection('images')
      .orderBy('order', 'asc')
      .get();

    const images: EditionImage[] = imagesSnap.docs
      .map((img) => {
        const i = img.data() as Record<string, unknown>;
        return {
          id: img.id,
          url: normalizeImageUrl(String(i.url ?? '')),
          caption: i.caption ? String(i.caption) : '',
          order: typeof i.order === 'number' ? i.order : 0,
        };
      })
      .filter((img) => img.url);

    return {
      id: doc.id,
      title: String(data.title ?? ''),
      slug: String(data.slug ?? ''),
      description: data.description ? String(data.description) : '',
      date: data.date ? String(data.date) : '',
      coverUrl: data.coverUrl ? normalizeImageUrl(String(data.coverUrl)) : '',
      images,
    };
  } catch {
    return null;
  }
}

export default async function GallerySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const edition = await getEdition(slug);
  if (!edition) notFound();

  /* Pretty-formatted date for the hero */
  const prettyDate = edition.date
    ? new Date(edition.date).toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    : '';

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Back link */}
      <Link
        href="/gallery"
        className="hover:opacity-70"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.375rem',
          fontSize: '0.8125rem',
          fontWeight: 650,
          color: 'var(--color-tan, #8a6240)',
          textDecoration: 'none',
          transition: 'opacity 0.18s',
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back to Gallery
      </Link>

      {/* Client component handles everything else */}
      {edition.images.length === 0 ? (
        <div
          style={{
            marginTop: '2rem',
            borderRadius: 16,
            border: '1.5px dashed #e8dcc8',
            padding: '3.5rem 2rem',
            textAlign: 'center',
            fontSize: '0.9375rem',
            color: '#9b7a5c',
            background: '#fff',
          }}
        >
          No photos in this edition yet.
        </div>
      ) : (
        <GalleryEditionClient
          editionTitle={edition.title}
          editionDate={prettyDate}
          description={edition.description}
          coverUrl={edition.coverUrl || edition.images[0]?.url}
          images={edition.images}
        />
      )}
    </section>
  );
}