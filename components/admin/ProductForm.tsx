'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2 } from 'lucide-react';
import { 
  FormField, 
  Button, 
  Card, 
  ToggleSwitch, 
  RadioPillGroup, 
  UploadZone, 
  useAdminToast,
  RichTextEditor
} from '@/components/admin/ui';
import { createProduct, updateProduct } from '@/lib/admin/actions/products';
import { normalizeImageUrl } from '@/lib/media';
import { Product, ProductVariant } from '@/types/firestore';

const CATEGORIES = [
  { label: 'Apparel', value: 'Apparel' },
  { label: 'Accessories', value: 'Accessories' },
  { label: 'Yoga Gear', value: 'Yoga Gear' },
  { label: 'Wellness', value: 'Wellness' },
  { label: 'Other', value: 'Other' }
];

const STATUS_OPTIONS = [
  { label: 'Published', value: 'published' },
  { label: 'Draft', value: 'draft' }
];

const PRESET_VARIANT_TYPES = ['Size', 'Colour', 'Material', 'Style'];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function ProductForm({ initialData, onSuccess }: { initialData?: Product | null, onSuccess: () => void }) {
  const { showToast } = useAdminToast();
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  
  const [existingImages, setExistingImages] = useState<string[]>(initialData?.images || []);
  const [variantOptions, setVariantOptions] = useState<ProductVariant[]>(
    (initialData?.variants || []).map(v => ({
      label: v.label || '',
      values: v.values || [],
      stock: v.stock || 0
    }))
  );
  const [newVariantType, setNewVariantType] = useState('');

  const [form, setForm] = useState({
    name: initialData?.name || '',
    price: initialData?.price != null ? String(initialData.price) : '',
    comparePrice: initialData?.comparePrice != null ? String(initialData.comparePrice) : '',
    description: initialData?.description || '',
    sku: initialData?.sku || '',
    category: initialData?.category || 'Apparel',
    tags: (initialData?.tags || []).join(', '),
    slug: initialData?.slug || '',
    stock: initialData?.stock != null ? String(initialData.stock) : '',
    status: initialData?.isPublished === false ? 'draft' : 'published',
  });

  const handleFieldChange = (field: string, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (field === 'name' && !initialData?.id) {
      setForm(prev => ({ ...prev, slug: toSlug(value as string) }));
    }
  };

  function addVariantType(type: string) {
    const t = type.trim();
    if (!t) return;
    if (variantOptions.some((v) => v.label?.toLowerCase() === t.toLowerCase())) return;
    setVariantOptions((prev) => [...prev, { label: t, values: [], stock: 0 }]);
    setNewVariantType('');
    setIsDirty(true);
  }

  function removeVariantType(idx: number) {
    setVariantOptions((prev) => prev.filter((_, i) => i !== idx));
    setIsDirty(true);
  }

  function updateVariantValues(idx: number, raw: string) {
    const values = raw.split(',').map((v) => v.trim()).filter(Boolean);
    setVariantOptions((prev) => prev.map((vo, i) => (i === idx ? { ...vo, values } : vo)));
    setIsDirty(true);
  }

  async function handleSubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!form.name.trim() || !form.price) {
      showToast('Name and price are required.', 'error');
      return;
    }
    
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        price: Number(form.price),
        comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
        description: form.description.trim(),
        sku: form.sku.trim(),
        category: form.category,
        tags: form.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
        slug: form.slug.trim() || toSlug(form.name),
        stock: form.stock !== '' ? Number(form.stock) : null,
        isPublished: form.status === 'published',
        images: existingImages,
        variants: variantOptions,
      };

      if (initialData?.id) {
        await updateProduct(initialData.id, payload as any);
        showToast('Product updated successfully', 'success');
      } else {
        await createProduct(payload as any);
        showToast('Product created successfully', 'success');
      }
      
      setIsDirty(false);
      onSuccess();
    } catch (err) {
      showToast('Failed to save product', 'error');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 pb-24">
      <Card className="p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField 
              label="Product Name" 
              required
              value={form.name} 
              onChange={(e) => handleFieldChange('name', e.target.value)} 
              placeholder="e.g. YIPN Wellness Hoodie"
            />
            <div className="space-y-1">
              <FormField 
                label="URL Slug" 
                value={form.slug} 
                onChange={(e) => handleFieldChange('slug', toSlug(e.target.value))} 
                placeholder="yipn-wellness-hoodie"
              />
              <p className="text-[11px] text-[var(--color-muted)] px-1">
                yogaintheparknairobi.com/shop/{form.slug || '...'}
              </p>
            </div>
          </div>

          <RichTextEditor 
            label="Description" 
            content={form.description} 
            onChange={(v) => handleFieldChange('description', v)} 
            placeholder="Full product description and care instructions..."
            minHeight={300}
          />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 border-t border-[var(--color-pale)] pt-8">
            <FormField 
              type="number" 
              label="Price (KES)" 
              required
              value={form.price} 
              onChange={(e) => handleFieldChange('price', e.target.value)} 
              placeholder="2500"
            />
            <FormField 
              type="number" 
              label="Compare-at Price" 
              value={form.comparePrice} 
              onChange={(e) => handleFieldChange('comparePrice', e.target.value)} 
              placeholder="3000"
              helperText="Shows as strikethrough"
            />
            <FormField 
              label="SKU" 
              value={form.sku} 
              onChange={(e) => handleFieldChange('sku', e.target.value)} 
              placeholder="YIPN-HOOD-001"
            />
            <FormField 
              type="number" 
              label="Stock Qty" 
              value={form.stock} 
              onChange={(e) => handleFieldChange('stock', e.target.value)} 
              placeholder="Unlimited"
              helperText="Leave empty if unlimited"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 border-t border-[var(--color-pale)] pt-8">
            <div className="space-y-4">
              <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Category</label>
              <RadioPillGroup 
                options={CATEGORIES} 
                value={form.category} 
                onChange={(v) => handleFieldChange('category', v)} 
              />
            </div>
            <div className="space-y-4">
              <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Visibility Status</label>
              <RadioPillGroup 
                options={STATUS_OPTIONS} 
                value={form.status} 
                onChange={(v) => handleFieldChange('status', v as any)} 
              />
            </div>
          </div>

          <div className="space-y-6 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Product Variants</label>
            <p className="text-[13px] text-[var(--color-muted)]">Add options like Size, Colour, or Material.</p>
            
            <div className="space-y-4">
              {variantOptions.map((vo, i) => (
                <div key={i} className="bg-[var(--color-light-cream)] p-6 rounded-xl border border-[var(--color-pale)] relative group/var">
                  <button 
                    type="button"
                    onClick={() => removeVariantType(i)}
                    className="absolute top-4 right-4 text-[var(--color-alert)] p-1 hover:bg-white rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="font-bold text-[14px] text-[var(--color-dark)] pt-2">{vo.label}</div>
                    <div className="md:col-span-2">
                      <FormField 
                        label="Values (comma separated)" 
                        value={(vo.values || []).join(', ')} 
                        onChange={(e) => updateVariantValues(i, e.target.value)} 
                        placeholder="e.g. Small, Medium, Large"
                      />
                      <div className="flex flex-wrap gap-2 mt-3">
                        {(vo.values || []).map((v, vi) => (
                          <span key={vi} className="bg-[var(--color-white)] border border-[var(--color-pale)] px-2.5 py-1 rounded-full text-[11px] font-medium text-[var(--color-tan)] uppercase tracking-wider">
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 items-end bg-[var(--color-cream)] p-4 rounded-xl border border-dashed border-[var(--color-pale)]">
              <div className="flex-1 min-w-[200px]">
                <FormField 
                  label="Add Variant Type" 
                  value={newVariantType} 
                  onChange={e => setNewVariantType(e.target.value)} 
                  placeholder="e.g. Size..."
                />
              </div>
              <Button type="button" variant="primary" onClick={() => addVariantType(newVariantType)}>Add</Button>
              <div className="flex items-center gap-2 pb-3">
                <span className="text-[11px] text-[var(--color-muted)] uppercase font-bold px-2">Presets:</span>
                {PRESET_VARIANT_TYPES.filter(t => !variantOptions.some(v => v.label === t)).map(t => (
                  <button 
                    key={t} 
                    type="button"
                    onClick={() => addVariantType(t)}
                    className="text-[12px] text-[var(--color-tan)] hover:text-[var(--color-dark)] font-medium transition-colors"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Product Media</label>
            <UploadZone 
              onFiles={async (files) => {
                const file = files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append('file', file);
                formData.append('folder', 'products');
                try {
                  const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
                  const data = await res.json();
                  if (res.ok) {
                    setExistingImages(prev => [...prev, data.url]);
                    setIsDirty(true);
                  }
                } catch (err) {
                  showToast('Upload failed', 'error');
                }
              }}
              className="h-32"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {existingImages.map((url) => (
                <div key={url} className="relative aspect-square group rounded-lg overflow-hidden border border-[var(--color-pale)]">
                  <img src={normalizeImageUrl(url)} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="Product" />
                  <button 
                    type="button" 
                    className="absolute top-1 right-1 p-1 bg-white/90 text-[var(--color-alert)] rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                    onClick={() => {
                      setExistingImages(prev => prev.filter(u => u !== url));
                      setIsDirty(true);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </form>
      </Card>

      <div className="fixed bottom-0 left-0 lg:left-[220px] right-0 bg-[var(--color-white)] border-t border-[var(--color-pale)] px-4 lg:px-8 py-4 flex items-center justify-between z-30 animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center gap-2">
          {isDirty ? (
            <div className="flex items-center gap-2 text-[12px] text-[var(--color-tan)]">
              <div className="w-2 h-2 rounded-full bg-[var(--color-accent)] animate-pulse" />
              Unsaved changes detected
            </div>
          ) : (
            <div className="text-[12px] text-[var(--color-muted)]">All changes saved</div>
          )}
        </div>
        <div className="flex gap-4">
          <Button variant="ghost" onClick={onSuccess}>Cancel</Button>
          <Button 
            variant="primary" 
            icon={<Save size={18} />} 
            loading={saving}
            onClick={() => handleSubmit()}
          >
            {initialData?.id ? 'Save Changes' : 'Create Product'}
          </Button>
        </div>
      </div>
    </div>
  );
}
