'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Image as ImageIcon, Save, Trash2, X } from 'lucide-react';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';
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
import { formatDateForInput } from '@/lib/utils';
import { updateEvent, createEvent } from '@/lib/admin/actions/events';
import { YIPNEvent, PricingTier } from '@/types/firestore';

const EVENT_TYPES = [
  { label: 'Class', value: 'class' },
  { label: 'Workshop', value: 'workshop' },
  { label: 'Festival', value: 'festival' }
];

const STATUS_OPTIONS = [
  { label: 'Active', value: 'Active' },
  { label: 'Draft', value: 'Draft' },
  { label: 'Done', value: 'Done' }
];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function EventForm({ initialData }: { initialData?: YIPNEvent }) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  
  const [existingImages, setExistingImages] = useState<string[]>(initialData?.images || []);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const [form, setForm] = useState({
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    subtitle: initialData?.subtitle || '',
    description: initialData?.description || '',
    date: formatDateForInput(initialData?.date),
    endDate: formatDateForInput(initialData?.endDate),
    time: initialData?.time || '',
    location: initialData?.location || '',
    locationDetail: initialData?.locationDetail || '',
    type: initialData?.type || 'class',
    capacity: String(initialData?.totalTickets || 50),
    registered: String(initialData?.ticketsSold || 0),
    instructor: initialData?.instructor || 'YIPN Team',
    tags: (initialData?.tags || []).join(', '),
    featured: initialData?.isFeatured ?? initialData?.featured ?? false,
    externalUrl: initialData?.externalUrl ?? initialData?.externalLink ?? '',
    useExternalLink: initialData?.useExternalLink ?? false,
    includes: (initialData?.includes || []).join(', '),
    status: (initialData?.status || 'Draft') as 'Active' | 'Draft' | 'Done',
  });

  const [prices, setPrices] = useState<PricingTier[]>(initialData?.pricingOptions || initialData?.prices || []);
  const [newPriceLabel, setNewPriceLabel] = useState('');
  const [newPriceAmount, setNewPriceAmount] = useState('');
  const [newPriceCapacity, setNewPriceCapacity] = useState('');

  function addPrice() {
    const amount = Number(newPriceAmount);
    const capacity = newPriceCapacity ? Number(newPriceCapacity) : undefined;
    if (!newPriceLabel.trim() || isNaN(amount)) return;
    setPrices([...prices, { label: newPriceLabel.trim(), amount, capacity }]);
    setNewPriceLabel('');
    setNewPriceAmount('');
    setNewPriceCapacity('');
    setIsDirty(true);
  }

  function removePrice(idx: number) {
    setPrices(prices.filter((_, i) => i !== idx));
    setIsDirty(true);
  }

  const handleFieldChange = (field: string, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (field === 'title' && !initialData?.id) {
      setForm(prev => ({ ...prev, slug: toSlug(value as string) }));
    }
  };

  async function handleSubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!form.title.trim() || !form.date || !form.time || !form.location) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }
    
    setSaving(true);
    try {
      const payload = {
        ...form,
        totalTickets: Number(form.capacity),
        ticketsSold: Number(form.registered),
        pricingOptions: prices,
        images: existingImages,
        tags: form.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
        includes: form.includes.split(',').map((t: string) => t.trim()).filter(Boolean),
        slug: form.slug.trim() || toSlug(form.title),
        isActive: form.status === 'Active',
        ticketPrice: prices[0]?.amount || 0,
        isFeatured: form.featured,
        externalUrl: form.externalUrl,
      };

      if (initialData?.id) {
        await updateEvent(initialData.id, payload as any);
        showToast('Event updated successfully', 'success');
      } else {
        await createEvent(payload as any);
        showToast('Event created successfully', 'success');
      }
      
      setIsDirty(false);
      router.push('/admin/events');
    } catch (err) {
      showToast('Failed to save event', 'error');
      setSaving(false);
    }
  }

  return (
    <div className="pb-24">
      <Card className="p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField 
              label="Event Title" 
              required
              value={form.title} 
              onChange={(e) => handleFieldChange('title', e.target.value)} 
              placeholder="e.g. Moonlight Yoga Session"
            />
            <div className="space-y-1">
              <FormField 
                label="URL Slug" 
                value={form.slug} 
                onChange={(e) => handleFieldChange('slug', toSlug(e.target.value))} 
                placeholder="moonlight-yoga-session"
              />
              <p className="text-[11px] text-[var(--color-muted)] px-1">
                yogaintheparknairobi.com/events/{form.slug || '...'}
              </p>
            </div>
          </div>

          <FormField 
            label="Subtitle" 
            value={form.subtitle} 
            onChange={(e) => handleFieldChange('subtitle', e.target.value)} 
            placeholder="A short catchphrase for the event card"
          />

          <RichTextEditor 
            label="Description" 
            content={form.description} 
            onChange={(v) => handleFieldChange('description', v)} 
            placeholder="Full event details and what to expect..."
            minHeight={300}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormField 
              type="date" 
              label="Date" 
              required
              value={form.date} 
              onChange={(e) => handleFieldChange('date', e.target.value)} 
            />
            <FormField 
              type="date" 
              label="End Date" 
              value={form.endDate} 
              onChange={(e) => handleFieldChange('endDate', e.target.value)} 
              helperText="Optional for multi-day events"
            />
            <FormField 
              label="Time" 
              required
              value={form.time} 
              onChange={(e) => handleFieldChange('time', e.target.value)} 
              placeholder="e.g. 9:00 AM – 4:00 PM"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField 
              label="Location" 
              required
              value={form.location} 
              onChange={(e) => handleFieldChange('location', e.target.value)} 
              placeholder="e.g. Karura Forest"
            />
            <FormField 
              label="Location Detail" 
              value={form.locationDetail} 
              onChange={(e) => handleFieldChange('locationDetail', e.target.value)} 
              placeholder="e.g. Nairobi, Kenya"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 border-t border-[var(--color-pale)] pt-8">
            <div className="space-y-4">
              <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Event Type</label>
              <RadioPillGroup 
                options={EVENT_TYPES} 
                value={form.type} 
                onChange={(v) => handleFieldChange('type', v)} 
              />
            </div>
            <div className="space-y-4">
              <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Status</label>
              <RadioPillGroup 
                options={STATUS_OPTIONS} 
                value={form.status} 
                onChange={(v) => handleFieldChange('status', v as any)} 
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-12 items-center border-t border-[var(--color-pale)] pt-8">
            <div className="flex items-center gap-4">
              <ToggleSwitch 
                checked={form.featured} 
                onChange={(v) => handleFieldChange('featured', v)} 
              />
              <span className="text-[13px] font-medium text-[var(--color-dark)]">Featured Event?</span>
            </div>
            <div className="flex items-center gap-4">
              <ToggleSwitch 
                checked={form.useExternalLink} 
                onChange={(v) => handleFieldChange('useExternalLink', v)} 
              />
              <span className="text-[13px] font-medium text-[var(--color-dark)]">Use External Ticket Link?</span>
            </div>
          </div>

          {form.useExternalLink && (
            <FormField 
              label="External Ticket URL" 
              value={form.externalUrl} 
              onChange={(e) => handleFieldChange('externalUrl', e.target.value)} 
              placeholder="https://kenyabuzz.com/events/..."
            />
          )}

          <div className="space-y-6 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Pricing Options</label>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-[var(--color-light-cream)] p-4 rounded-xl border border-[var(--color-pale)]">
              <FormField 
                label="Option Label" 
                value={newPriceLabel} 
                onChange={e => setNewPriceLabel(e.target.value)} 
                placeholder="e.g. Early Bird"
              />
              <FormField 
                type="number"
                label="Amount (KES)" 
                value={newPriceAmount} 
                onChange={e => setNewPriceAmount(e.target.value)} 
                placeholder="1500"
              />
              <FormField 
                type="number"
                label="Capacity" 
                value={newPriceCapacity} 
                onChange={e => setNewPriceCapacity(e.target.value)} 
                placeholder="Unlimited if empty"
              />
              <div className="flex items-end">
                <Button 
                  type="button" 
                  variant="primary" 
                  className="w-full"
                  onClick={addPrice}
                  disabled={!newPriceLabel || !newPriceAmount}
                >
                  Add Price
                </Button>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              {prices.map((p, i) => (
                <div key={i} className="flex items-center gap-2 bg-[var(--color-white)] border border-[var(--color-pale)] px-3 py-2 rounded-full text-[13px] font-medium text-[var(--color-dark)]">
                  <span className="text-[var(--color-tan)]">{p.label}:</span>
                  <span>KES {p.amount.toLocaleString()}</span>
                  {p.capacity ? <span className="text-[11px] text-[var(--color-muted)]">({p.capacity} max)</span> : null}
                  <button type="button" onClick={() => removePrice(i)} className="text-[var(--color-alert)] hover:bg-[var(--color-light-cream)] rounded-full p-0.5 transition-colors">
                    <X size={14} />
                  </button>
                </div>
              ))}
              {prices.length === 0 && (
                <p className="text-[13px] text-[var(--color-muted)] italic">No pricing tiers added yet.</p>
              )}
            </div>
          </div>

          <div className="space-y-6 border-t border-[var(--color-pale)] pt-8">
            <div className="flex justify-between items-center">
              <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Event Media</label>
              <Button 
                type="button" 
                variant="ghost" 
                icon={<ImageIcon size={16} />}
                onClick={() => setMediaPickerOpen(true)}
              >
                Gallery
              </Button>
            </div>
            
            <UploadZone 
              onFiles={async (files) => {
                const file = files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append('file', file);
                formData.append('folder', 'events');
                try {
                  const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
                  const data = await res.json();
                  if (res.ok) setExistingImages(prev => [...prev, data.url]);
                } catch (err) {
                  showToast('Upload failed', 'error');
                }
              }}
              className="h-32"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {existingImages.map((url) => (
                <div key={url} className="relative aspect-square group rounded-lg overflow-hidden border border-[var(--color-pale)]">
                  <img src={normalizeImageUrl(url)} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="Event" />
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

      <MediaPicker
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        multiple
        onSelect={(selected) => {
          const urls = selected.map(s => s.url);
          setExistingImages(prev => [...new Set([...prev, ...urls])]);
          setIsDirty(true);
        }}
        title="Select Event Images"
      />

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
          <Button variant="ghost" onClick={() => router.push('/admin/events')}>Cancel</Button>
          <Button 
            variant="primary" 
            icon={<Save size={18} />} 
            loading={saving}
            onClick={() => handleSubmit()}
          >
            {initialData?.id ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </div>
    </div>
  );
}
