'use client';

import { FormEvent, useState } from 'react';
import { Save } from 'lucide-react';
import { 
  FormField, 
  Button, 
  Card, 
  ToggleSwitch, 
  RadioPillGroup, 
  useAdminToast 
} from '@/components/admin/ui';
import { formatDateForInput } from '@/lib/utils';

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function EditionForm({ initialData, onSuccess, onCancel }: { initialData?: any, onSuccess: () => void, onCancel: () => void }) {
  const { showToast } = useAdminToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    date: formatDateForInput(initialData?.date || new Date()),
    isPublished: initialData?.isPublished ?? true,
  });

  const handleFieldChange = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field === 'title' && !initialData?.id) {
      setForm(prev => ({ ...prev, slug: toSlug(value) }));
    }
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Title is required.', 'error');
      return;
    }
    
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || toSlug(form.title),
      };

      const res = await fetch('/api/admin/gallery', {
        method: initialData?.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(initialData?.id ? { id: initialData.id, ...payload } : payload),
      });

      if (!res.ok) throw new Error('Save failed.');
      showToast(initialData?.id ? 'Event updated!' : 'Event created!', 'success');
      onSuccess();
    } catch (err) {
      showToast('Failed to save event', 'error');
      setSaving(false);
    }
  }

  return (
    <Card className="p-8 max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField 
            label="Event Title" 
            required
            value={form.title} 
            onChange={(e) => handleFieldChange('title', e.target.value)} 
            placeholder="e.g. Sunrise Yoga Vol. 5"
          />
          <FormField 
            label="URL Slug" 
            value={form.slug} 
            onChange={(e) => handleFieldChange('slug', toSlug(e.target.value))} 
          />
        </div>

        <FormField 
          as="textarea"
          label="Description" 
          rows={3}
          value={form.description} 
          onChange={(e) => handleFieldChange('description', e.target.value)} 
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
          <FormField 
            type="date"
            label="Event Date" 
            value={form.date} 
            onChange={(e) => handleFieldChange('date', e.target.value)} 
          />
          <div className="flex items-center gap-3 p-4 bg-[var(--color-light-cream)] rounded-xl border border-[var(--color-pale)]">
            <ToggleSwitch 
              checked={form.isPublished} 
              onChange={(checked) => handleFieldChange('isPublished', checked)} 
            />
            <span className="text-[13px] font-bold text-[var(--color-dark)] uppercase">Published</span>
          </div>
        </div>

        <div className="pt-6 border-t border-[var(--color-pale)] flex justify-end gap-4">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button 
            variant="primary" 
            icon={<Save size={18} />} 
            loading={saving}
            type="submit"
          >
            {initialData?.id ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
