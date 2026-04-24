'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  FaEnvelope, 
  FaWhatsapp, 
  FaInstagram, 
  FaUsers, 
  FaCheckCircle, 
  FaSpinner, 
  FaArrowRight,
  FaMapMarkerAlt
} from 'react-icons/fa';
import { 
  WHATSAPP_COMMUNITY_URL, 
  CONTACT_EMAIL, 
  PARTNERSHIP_EMAIL 
} from '@/lib/constants';
import { normalizeImageUrl } from '@/lib/media';

// ─── Design Constants ────────────────────────────────────────────────────────
const C = {
  dark: '#66371B',
  cream: '#F7F1E1',
  tan: '#8A6240',
  pale: '#E8DCC8',
  muted: '#9B7A5C',
  lightCream: '#F0E8D8',
};

// ─── Content ────────────────────────────────────────────────────────────────
const FAQS = [
  { q: "Do I need to bring my own mat?", a: "Yes, we recommend bringing your own mat. For first-timers who don't have one, please let us know in advance and we'll do our best to assist." },
  { q: "What happens if it rains?", a: "In the event of bad weather, we notify participants via email/WhatsApp at least 2 hours before the class. We typically reschedule or provide credit." },
  { q: "Where exactly in Karen Village?", a: "We are usually in the central open green space. Just look for the mats and the friendly faces under the trees!" },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [homeData, setHomeData] = useState<any>(null);

  useEffect(() => {
    async function loadHome() {
      try {
        const res = await fetch('/api/admin/settings?key=home');
        const json = await res.json();
        if (json.data) setHomeData(json.data);
      } catch (err) {}
    }
    loadHome();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (res.ok) {
        setStatus('success');
      } else {
        throw new Error(data.error || 'Something went wrong');
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err.message);
    }
  };

  if (status === 'success') {
    return <SuccessState />;
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)] pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        
        {/* ── Header ── */}
        <header className="max-w-3xl mb-16 md:mb-24">
          <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-[1.1]" style={{ color: C.dark }}>
            Let&apos;s flow <br />
            <span className="opacity-50 italic">Together.</span>
          </h1>
          <p className="text-xl md:text-2xl text-[var(--color-muted)] leading-relaxed">
            Whether you&apos;re curious about our classes, collaboration, or just want to say hi—we typically flow back to you within 24 hours.
          </p>
        </header>

        <div className="grid lg:grid-cols-2 gap-16 lg:gap-32 items-start">
          
          {/* ── Left Column: Contact Details ── */}
          <div className="space-y-16">
            
            {/* Direct Channels */}
            <div className="grid sm:grid-cols-3 gap-4">
              <a 
                href={WHATSAPP_COMMUNITY_URL} 
                target="_blank"
                className="group p-6 rounded-[2rem] bg-white border border-[var(--color-pale)] hover:border-[var(--color-tan)] transition-all flex flex-col items-start gap-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] group-hover:bg-[var(--color-tan)] group-hover:text-white transition-colors">
                  <FaWhatsapp size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--color-dark)] text-base">WhatsApp</h3>
                  <p className="text-xs text-[var(--color-muted)]">Join Community</p>
                </div>
              </a>

              <a 
                href={`mailto:${CONTACT_EMAIL}`}
                className="group p-6 rounded-[2rem] bg-white border border-[var(--color-pale)] hover:border-[var(--color-tan)] transition-all flex flex-col items-start gap-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] group-hover:bg-[var(--color-tan)] group-hover:text-white transition-colors">
                  <FaEnvelope size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--color-dark)] text-base">Inquiries</h3>
                  <p className="text-xs text-[var(--color-muted)]">Class Support</p>
                </div>
              </a>

              <a 
                href={`mailto:${PARTNERSHIP_EMAIL}`}
                className="group p-6 rounded-[2rem] bg-white border border-[var(--color-pale)] hover:border-[var(--color-tan)] transition-all flex flex-col items-start gap-3 shadow-[0_15px_30px_rgba(138,98,64,0.06)]"
              >
                <div className="w-10 h-10 rounded-2xl bg-[var(--color-tan)] flex items-center justify-center text-white">
                  <FaUsers size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--color-dark)] text-base">Partners</h3>
                  <p className="text-xs text-[var(--color-muted)]">Collaborations</p>
                </div>
              </a>
            </div>

            {/* Location Section */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <FaMapMarkerAlt className="text-[var(--color-tan)]" />
                <h3 className="text-xl font-bold text-[var(--color-dark)]">Our Yoga Studio</h3>
              </div>
              <p className="text-[var(--color-muted)]">Karen Village, Ngong Road. A creative haven where we host our weekly Saturday sessions.</p>
              
              <div className="rounded-[2rem] overflow-hidden border border-[var(--color-pale)] aspect-video shadow-sm relative grayscale hover:grayscale-0 transition-all duration-700">
                <iframe 
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.7656114840827!2d36.67839027593259!3d-1.32953593563914!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x182f1cbc37d4ad6f%3A0x791cb7d233a2fc82!2sKaren%20Village!5e0!3m2!1sen!2ske!4v1713000000000!5m2!1sen!2ske" 
                  width="100%" 
                  height="100%" 
                  style={{ border: 0 }} 
                  allowFullScreen 
                  loading="lazy"
                ></iframe>
              </div>
            </div>

            {/* Human Element Image */}
            <div className="relative rounded-[3rem] overflow-hidden group shadow-2xl">
              <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-all duration-700 z-10" />
              <Image 
                src={normalizeImageUrl(homeData?.contact?.studioImageUrl || "/images/contact-studio.jpg")} 
                alt="Yoga Studio at Karen Village" 
                width={800} 
                height={800} 
                className="w-full h-auto object-cover transform group-hover:scale-110 transition-transform duration-[2s]"
              />
            </div>
          </div>

          {/* ── Right Column: Form & Self Service ── */}
          <div className="sticky top-32 space-y-12">
            
            <div className="bg-white p-12 rounded-[3.5rem] border border-[var(--color-pale)] shadow-[0_30px_60px_rgba(102,55,27,0.06)] relative overflow-hidden">
               {/* Decorative Gradient */}
               <div className="absolute -top-24 -right-24 w-64 h-64 bg-[var(--color-cream)] rounded-full blur-3xl opacity-50" />
               
               <form onSubmit={handleSubmit} className="relative z-10 space-y-8">
                  <div className="space-y-4">
                    <h2 className="text-3xl font-bold text-[var(--color-dark)]">Send a Message</h2>
                    <p className="text-[var(--color-muted)] text-sm">Fill in the fields below and we'll get back to you soon.</p>
                  </div>

                  {/* Honeypot field (hidden) */}
                  <div className="hidden">
                    <input 
                      type="text" 
                      value={form.website} 
                      onChange={e => setForm({...form, website: e.target.value})} 
                      tabIndex={-1} 
                      autoComplete="off" 
                    />
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest px-1 block mb-3 opacity-60">Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={form.name}
                        onChange={e => setForm({...form, name: e.target.value})}
                        placeholder="Jane Doe"
                        className="w-full px-6 py-4 rounded-2xl bg-[var(--color-light-cream)] border-transparent focus:bg-white focus:border-[var(--color-tan)] transition-all outline-none text-[var(--color-dark)]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest px-1 block mb-3 opacity-60">Email Address</label>
                      <input 
                        type="email" 
                        required
                        value={form.email}
                        onChange={e => setForm({...form, email: e.target.value})}
                        placeholder="jane@example.com"
                        className="w-full px-6 py-4 rounded-2xl bg-[var(--color-light-cream)] border-transparent focus:bg-white focus:border-[var(--color-tan)] transition-all outline-none text-[var(--color-dark)]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest px-1 block mb-3 opacity-60">Reason for Contacting</label>
                      <select 
                        required
                        value={form.subject}
                        onChange={e => setForm({...form, subject: e.target.value})}
                        className="w-full px-6 py-4 rounded-2xl bg-[var(--color-light-cream)] border-transparent focus:bg-white focus:border-[var(--color-tan)] transition-all outline-none text-[var(--color-dark)] appearance-none cursor-pointer"
                      >
                        <option value="">Select a reason</option>
                        <option value="Class Inquiry">Class Inquiry</option>
                        <option value="Collaboration">Collaboration</option>
                        <option value="Ticket Issue">Ticket Issue</option>
                        <option value="General Question">General Question</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest px-1 block mb-3 opacity-60">Message</label>
                      <textarea 
                        required
                        rows={5}
                        value={form.message}
                        onChange={e => setForm({...form, message: e.target.value})}
                        placeholder="What's on your mind?"
                        className="w-full px-6 py-4 rounded-2xl bg-[var(--color-light-cream)] border-transparent focus:bg-white focus:border-[var(--color-tan)] transition-all outline-none text-[var(--color-dark)] resize-none"
                      />
                    </div>
                  </div>

                  <button 
                    disabled={status === 'loading'}
                    className="w-full py-5 rounded-2xl bg-[var(--color-dark)] hover:bg-[var(--color-tan)] text-white font-bold text-lg transition-all shadow-xl hover:shadow-2xl active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {status === 'loading' ? <FaSpinner className="animate-spin" /> : 'Send Message'}
                  </button>

                  {status === 'error' && (
                    <p className="text-center text-sm font-bold text-red-600 mt-4">{errorMsg}</p>
                  )}
               </form>
            </div>

            {/* Mini FAQ Section */}
            <div className="space-y-8 px-8">
               <h3 className="text-xl font-bold text-[var(--color-dark)]">Common Questions</h3>
               <div className="space-y-6">
                 {FAQS.map((faq, i) => (
                   <div key={i} className="pb-6 border-b border-[var(--color-pale)] last:border-0">
                     <p className="font-bold text-[var(--color-dark)] mb-2 text-sm">{faq.q}</p>
                     <p className="text-sm text-[var(--color-muted)] leading-relaxed">{faq.a}</p>
                   </div>
                 ))}
               </div>
               
               <div className="flex items-center gap-6 pt-4">
                 <a href="https://instagram.com/yogaintheparknairobi" target="_blank" className="text-[var(--color-muted)] hover:text-[var(--color-tan)] transition-colors"><FaInstagram size={22} /></a>
                  <a 
                    href={WHATSAPP_COMMUNITY_URL} 
                    target="_blank" 
                    className="text-[var(--color-muted)] hover:text-[var(--color-tan)] transition-colors flex items-center gap-2 text-sm font-semibold"
                 >
                    <FaWhatsapp size={22} /> Join Community
                 </a>
               </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function SuccessState() {
  return (
    <div className="min-h-screen bg-[var(--color-cream)] flex items-center justify-center px-6">
      <div className="max-w-xl w-full bg-white p-12 md:p-20 rounded-[4rem] text-center shadow-2xl border border-[var(--color-pale)]">
        <div className="w-24 h-24 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-10 shadow-inner">
          <FaCheckCircle size={48} />
        </div>
        <h2 className="text-4xl md:text-5xl font-bold mb-6" style={{ color: C.dark }}>Message Sent!</h2>
        <p className="text-lg text-[var(--color-muted)] mb-10 leading-relaxed">
          Thank you for reaching out. We&apos;ve received your message and will flow back to you within 24 hours. 
        </p>
        
        <div className="space-y-6">
          <Link 
            href="/"
            className="block w-full py-5 rounded-3xl border-2 border-[var(--color-dark)] text-[var(--color-dark)] font-bold hover:bg-[var(--color-dark)] hover:text-white transition-all"
          >
            Back to Home
          </Link>
          <a 
            href={WHATSAPP_COMMUNITY_URL} 
            target="_blank"
            className="flex items-center justify-center gap-3 w-full py-5 rounded-3xl bg-[var(--color-tan)] text-white font-bold hover:opacity-90 transition-all shadow-lg"
          >
            Join our WhatsApp Community <FaArrowRight />
          </a>
        </div>
      </div>
    </div>
  );
}
