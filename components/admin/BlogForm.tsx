'use client';

import { FormEvent, useState } from 'react';
import { Save, Trash2, Image as ImageIcon } from 'lucide-react';
import { 
  FormField, 
  Button, 
  Card, 
  RadioPillGroup, 
  UploadZone, 
  useAdminToast,
  RichTextEditor
} from '@/components/admin/ui';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';
import { BlogPost } from '@/types/firestore';

const CATEGORIES = ['Yoga', 'Wellness', 'Meditation', 'Fitness', 'Nutrition', 'Mental Health', 'Community', 'Events', 'Tips & Tricks'];

const toSlug = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');

export default function BlogForm({ initialData, onSuccess }: { initialData?: BlogPost | null, onSuccess: () => void }) {
  const { showToast } = useAdminToast();
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const [form, setForm] = useState({
    title: initialData?.title || '',
    excerpt: initialData?.excerpt || '',
    content: initialData?.content || '',
    author: initialData?.author || 'YIPN Team',
    category: initialData?.category || 'Yoga',
    tags: (initialData?.tags || []).join(', '),
    slug: initialData?.slug || '',
    readTime: initialData?.readTime != null ? String(initialData.readTime) : '5',
    image: initialData?.image || initialData?.imageUrl || '',
    publishDate: initialData?.publishDate || new Date().toISOString().split('T')[0],
    isPublished: initialData?.isPublished ?? false,
  });

  const handleFieldChange = (field: string, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (field === 'title' && !initialData?.id) {
      setForm(prev => ({ ...prev, slug: toSlug(value as string) }));
    }
  };

  async function handleSubmit(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!form.title.trim()) {
      showToast('Title is required.', 'error');
      return;
    }
    
    setSaving(true);
    try {
      const payload = {
        ...form,
        readTime: Number(form.readTime),
        tags: form.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
        slug: form.slug.trim() || toSlug(form.title),
      };

      const res = await fetch('/api/admin/blog', {
        method: initialData?.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(initialData?.id ? { id: initialData.id, ...payload } : payload),
      });

      if (!res.ok) throw new Error('Save failed.');
      showToast(initialData?.id ? 'Post updated!' : 'Post created!', 'success');
      setIsDirty(false);
      onSuccess();
    } catch (err) {
      showToast('Failed to save post', 'error');
      setSaving(false);
    }
  }

  return (
    <div className="pb-24">
      <Card className="p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField 
              label="Article Title" 
              required
              value={form.title} 
              onChange={(e) => handleFieldChange('title', e.target.value)} 
              placeholder="e.g. 5 Ways to Deepen Your Practice"
            />
            <div className="space-y-1">
              <FormField 
                label="URL Slug" 
                value={form.slug} 
                onChange={(e) => handleFieldChange('slug', toSlug(e.target.value))} 
                placeholder="deepen-your-practice"
              />
              <p className="text-[11px] text-[var(--color-muted)] px-1">
                yogaintheparknairobi.com/blog/{form.slug || '...'}
              </p>
            </div>
          </div>

          <FormField 
            as="textarea"
            label="Excerpt" 
            rows={3}
            value={form.excerpt} 
            onChange={(e) => handleFieldChange('excerpt', e.target.value)} 
            placeholder="A short summary of the article..."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[var(--color-pale)] pt-8">
            <FormField 
              label="Author" 
              value={form.author} 
              onChange={(e) => handleFieldChange('author', e.target.value)} 
            />
            <div className="space-y-2">
              <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase">Category</label>
              <select 
                className="field-input-v2 w-full"
                value={form.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <FormField 
              type="date"
              label="Publish Date" 
              value={form.publishDate} 
              onChange={(e) => handleFieldChange('publishDate', e.target.value)} 
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[var(--color-pale)] pt-8">
            <FormField 
              label="Tags (comma separated)" 
              value={form.tags} 
              onChange={(e) => handleFieldChange('tags', e.target.value)} 
            />
            <FormField 
              type="number"
              label="Read Time (min)" 
              value={form.readTime} 
              onChange={(e) => handleFieldChange('readTime', e.target.value)} 
            />
          </div>

          <div className="space-y-4 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase">Visibility</label>
            <RadioPillGroup 
              options={[{label:'Published', value:'pub'}, {label:'Draft', value:'draft'}]} 
              value={form.isPublished ? 'pub' : 'draft'} 
              onChange={(v) => handleFieldChange('isPublished', v === 'pub')} 
            />
          </div>

          <div className="space-y-4 border-t border-[var(--color-pale)] pt-8">
            <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase">Main Image</label>
            {form.image ? (
              <div className="relative aspect-video w-full max-w-md rounded-xl overflow-hidden border border-[var(--color-pale)] group">
                <img src={normalizeImageUrl(form.image)} className="w-full h-full object-cover" alt="Blog" />
                <button 
                  type="button"
                  className="absolute top-2 right-2 p-1.5 bg-white/90 text-[var(--color-alert)] rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleFieldChange('image', '')}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ) : (
              <div className="flex gap-4 items-start">
                <UploadZone 
                  onFiles={async (files) => {
                    const file = files[0];
                    if (!file) return;
                    const formData = new FormData();
                    formData.append('file', file);
                    formData.append('folder', 'blog');
                    try {
                      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
                      const data = await res.json();
                      if (res.ok) handleFieldChange('image', data.url);
                    } catch (err) {
                      showToast('Upload failed', 'error');
                    }
                  }}
                  className="h-32 flex-1"
                />
                <Button 
                  type="button" 
                  variant="ghost" 
                  icon={<ImageIcon size={16} />}
                  onClick={() => setMediaPickerOpen(true)}
                  className="h-32 w-32 border-dashed"
                >
                  Gallery
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4 border-t border-[var(--color-pale)] pt-8">
            <RichTextEditor 
              label="Article Content"
              content={form.content} 
              onChange={(v) => handleFieldChange('content', v)} 
              placeholder="Write your article here..."
              minHeight={400}
            />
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
        title="Select Featured Image"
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
            {initialData?.id ? 'Save Changes' : 'Publish Article'}
          </Button>
        </div>
      </div>
    </div>
  );
}
