'use client';

import { useState, useEffect, useMemo } from 'react';
import { Search, X, Check, Image as ImageIcon, Loader2 } from 'lucide-react';

type MediaItem = {
  id: string;
  url: string;
  caption?: string;
  editionId: string;
  editionTitle: string;
  createdAt?: any;
};

interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (images: MediaItem[]) => void;
  multiple?: boolean;
  title?: string;
}

export default function MediaPicker({
  open,
  onClose,
  onSelect,
  multiple = false,
  title = 'Select Media',
}: MediaPickerProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      loadMedia();
      setSelectedIds(new Set());
    }
  }, [open]);

  async function loadMedia() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/media');
      if (!res.ok) throw new Error('Failed to load media.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter(
      (item) =>
        item.editionTitle?.toLowerCase().includes(q) ||
        item.caption?.toLowerCase().includes(q)
    );
  }, [items, search]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      if (!multiple) next.clear();
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleConfirm = () => {
    const selected = items.filter((item) => selectedIds.has(item.id));
    onSelect(selected);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[var(--admin-panel)] border border-[var(--admin-border)] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
        {/* Header */}
        <div className="p-5 border-bottom border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-surface)]">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] m-0">{title}</h2>
            <p className="text-xs text-[var(--admin-muted)] mt-1">
              {items.length} total images found
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[var(--admin-border)] rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-4 border-bottom border-[var(--admin-border)] flex gap-4 bg-[var(--admin-panel)]">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)]"
              size={16}
            />
            <input
              className="field-input pl-10 w-full"
              placeholder="Search by event or caption..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center text-[var(--admin-muted)] gap-3">
              <Loader2 className="animate-spin" size={32} />
              <p className="text-sm">Loading media library...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-[var(--admin-muted)] gap-3">
              <ImageIcon size={48} className="opacity-20" />
              <p className="text-sm">No images found matches your search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredItems.map((item) => {
                const isSelected = selectedIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleSelect(item.id)}
                    className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all duration-200 group ${
                      isSelected
                        ? 'border-[var(--admin-accent)] scale-95 shadow-inner'
                        : 'border-transparent hover:border-[var(--admin-border)]'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.caption || ''}
                      className="w-full h-full object-cover transition-transform group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent">
                      <p className="text-[9px] text-white font-bold truncate">
                        {item.editionTitle}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[var(--admin-accent)] text-white flex items-center justify-center shadow-lg animate-in zoom-in duration-200">
                        <Check size={14} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-top border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-surface)]">
          <p className="text-sm text-[var(--admin-muted)] font-medium">
            {selectedIds.size} {selectedIds.size === 1 ? 'image' : 'images'} selected
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="btn-secondary px-6"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedIds.size === 0}
              className="btn-primary px-8 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirm Selection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
