import Link from 'next/link';
import { getAdminDb } from '@/lib/firebase/admin';
import { normalizeImageUrl } from '@/lib/media';

export const revalidate = 60;

type Edition = {
  id: string;
  title: string;
  slug: string;
  coverUrl?: string;
  photoCount?: number;
  date?: string;
};

async function getEditions(): Promise<Edition[]> {
  try {
    const adminDb = getAdminDb();
    const snap = await adminDb
      .collection('galleryEditions')
      .where('isPublished', '==', true)
      .get();

    const editions = (await Promise.all(
      snap.docs.map(async (doc) => {
        const data = doc.data() as Record<string, unknown>;
        if (data.slug === 'site-assets') return null;
        
        const imagesSnap = await adminDb
          .collection('galleryEditions')
          .doc(doc.id)
          .collection('images')
          .get();
        const dateValue = data.date ? String(data.date) : '';
        return {
          id: doc.id,
          title: String(data.title || ''),
          slug: String(data.slug || ''),
          coverUrl: normalizeImageUrl(
            (data.coverUrl as string) ||
            (imagesSnap.docs[0]?.data()?.url as string) ||
            ''
          ),
          photoCount: imagesSnap.size,
          date: dateValue,
        };
      }),
    )).filter(Boolean) as Edition[];

    return editions.sort((a, b) => {
      const aTime = a.date ? new Date(a.date).getTime() : 0;
      const bTime = b.date ? new Date(b.date).getTime() : 0;
      return bTime - aTime;
    });
  } catch {
    return [];
  }
}

export default async function GalleryPage() {
  const editions = await getEditions();

  return (
    <>
      {/* ── Page-scoped styles ─────────────────────────────────────── */}
      <style>{`
        .gallery-card {
          display: block;
          overflow: hidden;
          border-radius: 16px;
          background: #ffffff;
          box-shadow: 0 4px 16px rgba(102, 55, 27, 0.08);
          transition: box-shadow 0.35s ease, transform 0.35s ease;
          text-decoration: none;
        }
        .gallery-card:hover {
          box-shadow: 0 12px 36px rgba(102, 55, 27, 0.18);
          transform: translateY(-3px);
        }

        /* ── Thumbnail ─────────────────────────────────────────────── */
        .gallery-card__thumb {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: #f5efe6;
        }
        .gallery-card__thumb img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          will-change: transform;
        }
        .gallery-card:hover .gallery-card__thumb img {
          transform: scale(1.06);
        }
        .gallery-card__thumb-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          color: #9b7a5c;
          font-size: 0.8125rem;
          letter-spacing: 0.04em;
        }

        /* ── Footer row ────────────────────────────────────────────── */
        .gallery-card__footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.125rem 1.25rem;
        }
        .gallery-card__title {
          font-size: 0.9375rem;
          font-weight: 650;
          color: #66371b;
          line-height: 1.35;
          margin: 0;
          flex: 1;
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* ── Pill CTA ──────────────────────────────────────────────── */
        .gallery-card__cta {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          flex-shrink: 0;
          padding: 0.5rem 1.125rem;
          border-radius: 999px;
          border: 1.5px solid #8a6240;
          background: transparent;
          color: #8a6240;
          font-size: 0.75rem;
          font-weight: 650;
          letter-spacing: 0.03em;
          white-space: nowrap;
          transition: background 0.22s ease, color 0.22s ease, border-color 0.22s ease;
        }
        .gallery-card:hover .gallery-card__cta {
          background: #8a6240;
          color: #ffffff;
          border-color: #8a6240;
        }
        .gallery-card__cta-arrow {
          display: inline-block;
          transition: transform 0.22s ease;
        }
        .gallery-card:hover .gallery-card__cta-arrow {
          transform: translateX(4px);
        }

        /* ── Empty state ───────────────────────────────────────────── */
        .gallery-empty {
          grid-column: 1 / -1;
          padding: 4rem 2rem;
          text-align: center;
          border-radius: 16px;
          border: 1.5px dashed #e8dcc8;
          color: #9b7a5c;
          font-size: 0.875rem;
        }
      `}</style>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {/* ── Page header ──────────────────────────────────────── */}
        <div className="mb-12">
          <p
            style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              letterSpacing: '0.26em',
              textTransform: 'uppercase',
              color: 'var(--color-tan, #8a6240)',
              marginBottom: '0.625rem',
            }}
          >
            Gallery
          </p>
          <h1
            style={{
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              fontWeight: 800,
              color: 'var(--color-dark, #66371b)',
              lineHeight: 1.15,
              margin: 0,
            }}
          >
            Moments From The Park
          </h1>
          <p
            style={{
              marginTop: '0.75rem',
              fontSize: '0.9375rem',
              color: 'var(--color-muted, #9b7a5c)',
              maxWidth: '36rem',
            }}
          >
            A curated visual record of every class, community gathering, and
            sunrise session.
          </p>
        </div>

        {/* ── Card grid ────────────────────────────────────────── */}
        <div
          style={{
            display: 'grid',
            gap: '1.5rem',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
          }}
        >
          {editions.length === 0 ? (
            <div className="gallery-empty">No gallery editions published yet.</div>
          ) : (
            editions.map((edition) => (
              <Link
                key={edition.id}
                href={`/gallery/${edition.slug}`}
                className="gallery-card"
              >
                {/* Thumbnail */}
                <div className="gallery-card__thumb">
                  {edition.coverUrl ? (
                    <img
                      src={normalizeImageUrl(edition.coverUrl)}
                      alt={edition.title}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="gallery-card__thumb-empty">
                      No cover image
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="gallery-card__footer">
                  <p className="gallery-card__title">{edition.title}</p>
                  <span className="gallery-card__cta">
                    View Gallery
                    <span className="gallery-card__cta-arrow" aria-hidden>→</span>
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>
    </>
  );
}