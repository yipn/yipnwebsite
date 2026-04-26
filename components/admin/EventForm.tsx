'use client';

import { FormEvent, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Image as ImageIcon } from 'lucide-react';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';

const EVENT_TYPES = ['class', 'workshop', 'retreat', 'meditation', 'festival'];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function EventForm({ initialData }: { initialData?: any }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>(initialData?.images || []);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const [form, setForm] = useState({
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    subtitle: initialData?.subtitle || '',
    description: initialData?.description || '',
    date: initialData?.date || '',
    endDate: initialData?.endDate || '',
    time: initialData?.time || '',
    location: initialData?.location || '',
    locationDetail: initialData?.locationDetail || '',
    type: initialData?.type || 'class',
    capacity: String(initialData?.capacity || 50),
    registered: String(initialData?.registered || 0),
    instructor: initialData?.instructor || 'YIPN Team',
    tags: (initialData?.tags || []).join(', '),
    featured: initialData?.featured || false,
    externalLink: initialData?.externalLink || '',
    useExternalLink: initialData?.useExternalLink || false,
    includes: (initialData?.includes || []).join(', '),
    status: initialData?.status || (initialData?.isActive === false ? 'inactive' : 'active'),
  });

  const [prices, setPrices] = useState<{label: string, amount: number}[]>(initialData?.prices || []);
  const [newPriceLabel, setNewPriceLabel] = useState('');
  const [newPriceAmount, setNewPriceAmount] = useState('');

  function msg(text: string, type: 'ok' | 'err' = 'ok') {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  }

  function addPrice() {
    const amount = Number(newPriceAmount);
    if (!newPriceLabel.trim() || isNaN(amount)) return;
    setPrices([...prices, { label: newPriceLabel.trim(), amount }]);
    setNewPriceLabel('');
    setNewPriceAmount('');
  }

  function removePrice(idx: number) {
    setPrices(prices.filter((_, i) => i !== idx));
  }

  async function uploadImages(): Promise<string[]> {
    const urls: string[] = [];
    for (const file of imageFiles) {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'events');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Upload failed.');
      urls.push(data.url);
    }
    return urls;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.date || !form.time || !form.location) {
      msg('Required fields: Title, Date, Time, Location.', 'err'); return;
    }
    setSaving(true);
    try {
      const newUrls = imageFiles.length > 0 ? await uploadImages() : [];
      const allImages = [...existingImages, ...newUrls];

      // Maintain isActive compatibility
      const isActive = form.status === 'active';

      const payload = {
        ...form,
        capacity: Number(form.capacity),
        registered: Number(form.registered),
        prices,
        images: allImages,
        tags: form.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
        includes: form.includes.split(',').map((t: string) => t.trim()).filter(Boolean),
        slug: form.slug.trim() || toSlug(form.title),
        isActive
      };

      const res = await fetch('/api/admin/events', {
        method: initialData?.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(initialData?.id ? { id: initialData.id, ...payload } : payload),
      });
      
      if (!res.ok) throw new Error('Save failed.');
      msg(initialData?.id ? 'Event updated!' : 'Event created!');
      
      setTimeout(() => {
        router.push('/admin/events');
      }, 1000);
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to save.', 'err');
      setSaving(false);
    }
  }

  return (
    <div className="admin-card p-6 mb-8">
      {message ? (
        <div style={{ marginBottom: 20, padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 500, background: message.type === 'ok' ? '#ecfdf5' : '#fff1f0', color: message.type === 'ok' ? '#047857' : '#c0392b', border: `1px solid ${message.type === 'ok' ? '#a7f3d0' : '#fcc'}` }}>
          {message.text}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="field-label">Event Title *</label>
            <input className="field-input" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value, slug: p.slug || toSlug(e.target.value) }))} />
          </div>
          <div>
            <label className="field-label">URL Slug</label>
            <input className="field-input" value={form.slug} onChange={(e) => setForm(p => ({ ...p, slug: toSlug(e.target.value) }))} />
          </div>
        </div>

        <div className="mb-4">
          <label className="field-label">Subtitle (Short catchphrase)</label>
          <input className="field-input" value={form.subtitle} onChange={(e) => setForm(p => ({ ...p, subtitle: e.target.value }))} />
        </div>

        <div className="mb-4">
          <label className="field-label">Description</label>
          <textarea className="field-textarea" rows={4} value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="field-label">Date *</label>
            <input type="date" className="field-input" value={form.date} onChange={(e) => setForm(p => ({ ...p, date: e.target.value }))} />
          </div>
          <div>
            <label className="field-label">End Date (Optional)</label>
            <input type="date" className="field-input" value={form.endDate} onChange={(e) => setForm(p => ({ ...p, endDate: e.target.value }))} />
          </div>
          <div>
            <label className="field-label">Time (e.g. 9:00 AM – 4:00 PM) *</label>
            <input className="field-input" value={form.time} onChange={(e) => setForm(p => ({ ...p, time: e.target.value }))} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="field-label">Location *</label>
            <input className="field-input" value={form.location} onChange={(e) => setForm(p => ({ ...p, location: e.target.value }))} />
          </div>
          <div>
            <label className="field-label">Location Detail (Nairobi, etc.)</label>
            <input className="field-input" value={form.locationDetail} onChange={(e) => setForm(p => ({ ...p, locationDetail: e.target.value }))} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 items-end">
          <div>
            <label className="field-label">Type</label>
            <select className="field-select" value={form.type} onChange={(e) => setForm(p => ({ ...p, type: e.target.value as any }))}>
              {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Capacity</label>
            <input type="number" className="field-input" value={form.capacity} onChange={(e) => setForm(p => ({ ...p, capacity: e.target.value }))} />
          </div>
          <div>
            <label className="field-label">Instructor</label>
            <input className="field-input" value={form.instructor} onChange={(e) => setForm(p => ({ ...p, instructor: e.target.value }))} />
          </div>
          <div>
             <label className="field-label">Status</label>
             <select className="field-select" value={form.status} onChange={(e) => setForm(p => ({ ...p, status: e.target.value as any }))}>
               <option value="active">Active (Visible)</option>
               <option value="inactive">Inactive (Hidden)</option>
               <option value="done">Done (Past Event)</option>
             </select>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-6 items-center mb-6 pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm(p => ({ ...p, featured: e.target.checked }))} /> Featured?
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
            <input type="checkbox" checked={form.useExternalLink} onChange={(e) => setForm(p => ({ ...p, useExternalLink: e.target.checked }))} /> Use External Link?
          </label>
        </div>

        {form.useExternalLink && (
          <div className="mb-4">
            <label className="field-label">External Ticket Link (e.g. KenyaBuzz, M-Tiketi)</label>
            <input className="field-input" value={form.externalLink} onChange={(e) => setForm(p => ({ ...p, externalLink: e.target.value }))} placeholder="https://..." />
          </div>
        )}

        <div className="mb-6 p-4 border border-[var(--admin-border)] rounded-xl bg-[var(--admin-surface)]/30">
          <p className="field-label mb-3">Pricing Options</p>
          <div className="flex flex-col sm:flex-row gap-2 mb-4">
            <input className="field-input flex-1" placeholder="Label (e.g. Regular)" value={newPriceLabel} onChange={e => setNewPriceLabel(e.target.value)} />
            <input type="number" className="field-input flex-1" placeholder="Amount (Ksh)" value={newPriceAmount} onChange={e => setNewPriceAmount(e.target.value)} />
            <button type="button" className="btn-secondary" onClick={addPrice}>Add</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {prices.map((p, i) => (
              <div key={i} className="badge badge-accent flex items-center gap-2 px-3 py-1.5">
                {p.label}: Ksh {p.amount}
                <button type="button" onClick={() => removePrice(i)} className="border-none bg-transparent cursor-pointer font-bold hover:text-red-500">×</button>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-6 pt-4 border-t border-[var(--admin-border)]">
          <label className="field-label">Includes (comma separated)</label>
          <input className="field-input" value={form.includes} onChange={e => setForm(p => ({ ...p, includes: e.target.value }))} placeholder="Yoga session, Goodie bag, Lunch" />
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <label className="field-label m-0">Images</label>
            <button
              type="button"
              onClick={() => setMediaPickerOpen(true)}
              className="text-xs font-bold text-[var(--admin-accent)] bg-transparent border-none cursor-pointer flex items-center gap-1.5 hover:underline"
            >
              <ImageIcon size={14} /> Select from Gallery
            </button>
          </div>
          
          <input type="file" ref={fileRef} multiple onChange={e => setImageFiles(e.target.files ? Array.from(e.target.files) : [])} className="text-sm w-full mb-4" />

          <div className="flex gap-3 flex-wrap">
            {existingImages.map(url => (
              <div key={url} className="relative group">
                <img src={normalizeImageUrl(url)} className="w-20 h-20 object-cover rounded-lg border border-[var(--admin-border)]" />
                <button type="button" className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setExistingImages(prev => prev.filter(u => u !== url))}>×</button>
              </div>
            ))}
            {imageFiles.map((file, i) => (
              <div key={i} className="relative">
                <img src={URL.createObjectURL(file)} className="w-20 h-20 object-cover rounded-lg opacity-60" />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">New</div>
              </div>
            ))}
          </div>
        </div>

        <MediaPicker
          open={mediaPickerOpen}
          onClose={() => setMediaPickerOpen(false)}
          multiple
          onSelect={(selected) => {
            const urls = selected.map(s => s.url);
            setExistingImages(prev => [...new Set([...prev, ...urls])]);
          }}
          title="Select Event Images"
        />

        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : (initialData?.id ? 'Update Event' : 'Create Event')}</button>
          <button type="button" className="btn-secondary" onClick={() => router.push('/admin/events')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
