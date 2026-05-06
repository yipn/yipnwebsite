'use client';

import { useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  FaPlus, FaMinus, FaQuestionCircle, FaArrowRight, 
  FaSearch, FaChevronDown, FaThumbsUp, FaThumbsDown 
} from 'react-icons/fa';

import { getFAQs } from '@/lib/admin/actions/faq';

// ─── Scroll-reveal hook ──────────────────────────────────────────────────────
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            (e.target as HTMLElement).classList.add('revealed');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

type FAQ = {
  id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
};

type Category = {
  id: string;
  title: string;
  faqs: FAQ[];
};

function FAQItem({ faq }: { faq: FAQ }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={`group border-b border-[var(--color-pale)] py-2 transition-all duration-300 ${isOpen ? 'bg-white/40 -mx-4 px-4 rounded-2xl' : ''}`}>
      <button 
        onClick={(e) => {
          e.preventDefault();
          setIsOpen(!isOpen);
        }}
        className="w-full py-5 flex items-center justify-between text-left focus:outline-none cursor-pointer"
        aria-expanded={isOpen}
      >
        <span className={`text-lg font-bold transition-colors duration-300 ${isOpen ? 'text-[var(--color-tan)]' : 'text-[var(--color-dark)] group-hover:text-[var(--color-tan)]'}`}>
          {faq.question}
        </span>
        <div className={`flex-shrink-0 ml-4 w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center transition-all duration-300 ${isOpen ? 'bg-[var(--color-tan)] text-white' : 'text-[var(--color-tan)] group-hover:bg-[var(--color-tan)] group-hover:text-white'}`}>
          <FaChevronDown className={`text-sm transition-transform duration-300 ${isOpen ? 'rotate-180' : 'rotate-0'}`} />
        </div>
      </button>
      <div 
        className={`overflow-hidden transition-all duration-500 ease-in-out ${isOpen ? 'max-h-[800px] opacity-100 mb-6' : 'max-h-0 opacity-0'}`}
      >
        <div className="pt-2 text-[var(--color-muted)] leading-relaxed text-lg space-y-5">
          <p className="border-l-4 border-[var(--color-tan)]/30 pl-6">{faq.answer}</p>
          <div className="flex items-center gap-6 pt-6 border-t border-[var(--color-pale)]/50">
            <span className="text-[10px] uppercase tracking-widest font-black opacity-40">Was this helpful?</span>
            <div className="flex items-center gap-4">
              <button className="flex items-center gap-2 text-sm font-bold hover:text-[var(--color-tan)] transition-colors opacity-60 hover:opacity-100">
                <FaThumbsUp className="text-xs" /> Yes
              </button>
              <button className="flex items-center gap-2 text-sm font-bold hover:text-[var(--color-tan)] transition-colors opacity-60 hover:opacity-100">
                <FaThumbsDown className="text-xs" /> No
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FaqPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useReveal();

  useEffect(() => {
    async function load() {
      try {
        const data = await getFAQs();
        setFaqs(data as FAQ[]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, FAQ[]>();
    faqs.forEach(f => {
      const cat = f.category || 'General';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(f);
    });
    
    return Array.from(map.entries()).map(([name, items]) => ({
      id: name.toLowerCase().replace(/\s+/g, '-'),
      title: name,
      faqs: items.sort((a, b) => (a.order || 0) - (b.order || 0))
    }));
  }, [faqs]);

  const filteredData = useMemo(() => {
    if (!searchQuery) return categories;
    const q = searchQuery.toLowerCase();
    return categories.map(cat => ({
      ...cat,
      faqs: cat.faqs.filter(faq => 
        faq.question.toLowerCase().includes(q) || 
        faq.answer.toLowerCase().includes(q)
      )
    })).filter(cat => cat.faqs.length > 0);
  }, [categories, searchQuery]);

  return (
    <div className="w-full min-h-screen bg-[var(--color-cream)]">
      <style>{`
        [data-reveal] {
          opacity: 0;
          transform: translateY(20px);
          transition: all 0.6s cubic-bezier(0.22, 1, 0.36, 1);
        }
        [data-reveal].revealed {
          opacity: 1;
          transform: translateY(0);
        }
        .sidebar-sticky {
          position: sticky;
          top: 7rem;
        }
      `}</style>

      {/* ── Page Header ── */}
      <section className="bg-[var(--color-dark)] pt-32 pb-20 px-4 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <Image src="/images/sections/section-holistic-real.webp" alt="FAQ" fill className="object-cover" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto space-y-8">
          <div data-reveal className="inline-block px-4 py-1.5 rounded-full bg-[var(--color-tan)]/20 border border-[var(--color-tan)]/30 text-[var(--color-tan)] text-[10px] font-bold uppercase tracking-[0.2em] mb-4">
            Help Center
          </div>
          <h1 data-reveal className="text-5xl md:text-7xl font-bold text-white tracking-tight">How can we help?</h1>
          <p data-reveal className="text-white/60 text-lg md:text-xl font-medium">Search our knowledge base or browse categories below</p>
          
          <div data-reveal className="max-w-2xl mx-auto relative mt-12 shadow-2xl">
            <FaSearch className="absolute left-7 top-1/2 -translate-y-1/2 text-[var(--color-muted)] text-xl" />
            <input 
              type="text" 
              placeholder="Search for questions..." 
              className="w-full pl-16 pr-8 py-6 rounded-full bg-white border-2 border-transparent focus:border-[var(--color-tan)] text-[var(--color-dark)] text-lg placeholder-[var(--color-muted)] transition-all outline-none shadow-xl"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-20 lg:py-28">
        <div className="lg:flex gap-20">
          
          {/* ── Sidebar ── */}
          <aside className="lg:w-1/4 mb-16 lg:mb-0">
            <div className="sidebar-sticky space-y-10">
              <nav className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.3em] font-black text-[var(--color-tan)] mb-6 px-4">Categories</p>
                <button 
                  onClick={() => setActiveCategory(null)}
                  className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl font-bold transition-all ${!activeCategory ? 'bg-white text-[var(--color-dark)] shadow-xl ring-1 ring-[var(--color-pale)]' : 'text-[var(--color-muted)] hover:bg-white/50'}`}
                >
                  All Questions
                  <div className={`w-1.5 h-1.5 rounded-full bg-[var(--color-tan)] transition-opacity ${!activeCategory ? 'opacity-100' : 'opacity-0'}`} />
                </button>
                {categories.map(cat => (
                  <button 
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      document.getElementById(cat.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl font-bold transition-all ${activeCategory === cat.id ? 'bg-white text-[var(--color-dark)] shadow-xl ring-1 ring-[var(--color-pale)]' : 'text-[var(--color-muted)] hover:bg-white/50'}`}
                  >
                    {cat.title}
                    <div className={`w-1.5 h-1.5 rounded-full bg-[var(--color-tan)] transition-opacity ${activeCategory === cat.id ? 'opacity-100' : 'opacity-0'}`} />
                  </button>
                ))}
              </nav>

              <div className="p-8 rounded-3xl bg-[var(--color-light-cream)] border border-[var(--color-pale)] shadow-sm">
                <h4 className="font-bold text-[var(--color-dark)] mb-3">Can't find it?</h4>
                <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-6">Our community support is here to help with any specifics.</p>
                <Link href="/contact" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[var(--color-dark)] text-white text-sm font-bold hover:bg-[var(--color-tan)] transition-all shadow-md">
                  Contact Us
                </Link>
              </div>
            </div>
          </aside>

          {/* ── Content ── */}
          <main className="lg:w-3/4">
            {filteredData.length > 0 ? (
              <div className="space-y-20">
                {filteredData
                  .filter(cat => !activeCategory || cat.id === activeCategory)
                  .map(category => (
                    <section key={category.id} id={category.id} data-reveal className="space-y-8">
                      <h2 className="text-3xl font-bold text-[var(--color-dark)] tracking-tight">
                        {category.title}
                      </h2>
                      <div className="grid gap-2">
                        {category.faqs.map(faq => (
                          <FAQItem key={faq.id} faq={faq} />
                        ))}
                      </div>
                    </section>
                  ))
                }
              </div>
            ) : (
              <div className="text-center py-32 bg-white/30 rounded-[2.5rem] border-2 border-dashed border-[var(--color-pale)]">
                <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-4">No results found</h3>
                <p className="text-[var(--color-muted)] mb-10">We couldn't find anything matching your search query.</p>
                <button 
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory(null);
                  }}
                  className="px-8 py-3 rounded-full bg-[var(--color-tan)] text-white font-bold hover:bg-[var(--color-dark)] transition-all shadow-lg"
                >
                  Clear all filters
                </button>
              </div>
            )}
            
            {/* Trust Banner */}
            <div data-reveal className="mt-32 p-12 lg:p-16 rounded-[3rem] bg-[var(--color-tan)] text-white relative overflow-hidden group shadow-2xl">
              <div className="absolute bottom-0 right-0 w-80 h-80 bg-white/10 rounded-full translate-y-1/2 translate-x-1/2 blur-3xl" />
              <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
                <div className="flex-1 space-y-4 text-center md:text-left">
                  <h3 className="text-3xl md:text-4xl font-bold">Still Need Help?</h3>
                  <p className="text-lg text-white/80">Our support coordinators are ready to assist you on WhatsApp or Email.</p>
                </div>
                <div className="flex flex-wrap justify-center gap-4">
                  <a href="https://wa.me/254733334041" target="_blank" className="px-8 py-4 rounded-full bg-white text-[var(--color-dark)] font-black hover:scale-105 transition-all shadow-xl">
                    Chat Now
                  </a>
                  <Link href="/contact" className="px-8 py-4 rounded-full border-2 border-white/30 text-white font-black hover:bg-white hover:text-[var(--color-dark)] transition-all">
                    Email Us
                  </Link>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
