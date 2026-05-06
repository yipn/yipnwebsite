'use client';

import { useState, useRef } from 'react';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Image as ImageIcon, 
  Upload, 
  X,
  Maximize2,
  CheckCircle2,
  GripVertical
} from 'lucide-react';
import { 
  Button, 
  Card, 
  ActionBar, 
  useAdminToast, 
  UploadZone,
  Skeleton
} from '@/components/admin/ui';
import { normalizeImageUrl } from '@/lib/media';

interface GalleryImage {
  id: string;
  url: string;
  caption?: string;
}

export default function EditionDetail({ edition, onBack }: { edition: any, onBack: () => void }) {
  const { showToast } = useAdminToast();
  const [images, setImages] = useState<GalleryImage[]>(edition.images || []);
  const [uploading, setUploading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    const next = new Set(selectedImages);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedImages(next);
  };

  async function handleBulkUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    let success = 0;
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file) continue;
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', `gallery/${edition.id}`);

      try {
        const upRes = await fetch('/api/admin/upload', { method: 'POST', body: formData });
        const upData = await upRes.json();
        
        if (upRes.ok) {
          const saveRes = await fetch(`/api/admin/gallery/${edition.id}/images`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: upData.url, caption: '' }),
          });
          if (saveRes.ok) {
            const newImg = await saveRes.json();
            setImages(prev => [...prev, newImg]);
            success++;
          }
        }
      } catch (err) {
        console.error('Upload error', err);
      }
    }

    setUploading(false);
    showToast(`Successfully uploaded ${success} photos.`, 'success');
  }

  async function handleDeleteSelected() {
    if (!window.confirm(`Delete ${selectedImages.size} photos?`)) return;
    try {
      const res = await fetch(`/api/admin/gallery/${edition.id}/images`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: Array.from(selectedImages) }),
      });
      if (res.ok) {
        setImages(prev => prev.filter(img => !selectedImages.has(img.id)));
        setSelectedImages(new Set());
        showToast('Photos deleted.', 'success');
      }
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={onBack} icon={<ArrowLeft size={18} />} className="w-10 h-10 p-0 rounded-full" />
        <div>
          <h1 className="text-[22px] font-bold text-[var(--color-dark)]">{edition.title}</h1>
          <p className="text-[13px] text-[var(--color-muted)]">{images.length} Photos in this collection</p>
        </div>
      </div>

      <ActionBar
        title=""
        actions={
          <div className="flex gap-3">
            {selectedImages.size > 0 ? (
              <Button 
                variant="destructive" 
                icon={<Trash2 size={16} />} 
                onClick={handleDeleteSelected}
              >
                Delete Selected ({selectedImages.size})
              </Button>
            ) : (
              <div className="flex gap-2">
                <input 
                  type="file" 
                  id="bulk-upload" 
                  multiple 
                  accept="image/*" 
                  className="hidden" 
                  onChange={(e) => handleBulkUpload(e.target.files)}
                />
                <Button 
                  variant="primary" 
                  icon={<Upload size={16} />} 
                  loading={uploading}
                  onClick={() => document.getElementById('bulk-upload')?.click()}
                >
                  Upload Photos
                </Button>
              </div>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {images.map((img) => (
          <div 
            key={img.id}
            className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer group ${
              selectedImages.has(img.id) ? 'border-[var(--color-accent)] scale-[0.98]' : 'border-transparent hover:border-[var(--color-pale)]'
            }`}
            onClick={() => toggleSelect(img.id)}
          >
            <img 
              src={normalizeImageUrl(img.url)} 
              className="w-full h-full object-cover" 
              alt={img.caption || ''} 
            />
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-[var(--color-dark)]">
                {selectedImages.has(img.id) ? <CheckCircle2 size={18} className="text-[var(--color-accent)]" /> : <Plus size={18} />}
              </div>
            </div>
            {edition.coverUrl === img.url && (
              <div className="absolute top-2 right-2 bg-[var(--color-accent)] text-white text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shadow-sm">
                Cover
              </div>
            )}
          </div>
        ))}

        {uploading && (
          <div className="aspect-square rounded-2xl border-2 border-dashed border-[var(--color-pale)] flex flex-col items-center justify-center bg-[var(--color-light-cream)]/50">
            <Skeleton className="w-full h-full" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Upload className="text-[var(--color-tan)] animate-bounce" size={24} />
            </div>
          </div>
        )}

        <div 
          className="aspect-square rounded-2xl border-2 border-dashed border-[var(--color-pale)] flex flex-col items-center justify-center hover:bg-[var(--color-light-cream)]/30 transition-colors cursor-pointer text-[var(--color-muted)]"
          onClick={() => document.getElementById('bulk-upload')?.click()}
        >
          <Plus size={24} />
          <span className="text-[11px] font-bold uppercase mt-2">Add More</span>
        </div>
      </div>
    </div>
  );
}
