'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBag, Search, Plus, Pencil, Trash2, PackageSearch } from 'lucide-react';

/* ─── Types ─────────────────────────────────────── */
type VariantOption = { label: string; values: string[] };
type RawVariantOption = { label?: string; name?: string; values?: unknown[]; options?: unknown[] };

type Product = {
  id: string;
  name: string;
  price: number;
  comparePrice?: number | null;
  description?: string;
  sku?: string;
  category?: string;
  tags?: string[];
  images?: string[];
  variants?: VariantOption[];
  stock?: number | null;
  isPublished?: boolean;
  slug?: string;
};

const CATEGORIES = ['Apparel', 'Accessories', 'Yoga Gear', 'Wellness', 'Books', 'Events', 'Digital', 'Other'];

const PRESET_VARIANT_TYPES = ['Size', 'Colour', 'Custom Text', 'Material', 'Style'];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

import { normalizeImageUrl } from '@/lib/media';

function normalizeVariantOptions(raw: unknown): VariantOption[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, i) => {
    const v = item as RawVariantOption;
    const label = (v.label ?? v.name ?? `Option ${i + 1}`).trim();
    const values = Array.isArray(v.values) ? v.values : Array.isArray(v.options) ? v.options : [];
    return { label, values: values.map((value: unknown) => String(value).trim()).filter(Boolean) };
  }).filter((v) => v.label.length > 0);
}

/* ─── Component ──────────────────────────────────── */
export default function AdminShopPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([]);
  const [newVariantType, setNewVariantType] = useState('');

  const [form, setForm] = useState({
    name: '',
    price: '',
    comparePrice: '',
    description: '',
    sku: '',
    category: '',
    tags: '',
    slug: '',
    stock: '',
    isPublished: true,
  });

  function msg(text: string, type: 'ok' | 'err' = 'ok') {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  }

  async function loadItems() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/products');
      if (!res.ok) throw new Error('Failed to load.');
      const data = await res.json();
      setItems((data.items ?? []).map((item: Product & { variants?: unknown; imageUrl?: string }) => ({
        ...item,
        images: item.images?.length ? item.images : (item.imageUrl ? [item.imageUrl] : []),
        variants: normalizeVariantOptions(item.variants),
      })));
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
      const bySearch = !q || item.name?.toLowerCase().includes(q) || item.sku?.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q);
      const byCat = catFilter === 'all' || (item.category ?? '') === catFilter;
      const byStatus = statusFilter === 'all' || (statusFilter === 'published' ? item.isPublished : !item.isPublished);
      return bySearch && byCat && byStatus;
    });
  }, [items, search, catFilter, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setForm({ name: '', price: '', comparePrice: '', description: '', sku: '', category: '', tags: '', slug: '', stock: '', isPublished: true });
    setVariantOptions([]);
    setImageFiles([]);
    setExistingImages([]);
    setShowForm(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  function startEdit(item: Product) {
    setEditingId(item.id);
    setForm({
      name: item.name ?? '',
      price: item.price != null ? String(item.price) : '',
      comparePrice: item.comparePrice != null ? String(item.comparePrice) : '',
      description: item.description ?? '',
      sku: item.sku ?? '',
      category: item.category ?? '',
      tags: (item.tags ?? []).join(', '),
      slug: item.slug ?? '',
      stock: item.stock != null ? String(item.stock) : '',
      isPublished: item.isPublished ?? true,
    });
    setVariantOptions(normalizeVariantOptions(item.variants));
    setExistingImages(item.images ?? []);
    setImageFiles([]);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Variant helpers ──
  function addVariantType(type: string) {
    const t = type.trim();
    if (!t) return;
    if (variantOptions.some((v) => v.label.toLowerCase() === t.toLowerCase())) return;
    setVariantOptions((prev) => [...prev, { label: t, values: [] }]);
    setNewVariantType('');
  }

  function removeVariantType(idx: number) {
    setVariantOptions((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateVariantValues(idx: number, raw: string) {
    const values = raw.split(',').map((v) => v.trim()).filter(Boolean);
    setVariantOptions((prev) => prev.map((vo, i) => (i === idx ? { ...vo, values } : vo)));
  }

  // ── Image helpers ──
  function removeExistingImage(url: string) {
    setExistingImages((prev) => prev.filter((u) => u !== url));
  }

  async function uploadImages(): Promise<string[]> {
    const urls: string[] = [];
    for (const file of imageFiles) {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'products');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Upload failed.');
      urls.push(data.url);
    }
    return urls;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    if (!form.name.trim() || isNaN(price) || price <= 0) {
      msg('Name and a valid price are required.', 'err'); return;
    }
    setSaving(true);
    try {
      const newImageUrls = imageFiles.length > 0 ? await uploadImages() : [];
      const allImages = [...existingImages, ...newImageUrls];

      const payload = {
        name: form.name.trim(),
        price,
        comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
        description: form.description.trim(),
        sku: form.sku.trim(),
        category: form.category || 'Other',
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        slug: (form.slug.trim() || toSlug(form.name)).trim(),
        stock: form.stock !== '' ? Number(form.stock) : null,
        isPublished: form.isPublished,
        images: allImages,
        variants: variantOptions,
      };

      const res = await fetch('/api/admin/products', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Save failed.');
      msg(editingId ? 'Product updated!' : 'Product created!');
      resetForm();
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Failed to save.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Permanently delete this product?')) return;
    try {
      const res = await fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      msg('Product deleted.');
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  }

  async function togglePublish(item: Product) {
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isPublished: !item.isPublished }),
      });
      if (!res.ok) throw new Error('Update failed.');
      msg(item.isPublished ? 'Set to draft.' : 'Published!');
      await loadItems();
    } catch (err) {
      msg(err instanceof Error ? err.message : 'Update failed.', 'err');
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Commerce
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Shop</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Manage products, variants, pricing and inventory.
          </p>
        </div>
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} />
          Add Product
        </button>
      </div>

      {message ? (
        <div style={{ marginBottom: 20, padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 500, background: message.type === 'ok' ? '#ecfdf5' : '#fff1f0', color: message.type === 'ok' ? '#047857' : '#c0392b', border: `1px solid ${message.type === 'ok' ? '#a7f3d0' : '#fcc'}` }}>
          {message.text}
        </div>
      ) : null}

      {/* Product Form */}
      {showForm ? (
        <div className="admin-card" style={{ marginBottom: 28, padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--admin-text)', margin: 0 }}>
              {editingId ? 'Edit Product' : 'New Product'}
            </h2>
            <button className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12 }} onClick={resetForm}>Cancel</button>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Section: Core */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)', marginBottom: 14 }}>Core Info</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <label className="field-label">Product Name *</label>
                  <input className="field-input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value, slug: p.slug || toSlug(e.target.value) }))} placeholder="e.g. YIPN Wellness Hoodie" />
                </div>
                <div>
                  <label className="field-label">URL Slug</label>
                  <input className="field-input" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: toSlug(e.target.value) }))} placeholder="yipn-wellness-hoodie" />
                </div>
              </div>
              <div>
                <label className="field-label">Description</label>
                <textarea className="field-textarea" rows={4} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Full product description…" />
              </div>
            </div>

            {/* Section: Pricing */}
            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: 22, marginBottom: 24 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)', marginBottom: 14 }}>Pricing & Inventory</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }}>
                <div>
                  <label className="field-label">Price (Ksh) *</label>
                  <input type="number" min={0} step="0.01" className="field-input" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} placeholder="2500" />
                </div>
                <div>
                  <label className="field-label">Compare-at Price</label>
                  <input type="number" min={0} step="0.01" className="field-input" value={form.comparePrice} onChange={(e) => setForm((p) => ({ ...p, comparePrice: e.target.value }))} placeholder="3000 (original)" />
                </div>
                <div>
                  <label className="field-label">SKU</label>
                  <input className="field-input" value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} placeholder="YIPN-HOOD-001" />
                </div>
                <div>
                  <label className="field-label">Stock Qty</label>
                  <input type="number" min={0} className="field-input" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))} placeholder="Leave empty = unlimited" />
                </div>
              </div>
            </div>

            {/* Section: Organisation */}
            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: 22, marginBottom: 24 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)', marginBottom: 14 }}>Organisation</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label className="field-label">Category</label>
                  <select className="field-select" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                    <option value="">Select category</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="field-label">Tags (comma separated)</label>
                  <input className="field-input" value={form.tags} onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))} placeholder="yoga, wellness, organic" />
                </div>
              </div>
            </div>

            {/* Section: Variants */}
            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: 22, marginBottom: 24 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)', marginBottom: 6 }}>Variants</p>
              <p style={{ fontSize: 12.5, color: 'var(--admin-muted)', marginBottom: 14 }}>Add option types like Size, Colour, or Custom Text. Customers fill these in when ordering.</p>

              {variantOptions.map((vo, i) => (
                <div key={i} style={{ marginBottom: 12, padding: '14px 16px', background: 'var(--admin-surface)', borderRadius: 10, border: '1px solid var(--admin-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--admin-text)', margin: 0 }}>{vo.label}</p>
                    <button type="button" className="btn-danger" style={{ padding: '3px 10px', fontSize: 11 }} onClick={() => removeVariantType(i)}>Remove</button>
                  </div>
                  {vo.label.toLowerCase().includes('text') ? (
                    <p style={{ fontSize: 12, color: 'var(--admin-muted)' }}>
                      ✏️ Customers will type their own text (e.g. name to print on sweater). No values needed.
                    </p>
                  ) : (
                    <div>
                      <label className="field-label" style={{ fontSize: 11 }}>Values (comma separated)</label>
                      <input
                        className="field-input"
                        value={vo.values.join(', ')}
                        onChange={(e) => updateVariantValues(i, e.target.value)}
                        placeholder={vo.label === 'Size' ? 'XS, S, M, L, XL, XXL' : vo.label === 'Colour' ? 'Black, White, Navy, Forest Green' : 'Option 1, Option 2'}
                      />
                      {vo.values.length > 0 ? (
                        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {vo.values.map((v, vi) => (
                            <span key={vi} className="badge badge-accent">{v}</span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              ))}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 0, border: '1.5px solid var(--admin-border)', borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
                  <input
                    className="field-input"
                    style={{ border: 'none', borderRadius: 0, minWidth: 160 }}
                    value={newVariantType}
                    onChange={(e) => setNewVariantType(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addVariantType(newVariantType); }}}
                    placeholder="e.g. Size, Colour, Custom Text…"
                  />
                  <button
                    type="button"
                    onClick={() => addVariantType(newVariantType)}
                    style={{ padding: '9px 14px', background: 'var(--admin-surface)', border: 'none', borderLeft: '1.5px solid var(--admin-border)', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: 'var(--admin-text-light)', fontFamily: "'DM Sans', sans-serif", whiteSpace: 'nowrap' }}
                  >
                    Add
                  </button>
                </div>
                <span style={{ fontSize: 12, color: 'var(--admin-muted)' }}>or</span>
                {PRESET_VARIANT_TYPES.filter((t) => !variantOptions.some((v) => v.label.toLowerCase() === t.toLowerCase())).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="badge badge-gray"
                    style={{ cursor: 'pointer', border: '1px dashed #d1d5db', background: '#f9fafb' }}
                    onClick={() => addVariantType(t)}
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Section: Images */}
            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: 22, marginBottom: 24 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--admin-muted)', marginBottom: 14 }}>Product Images</p>

              {existingImages.length > 0 ? (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                  {existingImages.map((url) => (
                    <div key={url} style={{ position: 'relative', border: '1px solid var(--admin-border)', borderRadius: 8, overflow: 'hidden' }}>
                      <img src={normalizeImageUrl(url)} alt="" style={{ width: 90, height: 90, objectFit: 'cover', display: 'block' }} />
                      <button
                        type="button"
                        onClick={() => removeExistingImage(url)}
                        style={{ position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}
                      >×</button>
                    </div>
                  ))}
                </div>
              ) : null}

              <label className="field-label">Upload new images</label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setImageFiles(e.target.files ? Array.from(e.target.files) : [])}
                style={{ fontSize: 13, color: 'var(--admin-text-light)' }}
              />
              {imageFiles.length > 0 ? (
                <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {imageFiles.map((f, i) => (
                    <img key={i} src={URL.createObjectURL(f)} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--admin-border)' }} />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Section: Status */}
            <div style={{ borderTop: '1px solid var(--admin-border)', paddingTop: 22, marginBottom: 22, display: 'flex', alignItems: 'center', gap: 16 }}>
              <label className="toggle-wrap" style={{ cursor: 'pointer' }}>
                <label className="toggle">
                  <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))} />
                  <span className="toggle-slider" />
                </label>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--admin-text-light)' }}>
                  {form.isPublished ? 'Published — visible on site' : 'Draft — hidden from customers'}
                </span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
              <button type="button" className="btn-secondary" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Filters + search */}
      <div className="admin-card mb-6 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] pointer-events-none" size={16} />
            <input className="field-input pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" />
          </div>
          <select className="field-select w-full sm:w-auto" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="field-select w-full sm:w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Products table */}
      <div className="admin-card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div className="empty-state"><p>Loading products…</p></div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <PackageSearch size={40} className="text-[var(--admin-accent)] mb-4 opacity-80" />
            <p style={{ fontWeight: 700, color: 'var(--admin-text)', marginBottom: 6 }}>No products found</p>
            <p style={{ fontSize: 13, color: 'var(--admin-muted)', marginBottom: 18 }}>
              {items.length === 0 ? 'Add your first product to get started.' : 'Try adjusting your filters.'}
            </p>
            {items.length === 0 ? <button className="btn-primary" onClick={() => setShowForm(true)}>Add first product</button> : null}
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: 56 }}></th>
                <th>Product</th>
                <th>Price</th>
                <th>Variants</th>
                <th>Stock</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.images?.[0] ? (
                      <img src={normalizeImageUrl(item.images[0])} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--admin-border)' }} loading="lazy" />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-muted)]">
                        <ShoppingBag size={20} />
                      </div>
                    )}
                  </td>
                  <td>
                    <p style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--admin-text)', margin: 0 }}>{item.name}</p>
                    <p style={{ fontSize: 11.5, color: 'var(--admin-muted)', margin: '2px 0 0' }}>
                      {item.category ? <span className="badge badge-gray" style={{ marginRight: 4 }}>{item.category}</span> : null}
                      {item.sku ? <span style={{ fontSize: 11 }}>SKU: {item.sku}</span> : null}
                    </p>
                  </td>
                  <td>
                    <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--admin-text)', margin: 0 }}>Ksh {item.price.toLocaleString()}</p>
                    {item.comparePrice && item.comparePrice > item.price && (
                      <p style={{ fontSize: 11.5, color: 'var(--admin-muted)', textDecoration: 'line-through', margin: '1px 0 0' }}>Ksh {item.comparePrice.toLocaleString()}</p>
                    )}
                  </td>
                  <td>
                    {(item.variants ?? []).length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {item.variants!.map((v) => (
                          <span key={v.label} className="badge badge-accent" title={(v.values ?? []).join(', ')}>{v.label}</span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--admin-muted)' }}>—</span>
                    )}
                  </td>
                  <td>
                    {item.stock == null ? (
                      <span style={{ fontSize: 12, color: 'var(--admin-muted)' }}>∞ Unlimited</span>
                    ) : item.stock === 0 ? (
                      <span className="badge" style={{ background: '#fff1f0', color: '#c0392b' }}>Out of stock</span>
                    ) : (
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{item.stock}</span>
                    )}
                  </td>
                  <td>
                    <button
                      onClick={() => togglePublish(item)}
                      className={`badge ${item.isPublished ? 'badge-green' : 'badge-gray'}`}
                      style={{ cursor: 'pointer', border: 'none', fontFamily: "'DM Sans', sans-serif' " }}
                      title="Click to toggle"
                    >
                      {item.isPublished ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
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

      <p style={{ marginTop: 12, fontSize: 12, color: 'var(--admin-muted)', textAlign: 'right' }}>
        {filteredItems.length} of {items.length} product{items.length !== 1 ? 's' : ''}
      </p>
    </div>
  );
}