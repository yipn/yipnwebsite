'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  memo,
} from 'react';
import { normalizeImageUrl } from '@/lib/media';

/* ─── Types ──────────────────────────────────────────────────── */
type GalleryImage = {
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
  images: GalleryImage[];
  isPublished?: boolean;
};

type Toast = { id: number; text: string; type: 'ok' | 'err' | 'info' };

type SelectionState = {
  editionId: string;
  imageIds: Set<string>;
};

type EditPanel = {
  open: boolean;
  editionId: string | null;
  image: GalleryImage | null;
  altText: string;
  replacing: boolean;
};

type MoveModal = {
  open: boolean;
  targetEditionId: string;
};

/* ─── Helpers ────────────────────────────────────────────────── */
const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

async function compressImage(file: File, maxWidth = 1600, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxWidth / img.width);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Compression failed'))),
        'image/webp',
        quality,
      );
    };
    img.onerror = reject;
    img.src = objectUrl;
  });
}

/* ─── SVG Icons ──────────────────────────────────────────────── */
const Icon = {
  CloudPlus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 20, height: 20 }}>
      <path d="M12 16v-6m0 0-2.5 2.5M12 10l2.5 2.5" />
      <path d="M6.5 19a4.5 4.5 0 0 1-1-8.9A6 6 0 0 1 18 11.5a4 4 0 0 1-.5 7.5H6.5Z" />
    </svg>
  ),
  SquareCheck: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 18, height: 18 }}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  ),
  Grip: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
      <circle cx="9" cy="7" r="1" fill="currentColor" />
      <circle cx="9" cy="12" r="1" fill="currentColor" />
      <circle cx="9" cy="17" r="1" fill="currentColor" />
      <circle cx="15" cy="7" r="1" fill="currentColor" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
      <circle cx="15" cy="17" r="1" fill="currentColor" />
    </svg>
  ),
  Refresh: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10" />
    </svg>
  ),
  Plus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  X: ({ size = 16 }: { size?: number }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ width: size, height: size }}>
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Edit: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" />
    </svg>
  ),
  Move: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}>
      <polyline points="5 9 2 12 5 15" />
      <polyline points="9 5 12 2 15 5" />
      <polyline points="15 19 12 22 9 19" />
      <polyline points="19 9 22 12 19 15" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="12" y1="2" x2="12" y2="22" />
    </svg>
  ),
  Spinner: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" style={{ width: 16, height: 16, animation: 'mm-spin 0.75s linear infinite' }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Eye: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  EyeOff: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ),
  Save: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  ),
};

/* ─── Virtualized Image Row ──────────────────────────────────── */
// Simple viewport-based windowing without a library dependency.
// Each image is an IntersectionObserver-monitored tile.
const VirtualImage = memo(function VirtualImage({
  img,
  isSelected,
  inSelectMode,
  isCover,
  onSelect,
  onOpen,
}: {
  img: GalleryImage;
  isSelected: boolean;
  inSelectMode: boolean;
  isCover: boolean;
  onSelect: (id: string) => void;
  onOpen: (img: GalleryImage) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { rootMargin: '200px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      onClick={() => inSelectMode ? onSelect(img.id) : onOpen(img)}
      style={{
        position: 'relative',
        borderRadius: 8,
        overflow: 'hidden',
        aspectRatio: '1',
        background: 'var(--admin-border)',
        cursor: 'pointer',
        border: isSelected ? '2px solid var(--admin-accent)' : isCover ? '2px solid var(--admin-accent)' : '2px solid transparent',
        transition: 'border-color 0.15s, transform 0.15s',
        transform: isSelected ? 'scale(0.96)' : 'scale(1)',
      }}
    >
      {visible ? (
        <img
          src={normalizeImageUrl(img.url)}
          alt={img.caption ?? ''}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <div style={{ width: '100%', height: '100%', background: 'var(--admin-surface)' }} />
      )}
      {isSelected && (
        <div style={{
          position: 'absolute', top: 6, right: 6, width: 20, height: 20,
          borderRadius: '50%', background: 'var(--admin-accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff',
        }}>
          <Icon.Check />
        </div>
      )}
      {isCover && !isSelected && (
        <div style={{
          position: 'absolute', top: 6, right: 6, padding: '2px 6px',
          borderRadius: 4, background: 'var(--admin-accent)',
          color: '#fff', fontSize: 9, fontWeight: 700, textTransform: 'uppercase',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
        }}>
          Cover
        </div>
      )}
    </div>
  );
});

/* ─── Toast Component ────────────────────────────────────────── */
function ToastStack({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none',
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => dismiss(t.id)}
          style={{
            pointerEvents: 'all',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            animation: 'mm-toast-in 0.25s ease',
            background: t.type === 'ok' ? '#ecfdf5' : t.type === 'err' ? '#fff1f0' : 'var(--admin-surface)',
            color: t.type === 'ok' ? '#047857' : t.type === 'err' ? '#c0392b' : 'var(--admin-text)',
            border: `1px solid ${t.type === 'ok' ? '#a7f3d0' : t.type === 'err' ? '#fcc' : 'var(--admin-border)'}`,
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            maxWidth: 320,
          }}
        >
          {t.type === 'ok' ? '✓' : t.type === 'err' ? '✕' : 'ℹ'} {t.text}
        </div>
      ))}
    </div>
  );
}

/* ─── Edition Form Modal ─────────────────────────────────────── */
function EditionFormModal({
  open,
  editingEdition,
  onClose,
  onSaved,
  toast,
}: {
  open: boolean;
  editingEdition: Edition | null;
  onClose: () => void;
  onSaved: () => void;
  toast: (text: string, type?: 'ok' | 'err' | 'info') => void;
}) {
  const [form, setForm] = useState({ title: '', slug: '', description: '', date: '', isPublished: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingEdition) {
      setForm({
        title: editingEdition.title,
        slug: editingEdition.slug,
        description: editingEdition.description ?? '',
        date: editingEdition.date ?? '',
        isPublished: editingEdition.isPublished ?? true,
      });
    } else {
      setForm({ title: '', slug: '', description: '', date: '', isPublished: true });
    }
  }, [editingEdition, open]);

  async function handleSave() {
    if (!form.title.trim()) { toast('Title is required.', 'err'); return; }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: (form.slug.trim() || toSlug(form.title)).trim(),
        description: form.description.trim(),
        date: form.date || null,
        isPublished: form.isPublished,
      };
      const res = await fetch('/api/admin/gallery', {
        method: editingEdition ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingEdition ? { id: editingEdition.id, ...payload } : payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Save failed.');
      toast(editingEdition ? 'Edition updated.' : 'Edition created!');
      onSaved();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed.', 'err');
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
      backdropFilter: 'blur(4px)',
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'var(--admin-panel)',
        border: '1px solid var(--admin-border)',
        borderRadius: 16,
        padding: 28,
        width: '100%',
        maxWidth: 520,
        boxShadow: '0 24px 60px rgba(0,0,0,0.15)',
        animation: 'mm-slide-up 0.2s ease',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--admin-text)' }}>
            {editingEdition ? 'Edit Event' : 'New Event'}
          </h2>
          <button onClick={onClose} className="mm-icon-btn" title="Close"><Icon.X /></button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <div>
            <label className="field-label">Title *</label>
            <input
              className="field-input"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value, slug: p.slug || toSlug(e.target.value) }))}
              placeholder="Sunrise Sessions Vol. 3"
              autoFocus
            />
          </div>
          <div>
            <label className="field-label">Slug *</label>
            <input
              className="field-input"
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: toSlug(e.target.value) }))}
              placeholder="sunrise-sessions-vol-3"
            />
            <p style={{ fontSize: 11, color: 'var(--admin-muted)', marginTop: 4 }}>/gallery/{form.slug || 'your-slug'}</p>
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Description</label>
          <textarea
            className="field-textarea"
            rows={2}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Short description…"
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 22 }}>
          <div>
            <label className="field-label">Date</label>
            <input type="date" className="field-input" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 2 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <div
                onClick={() => setForm((p) => ({ ...p, isPublished: !p.isPublished }))}
                style={{
                  width: 36, height: 20, borderRadius: 10,
                  background: form.isPublished ? 'var(--admin-accent)' : 'var(--admin-border)',
                  position: 'relative', cursor: 'pointer', transition: 'background 0.2s',
                  flexShrink: 0,
                }}
              >
                <div style={{
                  position: 'absolute', top: 2, left: form.isPublished ? 18 : 2,
                  width: 16, height: 16, borderRadius: '50%', background: '#fff',
                  transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }} />
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--admin-text-light)' }}>
                {form.isPublished ? 'Published' : 'Draft'}
              </span>
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn-secondary" onClick={onClose} style={{ padding: '8px 16px', fontSize: 13 }}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={saving}
            style={{ padding: '8px 16px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
          >
            {saving ? <Icon.Spinner /> : <Icon.Save />}
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Upload Overlay ─────────────────────────────────────────── */
function UploadOverlay({
  open,
  editions,
  defaultEditionId,
  onClose,
  onUploaded,
  toast,
}: {
  open: boolean;
  editions: Edition[];
  defaultEditionId: string | null;
  onClose: () => void;
  onUploaded: () => void;
  toast: (text: string, type?: 'ok' | 'err' | 'info') => void;
}) {
  const [targetId, setTargetId] = useState<string>(defaultEditionId ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [captions, setCaptions] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (defaultEditionId) setTargetId(defaultEditionId);
  }, [defaultEditionId, open]);

  useEffect(() => {
    if (!open) { setFiles([]); setCaptions([]); setProgress(0); }
  }, [open]);

  function acceptFiles(list: FileList | null) {
    if (!list) return;
    const arr = Array.from(list).filter((f) => f.type.startsWith('image/'));
    if (!arr.length) { toast('Only image files allowed.', 'err'); return; }
    setFiles(arr);
    setCaptions(arr.map(() => ''));
    setDragActive(false);
  }

  async function handleUpload() {
    if (!targetId) { toast('Select an event first.', 'err'); return; }
    if (!files.length) { toast('Choose at least one image.', 'err'); return; }
    setUploading(true);
    setProgress(0);
    
    let uploadedCount = 0;
    const errors: string[] = [];
    const CONCURRENCY_LIMIT = 5; // Upload 5 images at a time
    const totalFiles = files.length;

    // Helper to process a single file
    const processFile = async (i: number) => {
      const file = files[i];
      try {
        const compressed = await compressImage(file);
        const fd = new FormData();
        fd.append('file', compressed, file.name.replace(/\.[^.]+$/, '.webp'));
        fd.append('folder', `gallery/${targetId}`);
        
        const uploadRes = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error ?? 'Upload failed.');
        
        const saveRes = await fetch(`/api/admin/gallery/${targetId}/images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: uploadData.url, caption: captions[i] ?? '' }),
        });
        if (!saveRes.ok) throw new Error('Save failed.');
        
        uploadedCount++;
        setProgress(Math.round((uploadedCount / totalFiles) * 100));
      } catch (err) {
        errors.push(`${file.name} (${err instanceof Error ? err.message : 'error'})`);
      }
    };

    // Process files in batches
    for (let i = 0; i < totalFiles; i += CONCURRENCY_LIMIT) {
      const batch = [];
      for (let j = 0; j < CONCURRENCY_LIMIT && i + j < totalFiles; j++) {
        batch.push(processFile(i + j));
      }
      await Promise.all(batch);
    }

    setUploading(false);
    if (errors.length) {
      toast(`${uploadedCount} uploaded, ${errors.length} failed.`, 'err');
    } else {
      toast(`${uploadedCount} image${uploadedCount !== 1 ? 's' : ''} uploaded!`);
    }
    onUploaded();
    if (!errors.length) onClose();
  }

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
        backdropFilter: 'blur(4px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget && !uploading) onClose(); }}
    >
      <div style={{
        background: 'var(--admin-panel)',
        border: '1px solid var(--admin-border)',
        borderRadius: 16,
        padding: 28,
        width: '100%',
        maxWidth: 560,
        boxShadow: '0 24px 60px rgba(0,0,0,0.15)',
        animation: 'mm-slide-up 0.2s ease',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--admin-text)' }}>Upload Images</h2>
          <button onClick={onClose} className="mm-icon-btn" disabled={uploading}><Icon.X /></button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="field-label">Target Event *</label>
          <select
            className="field-select"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            disabled={uploading}
          >
            <option value="">Choose an event…</option>
            {editions.map((ed) => <option key={ed.id} value={ed.id}>{ed.title}</option>)}
          </select>
        </div>

        {/* Drop zone */}
        <div
          onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
          onDrop={(e) => { e.preventDefault(); acceptFiles(e.dataTransfer.files); }}
          onClick={() => !uploading && fileRef.current?.click()}
          style={{
            border: `2px dashed ${dragActive ? 'var(--admin-accent)' : 'var(--admin-border)'}`,
            background: dragActive ? 'rgba(185,120,66,0.07)' : '#f9f5ef',
            borderRadius: 12,
            padding: '28px 20px',
            textAlign: 'center',
            cursor: uploading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
            marginBottom: 14,
          }}
        >
          <div style={{ marginBottom: 8, color: 'var(--admin-muted)', display: 'flex', justifyContent: 'center' }}>
            <Icon.CloudPlus />
          </div>
          <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--admin-text)' }}>Drag & drop images</p>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--admin-muted)' }}>or click to browse</p>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={(e) => acceptFiles(e.target.files)} style={{ display: 'none' }} />

        {/* Preview grid */}
        {files.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8, marginBottom: 14, maxHeight: 240, overflowY: 'auto' }}>
            {files.map((file, i) => (
              <div key={i} style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--admin-border)' }}>
                <img src={URL.createObjectURL(file)} alt="" style={{ width: '100%', height: 75, objectFit: 'cover', display: 'block' }} />
                <div style={{ padding: '4px 6px' }}>
                  <input
                    className="field-input"
                    placeholder="Alt text"
                    value={captions[i] ?? ''}
                    onChange={(e) => { const c = [...captions]; c[i] = e.target.value; setCaptions(c); }}
                    style={{ fontSize: 10, padding: '3px 6px' }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Progress */}
        {uploading && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ height: 5, background: 'var(--admin-border)', borderRadius: 5, overflow: 'hidden' }}>
              <div style={{ height: '100%', background: 'var(--admin-accent)', width: `${progress}%`, transition: 'width 0.3s', borderRadius: 5 }} />
            </div>
            <p style={{ fontSize: 12, color: 'var(--admin-muted)', marginTop: 5 }}>Compressing & uploading… {progress}%</p>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn-secondary" onClick={onClose} disabled={uploading} style={{ padding: '8px 16px', fontSize: 13 }}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleUpload}
            disabled={uploading || !files.length || !targetId}
            style={{ padding: '8px 16px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, opacity: (!files.length || !targetId) ? 0.5 : 1 }}
          >
            {uploading ? <Icon.Spinner /> : <Icon.CloudPlus />}
            {uploading ? `${progress}%` : `Upload${files.length ? ` ${files.length}` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Edit Panel (right-side slide) ─────────────────────────── */
function EditPanel({
  panel,
  onClose,
  onUpdated,
  toast,
}: {
  panel: EditPanel;
  onClose: () => void;
  onUpdated: () => void;
  toast: (text: string, type?: 'ok' | 'err' | 'info') => void;
}) {
  const [altText, setAltText] = useState('');
  const [saving, setSaving] = useState(false);
  const [settingCover, setSettingCover] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (panel.image) setAltText(panel.image.caption ?? '');
  }, [panel.image]);

  async function handleSaveAlt() {
    if (!panel.editionId || !panel.image) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/gallery/${panel.editionId}/images`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId: panel.image.id, caption: altText }),
      });
      if (!res.ok) throw new Error('Update failed.');
      toast('Alt text saved.');
      onUpdated();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleSetCover() {
    if (!panel.editionId || !panel.image) return;
    setSettingCover(true);
    try {
      const res = await fetch(`/api/admin/gallery`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: panel.editionId, coverUrl: panel.image.url }),
      });
      if (!res.ok) throw new Error('Failed to set cover.');
      toast('Cover image updated.');
      onUpdated();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed.', 'err');
    } finally {
      setSettingCover(false);
    }
  }

  async function handleReplace(files: FileList | null) {
    if (!files || !files[0] || !panel.editionId || !panel.image) return;
    setReplacing(true);
    try {
      const compressed = await compressImage(files[0]);
      const fd = new FormData();
      fd.append('file', compressed, files[0].name.replace(/\.[^.]+$/, '.webp'));
      fd.append('folder', `gallery/${panel.editionId}`);
      const uploadRes = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error ?? 'Upload failed.');
      const patchRes = await fetch(`/api/admin/gallery/${panel.editionId}/images`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId: panel.image.id, url: uploadData.url }),
      });
      if (!patchRes.ok) throw new Error('Replace failed.');
      toast('Image replaced.');
      onUpdated();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Replace failed.', 'err');
    } finally {
      setReplacing(false);
    }
  }

  return (
    <>
      {/* Backdrop */}
      {panel.open && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 800,
            background: 'rgba(0,0,0,0.3)',
            backdropFilter: 'blur(2px)',
          }}
        />
      )}
      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 900,
        width: 320,
        background: 'var(--admin-panel)',
        borderLeft: '1px solid var(--admin-border)',
        boxShadow: '-8px 0 32px rgba(0,0,0,0.12)',
        transform: panel.open ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="mm-icon-btn" onClick={onClose}><Icon.X /></button>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--admin-text)' }}>Edit Image</span>
        </div>
        {panel.image && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Preview */}
            <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--admin-border)', aspectRatio: '16/10' }}>
              <img src={normalizeImageUrl(panel.image.url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>

            {/* Set as Cover */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>Event Thumbnail</p>
              <button
                className="btn-primary"
                onClick={handleSetCover}
                disabled={settingCover}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, background: 'var(--admin-text)', color: '#fff' }}
              >
                {settingCover ? <Icon.Spinner /> : <Icon.Eye />}
                {settingCover ? 'Setting...' : 'Set as Event Cover'}
              </button>
            </div>

            {/* Replace */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 8 }}>Replace Image</p>
              <button
                className="btn-secondary"
                onClick={() => fileRef.current?.click()}
                disabled={replacing}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13 }}
              >
                {replacing ? <Icon.Spinner /> : <Icon.Refresh />}
                {replacing ? 'Replacing…' : 'Choose New File'}
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleReplace(e.target.files)} style={{ display: 'none' }} />
            </div>

            {/* Alt text */}
            <div>
              <label className="field-label">Alt Text</label>
              <input
                className="field-input"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Describe this image…"
              />
              <button
                className="btn-primary"
                onClick={handleSaveAlt}
                disabled={saving}
                style={{ width: '100%', marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13 }}
              >
                {saving ? <Icon.Spinner /> : <Icon.Save />}
                {saving ? 'Saving…' : 'Save Alt Text'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ─── Edition Bento Card ─────────────────────────────────────── */
function EditionCard({
  ed,
  index,
  totalEditions,
  selection,
  onToggleSelect,
  onExitSelect,
  onEnterSelect,
  onOpenImage,
  onUploadTo,
  onEdit,
  onDelete,
  onBulkDelete,
  onBulkMove,
  onDragStart,
  onDragOver,
  onDrop,
  draggingId,
}: {
  ed: Edition;
  index: number;
  totalEditions: number;
  selection: SelectionState | null;
  onToggleSelect: (imgId: string) => void;
  onExitSelect: () => void;
  onEnterSelect: (editionId: string, firstId: string) => void;
  onOpenImage: (img: GalleryImage, editionId: string) => void;
  onUploadTo: (id: string) => void;
  onEdit: (ed: Edition) => void;
  onDelete: (id: string) => void;
  onBulkDelete: () => void;
  onBulkMove: () => void;
  onDragStart: (id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDrop: (targetId: string) => void;
  draggingId: string | null;
}) {
  const isSelectMode = selection?.editionId === ed.id;
  const selectedCount = isSelectMode ? selection!.imageIds.size : 0;
  const isDragging = draggingId === ed.id;

  return (
    <div
      draggable
      onDragStart={() => onDragStart(ed.id)}
      onDragOver={(e) => onDragOver(e, ed.id)}
      onDrop={() => onDrop(ed.id)}
      className="transition-all duration-300"
      style={{
        background: 'var(--admin-panel)',
        border: '1px solid var(--admin-border)',
        borderRadius: 20,
        overflow: 'hidden',
        opacity: isDragging ? 0.4 : 1,
        boxShadow: isDragging ? 'none' : '0 10px 30px -10px rgba(0,0,0,0.08), 0 4px 10px -5px rgba(0,0,0,0.03)',
        display: 'flex',
        flexDirection: 'column',
        height: 'fit-content',
        maxHeight: 600,
      }}
    >
      {/* Card header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid var(--admin-border)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        {/* Grip */}
        <div style={{ cursor: 'grab', color: 'var(--admin-muted)', flexShrink: 0 }} title="Drag to reorder">
          <Icon.Grip />
        </div>

        {/* Meta */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--admin-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ed.title}</span>
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 20,
              background: ed.isPublished ? 'rgba(4,120,87,0.1)' : 'var(--admin-border)',
              color: ed.isPublished ? '#047857' : 'var(--admin-muted)',
              letterSpacing: '0.05em',
              display: 'flex', alignItems: 'center', gap: 3,
            }}>
              {ed.isPublished ? <Icon.Eye /> : <Icon.EyeOff />}
              {ed.isPublished ? 'Live' : 'Draft'}
            </span>
          </div>
          <p style={{ fontSize: 11, color: 'var(--admin-muted)', margin: '2px 0 0' }}>
            {ed.images.length} image{ed.images.length !== 1 ? 's' : ''}{ed.date ? ` · ${ed.date}` : ''}
          </p>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          {isSelectMode ? (
            <>
              {selectedCount > 0 && (
                <>
                  <button className="mm-icon-btn mm-icon-btn--danger" onClick={onBulkDelete} title={`Delete ${selectedCount} selected`}><Icon.Trash /></button>
                  <button className="mm-icon-btn" onClick={onBulkMove} title="Move selected to another event"><Icon.Move /></button>
                </>
              )}
              <button className="mm-icon-btn" onClick={onExitSelect} title="Exit selection mode"><Icon.X /></button>
            </>
          ) : (
            <>
              <button className="mm-icon-btn" onClick={() => onUploadTo(ed.id)} title="Upload images"><Icon.CloudPlus /></button>
              <button className="mm-icon-btn" onClick={() => ed.images.length && onEnterSelect(ed.id, ed.images[0].id)} title="Select images" style={{ opacity: ed.images.length ? 1 : 0.3 }}><Icon.SquareCheck /></button>
              <button className="mm-icon-btn" onClick={() => onEdit(ed)} title="Edit event"><Icon.Edit /></button>
              <button className="mm-icon-btn mm-icon-btn--danger" onClick={() => onDelete(ed.id)} title="Delete event"><Icon.Trash /></button>
            </>
          )}
        </div>
      </div>

      {/* Bulk selection indicator */}
      {isSelectMode && (
        <div style={{ padding: '6px 16px', background: 'rgba(122,204,122,0.08)', borderBottom: '1px solid var(--admin-border)', fontSize: 12, color: 'var(--admin-accent)', fontWeight: 600 }}>
          {selectedCount} of {ed.images.length} selected — tap images to toggle
        </div>
      )}

      {/* Image grid (windowed) */}
      {ed.images.length > 0 ? (
        <div style={{
          padding: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))',
          gap: 8,
          overflowY: 'auto',
          flex: 1,
        }}>
          {ed.images.map((img) => (
            <VirtualImage
              key={img.id}
              img={img}
              isSelected={isSelectMode && (selection?.imageIds.has(img.id) ?? false)}
              inSelectMode={isSelectMode}
              isCover={img.url === ed.coverUrl}
              onSelect={onToggleSelect}
              onOpen={(i) => onOpenImage(i, ed.id)}
            />
          ))}
        </div>
      ) : (
        <div
          onClick={() => onUploadTo(ed.id)}
          style={{
            padding: '32px 20px',
            textAlign: 'center',
            cursor: 'pointer',
          }}
        >
          <div style={{ color: 'var(--admin-muted)', marginBottom: 6, display: 'flex', justifyContent: 'center' }}>
            <Icon.CloudPlus />
          </div>
          <p style={{ fontSize: 12, color: 'var(--admin-muted)', margin: 0 }}>Click to upload photos</p>
        </div>
      )}
    </div>
  );
}

/* ─── Move Modal ─────────────────────────────────────────────── */
function MoveModal({
  modal,
  editions,
  currentEditionId,
  onClose,
  onMove,
}: {
  modal: MoveModal;
  editions: Edition[];
  currentEditionId: string;
  onClose: () => void;
  onMove: (targetId: string) => void;
}) {
  if (!modal.open) return null;
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1100,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
      backdropFilter: 'blur(4px)',
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'var(--admin-panel)',
        border: '1px solid var(--admin-border)',
        borderRadius: 14,
        padding: 24,
        width: '100%',
        maxWidth: 360,
        animation: 'mm-slide-up 0.2s ease',
      }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: 'var(--admin-text)' }}>Move to Event</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {editions.filter((ed) => ed.id !== currentEditionId).map((ed) => (
            <button
              key={ed.id}
              onClick={() => onMove(ed.id)}
              className="btn-secondary"
              style={{ textAlign: 'left', padding: '10px 14px', fontSize: 13 }}
            >
              {ed.title} <span style={{ color: 'var(--admin-muted)', fontSize: 11 }}>({ed.images.length} imgs)</span>
            </button>
          ))}
        </div>
        <button className="btn-secondary" onClick={onClose} style={{ width: '100%', marginTop: 12, fontSize: 13 }}>Cancel</button>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────── */
export default function AdminGalleryPage() {
  const [editions, setEditions] = useState<Edition[]>([]);
  const [loading, setLoading] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const toast = useCallback((text: string, type: 'ok' | 'err' | 'info' = 'ok') => {
    const id = ++toastId.current;
    setToasts((p) => [...p, { id, text, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((p) => p.filter((t) => t.id !== id)), []);

  // Edition form modal
  const [editionModal, setEditionModal] = useState(false);
  const [editingEdition, setEditingEdition] = useState<Edition | null>(null);

  // Upload overlay
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);

  // Edit panel
  const [editPanel, setEditPanel] = useState<EditPanel>({ open: false, editionId: null, image: null, altText: '', replacing: false });

  // Selection
  const [selection, setSelection] = useState<SelectionState | null>(null);

  // Move modal
  const [moveModal, setMoveModal] = useState<MoveModal>({ open: false, targetEditionId: '' });

  // Drag-and-drop reordering
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOverId = useRef<string | null>(null);

  async function loadEditions() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/gallery');
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      const mapped: Edition[] = data.editions ?? (data.items ?? []).map((item: any) => ({
        id: item.id, title: item.title, slug: item.slug ?? toSlug(item.title),
        description: item.description, date: item.date, coverUrl: item.image ?? item.imageUrl,
        images: item.images ?? [], isPublished: item.isPublished ?? true,
      }));
      setEditions(mapped);
    } catch {
      toast('Failed to load editions.', 'err');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadEditions(); }, []);

  /* ── Drag reorder ── */
  function handleDragStart(id: string) { setDraggingId(id); }
  function handleDragOver(e: React.DragEvent, id: string) {
    e.preventDefault();
    dragOverId.current = id;
  }
  function handleDrop(targetId: string) {
    if (!draggingId || draggingId === targetId) { setDraggingId(null); return; }
    setEditions((prev) => {
      const arr = [...prev];
      const fromIdx = arr.findIndex((e) => e.id === draggingId);
      const toIdx = arr.findIndex((e) => e.id === targetId);
      const [item] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, item);
      return arr;
    });
    setDraggingId(null);
    toast('Events reordered.', 'info');
    // Optionally persist order: fetch('/api/admin/gallery/reorder', { method: 'POST', body: JSON.stringify({order}) })
  }

  /* ── Delete edition ── */
  async function handleDeleteEdition(id: string) {
    if (!confirm('Delete this event and all its images?')) return;
    try {
      const res = await fetch(`/api/admin/gallery?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast('Event deleted.');
      await loadEditions();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  }

  /* ── Delete image ── */
  async function handleDeleteImage(editionId: string, imageId: string) {
    try {
      const res = await fetch(`/api/admin/gallery/${editionId}/images?imageId=${imageId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast('Image removed.');
      await loadEditions();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  }

  /* ── Selection ── */
  function enterSelect(editionId: string, firstId: string) {
    setSelection({ editionId, imageIds: new Set([firstId]) });
  }
  function exitSelect() { setSelection(null); }
  function toggleSelect(imgId: string) {
    setSelection((prev) => {
      if (!prev) return null;
      const next = new Set(prev.imageIds);
      next.has(imgId) ? next.delete(imgId) : next.add(imgId);
      return { ...prev, imageIds: next };
    });
  }

  /* ── Bulk delete ── */
  async function handleBulkDelete() {
    if (!selection || selection.imageIds.size === 0) return;
    if (!confirm(`Delete ${selection.imageIds.size} image(s)?`)) return;
    const { editionId, imageIds } = selection;
    let deleted = 0;
    toast(`Deleting ${imageIds.size} image${imageIds.size !== 1 ? 's' : ''}…`, 'info');
    for (const id of imageIds) {
      try {
        await fetch(`/api/admin/gallery/${editionId}/images?imageId=${id}`, { method: 'DELETE' });
        deleted++;
      } catch { /* continue */ }
    }
    toast(`${deleted} image${deleted !== 1 ? 's' : ''} deleted.`);
    exitSelect();
    await loadEditions();
  }

  /* ── Bulk move ── */
  async function handleBulkMove(targetEditionId: string) {
    if (!selection || !targetEditionId) return;
    const { editionId, imageIds } = selection;
    const imgs = editions.find((e) => e.id === editionId)?.images.filter((i) => imageIds.has(i.id)) ?? [];
    toast(`Moving ${imageIds.size} image${imageIds.size !== 1 ? 's' : ''}…`, 'info');
    let moved = 0;
    for (const img of imgs) {
      try {
        await fetch(`/api/admin/gallery/${targetEditionId}/images`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: img.url, caption: img.caption ?? '' }),
        });
        await fetch(`/api/admin/gallery/${editionId}/images?imageId=${img.id}`, { method: 'DELETE' });
        moved++;
      } catch { /* continue */ }
    }
    toast(`${moved} image${moved !== 1 ? 's' : ''} moved.`);
    setMoveModal({ open: false, targetEditionId: '' });
    exitSelect();
    await loadEditions();
  }

  /* ── Open image panel ── */
  function openImagePanel(img: GalleryImage, editionId: string) {
    setEditPanel({ open: true, editionId, image: img, altText: img.caption ?? '', replacing: false });
  }

  /* ── Responsive bento cols ── */
  // We use CSS grid with auto-fill so no JS needed.

  return (
    <>
      {/* ── Keyframes & utility styles ── */}
      <style>{`
        @keyframes mm-spin { to { transform: rotate(360deg); } }
        @keyframes mm-toast-in { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes mm-slide-up { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }

        .mm-icon-btn {
          display:inline-flex; align-items:center; justify-content:center;
          width:30px; height:30px; border-radius:8px;
          border:1px solid var(--admin-border);
          background:#fff;
          color:var(--admin-muted);
          cursor:pointer; transition:all 0.15s;
          flex-shrink:0;
        }
        .mm-icon-btn:hover { background:#f7f3ec; color:var(--admin-text); border-color:var(--admin-text-light); }
        .mm-icon-btn:disabled { opacity:0.4; cursor:not-allowed; }
        .mm-icon-btn--danger:hover { background:#fff1f0; color:#c0392b; border-color:#fcc; }

        .mm-bento {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 20px;
        }
        @media (max-width: 640px) {
          .mm-bento {
            grid-template-columns: 1fr;
            gap: 16px;
          }
        }
      `}</style>

      {/* ── Page Header (matches Events page pattern) ── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Management
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Gallery</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Manage photo albums, editions and event images.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            className="btn-secondary"
            onClick={() => { setEditingEdition(null); setEditionModal(true); }}
          >
            + New Event
          </button>
          <button
            className="btn-primary"
            onClick={() => { setUploadTargetId(null); setUploadOpen(true); }}
          >
            Upload Images
          </button>
        </div>
      </div>

      {/* ── Loading ── */}
      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--admin-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <Icon.Spinner />
          <p style={{ fontSize: 13 }}>Loading events…</p>
        </div>
      ) : editions.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 40, marginBottom: 12 }}>🖼️</div>
            <p className="font-bold text-[var(--admin-text)] m-0 mb-1">No events yet</p>
            <p className="text-sm text-[var(--admin-muted)] m-0 mb-4">Create an event to start uploading photos.</p>
            <button className="btn-primary inline-flex items-center gap-2" onClick={() => { setEditingEdition(null); setEditionModal(true); }}>
              <Icon.Plus /> New Event
            </button>
          </div>
      ) : (
        /* ── Bento Grid ── */
        <div className="mm-bento">
          {editions.map((ed, index) => (
            <EditionCard
              key={ed.id}
              ed={ed}
              index={index}
              totalEditions={editions.length}
              selection={selection}
              onToggleSelect={toggleSelect}
              onExitSelect={exitSelect}
              onEnterSelect={enterSelect}
              onOpenImage={openImagePanel}
              onUploadTo={(id) => { setUploadTargetId(id); setUploadOpen(true); }}
              onEdit={(ed) => { setEditingEdition(ed); setEditionModal(true); }}
              onDelete={handleDeleteEdition}
              onBulkDelete={handleBulkDelete}
              onBulkMove={() => selection && setMoveModal({ open: true, targetEditionId: '' })}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              draggingId={draggingId}
            />
          ))}
        </div>
      )}

      {/* ── Modals & Panels ── */}
      <EditionFormModal
        open={editionModal}
        editingEdition={editingEdition}
        onClose={() => setEditionModal(false)}
        onSaved={loadEditions}
        toast={toast}
      />

      <UploadOverlay
        open={uploadOpen}
        editions={editions}
        defaultEditionId={uploadTargetId}
        onClose={() => setUploadOpen(false)}
        onUploaded={loadEditions}
        toast={toast}
      />

      <EditPanel
        panel={editPanel}
        onClose={() => setEditPanel((p) => ({ ...p, open: false }))}
        onUpdated={loadEditions}
        toast={toast}
      />

      <MoveModal
        modal={moveModal}
        editions={editions}
        currentEditionId={selection?.editionId ?? ''}
        onClose={() => setMoveModal({ open: false, targetEditionId: '' })}
        onMove={handleBulkMove}
      />

      {/* ── Toast Stack ── */}
      <ToastStack toasts={toasts} dismiss={dismissToast} />
    </>
  );
}