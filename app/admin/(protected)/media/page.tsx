'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { Save, Image as ImageIcon, Loader2, Upload, Bell } from 'lucide-react';
import { 
  useAdminToast, 
  ActionBar, 
  Card, 
  FormField, 
  Button, 
  ToggleSwitch, 
  RadioPillGroup 
} from '@/components/admin/ui';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';
import { getSetting, updateSetting } from '@/lib/admin/actions/settings';
import { registerMedia } from '@/lib/admin/actions/gallery';
import { useSearchParams } from 'next/navigation';

type SiteContent = {
  hero: { title: string; subtitle: string; imageUrl: string };
  bento: {
    outdoor: { title: string; imageUrl: string };
    community: { title: string; imageUrl: string };
    holistic: { title: string; imageUrl: string };
  };
  about: {
    storyImageUrl: string;
    ctaImageUrl: string;
  };
  contact: {
    studioImageUrl: string;
  };
  classes: {
    heroUrl: string;
    studioHeroUrl: string;
  };
  announcement?: {
    enabled: boolean;
    text: string;
    linkText: string;
    linkUrl: string;
    showCountdown: boolean;
    targetDate: string;
  };
};

const TAB_OPTIONS = [
  { label: 'Home Page', value: 'home' },
  { label: 'Classes Page', value: 'classes' },
  { label: 'Announcement Bar', value: 'announcement' }
];

export default function AdminMediaPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center p-20 text-[var(--color-muted)]">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p>Loading content editor...</p>
      </div>
    }>
      <AdminMediaPageInner />
    </Suspense>
  );
}

function AdminMediaPageInner() {
  const { showToast } = useAdminToast();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'home';
  const [activeTab, setActiveTab] = useState<'home' | 'classes' | 'announcement'>(initialTab as any);
  
  const [data, setData] = useState<SiteContent>({
    hero: { title: 'Find Your Flow', subtitle: 'Transformative yoga, meditation, and wellness experiences...', imageUrl: '' },
    bento: {
      outdoor: { title: 'Outdoor Yoga Experience', imageUrl: '' },
      community: { title: 'Community Vibe', imageUrl: '' },
      holistic: { title: 'Yoga, breathwork, mindfulness', imageUrl: '' },
    },
    about: {
      storyImageUrl: '',
      ctaImageUrl: '',
    },
    contact: {
      studioImageUrl: '',
    },
    classes: {
      heroUrl: '',
      studioHeroUrl: '',
    },
    announcement: {
      enabled: false,
      text: 'Join us for our next edition!',
      linkText: 'Buy tickets',
      linkUrl: '',
      showCountdown: false,
      targetDate: '',
    },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerConfig, setPickerConfig] = useState<{ open: boolean; target: string } | null>(null);

  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const result = await getSetting('home') as SiteContent | null;
        if (result) {
          setData(prev => ({
            ...prev,
            ...result,
            classes: result.classes || prev.classes,
            announcement: result.announcement || prev.announcement
          }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await updateSetting('home', data);
      showToast('Site content updated!', 'success');
    } catch (err) {
      showToast('Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const openPicker = (target: string) => setPickerConfig({ open: true, target });

  const updateImage = (url: string) => {
    if (!pickerConfig) return;
    const { target } = pickerConfig;
    setData((prev) => {
      const next = { ...prev };
      if (target === 'hero') next.hero.imageUrl = url;
      else if (target === 'outdoor') next.bento.outdoor.imageUrl = url;
      else if (target === 'community') next.bento.community.imageUrl = url;
      else if (target === 'holistic') next.bento.holistic.imageUrl = url;
      else if (target === 'story') next.about.storyImageUrl = url;
      else if (target === 'cta') next.about.ctaImageUrl = url;
      else if (target === 'studio') next.contact.studioImageUrl = url;
      else if (target === 'classes-hero') next.classes.heroUrl = url;
      else if (target === 'classes-sanctuary') next.classes.studioHeroUrl = url;
      return next;
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'site-assets');

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');

      await registerMedia(json.url, `Uploaded on ${new Date().toLocaleDateString()}`);

      showToast('Image uploaded and registered!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-20 text-[var(--color-muted)]">
      <Loader2 className="animate-spin mb-4" size={32} />
      <p>Initializing content editor...</p>
    </div>
  );

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-20">
      <ActionBar
        title="Settings & Content"
        description="Directly edit your website's messaging and visual storytelling."
        actions={
          <div className="flex gap-3">
            <Button 
              variant="ghost" 
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              icon={uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            >
              Upload Asset
            </Button>
            <Button 
              variant="primary" 
              onClick={handleSave} 
              loading={saving}
              icon={<Save size={16} />}
            >
              Save Changes
            </Button>
          </div>
        }
      />

      <input 
        type="file" 
        ref={fileRef} 
        className="hidden"
        accept="image/*" 
        onChange={handleFileUpload}
      />

      <RadioPillGroup 
        options={TAB_OPTIONS} 
        value={activeTab} 
        onChange={(val) => setActiveTab(val as any)} 
      />

      <div className="mt-8 animate-in fade-in duration-500">
        {activeTab === 'home' && (
          <div className="space-y-8">
            <Card className="p-8">
              <h2 className="text-[16px] font-bold text-[var(--color-dark)] uppercase tracking-wider mb-8 border-b border-[var(--color-pale)] pb-4">
                Hero Section
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="space-y-6">
                  <FormField 
                    label="Hero Title" 
                    value={data.hero.title} 
                    onChange={e => setData(p => ({ ...p, hero: { ...p.hero, title: e.target.value } }))} 
                  />
                  <FormField 
                    label="Hero Subtitle" 
                    as="textarea" 
                    rows={4} 
                    value={data.hero.subtitle} 
                    onChange={e => setData(p => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))} 
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase block mb-4">Background Image</label>
                  <ImageSlot 
                    url={data.hero.imageUrl || '/images/hero/hero-yoga-park-real-std.webp'} 
                    onEdit={() => openPicker('hero')} 
                  />
                </div>
              </div>
            </Card>

            <Card className="p-8">
              <h2 className="text-[16px] font-bold text-[var(--color-dark)] uppercase tracking-wider mb-8 border-b border-[var(--color-pale)] pb-4">
                Bento Grid Features
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { id: 'outdoor', label: 'Outdoor Yoga', url: data.bento.outdoor.imageUrl || '/images/cards/card-outdoor-yoga-real-sm.webp' },
                  { id: 'community', label: 'Community Vibe', url: data.bento.community.imageUrl || '/images/sections/section-community-real.webp' },
                  { id: 'holistic', label: 'Holistic Wellness', url: data.bento.holistic.imageUrl || '/images/sections/section-holistic-real.webp' }
                ].map(item => (
                  <div key={item.id} className="space-y-4">
                    <p className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">{item.label}</p>
                    <ImageSlot 
                      url={item.url} 
                      onEdit={() => openPicker(item.id)} 
                      aspect="75%"
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-8">
              <h2 className="text-[16px] font-bold text-[var(--color-dark)] uppercase tracking-wider mb-8 border-b border-[var(--color-pale)] pb-4">
                Additional Assets
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-4">
                  <p className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">About: Story</p>
                  <ImageSlot 
                    url={data.about?.storyImageUrl || '/images/sections/section-community-real.webp'} 
                    onEdit={() => openPicker('story')} 
                    aspect="125%"
                  />
                </div>
                <div className="space-y-4">
                  <p className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">About: CTA Footer</p>
                  <ImageSlot 
                    url={data.about?.ctaImageUrl || '/images/sections/section-holistic-real.webp'} 
                    onEdit={() => openPicker('cta')} 
                    aspect="56.25%"
                  />
                </div>
                <div className="space-y-4">
                  <p className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Contact: Studio</p>
                  <ImageSlot 
                    url={data.contact?.studioImageUrl || '/images/contact-studio.jpg'} 
                    onEdit={() => openPicker('studio')} 
                    aspect="100%"
                  />
                </div>
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'classes' && (
          <Card className="p-8">
            <h2 className="text-[16px] font-bold text-[var(--color-dark)] uppercase tracking-wider mb-8 border-b border-[var(--color-pale)] pb-4">
              Classes Page Assets
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <div className="space-y-4">
                <p className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Main Hero Image</p>
                <ImageSlot 
                  url={data.classes?.heroUrl || '/images/hero/hero-yoga-park-real-std.webp'} 
                  onEdit={() => openPicker('classes-hero')} 
                  aspect="56.25%"
                />
              </div>
              <div className="space-y-4">
                <p className="text-[12px] font-bold text-[var(--color-muted)] uppercase tracking-widest">Sanctuary Interior</p>
                <ImageSlot 
                  url={data.classes?.studioHeroUrl || '/images/cards/studio-hero.jpg'} 
                  onEdit={() => openPicker('classes-sanctuary')} 
                  aspect="125%"
                />
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'announcement' && (
          <Card className="p-8">
            <h2 className="text-[16px] font-bold text-[var(--color-dark)] uppercase tracking-wider mb-8 border-b border-[var(--color-pale)] pb-4">
              Global Announcement Bar
            </h2>
            
            <div className="space-y-12">
              <div className="flex items-center justify-between p-6 bg-[var(--color-light-cream)] rounded-2xl border border-[var(--color-pale)]">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-[var(--color-tan)] border border-[var(--color-pale)]">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold text-[var(--color-dark)] m-0">Visibility</h3>
                    <p className="text-[12px] text-[var(--color-muted)] mt-1">Show the alert bar across all public pages.</p>
                  </div>
                </div>
                <ToggleSwitch 
                  checked={data.announcement?.enabled ?? false} 
                  onChange={checked => setData(p => ({ ...p, announcement: { ...p.announcement!, enabled: checked } }))} 
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="space-y-6">
                  <FormField 
                    label="Main Announcement Message" 
                    placeholder="e.g. Join us for our next edition!"
                    value={data.announcement?.text || ''} 
                    onChange={e => setData(p => ({ ...p, announcement: { ...p.announcement!, text: e.target.value } }))} 
                  />
                  <div className="grid grid-cols-2 gap-6">
                    <FormField 
                      label="Link Text" 
                      placeholder="e.g. Buy tickets"
                      value={data.announcement?.linkText || ''} 
                      onChange={e => setData(p => ({ ...p, announcement: { ...p.announcement!, linkText: e.target.value } }))} 
                    />
                    <FormField 
                      label="Link URL" 
                      placeholder="e.g. /shop/tickets"
                      value={data.announcement?.linkUrl || ''} 
                      onChange={e => setData(p => ({ ...p, announcement: { ...p.announcement!, linkUrl: e.target.value } }))} 
                    />
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase">Enable Countdown</label>
                    <ToggleSwitch 
                      checked={data.announcement?.showCountdown ?? false} 
                      onChange={checked => setData(p => ({ ...p, announcement: { ...p.announcement!, showCountdown: checked } }))} 
                    />
                  </div>
                  <FormField 
                    label="Target Date & Time" 
                    type="datetime-local" 
                    value={data.announcement?.targetDate || ''} 
                    onChange={e => setData(p => ({ ...p, announcement: { ...p.announcement!, targetDate: e.target.value } }))} 
                    disabled={!data.announcement?.showCountdown}
                  />
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>

      <MediaPicker
        open={pickerConfig?.open ?? false}
        onClose={() => setPickerConfig(null)}
        onSelect={(selected) => {
          if (selected[0]) updateImage(selected[0].url);
        }}
        title={`Select ${pickerConfig?.target.replace('-', ' ')} Image`}
      />
    </div>
  );
}

function ImageSlot({ url, onEdit, aspect = '56.25%' }: { url: string; onEdit: () => void; aspect?: string }) {
  return (
    <div style={{ position: 'relative', width: '100%', paddingTop: aspect, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--color-pale)', background: 'var(--color-white)' }} className="group">
      <img src={normalizeImageUrl(url)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 150ms ease' }} className="group-hover:scale-105" alt="Slot" />
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', opacity: 0, transition: 'opacity 150ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="group-hover:opacity-100">
        <button 
          type="button"
          onClick={onEdit}
          style={{ background: 'var(--color-white)', color: 'var(--color-dark)', padding: '8px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, border: 'none', cursor: 'pointer', transition: 'transform 150ms ease' }}
          className="hover:scale-105"
        >
          <ImageIcon size={14} /> Change Image
        </button>
      </div>
    </div>
  );
}
