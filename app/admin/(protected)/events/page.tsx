'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Search, Plus, Pencil, Trash2, CalendarX2, Image as ImageIcon } from 'lucide-react';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';

/* ─── Types ─────────────────────────────────────── */
type PriceTier = { label: string; amount: number };

type YIPNEvent = {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  locationDetail?: string;
  type: 'class' | 'workshop' | 'retreat' | 'meditation' | 'festival';
  capacity: number;
  registered: number;
  prices: PriceTier[];
  instructor: string;
  images: string[];
  tags: string[];
  featured?: boolean;
  externalLink?: string;
  useExternalLink?: boolean;
  includes: string[];
  isActive: boolean;
};

const EVENT_TYPES = ['class', 'workshop', 'retreat', 'meditation', 'festival'];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');


/* ─── Component ──────────────────────────────────── */
export default function AdminEventsPage() {
  const [items, setItems] = useState<YIPNEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    subtitle: '',
    description: '',
    date: '',
    endDate: '',
    time: '',
    location: '',
    locationDetail: '',
    type: 'class',
    capacity: '50',
    registered: '0',
    instructor: 'YIPN Team',
    tags: '',
    featured: false,
    externalLink: '',
    useExternalLink: false,
    includes: '',
    isActive: true,
  });

  const [prices, setPrices] = useState<PriceTier[]>([]);
  const [newPriceLabel, setNewPriceLabel] = useState('');
  const [newPriceAmount, setNewPriceAmount] = useState('');

  function msg(text: string, type: 'ok' | 'err' = 'ok') {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  }

  async function loadItems() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/events');
      if (!res.ok) throw new Error('Failed to load.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to load.', 'err');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      const bySearch = !q || item.title?.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q);
      const byType = typeFilter === 'all' || item.type === typeFilter;
      return bySearch && byType;
    });
  }, [items, search, typeFilter]);

  function resetForm() {
    setEditingId(null);
    setForm({
      title: '', slug: '', subtitle: '', description: '', date: '', endDate: '', time: '',
      location: '', locationDetail: '', type: 'class', capacity: '50', registered: '0',
      instructor: 'YIPN Team', tags: '', featured: false, externalLink: '', useExternalLink: false, includes: '', isActive: true,
    });
    setPrices([]);
    setImageFiles([]);
    setExistingImages([]);
    setShowForm(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  function startEdit(item: YIPNEvent) {
    setEditingId(item.id);
    setForm({
      title: item.title ?? '',
      slug: item.slug ?? '',
      subtitle: item.subtitle ?? '',
      description: item.description ?? '',
      date: item.date ?? '',
      endDate: item.endDate ?? '',
      time: item.time ?? '',
      location: item.location ?? '',
      locationDetail: item.locationDetail ?? '',
      type: item.type ?? 'class',
      capacity: String(item.capacity ?? 50),
      registered: String(item.registered ?? 0),
      instructor: item.instructor ?? 'YIPN Team',
      tags: (item.tags ?? []).join(', '),
      featured: item.featured ?? false,
      externalLink: item.externalLink ?? '',
      useExternalLink: item.useExternalLink ?? false,
      includes: (item.includes ?? []).join(', '),
      isActive: item.isActive ?? true,
    });
    setPrices(item.prices ?? []);
    setExistingImages(item.images ?? []);
    setImageFiles([]);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

      const payload = {
        ...form,
        capacity: Number(form.capacity),
        registered: Number(form.registered),
        prices,
        images: allImages,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        includes: form.includes.split(',').map(t => t.trim()).filter(Boolean),
        slug: form.slug.trim() || toSlug(form.title),
      };

      const res = await fetch('/api/admin/events', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      if (!res.ok) throw new Error('Save failed.');
      msg(editingId ? 'Event updated!' : 'Event created!');
      resetForm();
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to save.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Permanently delete this event?')) return;
    try {
      const res = await fetch(`/api/admin/events?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      msg('Event deleted.');
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Management
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Events</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Schedule and manage wellness festivals, workshops, and retreats.
          </p>
        </div>
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} />
          Add Event
        </button>
      </div>

      {message ? (
        <div style={{ marginBottom: 20, padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 500, background: message.type === 'ok' ? '#ecfdf5' : '#fff1f0', color: message.type === 'ok' ? '#047857' : '#c0392b', border: `1px solid ${message.type === 'ok' ? '#a7f3d0' : '#fcc'}` }}>
          {message.text}
        </div>
      ) : null}

      {showForm ? (
        <div className="admin-card" style={{ marginBottom: 28, padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--admin-text)', margin: 0 }}>
              {editingId ? 'Edit Event' : 'New Event'}
            </h2>
            <button className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12 }} onClick={resetForm}>Cancel</button>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
              <div>
                <label className="field-label">Event Title *</label>
                <input className="field-input" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value, slug: p.slug || toSlug(e.target.value) }))} />
              </div>
              <div>
                <label className="field-label">URL Slug</label>
                <input className="field-input" value={form.slug} onChange={(e) => setForm(p => ({ ...p, slug: toSlug(e.target.value) }))} />
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="field-label">Subtitle (Short catchphrase)</label>
              <input className="field-input" value={form.subtitle} onChange={(e) => setForm(p => ({ ...p, subtitle: e.target.value }))} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="field-label">Description</label>
              <textarea className="field-textarea" rows={4} value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 14 }}>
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
              <div>
                <label className="field-label">Location *</label>
                <input className="field-input" value={form.location} onChange={(e) => setForm(p => ({ ...p, location: e.target.value }))} />
              </div>
              <div>
                <label className="field-label">Location Detail (Nairobi, etc.)</label>
                <input className="field-input" value={form.locationDetail} onChange={(e) => setForm(p => ({ ...p, locationDetail: e.target.value }))} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 14 }}>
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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', paddingBottom: 10 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm(p => ({ ...p, featured: e.target.checked }))} /> Featured?
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.useExternalLink} onChange={(e) => setForm(p => ({ ...p, useExternalLink: e.target.checked }))} /> Use External Link?
                </label>
              </div>
            </div>

            {form.useExternalLink && (
              <div style={{ marginBottom: 14 }}>
                <label className="field-label">External Ticket Link (e.g. KenyaBuzz, M-Tiketi)</label>
                <input className="field-input" value={form.externalLink} onChange={(e) => setForm(p => ({ ...p, externalLink: e.target.value }))} placeholder="https://..." />
              </div>
            )}

            <div style={{ marginBottom: 24, padding: 16, border: '1px solid var(--admin-border)', borderRadius: 12 }}>
              <p className="field-label" style={{ marginBottom: 10 }}>Pricing Options</p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input className="field-input" placeholder="Label (e.g. Regular)" value={newPriceLabel} onChange={e => setNewPriceLabel(e.target.value)} />
                <input type="number" className="field-input" placeholder="Amount (Ksh)" value={newPriceAmount} onChange={e => setNewPriceAmount(e.target.value)} />
                <button type="button" className="btn-secondary" onClick={addPrice}>Add</button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {prices.map((p, i) => (
                  <div key={i} className="badge badge-accent" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {p.label}: Ksh {p.amount}
                    <button type="button" onClick={() => removePrice(i)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 14 }}>×</button>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: 22, marginBottom: 24 }}>
              <label className="field-label">Includes (comma separated)</label>
              <input className="field-input" value={form.includes} onChange={e => setForm(p => ({ ...p, includes: e.target.value }))} placeholder="Yoga session, Goodie bag, Lunch" />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label className="field-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                Images
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  style={{ fontSize: 11, fontWeight: 700, color: 'var(--admin-accent)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  <ImageIcon size={14} /> Select from Gallery
                </button>
              </label>
              
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                <input type="file" ref={fileRef} multiple onChange={e => setImageFiles(e.target.files ? Array.from(e.target.files) : [])} style={{ fontSize: 13 }} />
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                {existingImages.map(url => (
                  <div key={url} style={{ position: 'relative' }}>
                    <img src={normalizeImageUrl(url)} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--admin-border)' }} />
                    <button type="button" style={{ position: 'absolute', top: -5, right: -5, borderRadius: '50%', background: 'red', color: 'white', border: 'none', width: 20, height: 20, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }} onClick={() => setExistingImages(prev => prev.filter(u => u !== url))}>×</button>
                  </div>
                ))}
                {imageFiles.map((file, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img src={URL.createObjectURL(file)} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, opacity: 0.6 }} />
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#000', fontWeight: 700 }}>New</div>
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

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Event'}</button>
              <button type="button" className="btn-secondary" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="admin-card mb-6 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] pointer-events-none" size={16} />
            <input className="field-input pl-10" placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="field-select w-full sm:w-auto" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All event types</option>
            {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="empty-state"><p>Loading events...</p></div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <CalendarX2 size={40} className="text-[var(--admin-accent)] mb-4 opacity-80" />
            <p className="font-bold text-[var(--admin-text)] mb-1">No events found</p>
            <p className="text-sm text-[var(--admin-muted)] mb-4">You haven't scheduled any events yet.</p>
            {items.length === 0 && <button className="btn-primary" onClick={() => setShowForm(true)}>Schedule First Event</button>}
          </div>
        ) : (
          <table className="admin-table w-full whitespace-nowrap">
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Location</th>
                <th>Pricing</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item.id}>
                  <td>
                     <p className="font-semibold text-[13.5px] m-0">{item.title}</p>
                     <p className="text-[11px] text-[var(--admin-muted)] uppercase tracking-wider mt-1">{item.type}</p>
                  </td>
                  <td className="text-sm">
                    <div className="flex items-center gap-1.5"><Calendar size={14} className="text-[var(--admin-muted)]" /> {item.date}</div>
                  </td>
                  <td className="text-[13px]">{item.location}</td>
                  <td>
                    {item.prices.length > 0 ? (
                      <span className="badge badge-gray">{item.prices.length} tiers</span>
                    ) : (
                      <span className="text-[12px] text-[var(--admin-muted)]">—</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${item.isActive ? 'badge-green' : 'badge-gray'}`}>
                      {item.isActive ? 'Active' : 'Draft'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2 justify-end">
                      <button className="btn-secondary px-3 py-1.5" onClick={() => startEdit(item)} title="Edit"><Pencil size={14} /></button>
                      <button className="btn-danger border-none px-3 py-1.5" onClick={() => handleDelete(item.id)} title="Delete"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
