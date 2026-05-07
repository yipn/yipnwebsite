'use client';

import { FormEvent, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2, X, Image as ImageIcon } from 'lucide-react';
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
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';

const STATUS_OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' }
];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function ClassForm({ initialData, onSuccess }: { initialData?: any, onSuccess: () => void }) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const [form, setForm] = useState({
    title: initialData?.title || '',
    subtitle: initialData?.subtitle || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    schedule: initialData?.schedule || '',
    price: initialData?.price != null ? String(initialData.price) : '1500',
    instructor: initialData?.instructor || 'YIPN Instructors',
    duration: initialData?.duration != null ? String(initialData.duration) : '60',
    location: initialData?.location || 'Karen Village, Artisan Studio',
    isActive: initialData?.isActive ?? true,
    totalSpots: initialData?.totalSpots != null ? String(initialData.totalSpots) : '15',
    spotsLeft: initialData?.spotsLeft != null ? String(initialData.spotsLeft) : '15',
    image: initialData?.image || '',
    segmentsRaw: initialData?.segments?.map((s: any) => `${s.time} | ${s.name} | ${s.detail}`).join('\n') || '',
  });

  const handleFieldChange = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (field === 'title' && !initialData?.id) {
      setForm(prev => ({ ...prev, slug: toSlug(value) }));
    }
  };

  async function handleSubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!form.title.trim() || !form.schedule) {
      showToast('Title and schedule are required.', 'error');
      return;
    }
    
    setSaving(true);
    try {
      const segments = form.segmentsRaw.split('\n').filter((l: string) => l.includes('|')).map((l: string) => {
        const [time, name, detail] = l.split('|').map((s: string) => s.trim());
        return { time, name, detail };
      });

      const payload = {
        ...form,
        price: Number(form.price),
        duration: Number(form.duration),
        totalSpots: Number(form.totalSpots),
        spotsLeft: Number(form.spotsLeft),
        segments,
        slug: form.slug.trim() || toSlug(form.title),
      };

      const res = await fetch('/api/admin/classes', {
        method: initialData?.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(initialData?.id ? { id: initialData.id, ...payload } : payload),
      });

      if (!res.ok) throw new Error('Save failed.');
      showToast(initialData?.id ? 'Class updated!' : 'Class created!', 'success');
      setIsDirty(false);
      onSuccess();
    } catch (err) {
      showToast('Failed to save class', 'error');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 pb-24">
      <Card className="p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField 
              label="Class Title" 
              required
              value={form.title} 
              onChange={(e) => handleFieldChange('title', e.target.value)} 
              placeholder="e.g. Vinyasa Flow"
            />
            <div className="space-y-1">
              <FormField 
                label="URL Slug" 
                value={form.slug} 
                onChange={(e) => handleFieldChange('slug', toSlug(e.target.value))} 
                placeholder="vinyasa-flow"
              />
              <p className="text-[11px] text-[var(--color-muted)] px-1">
                yogaintheparknairobi.com/classes/{form.slug || '...'}
              </p>
            </div>
          </div>

          <FormField 
            label="Subtitle" 
            value={form.subtitle} 
            onChange={(e) => handleFieldChange('subtitle', e.target.value)} 
            placeholder="e.g. Ignite. Sweat. Restore."
          />

          <RichTextEditor 
            label="Description" 
            content={form.description} 
            onChange={(v) => handleFieldChange('description', v)} 
            minHeight={300}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[var(--color-pale)] pt-8">
            <FormField 
              label="Schedule" 
              required
              value={form.schedule} 
              onChange={(e) => handleFieldChange('schedule', e.target.value)} 
              placeholder="e.g. Every Saturday"
            />
            <FormField 
              label="Instructor" 
              value={form.instructor} 
              onChange={(e) => handleFieldChange('instructor', e.target.value)} 
            />
            <FormField 
              label="Location" 
              value={form.location} 
              onChange={(e) => handleFieldChange('location', e.target.value)} 
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 border-t border-[var(--color-pale)] pt-8">
            <FormField 
              type="number" 
              label="Price (KES)" 
              value={form.price} 
              onChange={(e) => handleFieldChange('price', e.target.value)} 
            />
            <FormField 
              type="number" 
              label="Duration (min)" 
              value={form.duration} 
              onChange={(e) => handleFieldChange('duration', e.target.value)} 
            />
            <FormField 
              type="number" 
              label="Total Spots" 
              value={form.totalSpots} 
              onChange={(e) => handleFieldChange('totalSpots', e.target.value)} 
            />
            <FormField 
              type="number" 
              label="Spots Left" 
              value={form.spotsLeft} 
              onChange={(e) => handleFieldChange('spotsLeft', e.target.value)} 
            />
          </div>

          <div className="space-y-4 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Visibility Status</label>
            <RadioPillGroup 
              options={STATUS_OPTIONS} 
              value={form.isActive ? 'active' : 'inactive'} 
              onChange={(v) => handleFieldChange('isActive', v === 'active')} 
            />
          </div>

          <div className="space-y-4 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Class Breakdown</label>
            <FormField 
              as="textarea"
              rows={6}
              label="Segments (Format: Time | Name | Detail)"
              value={form.segmentsRaw} 
              onChange={(e) => handleFieldChange('segmentsRaw', e.target.value)} 
              placeholder="9:00 – 9:10 | Arrival | Settle on mat"
            />
          </div>

          <div className="space-y-6 border-t border-[var(--color-pale)] pt-8">
            <div className="flex justify-between items-center">
              <label className="text-[12px] font-medium text-[var(--color-dark)] uppercase tracking-wider">Class Image</label>
              <Button 
                type="button" 
                variant="ghost" 
                icon={<ImageIcon size={16} />}
                onClick={() => setMediaPickerOpen(true)}
              >
                Gallery
              </Button>
            </div>
            
            {form.image ? (
              <div className="relative aspect-video w-full max-w-md rounded-xl overflow-hidden border border-[var(--color-pale)] group">
                <img src={normalizeImageUrl(form.image)} className="w-full h-full object-cover" />
                <button 
                  type="button"
                  className="absolute top-2 right-2 p-1.5 bg-white/90 text-[var(--color-alert)] rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleFieldChange('image', '')}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ) : (
              <UploadZone 
                onFiles={async (files) => {
                  const file = files[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append('file', file);
                  formData.append('folder', 'classes');
                  try {
                    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
                    const data = await res.json();
                    if (res.ok) handleFieldChange('image', data.url);
                  } catch (err) {
                    showToast('Upload failed', 'error');
                  }
                }}
                className="h-32"
              />
            )}
          </div>
        </form>
      </Card>

      <MediaPicker
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(selected) => {
          const first = selected[0];
          if (first) handleFieldChange('image', first.url);
        }}
        title="Select Class Image"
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
          <Button variant="ghost" onClick={onSuccess}>Cancel</Button>
          <Button 
            variant="primary" 
            icon={<Save size={18} />} 
            loading={saving}
            onClick={() => handleSubmit()}
          >
            {initialData?.id ? 'Save Changes' : 'Create Class'}
          </Button>
        </div>
      </div>
    </div>
  );
}
