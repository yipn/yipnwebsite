'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaPlus, FaSpinner, FaQuoteRight } from 'react-icons/fa';
import TestimonialCard from '@/components/TestimonialCard';
import TestimonialForm from '@/components/TestimonialForm';

interface Testimonial {
  id: string;
  name: string;
  role?: string;
  rating: number;
  content: string;
  image?: string | null;
}

const theme = {
  dark: '#66371B',
  cream: '#F7F1E1',
  tan: '#8A6240',
  pale: '#E8DCC8',
  muted: '#9B7A5C',
};

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/testimonials');
      // res.ok check removed to handle fallback [] gracefully
      const data = await res.json();
      setTestimonials(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching testimonials:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F1E1] pt-6 pb-4 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#8A6240]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#66371B]/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <main className="container mx-auto px-6 relative z-10">
        {/* Header Section */}
        <header className="max-w-3xl mx-auto text-center mb-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-xl md:text-2xl font-bold mb-2 text-[#66371B] leading-tight mt-1">
              What our Yogis <span className="opacity-40 italic">have to say.</span>
            </h1>
            
            <p className="text-sm text-[#9B7A5C] mb-4">
              Real stories from our community.
            </p>

            <button
              onClick={() => setIsFormOpen(true)}
              className="group relative inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#66371B] text-white font-bold text-xs hover:bg-[#8A6240] transition-all shadow-md active:scale-[0.98]"
            >
              <span>Write a review</span>
              <FaPlus size={10} className="group-hover:rotate-90 transition-transform" />
            </button>
          </motion.div>
        </header>

        {/* Masonry Grid Section */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6"
        >
          {testimonials.map((t, idx) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
            >
              <TestimonialCard testimonial={t} />
            </motion.div>
          ))}
        </motion.div>
      </main>

      {/* Submission Form Component */}
      <TestimonialForm 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSuccess={fetchTestimonials} 
      />
    </div>
  );
}