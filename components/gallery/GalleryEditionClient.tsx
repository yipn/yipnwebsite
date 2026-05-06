'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { normalizeImageUrl } from '@/lib/media';

/* ─────────────────────────────────────────────────────────────────────────────
   Types
───────────────────────────────────────────────────────────────────────────── */
export type GalleryImage = {
  id: string;
  url: string;
  caption?: string;
  order?: number;
};

interface Props {
  editionTitle: string;
  editionDate?: string;
  description?: string;
  coverUrl?: string;
  shareUrl?: string;
  images: GalleryImage[];
}

/* ─────────────────────────────────────────────────────────────────────────────
   Tiny blur placeholder (10×10 warm-tan base64 JPEG)
───────────────────────────────────────────────────────────────────────────── */
const BLUR_PLACEHOLDER =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAKAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABgUEA//EACQQAAIBBAEEAwAAAAAAAAAAAAECAwAEBREhMRJBUWH/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8Aqsak1rWlNK27VNKpWta1raP1bSzuHlmlimYkk9kLHJ8nt+UfNe2tLW3tre3toIre3hQRxxRqFRFAwFUDgADgCig//9k=';

/* ─────────────────────────────────────────────────────────────────────────────
   Download helpers
───────────────────────────────────────────────────────────────────────────── */
async function downloadSingleImage(url: string, filename: string) {
  const normalized = normalizeImageUrl(url);
  try {
    const res = await fetch(normalized, { mode: 'cors' });
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename.endsWith('.jpg') ? filename : `${filename}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  } catch {
    window.open(normalized, '_blank');
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
   Main Component
───────────────────────────────────────────────────────────────────────────── */
export default function GalleryEditionClient({
  editionTitle,
  editionDate,
  description,
  coverUrl,
  shareUrl,
  images,
}: Props) {
  /* ── State ──────────────────────────────────────────────────── */
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [heroLoaded, setHeroLoaded] = useState(false);

  const gridRef = useRef<HTMLDivElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);

  const heroCover = coverUrl || images[0]?.url || '';

  /* ── Scroll to gallery ──────────────────────────────────────── */
  const scrollToGrid = () => {
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ── Lightbox keyboard nav ──────────────────────────────────── */
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight')
        setLightboxIndex((i) => (i !== null ? Math.min(i + 1, images.length - 1) : null));
      if (e.key === 'ArrowLeft')
        setLightboxIndex((i) => (i !== null ? Math.max(i - 1, 0) : null));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, images.length]);

  /* Lock body scroll when lightbox open */
  useEffect(() => {
    document.body.style.overflow = lightboxIndex !== null ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [lightboxIndex]);

  /* ── Download All as ZIP ────────────────────────────────────── */
  const downloadAll = useCallback(async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadProgress(0);

    try {
      // Dynamic import jszip
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const folder = zip.folder(editionTitle.replace(/[^a-z0-9]/gi, '_')) ?? zip;

      for (let i = 0; i < images.length; i++) {
        try {
          const img = images[i];
          if (!img) continue;
          const res = await fetch(normalizeImageUrl(img.url), { mode: 'cors' });
          const blob = await res.blob();
          folder.file(`photo_${String(i + 1).padStart(3, '0')}.jpg`, blob);
        } catch {
          /* skip inaccessible images */
        }
        setDownloadProgress(Math.round(((i + 1) / images.length) * 100));
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `${editionTitle.replace(/[^a-z0-9]/gi, '_')}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('ZIP download failed', err);
    } finally {
      setDownloading(false);
      setDownloadProgress(0);
    }
  }, [downloading, editionTitle, images]);

  /* ── Share ─────────────────────────────────────────────────── */
  const share = async () => {
    const url = shareUrl ?? window.location.href;
    const text = `Check out the ${editionTitle} gallery from Yoga in the Park Nairobi!`;
    if (navigator.share) {
      await navigator.share({ title: editionTitle, text, url }).catch(() => { });
    } else {
      await navigator.clipboard.writeText(url).catch(() => { });
      alert('Link copied to clipboard!');
    }
  };

  /* ─────────────────────────────────────────────────────────────
     RENDER
  ───────────────────────────────────────────────────────────── */
  return (
    <>
      {/* ═══════════════════════════════════════════════════════════
          Scoped styles (no Tailwind conflicts)
      ════════════════════════════════════════════════════════════ */}
      <style>{`
        /* ── Hero ─────────────────────────────────────────────── */
        .yipn-hero {
          position: relative;
          width: 100%;
          height: 37.5vh;
          min-height: 260px;
          overflow: hidden;
          border-radius: 20px;
          margin-top: 1.5rem;
        }
        .yipn-hero__bg {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
          transition: opacity 0.6s ease;
        }
        .yipn-hero__bg.loaded { opacity: 1; }
        .yipn-hero__gradient {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to top,
            rgba(66, 30, 10, 0.82) 0%,
            rgba(66, 30, 10, 0.4) 45%,
            transparent 100%
          );
        }
        .yipn-hero__content {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 1.75rem 2rem;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 1rem;
        }
        .yipn-hero__text { flex: 1; min-width: 0; }
        .yipn-hero__title {
          font-size: clamp(1.4rem, 4vw, 2.25rem);
          font-weight: 800;
          color: #ffffff;
          margin: 0 0 0.25rem;
          line-height: 1.15;
          text-shadow: 0 2px 12px rgba(0,0,0,0.35);
        }
        .yipn-hero__date {
          font-size: 0.8125rem;
          font-weight: 600;
          color: rgba(255,255,255,0.75);
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .yipn-hero__actions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.625rem;
          flex-shrink: 0;
        }

        /* ── Hero Buttons ────────────────────────────────────── */
        .yipn-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4375rem;
          border-radius: 999px;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          cursor: pointer;
          border: none;
          transition: background 0.22s, transform 0.18s, opacity 0.18s;
          white-space: nowrap;
        }
        .yipn-btn:active { transform: scale(0.97); }
        .yipn-btn--white {
          background: rgba(255,255,255,0.92);
          color: #66371b;
          padding: 0.5rem 1.125rem;
          backdrop-filter: blur(8px);
        }
        .yipn-btn--white:hover { background: #fff; }
        .yipn-btn--outline {
          background: rgba(255,255,255,0.12);
          color: #fff;
          border: 1.5px solid rgba(255,255,255,0.5);
          padding: 0.4375rem 1rem;
          backdrop-filter: blur(8px);
        }
        .yipn-btn--outline:hover { background: rgba(255,255,255,0.22); }
        .yipn-btn--disabled { opacity: 0.6; cursor: not-allowed; }

        /* Chevron bounce */
        @keyframes chevron-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(4px); }
        }
        .yipn-chevron-icon { animation: chevron-bounce 1.6s ease-in-out infinite; }

        /* ── Progress bar ────────────────────────────────────── */
        .yipn-progress-wrap {
          width: 100%;
          height: 3px;
          background: rgba(255,255,255,0.2);
          border-radius: 2px;
          overflow: hidden;
          margin-top: 0.25rem;
        }
        .yipn-progress-bar {
          height: 100%;
          background: #fff;
          border-radius: 2px;
          transition: width 0.2s ease;
        }

        /* ── Description ─────────────────────────────────────── */
        .yipn-description {
          max-width: 680px;
          margin: 2.25rem auto 0;
          padding: 0 1rem;
          text-align: center;
        }
        .yipn-description p {
          font-size: 1.0625rem;
          line-height: 1.75;
          color: #7a5c3e;
          margin: 0 0 1rem;
        }
        .yipn-share-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          margin-top: 1.25rem;
        }
        .yipn-share-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          padding: 0.5rem 1.25rem;
          border-radius: 999px;
          border: 1.5px solid #e8dcc8;
          background: #fff;
          color: #66371b;
          font-size: 0.8125rem;
          font-weight: 650;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }
        .yipn-share-btn:hover { border-color: #8a6240; background: #fdf8f3; }

        /* ── Section divider ─────────────────────────────────── */
        .yipn-divider {
          width: 48px;
          height: 2px;
          background: linear-gradient(90deg, #8a6240, #d4a877);
          border-radius: 1px;
          margin: 2.5rem auto;
        }

        /* ── Masonry grid ────────────────────────────────────── */
        .yipn-masonry {
          columns: 3;
          column-gap: 1.25rem;
          margin-top: 0.5rem;
        }
        @media (max-width: 768px) { .yipn-masonry { columns: 2; column-gap: 0.75rem; } }
        @media (max-width: 480px) { .yipn-masonry { columns: 1; } }

        .yipn-masonry-item {
          break-inside: avoid;
          margin-bottom: 1.25rem;
          position: relative;
          border-radius: 12px;
          overflow: hidden;
          cursor: pointer;
          background: #f5efe6;
        }
        @media (max-width: 480px) { .yipn-masonry-item { margin-bottom: 0.75rem; } }

        .yipn-masonry-item img {
          display: block;
          width: 100%;
          height: auto;
          object-fit: cover;
          transition: transform 0.55s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
        .yipn-masonry-item:hover img { transform: scale(1.04); }

        /* Hover overlay */
        .yipn-masonry-overlay {
          position: absolute;
          inset: 0;
          background: rgba(66, 30, 10, 0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1.25rem;
          opacity: 0;
          transition: opacity 0.28s ease;
          border-radius: 12px;
        }
        .yipn-masonry-item:hover .yipn-masonry-overlay { opacity: 1; }

        .yipn-overlay-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          transition: transform 0.18s, background 0.18s;
          background: rgba(255,255,255,0.18);
          backdrop-filter: blur(6px);
          color: #fff;
        }
        .yipn-overlay-btn:hover { transform: scale(1.12); background: rgba(255,255,255,0.28); }

        /* ── Lightbox ────────────────────────────────────────── */
        .yipn-lightbox-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(10, 6, 4, 0.93);
          display: flex;
          align-items: center;
          justify-content: center;
          animation: lb-fade-in 0.22s ease;
        }
        @keyframes lb-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .yipn-lightbox-inner {
          position: relative;
          max-width: min(90vw, 1100px);
          max-height: 90vh;
          animation: lb-scale-in 0.26s cubic-bezier(0.34, 1.4, 0.64, 1);
        }
        @keyframes lb-scale-in {
          from { opacity: 0; transform: scale(0.88); }
          to { opacity: 1; transform: scale(1); }
        }

        .yipn-lightbox-img {
          display: block;
          max-width: 100%;
          max-height: 88vh;
          border-radius: 10px;
          object-fit: contain;
          user-select: none;
        }

        .yipn-lightbox-caption {
          position: absolute;
          bottom: -2.25rem;
          left: 0;
          right: 0;
          text-align: center;
          color: rgba(255,255,255,0.65);
          font-size: 0.8125rem;
        }

        /* Nav arrows */
        .yipn-lb-nav {
          position: fixed;
          top: 50%;
          transform: translateY(-50%);
          z-index: 1001;
          background: rgba(255,255,255,0.1);
          border: none;
          border-radius: 50%;
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #fff;
          backdrop-filter: blur(8px);
          transition: background 0.2s, transform 0.18s;
        }
        .yipn-lb-nav:hover { background: rgba(255,255,255,0.22); }
        .yipn-lb-nav--prev { left: 1.25rem; }
        .yipn-lb-nav--next { right: 1.25rem; }
        .yipn-lb-nav:disabled { opacity: 0.25; cursor: default; }

        /* Close button */
        .yipn-lb-close {
          position: fixed;
          top: 1.25rem;
          right: 1.25rem;
          z-index: 1001;
          background: rgba(255,255,255,0.1);
          border: none;
          border-radius: 50%;
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #fff;
          backdrop-filter: blur(8px);
          font-size: 1.25rem;
          transition: background 0.2s, transform 0.18s;
        }
        .yipn-lb-close:hover { background: rgba(255,255,255,0.22); transform: rotate(90deg); }

        /* Counter */
        .yipn-lb-counter {
          position: fixed;
          top: 1.25rem;
          left: 50%;
          transform: translateX(-50%);
          z-index: 1001;
          color: rgba(255,255,255,0.7);
          font-size: 0.8125rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          background: rgba(0,0,0,0.3);
          padding: 0.3rem 0.875rem;
          border-radius: 999px;
          backdrop-filter: blur(6px);
        }

        /* ── Spinner ─────────────────────────────────────────── */
        @keyframes spin { to { transform: rotate(360deg); } }
        .yipn-spinner {
          display: inline-block;
          width: 14px;
          height: 14px;
          border: 2px solid rgba(102,55,27,0.2);
          border-top-color: #66371b;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          flex-shrink: 0;
        }
        .yipn-spinner--white {
          border-color: rgba(255,255,255,0.2);
          border-top-color: #fff;
        }

        /* ── Grid section heading ────────────────────────────── */
        .yipn-grid-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .yipn-grid-count {
          font-size: 0.8125rem;
          color: #9b7a5c;
          font-weight: 500;
        }

        /* Fade-in animation for masonry items */
        @keyframes item-fade-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .yipn-masonry-item {
          animation: item-fade-in 0.45s ease both;
        }
      `}</style>

      {/* ═══════════════════════════════════════════════════════════
          Hero — 37.5 vh
      ════════════════════════════════════════════════════════════ */}
      <div className="yipn-hero">
        {/* Background image */}
        {heroCover && (
          <div
            className={`yipn-hero__bg${heroLoaded ? ' loaded' : ''}`}
            style={{ backgroundImage: `url(${normalizeImageUrl(heroCover)})`, opacity: heroLoaded ? 1 : 0 }}
          >
            {/* Preload trigger */}
            <img
              src={normalizeImageUrl(heroCover)}
              alt=""
              aria-hidden
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
              onLoad={() => setHeroLoaded(true)}
            />
          </div>
        )}

        {/* Warm gradient overlay */}
        <div className="yipn-hero__gradient" />

        {/* Content */}
        <div className="yipn-hero__content">
          {/* Left: Title + Date */}
          <div className="yipn-hero__text">
            <h1 className="yipn-hero__title">{editionTitle}</h1>
            {editionDate && <p className="yipn-hero__date">{editionDate}</p>}
          </div>

          {/* Right: CTAs */}
          <div className="yipn-hero__actions">
            {/* Scroll to gallery */}
            <button
              type="button"
              className="yipn-btn yipn-btn--white"
              onClick={scrollToGrid}
              aria-label="Scroll to photo gallery"
            >
              <svg
                className="yipn-chevron-icon"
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
                <polyline points="6 9 12 15 18 9" />
              </svg>
              Scroll to Gallery
            </button>

            {/* Download All */}
            <button
              type="button"
              className={`yipn-btn yipn-btn--outline${downloading ? ' yipn-btn--disabled' : ''}`}
              onClick={downloadAll}
              disabled={downloading}
              aria-label="Download all photos as ZIP"
            >
              {downloading ? (
                <>
                  <span className="yipn-spinner yipn-spinner--white" aria-hidden />
                  {downloadProgress > 0 ? `${downloadProgress}%` : 'Preparing…'}
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download All (ZIP)
                </>
              )}
            </button>

            {/* Progress bar (only while downloading) */}
            {downloading && downloadProgress > 0 && (
              <div className="yipn-progress-wrap" role="progressbar" aria-valuenow={downloadProgress} aria-valuemin={0} aria-valuemax={100}>
                <div className="yipn-progress-bar" style={{ width: `${downloadProgress}%` }} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          Description + Share
      ════════════════════════════════════════════════════════════ */}
      {(description || true) && (
        <div className="yipn-description">
          {description && <p>{description}</p>}
          <div className="yipn-share-row">
            <button type="button" className="yipn-share-btn" onClick={share}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
              Share Gallery
            </button>
          </div>
        </div>
      )}

      <div className="yipn-divider" aria-hidden />

      {/* ═══════════════════════════════════════════════════════════
          Masonry Photo Grid
      ════════════════════════════════════════════════════════════ */}
      <div ref={gridRef} style={{ scrollMarginTop: '6rem' }}>
        <div className="yipn-grid-header">
          <p
            style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: '#8a6240',
              margin: 0,
            }}
          >
            Photos
          </p>
          <span className="yipn-grid-count">{images.length} image{images.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="yipn-masonry">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="yipn-masonry-item"
              style={{ animationDelay: `${Math.min(idx * 0.04, 0.6)}s` }}
              role="button"
              tabIndex={0}
              aria-label={img.caption || `Photo ${idx + 1}`}
              onKeyDown={(e) => e.key === 'Enter' && setLightboxIndex(idx)}
            >
              {/* Image */}
              <img
                src={normalizeImageUrl(img.url)}
                alt={img.caption || `Photo ${idx + 1} from ${editionTitle}`}
                loading="lazy"
                decoding="async"
                onClick={() => setLightboxIndex(idx)}
              />

              {/* Hover overlay */}
              <div className="yipn-masonry-overlay" aria-hidden>
                {/* View (Eye) */}
                <button
                  type="button"
                  className="yipn-overlay-btn"
                  title="View full size"
                  onClick={(e) => { e.stopPropagation(); setLightboxIndex(idx); }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>

                {/* Download single */}
                <button
                  type="button"
                  className="yipn-overlay-btn"
                  title="Download this photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadSingleImage(img.url, `${editionTitle.replace(/\s+/g, '_')}_${idx + 1}`);
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          Lightbox
      ════════════════════════════════════════════════════════════ */}
      {lightboxIndex !== null && (
        <div
          className="yipn-lightbox-backdrop"
          ref={lightboxRef}
          onClick={(e) => { if (e.target === lightboxRef.current) setLightboxIndex(null); }}
          role="dialog"
          aria-modal
          aria-label="Photo lightbox"
        >
          {/* Counter */}
          <div className="yipn-lb-counter" aria-live="polite">
            {lightboxIndex + 1} / {images.length}
          </div>

          {/* Close */}
          <button
            type="button"
            className="yipn-lb-close"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {/* Prev */}
          <button
            type="button"
            className="yipn-lb-nav yipn-lb-nav--prev"
            onClick={() => setLightboxIndex((i) => Math.max((i ?? 0) - 1, 0))}
            disabled={lightboxIndex === 0}
            aria-label="Previous photo"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          {/* Image */}
          <div className="yipn-lightbox-inner">
            {(() => {
              const currentImg = images[lightboxIndex];
              if (!currentImg) return null;
              return (
                <>
                  <img
                    key={lightboxIndex}
                    src={normalizeImageUrl(currentImg.url)}
                    alt={currentImg.caption || `Photo ${lightboxIndex + 1}`}
                    className="yipn-lightbox-img"
                    draggable={false}
                  />
                  {currentImg.caption && (
                    <p className="yipn-lightbox-caption">{currentImg.caption}</p>
                  )}
                </>
              );
            })()}
          </div>

          {/* Next */}
          <button
            type="button"
            className="yipn-lb-nav yipn-lb-nav--next"
            onClick={() => setLightboxIndex((i) => Math.min((i ?? 0) + 1, images.length - 1))}
            disabled={lightboxIndex === images.length - 1}
            aria-label="Next photo"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}