'use client';

import { FormEvent, useEffect, useMemo, useState, useRef } from 'react';
import { Search, Plus, Pencil, Trash2, Image as ImageIcon, CreditCard, LayoutGrid, Upload, Loader2 } from 'lucide-react';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';

interface ClassItem {
  id: string;
  title: string;
  subtitle?: string;
  slug: string;
  description: string;
  schedule: string;
  price: number;
  level: string;
  category: string;
  instructor: string;
  duration: number;
  location: string;
  isActive: boolean;
  spotsLeft: number;
  totalSpots: number;
  image?: string;
  segments?: { time: string; name: string; detail: string }[];
}

interface PricingPlan {
  id: string;
  label: string;
  price: number;
  period: string;
  features: string[];
  highlight: boolean;
  order: number;
}

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function AdminClassesPage() {
  const [activeTab, setActiveTab] = useState<'classes' | 'plans'>('classes');
  const [items, setItems] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '', subtitle: '', slug: '', description: '', schedule: '', price: '1500',
    level: 'All Levels', category: 'Grounding', instructor: 'YIPN Instructors',
    duration: '60', location: 'Karen Village, Artisan Studio', isActive: true,
    spotsLeft: '15', totalSpots: '15', image: '', segmentsRaw: '',
  });

  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planForm, setPlanForm] = useState({
    label: '', price: '1500', period: 'per session', features: '', highlight: false, order: '0'
  });

  function msg(text: string, type: 'ok' | 'err' = 'ok') {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  }

  async function loadItems() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/classes');
      if (!res.ok) throw new Error('Failed to load.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to load.', 'err');
    } finally {
      setLoading(false);
    }
  }

  async function loadPlans() {
    setPlansLoading(true);
    try {
      const res = await fetch('/api/admin/pricing-plans');
      if (!res.ok) throw new Error('Failed to load.');
      const data = await res.json();
      setPlans(data.items ?? []);
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to load plans.', 'err');
    } finally {
      setPlansLoading(false);
    }
  }

  useEffect(() => { 
    loadItems();
    loadPlans();
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      return !q || item.title?.toLowerCase().includes(q) || item.instructor?.toLowerCase().includes(q);
    });
  }, [items, search]);

  function resetForm() {
    setEditingId(null);
    setForm({
      title: '', subtitle: '', slug: '', description: '', schedule: '', price: '1500',
      level: 'All Levels', category: 'Grounding', instructor: 'YIPN Instructors',
      duration: '60', location: 'Karen Village, Artisan Studio', isActive: true,
      spotsLeft: '15', totalSpots: '15', image: '', segmentsRaw: '',
    });
    setShowForm(false);
  }

  function startEdit(item: ClassItem) {
    setEditingId(item.id);
    const segs = item.segments?.map(s => `${s.time} | ${s.name} | ${s.detail}`).join('\n') || '';
    setForm({
      title: item.title ?? '', subtitle: item.subtitle ?? '', slug: item.slug ?? '', description: item.description ?? '',
      schedule: item.schedule ?? '', price: String(item.price ?? 1500),
      level: item.level ?? 'All Levels', category: item.category ?? 'Grounding',
      instructor: item.instructor ?? 'YIPN Instructors', duration: String(item.duration ?? 60),
      location: item.location ?? 'Karen Village, Artisan Studio', isActive: item.isActive ?? true,
      spotsLeft: String(item.spotsLeft ?? 15), totalSpots: String(item.totalSpots ?? 15), 
      image: item.image ?? '', segmentsRaw: segs,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'classes');
      
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setForm(p => ({ ...p, image: data.url }));
      msg('Image uploaded!');
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Upload failed', 'err');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.schedule || !form.price) {
      msg('Title, Schedule, and Price are required.', 'err'); return;
    }
    setSaving(true);
    try {
      const segments = form.segmentsRaw.split('\n').filter(l => l.includes('|')).map(l => {
        const [time, name, detail] = l.split('|').map(s => s.trim());
        return { time, name, detail };
      });

      const payload = {
        title: form.title,
        subtitle: form.subtitle,
        description: form.description,
        schedule: form.schedule,
        instructor: form.instructor,
        location: form.location,
        image: form.image,
        isActive: form.isActive,
        price: Number(form.price),
        duration: Number(form.duration),
        spotsLeft: Number(form.spotsLeft),
        totalSpots: Number(form.totalSpots),
        slug: form.slug.trim() || toSlug(form.title),
        segments,
      };

      const res = await fetch('/api/admin/classes', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      if (!res.ok) throw new Error('Save failed.');
      msg(editingId ? 'Class updated!' : 'Class created!');
      resetForm();
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to save.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Permanently delete this class?')) return;
    try {
      const res = await fetch(`/api/admin/classes?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      msg('Class deleted.');
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  }

  function resetPlanForm() {
    setEditingPlanId(null);
    setPlanForm({ label: '', price: '1500', period: 'per session', features: '', highlight: false, order: '0' });
    setShowPlanForm(false);
  }

  function startEditPlan(plan: PricingPlan) {
    setEditingPlanId(plan.id);
    setPlanForm({
      label: plan.label,
      price: String(plan.price),
      period: plan.period,
      features: (plan.features || []).join('\n'),
      highlight: plan.highlight,
      order: String(plan.order || 0)
    });
    setShowPlanForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handlePlanSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...planForm,
        price: Number(planForm.price),
        order: Number(planForm.order),
        features: planForm.features.split('\n').filter(f => f.trim()),
      };
      const res = await fetch('/api/admin/pricing-plans', {
        method: editingPlanId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingPlanId ? { id: editingPlanId, ...payload } : payload),
      });
      if (!res.ok) throw new Error('Save failed.');
      msg(editingPlanId ? 'Plan updated!' : 'Plan created!');
      resetPlanForm();
      await loadPlans();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to save.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePlan(id: string) {
    if (!confirm('Delete this pricing plan?')) return;
    try {
      const res = await fetch(`/api/admin/pricing-plans?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      msg('Plan deleted.');
      await loadPlans();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#8A6240] mb-1.5">Management</p>
          <h1 className="admin-serif text-3xl text-[#1A110B] m-0">Classes & Pricing</h1>
        </div>
        <div className="flex gap-2">
          <button className={`btn-secondary ${activeTab === 'classes' ? 'bg-[#8A6240] text-white border-none' : ''}`} onClick={() => setActiveTab('classes')}><LayoutGrid size={16} /> Classes</button>
          <button className={`btn-secondary ${activeTab === 'plans' ? 'bg-[#8A6240] text-white border-none' : ''}`} onClick={() => setActiveTab('plans')}><CreditCard size={16} /> Pricing Plans</button>
        </div>
      </div>

      {message && (
        <div className={`mb-5 p-3 rounded-xl text-sm font-bold border ${message.type === 'ok' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
          {message.text}
        </div>
      )}

      {activeTab === 'classes' && (
        <>
          {showForm ? (
            <div className="admin-card mb-7 p-6 border-[#E8DCC8]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-base font-bold m-0">{editingId ? 'Edit Class' : 'New Class'}</h2>
                <button className="btn-secondary py-1 px-3 text-xs" onClick={resetForm}>Cancel</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="field-label">Class Title *</label>
                    <input className="field-input" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value, slug: p.slug || toSlug(e.target.value) }))} placeholder="e.g. Vinyasa Flow" />
                  </div>
                  <div>
                    <label className="field-label">Subtitle</label>
                    <input className="field-input" value={form.subtitle} onChange={(e) => setForm(p => ({ ...p, subtitle: e.target.value }))} placeholder="e.g. Ignite. Sweat. Restore." />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="field-label">URL Slug</label>
                    <input className="field-input" value={form.slug} onChange={(e) => setForm(p => ({ ...p, slug: toSlug(e.target.value) }))} placeholder="vinyasa-flow" />
                  </div>
                  <div>
                    <label className="field-label">Schedule *</label>
                    <input className="field-input" value={form.schedule} onChange={(e) => setForm(p => ({ ...p, schedule: e.target.value }))} placeholder="e.g. Every Saturday" />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="field-label">Description</label>
                  <textarea className="field-textarea" rows={3} value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div>
                    <label className="field-label">Price (Ksh)</label>
                    <input type="number" className="field-input" value={form.price} onChange={(e) => setForm(p => ({ ...p, price: e.target.value }))} />
                  </div>
                  <div>
                    <label className="field-label">Duration</label>
                    <input type="number" className="field-input" value={form.duration} onChange={(e) => setForm(p => ({ ...p, duration: e.target.value }))} />
                  </div>
                  <div>
                    <label className="field-label">Total Spots</label>
                    <input type="number" className="field-input" value={form.totalSpots} onChange={(e) => setForm(p => ({ ...p, totalSpots: e.target.value }))} />
                  </div>
                  <div>
                    <label className="field-label">Spots Left</label>
                    <input type="number" className="field-input" value={form.spotsLeft} onChange={(e) => setForm(p => ({ ...p, spotsLeft: e.target.value }))} />
                  </div>
                </div>
                <div className="mb-6">
                  <label className="field-label flex justify-between">Breakdown <span className="text-[10px] opacity-50">Time | Name | Detail</span></label>
                  <textarea className="field-textarea font-mono text-xs" rows={6} value={form.segmentsRaw} onChange={e => setForm(p => ({ ...p, segmentsRaw: e.target.value }))} placeholder="9:00 – 9:10 | Arrival | Settle on mat" />
                </div>
                <div className="mb-6">
                  <label className="field-label flex justify-between">Image <span className="text-[10px] opacity-50 italic">Upload or select from library</span></label>
                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    {form.image ? (
                      <div className="relative w-32 h-32 shrink-0">
                        <img src={normalizeImageUrl(form.image)} className="w-full h-full object-cover rounded-xl border border-[#E8DCC8]" />
                        <button type="button" className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs shadow-lg" onClick={() => setForm(p => ({ ...p, image: '' }))}>×</button>
                      </div>
                    ) : (
                      <div className="w-32 h-32 border-2 border-dashed border-[#E8DCC8] rounded-xl flex flex-col items-center justify-center text-[#8A6240]/40">
                         <ImageIcon size={24} />
                      </div>
                    )}
                    
                    <div className="flex flex-col gap-2 w-full">
                       <div className="flex gap-2">
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-secondary text-[11px] h-10 px-4 flex items-center gap-2 flex-1 justify-center" disabled={uploading}>
                            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} 
                            {uploading ? 'Uploading...' : 'Upload Image'}
                          </button>
                          <button type="button" onClick={() => setMediaPickerOpen(true)} className="btn-secondary text-[11px] h-10 px-4 flex items-center gap-2 flex-1 justify-center">
                            <ImageIcon size={14} /> Library
                          </button>
                       </div>
                       <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
                       <p className="text-[10px] text-[var(--admin-muted)] m-0">Recommended: Square or 16:9 aspect ratio, max 5MB.</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-8 pt-6 border-t border-[#F7F1E1]">
                  <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update Class' : 'Create Class'}</button>
                  <button type="button" className="btn-secondary" onClick={resetForm}>Cancel</button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex justify-end mb-4">
               <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Add Class</button>
            </div>
          )}

          <div className="admin-card mb-6 p-4 border-[#E8DCC8]">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A6240]/50" size={16} />
              <input className="field-input pl-10 w-full" placeholder="Search classes..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          <div className="admin-card overflow-x-auto border-[#E8DCC8]">
            {loading ? (
              <div className="p-20 text-center text-sm">Loading...</div>
            ) : filteredItems.length === 0 ? (
              <div className="p-20 text-center text-sm opacity-50">No classes found.</div>
            ) : (
              <table className="admin-table w-full text-sm">
                <thead>
                  <tr className="bg-[#F7F1E1]/30">
                    <th className="p-4 text-left">Class</th>
                    <th className="p-4 text-left">Schedule</th>
                    <th className="p-4 text-left">Price</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => (
                    <tr key={item.id} className="border-t border-[#E8DCC8] hover:bg-[#F7F1E1]/10">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img src={normalizeImageUrl(item.image)} className="w-10 h-10 object-cover rounded-lg bg-[#F7F1E1]" />
                          <div>
                            <p className="font-bold m-0">{item.title}</p>
                            <p className="text-[10px] opacity-50 m-0">{item.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 opacity-70">{item.schedule}</td>
                      <td className="p-4 font-bold">Ksh {item.price.toLocaleString()}</td>
                      <td className="p-4">
                        <div className="flex gap-2 justify-end">
                          <button className="btn-secondary p-2" onClick={() => startEdit(item)}><Pencil size={14} /></button>
                          <button className="btn-danger p-2 border-none" onClick={() => handleDelete(item.id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <MediaPicker open={mediaPickerOpen} onClose={() => setMediaPickerOpen(false)} onSelect={s => s[0] && setForm(p => ({ ...p, image: s[0].url }))} />
        </>
      )}

      {activeTab === 'plans' && (
        <>
          {showPlanForm ? (
            <div className="admin-card mb-7 p-6 border-[#E8DCC8]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-base font-bold m-0">{editingPlanId ? 'Edit Plan' : 'New Plan'}</h2>
                <button className="btn-secondary py-1 px-3 text-xs" onClick={resetPlanForm}>Cancel</button>
              </div>
              <form onSubmit={handlePlanSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="field-label">Label *</label>
                    <input className="field-input" value={planForm.label} onChange={e => setPlanForm(p => ({ ...p, label: e.target.value }))} placeholder="Monthly Membership" />
                  </div>
                  <div>
                    <label className="field-label">Period</label>
                    <input className="field-input" value={planForm.period} onChange={e => setPlanForm(p => ({ ...p, period: e.target.value }))} placeholder="per month" />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="field-label">Price</label>
                    <input type="number" className="field-input" value={planForm.price} onChange={e => setPlanForm(p => ({ ...p, price: e.target.value }))} />
                  </div>
                  <div>
                    <label className="field-label">Order</label>
                    <input type="number" className="field-input" value={planForm.order} onChange={e => setPlanForm(p => ({ ...p, order: e.target.value }))} />
                  </div>
                  <div className="flex items-center pt-6">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={planForm.highlight} onChange={e => setPlanForm(p => ({ ...p, highlight: e.target.checked }))} /> Highlight</label>
                  </div>
                </div>
                <div className="mb-6">
                  <label className="field-label">Features (one per line)</label>
                  <textarea className="field-textarea" rows={5} value={planForm.features} onChange={e => setPlanForm(p => ({ ...p, features: e.target.value }))} />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Plan'}</button>
                  <button type="button" className="btn-secondary" onClick={resetPlanForm}>Cancel</button>
                </div>
              </form>
            </div>
          ) : (
             <div className="flex justify-end mb-4">
                <button className="btn-primary" onClick={() => setShowPlanForm(true)}><Plus size={16} /> Add Plan</button>
             </div>
          )}

          <div className="admin-card overflow-x-auto border-[#E8DCC8]">
            {plansLoading ? (
              <div className="p-20 text-center text-sm">Loading plans...</div>
            ) : plans.length === 0 ? (
              <div className="p-20 text-center text-sm opacity-50">No plans found.</div>
            ) : (
              <table className="admin-table w-full text-sm">
                <thead>
                  <tr className="bg-[#F7F1E1]/30">
                    <th className="p-4 text-left">Plan</th>
                    <th className="p-4 text-left">Price</th>
                    <th className="p-4 text-left">Period</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.map(plan => (
                    <tr key={plan.id} className="border-t border-[#E8DCC8] hover:bg-[#F7F1E1]/10">
                      <td className="p-4 font-bold">{plan.label} {plan.highlight && <span className="ml-2 text-[10px] bg-[#1A110B] text-white px-2 py-0.5 rounded-full">Popular</span>}</td>
                      <td className="p-4 font-bold">Ksh {plan.price.toLocaleString()}</td>
                      <td className="p-4 opacity-70">{plan.period}</td>
                      <td className="p-4">
                        <div className="flex gap-2 justify-end">
                          <button className="btn-secondary p-2" onClick={() => startEditPlan(plan)}><Pencil size={14} /></button>
                          <button className="btn-danger p-2 border-none" onClick={() => handleDeletePlan(plan.id)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
