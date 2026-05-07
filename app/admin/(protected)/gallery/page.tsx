'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  memo,
} from 'react';
import { normalizeImageUrl, compressImage } from '@/lib/media';
import { formatDateForInput, toSlug } from '@/lib/utils';
import { getGalleryEditions, createGalleryEdition, updateGalleryEdition, deleteGalleryEdition } from '@/lib/admin/actions/gallery';
import { useAdminToast, ActionBar, FormField, Button } from '@/components/admin/ui';
import { GalleryEdition, GalleryImage } from '@/types/firestore';
import { X, Save, Trash2, Edit, Move, RefreshCw, UploadCloud, GripVertical, Check, Eye, EyeOff, Plus, LayoutGrid, Image as ImageIcon } from 'lucide-react';

/* ─── Types ──────────────────────────────────────────────────── */

type SelectionState = {
  editionId: string;
  imageIds: Set<string>;
};

type EditPanelState = {
  open: boolean;
  editionId: string | null;
  image: GalleryImage | null;
  altText: string;
  replacing: boolean;
};

type MoveModalState = {
  open: boolean;
  targetEditionId: string;
};

/* ─── Helpers ────────────────────────────────────────────────── */
// toSlug and compressImage moved to @/lib/utils and @/lib/media

/* ─── Virtualized Image Row ──────────────────────────────────── */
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
      (entries) => { const e = entries[0]; if (e?.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { rootMargin: '200px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      onClick={() => inSelectMode ? onSelect(img.id) : onOpen(img)}
      className={`relative rounded-lg overflow-hidden aspect-square cursor-pointer border-2 transition-all duration-150 ${
        isSelected ? 'border-[var(--color-tan)] scale-95' : isCover ? 'border-[var(--color-tan)]' : 'border-transparent'
      } bg-[var(--color-pale)]`}
    >
      {visible ? (
        <img
          src={normalizeImageUrl(img.url)}
          alt={img.caption ?? ''}
          className="w-full h-full object-cover block"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full bg-[var(--color-white)]/50" />
      )}
      {isSelected && (
        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--color-tan)] flex items-center justify-center text-white shadow-sm">
          <Check size={12} />
        </div>
      )}
      {isCover && !isSelected && (
        <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[var(--color-tan)] text-white text-[9px] font-bold uppercase tracking-wider shadow-sm">
          Cover
        </div>
      )}
    </div>
  );
});

/* ─── Edition Form Modal ─────────────────────────────────────── */
function EditionFormModal({
  open,
  editingEdition,
  onClose,
  onSaved,
  toast,
}: {
  open: boolean;
  editingEdition: GalleryEdition | null;
  onClose: () => void;
  onSaved: () => void;
  toast: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [form, setForm] = useState({ title: '', slug: '', description: '', date: '', isPublished: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingEdition) {
      setForm({
        title: editingEdition.title,
        slug: editingEdition.slug,
        description: editingEdition.description ?? '',
        date: formatDateForInput(editingEdition.date),
        isPublished: editingEdition.isPublished ?? true,
      });
    } else {
      setForm({ title: '', slug: '', description: '', date: '', isPublished: true });
    }
  }, [editingEdition, open]);

  async function handleSave() {
    if (!form.title.trim()) { toast('Title is required.', 'error'); return; }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: (form.slug.trim() || toSlug(form.title)).trim(),
        description: form.description.trim(),
        date: form.date || null,
        isPublished: form.isPublished,
      };
      if (editingEdition) {
        await updateGalleryEdition(editingEdition.id, payload);
      } else {
        await createGalleryEdition(payload);
      }
      toast(editingEdition ? 'Edition updated.' : 'Edition created!', 'success');
      onSaved();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div 
        className="bg-[var(--color-white)] border border-[var(--color-pale)] rounded-2xl p-8 w-full max-w-[520px] shadow-2xl animate-in slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-[18px] font-bold text-[var(--color-dark)] uppercase tracking-wider m-0">
            {editingEdition ? 'Edit Edition' : 'New Edition'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-[var(--color-light-cream)] rounded-full transition-colors">
            <X size={20} className="text-[var(--color-muted)]" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <FormField
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value, slug: p.slug || toSlug(e.target.value) }))}
            placeholder="Sunrise Sessions Vol. 3"
          />
          <div className="space-y-1">
            <FormField
              label="Slug"
              required
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: toSlug(e.target.value) }))}
              placeholder="sunrise-sessions-vol-3"
            />
            <p className="text-[10px] text-[var(--color-muted)] px-1">/gallery/{form.slug || '...'}</p>
          </div>
        </div>

        <FormField
          as="textarea"
          rows={3}
          label="Description"
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="A short description of this collection..."
          className="mb-6"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <FormField
            label="Event Date"
            type="date"
            value={form.date}
            onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
          />
          <div className="flex items-center gap-4 pt-8">
            <ToggleSwitch 
              checked={form.isPublished} 
              onChange={v => setForm(p => ({ ...p, isPublished: v }))} 
            />
            <span className="text-[13px] font-bold text-[var(--color-dark)]">
              {form.isPublished ? 'Published' : 'Draft'}
            </span>
          </div>
        </div>

        <div className="flex gap-4 justify-end">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={handleSave}
            loading={saving}
            icon={<Save size={18} />}
          >
            Save Edition
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─── Preview Thumbnail ───────────────────────────────────────── */
function PreviewThumbnail({ file }: { file: File }) {
  const [url, setUrl] = useState<string>('');
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  if (!url) return <div className="aspect-square bg-[var(--color-pale)] rounded-lg" />;
  return (
    <div className="relative aspect-square rounded-lg overflow-hidden border border-[var(--color-pale)] shadow-sm">
      <img src={url} alt="" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/5" />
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
  editions: GalleryEdition[];
  defaultEditionId: string | null;
  onClose: () => void;
  onUploaded: () => void;
  toast: (text: string, type?: 'success' | 'error' | 'info') => void;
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
    if (!arr.length) { toast('Only image files allowed.', 'error'); return; }
    setFiles(arr);
    setCaptions(arr.map(() => ''));
    setDragActive(false);
  }

  async function handleUpload() {
    if (!targetId) { toast('Select an edition first.', 'error'); return; }
    if (!files.length) { toast('Choose at least one image.', 'error'); return; }
    setUploading(true);
    setProgress(0);
    
    let uploadedCount = 0;
    const errors: string[] = [];
    const CONCURRENCY_LIMIT = 5;
    const totalFiles = files.length;

    const processFile = async (i: number) => {
      const file = files[i];
      if (!file) return;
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

    for (let i = 0; i < totalFiles; i += CONCURRENCY_LIMIT) {
      const batch = [];
      for (let j = 0; j < CONCURRENCY_LIMIT && i + j < totalFiles; j++) {
        batch.push(processFile(i + j));
      }
      await Promise.all(batch);
    }

    setUploading(false);
    if (errors.length) {
      toast(`${uploadedCount} uploaded, ${errors.length} failed.`, 'error');
    } else {
      toast(`${uploadedCount} image${uploadedCount !== 1 ? 's' : ''} uploaded!`, 'success');
    }
    onUploaded();
    if (!errors.length) onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[var(--color-white)] border border-[var(--color-pale)] rounded-2xl p-8 w-full max-w-[600px] shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-[18px] font-bold text-[var(--color-dark)] uppercase tracking-wider m-0">Upload Images</h2>
          <button onClick={onClose} className="p-2 hover:bg-[var(--color-light-cream)] rounded-full transition-colors" disabled={uploading}>
            <X size={20} className="text-[var(--color-muted)]" />
          </button>
        </div>

        <div className="mb-6">
          <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase tracking-widest block mb-2">Target Edition *</label>
          <select
            className="field-input-v2 w-full"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            disabled={uploading}
          >
            <option value="">Choose an edition…</option>
            {editions.map((ed) => <option key={ed.id} value={ed.id}>{ed.title}</option>)}
          </select>
        </div>

        <div
          onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
          onDrop={(e) => { e.preventDefault(); acceptFiles(e.dataTransfer.files); }}
          onClick={() => !uploading && fileRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200 cursor-pointer mb-6 ${
            dragActive ? 'border-[var(--color-tan)] bg-[var(--color-light-cream)]' : 'border-[var(--color-pale)] hover:border-[var(--color-tan)] hover:bg-[var(--color-light-cream)]/50'
          } ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <UploadCloud size={40} className="mx-auto text-[var(--color-tan)] mb-4" />
          <p className="text-[14px] font-bold text-[var(--color-dark)] m-0">Drag & drop images here</p>
          <p className="text-[12px] text-[var(--color-muted)] mt-1">or click to browse from your device</p>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={(e) => acceptFiles(e.target.files)} className="hidden" />

        {files.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[var(--color-dark)] uppercase tracking-widest">
                Selected: {files.length} images
              </span>
              {files.length > 20 && (
                <span className="text-[10px] text-[var(--color-muted)] italic">Showing first 20 previews</span>
              )}
            </div>
            <div className="grid grid-cols-4 md:grid-cols-5 gap-3 max-h-[200px] overflow-y-auto p-1 border border-[var(--color-pale)] rounded-xl bg-[var(--color-light-cream)]/30">
              {files.slice(0, 20).map((file, i) => (
                <PreviewThumbnail key={i} file={file} />
              ))}
              {files.length > 20 && (
                <div className="aspect-square rounded-lg border border-dashed border-[var(--color-pale)] flex items-center justify-center bg-[var(--color-white)] text-[var(--color-muted)] text-[10px] font-bold">
                  +{files.length - 20}
                </div>
              )}
            </div>
          </div>
        )}

        {uploading && (
          <div className="mb-6">
            <div className="h-1.5 w-full bg-[var(--color-pale)] rounded-full overflow-hidden">
              <div className="h-full bg-[var(--color-tan)] transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-[11px] font-bold text-[var(--color-tan)] mt-2 uppercase tracking-widest">Processing & Uploading… {progress}%</p>
          </div>
        )}

        <div className="flex gap-4 justify-end">
          <Button variant="ghost" onClick={onClose} disabled={uploading}>Cancel</Button>
          <Button
            variant="primary"
            onClick={handleUpload}
            disabled={uploading || !files.length || !targetId}
            loading={uploading}
            icon={<UploadCloud size={18} />}
          >
            {uploading ? `${progress}%` : `Upload ${files.length} Images`}
          </Button>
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
  panel: EditPanelState;
  onClose: () => void;
  onUpdated: () => void;
  toast: (text: string, type?: 'success' | 'error' | 'info') => void;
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
      toast('Caption saved.', 'success');
      onUpdated();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSetCover() {
    if (!panel.editionId || !panel.image) return;
    setSettingCover(true);
    try {
      await updateGalleryEdition(panel.editionId, { coverUrl: panel.image.url });
      toast('Cover image updated.', 'success');
      onUpdated();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed.', 'error');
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
      toast('Image replaced.', 'success');
      onUpdated();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Replace failed.', 'error');
    } finally {
      setReplacing(false);
    }
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-[800] bg-black/30 backdrop-blur-[2px] transition-opacity duration-300 ${panel.open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div 
        className={`fixed top-0 right-0 bottom-0 z-[900] w-[360px] bg-[var(--color-white)] border-l border-[var(--color-pale)] shadow-2xl transition-transform duration-300 flex flex-col ${panel.open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="p-6 border-b border-[var(--color-pale)] flex items-center gap-4">
          <button onClick={onClose} className="p-2 hover:bg-[var(--color-light-cream)] rounded-full transition-colors">
            <X size={20} className="text-[var(--color-muted)]" />
          </button>
          <span className="text-[15px] font-bold text-[var(--color-dark)] uppercase tracking-wider">Image Inspector</span>
        </div>
        {panel.image && (
          <div className="flex-1 overflow-y-auto p-8 space-y-8">
            <div className="rounded-xl overflow-hidden border border-[var(--color-pale)] aspect-[4/3] bg-[var(--color-light-cream)] shadow-sm">
              <img src={normalizeImageUrl(panel.image.url)} alt="" className="w-full h-full object-cover" />
            </div>

            <div className="space-y-4">
              <label className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest block">Quick Actions</label>
              <Button
                variant="primary"
                onClick={handleSetCover}
                loading={settingCover}
                className="w-full justify-center"
                icon={<LayoutGrid size={18} />}
              >
                Set as Collection Cover
              </Button>
              <Button
                variant="ghost"
                onClick={() => fileRef.current?.click()}
                loading={replacing}
                className="w-full justify-center"
                icon={<RefreshCw size={18} />}
              >
                Replace Media File
              </Button>
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleReplace(e.target.files)} className="hidden" />
            </div>

            <div className="space-y-4 border-t border-[var(--color-pale)] pt-8">
              <FormField
                label="Caption / Alt Text"
                as="textarea"
                rows={4}
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Describe this photo for accessibility..."
              />
              <Button
                variant="primary"
                onClick={handleSaveAlt}
                loading={saving}
                className="w-full justify-center"
                icon={<Save size={18} />}
              >
                Save Metadata
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ─── Edition Card ───────────────────────────────────────────── */
function EditionCard({
  ed,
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
  ed: GalleryEdition;
  selection: SelectionState | null;
  onToggleSelect: (imgId: string) => void;
  onExitSelect: () => void;
  onEnterSelect: (editionId: string, firstId: string) => void;
  onOpenImage: (img: GalleryImage, editionId: string) => void;
  onUploadTo: (id: string) => void;
  onEdit: (ed: GalleryEdition) => void;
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
  const images = ed.images || [];

  return (
    <div
      draggable
      onDragStart={() => onDragStart(ed.id)}
      onDragOver={(e) => onDragOver(e, ed.id)}
      onDrop={() => onDrop(ed.id)}
      className={`bg-[var(--color-white)] border rounded-2xl overflow-hidden transition-all duration-300 flex flex-col h-[520px] ${
        isDragging ? 'opacity-30 scale-95' : 'border-[var(--color-pale)] shadow-sm hover:shadow-md'
      }`}
    >
      <div className="p-4 border-b border-[var(--color-pale)] flex items-center gap-3">
        <div className="cursor-grab text-[var(--color-muted)] hover:text-[var(--color-dark)] transition-colors">
          <GripVertical size={20} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-bold text-[14px] text-[var(--color-dark)] truncate">{ed.title}</span>
            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
              ed.isPublished ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-pale)] text-[var(--color-muted)]'
            }`}>
              {ed.isPublished ? 'Published' : 'Draft'}
            </span>
          </div>
          <p className="text-[11px] text-[var(--color-muted)] m-0">
            {images.length} photos {ed.date ? `• ${ed.date}` : ''}
          </p>
        </div>

        <div className="flex gap-1.5">
          {isSelectMode ? (
            <>
              {selectedCount > 0 && (
                <>
                  <button onClick={onBulkDelete} className="p-1.5 text-[var(--color-alert)] hover:bg-[var(--color-alert)]/10 rounded-lg transition-colors"><Trash2 size={16} /></button>
                  <button onClick={onBulkMove} className="p-1.5 text-[var(--color-tan)] hover:bg-[var(--color-tan)]/10 rounded-lg transition-colors"><Move size={16} /></button>
                </>
              )}
              <button onClick={onExitSelect} className="p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-pale)] rounded-lg transition-colors"><X size={16} /></button>
            </>
          ) : (
            <>
              <button onClick={() => onUploadTo(ed.id)} className="p-1.5 text-[var(--color-tan)] hover:bg-[var(--color-tan)]/10 rounded-lg transition-colors" title="Upload"><UploadCloud size={16} /></button>
              <button onClick={() => { if (images[0]) onEnterSelect(ed.id, images[0].id); }} className={`p-1.5 text-[var(--color-tan)] hover:bg-[var(--color-tan)]/10 rounded-lg transition-colors ${!images.length ? 'opacity-30' : ''}`} title="Select"><Check size={16} /></button>
              <button onClick={() => onEdit(ed)} className="p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-pale)] rounded-lg transition-colors" title="Edit"><Edit size={16} /></button>
              <button onClick={() => onDelete(ed.id)} className="p-1.5 text-[var(--color-alert)] hover:bg-[var(--color-alert)]/10 rounded-lg transition-colors" title="Delete"><Trash2 size={16} /></button>
            </>
          )}
        </div>
      </div>

      {isSelectMode && (
        <div className="px-4 py-2 bg-[var(--color-light-cream)] border-b border-[var(--color-pale)] text-[11px] font-bold text-[var(--color-tan)] uppercase tracking-wider">
          {selectedCount} selected / {images.length} total
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 bg-[var(--color-light-cream)]/30">
        {images.length > 0 ? (
          <div className="grid grid-cols-3 gap-3">
            {images.map((img) => (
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
            className="h-full flex flex-col items-center justify-center border-2 border-dashed border-[var(--color-pale)] rounded-xl cursor-pointer hover:border-[var(--color-tan)] transition-colors group"
          >
            <ImageIcon size={24} className="text-[var(--color-muted)] group-hover:text-[var(--color-tan)] transition-colors mb-2" />
            <p className="text-[12px] text-[var(--color-muted)] group-hover:text-[var(--color-tan)] transition-colors font-medium">Empty collection</p>
          </div>
        )}
      </div>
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
  modal: MoveModalState;
  editions: GalleryEdition[];
  currentEditionId: string;
  onClose: () => void;
  onMove: (targetId: string) => void;
}) {
  if (!modal.open) return null;
  return (
    <div className="fixed inset-0 z-[1100] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div 
        className="bg-[var(--color-white)] border border-[var(--color-pale)] rounded-2xl p-6 w-full max-w-[360px] shadow-2xl animate-in slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[16px] font-bold text-[var(--color-dark)] uppercase tracking-wider mb-6">Transfer Items</h3>
        <div className="space-y-2">
          {editions.filter((ed) => ed.id !== currentEditionId).map((ed) => (
            <button
              key={ed.id}
              onClick={() => onMove(ed.id)}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-[var(--color-pale)] hover:border-[var(--color-tan)] hover:bg-[var(--color-light-cream)] transition-all text-left"
            >
              <span className="text-[13px] font-bold text-[var(--color-dark)]">{ed.title}</span>
              <span className="text-[10px] font-bold text-[var(--color-muted)] uppercase tracking-widest">{(ed.images || []).length} photos</span>
            </button>
          ))}
        </div>
        <Button variant="ghost" onClick={onClose} className="w-full mt-6">Abort Transfer</Button>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────── */
export default function AdminGalleryPage() {
  const { showToast } = useAdminToast();
  const [editions, setEditions] = useState<GalleryEdition[]>([]);
  const [loading, setLoading] = useState(false);

  const [editionModal, setEditionModal] = useState(false);
  const [editingEdition, setEditingEdition] = useState<GalleryEdition | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const [editPanel, setEditPanel] = useState<EditPanelState>({ open: false, editionId: null, image: null, altText: '', replacing: false });
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [moveModal, setMoveModal] = useState<MoveModalState>({ open: false, targetEditionId: '' });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOverId = useRef<string | null>(null);

  async function loadEditions() {
    setLoading(true);
    try {
      const data = await getGalleryEditions();
      setEditions(data as unknown as GalleryEdition[]);
    } catch {
      showToast('Failed to load gallery editions.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadEditions(); }, []);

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
      if (item) arr.splice(toIdx, 0, item);
      return arr;
    });
    setDraggingId(null);
    showToast('Edition order updated visually.', 'success');
  }

  async function handleDeleteEdition(id: string) {
    if (!window.confirm('Are you sure you want to delete this edition and all its images permanently?')) return;
    try {
      await deleteGalleryEdition(id);
      showToast('Edition deleted.', 'success');
      await loadEditions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  }

  async function handleBulkDelete() {
    if (!selection || selection.imageIds.size === 0) return;
    if (!window.confirm(`Permanently delete ${selection.imageIds.size} selected items?`)) return;
    const { editionId, imageIds } = selection;
    let deleted = 0;
    showToast(`Processing bulk deletion…`, 'info');
    for (const id of imageIds) {
      try {
        await fetch(`/api/admin/gallery/${editionId}/images?imageId=${id}`, { method: 'DELETE' });
        deleted++;
      } catch { /* skip */ }
    }
    showToast(`${deleted} items removed.`, 'success');
    setSelection(null);
    await loadEditions();
  }

  async function handleBulkMove(targetEditionId: string) {
    if (!selection || !targetEditionId) return;
    const { editionId, imageIds } = selection;
    const imgs = editions.find((e) => e.id === editionId)?.images?.filter((i) => imageIds.has(i.id)) ?? [];
    showToast(`Transferring ${imageIds.size} items…`, 'info');
    let moved = 0;
    for (const img of imgs) {
      try {
        await fetch(`/api/admin/gallery/${targetEditionId}/images`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: img.url, caption: img.caption ?? '' }),
        });
        await fetch(`/api/admin/gallery/${editionId}/images?imageId=${img.id}`, { method: 'DELETE' });
        moved++;
      } catch { /* skip */ }
    }
    showToast(`Successfully transferred ${moved} items.`, 'success');
    setMoveModal({ open: false, targetEditionId: '' });
    setSelection(null);
    await loadEditions();
  }

  return (
    <div className="max-w-[1400px] mx-auto pb-20">
      <ActionBar
        title="Gallery Editions"
        description="Curate and manage your photography collections and event memories."
        actions={
          <div className="flex gap-4">
            <Button
              variant="ghost"
              onClick={() => { setEditingEdition(null); setEditionModal(true); }}
              icon={<Plus size={18} />}
            >
              New Edition
            </Button>
            <Button
              variant="primary"
              onClick={() => { setUploadTargetId(null); setUploadOpen(true); }}
              icon={<UploadCloud size={18} />}
            >
              Upload Assets
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mt-12">
          {[1,2,3,4].map(n => (
            <div key={n} className="h-[520px] bg-[var(--color-pale)] rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : editions.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-24 bg-[var(--color-light-cream)] border-2 border-dashed border-[var(--color-pale)] rounded-[32px] mt-12 text-center">
          <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-[var(--color-tan)] shadow-sm mb-6">
            <ImageIcon size={40} />
          </div>
          <h2 className="text-[20px] font-bold text-[var(--color-dark)] m-0">No Gallery Editions</h2>
          <p className="text-[14px] text-[var(--color-muted)] mt-2 mb-8 max-w-[320px]">Your photography collections will appear here. Start by creating your first edition.</p>
          <Button variant="primary" onClick={() => { setEditingEdition(null); setEditionModal(true); }} icon={<Plus size={18} />}>Create First Edition</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mt-12">
          {editions.map((ed) => (
            <EditionCard
              key={ed.id}
              ed={ed}
              selection={selection}
              onToggleSelect={(id) => setSelection(p => p ? { ...p, imageIds: new Set(p.imageIds).has(id) ? (p.imageIds.delete(id), new Set(p.imageIds)) : new Set(p.imageIds).add(id) && new Set(p.imageIds) } : null)}
              onExitSelect={() => setSelection(null)}
              onEnterSelect={(eid, fid) => setSelection({ editionId: eid, imageIds: new Set([fid]) })}
              onOpenImage={(img, eid) => setEditPanel({ open: true, editionId: eid, image: img, altText: img.caption ?? '', replacing: false })}
              onUploadTo={(id) => { setUploadTargetId(id); setUploadOpen(true); }}
              onEdit={(ed) => { setEditingEdition(ed); setEditionModal(true); }}
              onDelete={handleDeleteEdition}
              onBulkDelete={handleBulkDelete}
              onBulkMove={() => setMoveModal({ open: true, targetEditionId: '' })}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              draggingId={draggingId}
            />
          ))}
        </div>
      )}

      <EditionFormModal
        open={editionModal}
        editingEdition={editingEdition}
        onClose={() => setEditionModal(false)}
        onSaved={loadEditions}
        toast={showToast}
      />

      <UploadOverlay
        open={uploadOpen}
        editions={editions}
        defaultEditionId={uploadTargetId}
        onClose={() => setUploadOpen(false)}
        onUploaded={loadEditions}
        toast={showToast}
      />

      <EditPanel
        panel={editPanel}
        onClose={() => setEditPanel(p => ({ ...p, open: false }))}
        onUpdated={loadEditions}
        toast={showToast}
      />

      <MoveModal
        modal={moveModal}
        editions={editions}
        currentEditionId={selection?.editionId ?? ''}
        onClose={() => setMoveModal({ open: false, targetEditionId: '' })}
        onMove={handleBulkMove}
      />

      <style jsx global>{`
        .field-input-v2 {
          background: white;
          border: 1.5px solid var(--color-pale);
          border-radius: 12px;
          padding: 10px 14px;
          font-size: 14px;
          color: var(--color-dark);
          transition: all 0.2s;
        }
        .field-input-v2:focus {
          border-color: var(--color-tan);
          outline: none;
          box-shadow: 0 0 0 4px var(--color-light-cream);
        }
      `}</style>
    </div>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean, onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full relative transition-colors duration-200 ${checked ? 'bg-[var(--color-tan)]' : 'bg-[var(--color-pale)]'}`}
    >
      <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'} shadow-sm`} />
    </button>
  );
}