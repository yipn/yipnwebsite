'use client';

import { useState, useEffect } from 'react';
import { Save, Image as ImageIcon, Loader2 } from 'lucide-react';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';

type HomeContent = {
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
};

export default function AdminHomePage() {
  const [data, setData] = useState<HomeContent>({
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
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerConfig, setPickerConfig] = useState<{ open: boolean; target: string } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/admin/settings?key=home');
        const json = await res.json();
        if (json.data) setData(json.data);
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
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'home', data }),
      });
      if (!res.ok) throw new Error('Save failed.');
      alert('Home page updated!');
    } catch (err) {
      alert('Failed to save.');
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
      return next;
    });
  };

  if (loading) return <div className="p-20 text-center text-[var(--admin-muted)]"><Loader2 className="animate-spin inline mr-2" /> Loading home settings...</div>;

  return (
    <div className="max-w-[1000px] mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Content
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Home Page Manager</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Replace hardcoded assets with your own high-fidelity gallery photos.
          </p>
        </div>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="grid gap-8">
        {/* Hero Section */}
        <section className="admin-card p-6">
          <h2 className="text-lg font-bold text-[var(--admin-text)] mb-6 border-b border-[var(--admin-border)] pb-3">Hero Section</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="field-label">Hero Title</label>
                <input className="field-input" value={data.hero.title} onChange={e => setData(p => ({ ...p, hero: { ...p.hero, title: e.target.value } }))} />
              </div>
              <div>
                <label className="field-label">Hero Subtitle</label>
                <textarea className="field-textarea" rows={3} value={data.hero.subtitle} onChange={e => setData(p => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))} />
              </div>
            </div>
            <div>
              <label className="field-label">Hero Background Image</label>
              <ImageSlot 
                url={data.hero.imageUrl || '/images/hero/hero-yoga-park-real-std.webp'} 
                onEdit={() => openPicker('hero')} 
              />
            </div>
          </div>
        </section>

        {/* Bento Grid Section */}
        <section className="admin-card p-6">
          <h2 className="text-lg font-bold text-[var(--admin-text)] mb-6 border-b border-[var(--admin-border)] pb-3">Bento Grid Feature Images</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-3 uppercase tracking-wider">Outdoor Yoga</p>
              <ImageSlot 
                url={data.bento.outdoor.imageUrl || '/images/cards/card-outdoor-yoga-real-sm.webp'} 
                onEdit={() => openPicker('outdoor')} 
                aspect="aspect-[3/4]"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-3 uppercase tracking-wider">Community Vibe</p>
              <ImageSlot 
                url={data.bento.community.imageUrl || '/images/sections/section-community-real.webp'} 
                onEdit={() => openPicker('community')} 
                aspect="aspect-[3/4]"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-3 uppercase tracking-wider">Holistic Wellness</p>
              <ImageSlot 
                url={data.bento.holistic.imageUrl || '/images/sections/section-holistic-real.webp'} 
                onEdit={() => openPicker('holistic')} 
                aspect="aspect-[3/4]"
              />
            </div>
          </div>
        </section>

        {/* About & Contact Page Section */}
        <section className="admin-card p-6">
          <h2 className="text-lg font-bold text-[var(--admin-text)] mb-6 border-b border-[var(--admin-border)] pb-3">Other Site Assets (About & Contact)</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-3 uppercase tracking-wider">About: Our Story</p>
              <ImageSlot 
                url={data.about?.storyImageUrl || '/images/sections/section-community-real.webp'} 
                onEdit={() => openPicker('story')} 
                aspect="aspect-[4/5]"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-3 uppercase tracking-wider">About: CTA Footer</p>
              <ImageSlot 
                url={data.about?.ctaImageUrl || '/images/sections/section-holistic-real.webp'} 
                onEdit={() => openPicker('cta')} 
                aspect="aspect-video"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--admin-muted)] mb-3 uppercase tracking-wider">Contact: Studio Image</p>
              <ImageSlot 
                url={data.contact?.studioImageUrl || '/images/contact-studio.jpg'} 
                onEdit={() => openPicker('studio')} 
                aspect="aspect-square"
              />
            </div>
          </div>
        </section>
      </div>

      <MediaPicker
        open={pickerConfig?.open ?? false}
        onClose={() => setPickerConfig(null)}
        onSelect={(selected) => {
          if (selected[0]) updateImage(selected[0].url);
        }}
        title={`Select ${pickerConfig?.target === 'hero' ? 'Hero' : 'Feature'} Image`}
      />
    </div>
  );
}

function ImageSlot({ url, onEdit, aspect = 'aspect-video' }: { url: string; onEdit: () => void; aspect?: string }) {
  return (
    <div className={`relative ${aspect} rounded-xl overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface)] group shadow-sm`}>
      <img src={normalizeImageUrl(url)} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <button 
          type="button"
          onClick={onEdit}
          className="bg-white text-black px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 hover:scale-105 transition-transform shadow-xl"
        >
          <ImageIcon size={14} /> Change Image
        </button>
      </div>
    </div>
  );
}
