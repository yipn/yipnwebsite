'use client';

import { useState, useRef } from 'react';
import { FaStar, FaCamera, FaTimes, FaSpinner, FaCheckCircle } from 'react-icons/fa';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { clientStorage } from '@/lib/firebase/storage';
import { motion, AnimatePresence } from 'framer-motion';

interface TestimonialFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ROLES = ['Beginner', 'Yoga trainer', 'Yoga enthusiast', 'other'];

export default function TestimonialForm({ isOpen, onClose, onSuccess }: TestimonialFormProps) {
  const [form, setForm] = useState({
    name: '',
    role: 'Yoga enthusiast',
    customRole: '',
    rating: 5.0,
    content: '',
  });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('Image must be less than 2MB');
        return;
      }
      setImage(file);
      setPreview(URL.createObjectURL(file));
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setError('');

    try {
      let imageUrl = null;

      // 1. Upload image if exists
      if (image) {
        const storageRef = ref(clientStorage, `testimonials/${Date.now()}_${image.name}`);
        const uploadResult = await uploadBytes(storageRef, image);
        imageUrl = await getDownloadURL(uploadResult.ref);
      }

      // 2. Submit to API
      const finalRole = form.role === 'other' ? form.customRole : form.role;
      
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          role: finalRole,
          rating: form.rating,
          content: form.content,
          image: imageUrl,
        }),
      });

      if (!res.ok) throw new Error('Failed to submit review');
      
      onSuccess();
      onClose();
      // Reset form
      setForm({ name: '', role: 'Yoga enthusiast', customRole: '', rating: 5.0, content: '' });
      setImage(null);
      setPreview(null);
      setStatus('idle');
    } catch (err: any) {
      console.error(err);
      setStatus('error');
      setError(err.message || 'Something went wrong. Please try again.');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#66371B]/40 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-xl bg-[#F7F1E1] rounded-[2.5rem] shadow-2xl overflow-hidden border border-[#E8DCC8]"
          onClick={e => e.stopPropagation()}
        >
          <div className="p-8 md:p-10">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-[#66371B]">Share your story</h2>
                  <p className="text-sm text-[#9B7A5C] mt-1">Help others discover the joy of YIPN</p>
                </div>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-[#E8DCC8] transition-colors text-[#66371B]">
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#66371B]/60 px-1">Full Name</label>
                    <input 
                      type="text" 
                      required
                      value={form.name}
                      onChange={e => setForm({...form, name: e.target.value})}
                      placeholder="Jane Doe"
                      className="w-full px-5 py-3.5 rounded-2xl bg-white border border-[#E8DCC8] focus:border-[#8A6240] outline-none text-[#66371B] transition-all"
                    />
                  </div>

                  {/* Role */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#66371B]/60 px-1">You are a...</label>
                    <select 
                      value={form.role}
                      onChange={e => setForm({...form, role: e.target.value})}
                      className="w-full px-5 py-3.5 rounded-2xl bg-white border border-[#E8DCC8] focus:border-[#8A6240] outline-none text-[#66371B] transition-all appearance-none cursor-pointer"
                    >
                      {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>

                {form.role === 'other' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-2"
                  >
                    <label className="text-xs font-bold uppercase tracking-widest text-[#66371B]/60 px-1">Custom Role</label>
                    <input 
                      type="text" 
                      required
                      value={form.customRole}
                      onChange={e => setForm({...form, customRole: e.target.value})}
                      placeholder="e.g. Zen Master"
                      className="w-full px-5 py-3.5 rounded-2xl bg-white border border-[#E8DCC8] focus:border-[#8A6240] outline-none text-[#66371B] transition-all"
                    />
                  </motion.div>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  {/* Image Upload */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#66371B]/60 px-1">Profile Photo (Optional)</label>
                    <div className="flex items-center gap-3">
                      <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-white border border-[#E8DCC8] text-[#66371B] text-sm font-semibold hover:bg-[#E8DCC8] transition-all"
                      >
                        <FaCamera className="text-[#8A6240]" />
                        {preview ? 'Change' : 'Upload'}
                      </button>
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        onChange={handleImageChange}
                        accept="image/*"
                        className="hidden"
                      />
                      {preview && (
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#8A6240] shadow-sm">
                          <img src={preview} alt="preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#66371B]/60 px-1">Your Rating (1-5)</label>
                    <input 
                      type="number" 
                      min="1" 
                      max="5" 
                      step="0.1"
                      required
                      value={form.rating}
                      onChange={e => setForm({...form, rating: parseFloat(e.target.value) || 0})}
                      placeholder="5.0"
                      className="w-full px-5 py-3.5 rounded-2xl bg-white border border-[#E8DCC8] focus:border-[#8A6240] outline-none text-[#66371B] transition-all"
                    />
                  </div>
                </div>

                {/* Message */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#66371B]/60 px-1">Message</label>
                  <textarea 
                    required
                    rows={4}
                    value={form.content}
                    onChange={e => setForm({...form, content: e.target.value})}
                    placeholder="Tell us about your experience..."
                    className="w-full px-5 py-3.5 rounded-2xl bg-white border border-[#E8DCC8] focus:border-[#8A6240] outline-none text-[#66371B] transition-all resize-none"
                  />
                </div>

                {error && <p className="text-red-500 text-sm font-bold text-center">{error}</p>}

                <button 
                  disabled={status === 'loading'}
                  className="w-full py-5 rounded-[2rem] bg-[#66371B] text-[#F7F1E1] font-bold text-lg hover:bg-[#8A6240] transition-all shadow-xl disabled:opacity-50 flex items-center justify-center gap-3 active:scale-[0.98]"
                >
                  {status === 'loading' ? (
                    <>
                      <FaSpinner className="animate-spin" />
                      Submitting...
                    </>
                  ) : 'Submit'}
                </button>
              </form>
            </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
