'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs, query } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';
import { FaLeaf } from 'react-icons/fa';

import { normalizeImageUrl } from '@/lib/media';

const toSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

import { Product, CartItem } from '@/lib/shop';
import CartDrawer from '@/components/CartDrawer';

const CATEGORIES = ['All', 'Mats', 'Clothing', 'Accessories', 'Wellness', 'Bundles'];

const PRICE_BRACKETS = [
  { label: 'All prices', min: 0, max: Infinity },
  { label: 'Under Ksh 1,000', min: 0, max: 1000 },
  { label: 'Ksh 1,000 – 2,500', min: 1000, max: 2500 },
  { label: 'Ksh 2,500 – 5,000', min: 2500, max: 5000 },
  { label: 'Over Ksh 5,000', min: 5000, max: Infinity },
];

function usePageSize() {
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setCols(w < 640 ? 2 : w < 1024 ? 3 : 4);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);
  return cols * 4;
}

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [priceBracketIdx, setPriceBracketIdx] = useState(0);
  const [page, setPage] = useState(1);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({});
  const router = useRouter();

  const [isSticky, setIsSticky] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const controlBarRef = useRef<HTMLDivElement>(null);

  const pageSize = usePageSize();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const q = query(collection(clientDb, 'products'));
        const snapshot = await getDocs(q);
        if (!mounted || snapshot.empty) return;
        const liveProducts: Product[] = snapshot.docs.map(doc => {
          const d = doc.data() as any;
          return {
            id: doc.id, name: d.name ?? 'Product', description: d.description ?? '', price: d.price ?? 0,
            category: d.category ?? 'Shop', stock: d.stock ?? 999,
            imageUrl: normalizeImageUrl(d.images?.[0] ?? d.imageUrl ?? '/images/fallback.webp'),
            additionalUrls: (d.images ?? (d.imageUrl ? [d.imageUrl] : [])).map(normalizeImageUrl),
            tags: d.tags ?? [], isActive: true, variants: d.variants ?? [],
          };
        });
        setProducts(liveProducts.filter(p => p.isActive));
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  /* Load cart from localStorage on mount */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('yitp_cart') || '[]');
        if (Array.isArray(stored) && stored.length > 0) setCart(stored);
      } catch { /* ignore */ }
    }
  }, []);

  /* Sync cart to localStorage on every change */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('yitp_cart', JSON.stringify(cart));
    }
  }, [cart]);

  /* Sticky scroll listener */
  useEffect(() => {
    const onScroll = () => {
      if (!heroRef.current) return;
      const heroBottom = heroRef.current.getBoundingClientRect().bottom;
      setIsSticky(heroBottom <= 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ── Filtered + searched products ───────────────────────── */
  const filtered = useMemo(() => {
    const bracket = PRICE_BRACKETS[priceBracketIdx] ?? PRICE_BRACKETS[0]!;
    return products.filter((p) => {
      const matchCat = category === 'All' || p.category === category;
      const matchPrice = p.price >= bracket.min && p.price <= bracket.max;
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchPrice && matchSearch;
    });
  }, [products, category, priceBracketIdx, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  /* Reset page on filter change */
  useEffect(() => { setPage(1); }, [search, category, priceBracketIdx]);

  /* ── Page change with scroll + fade ─────────────────────── */
  const goToPage = useCallback(
    (next: number) => {
      if (next === page) return;
      setPageLoading(true);
      setTimeout(() => {
        setPage(next);
        setPageLoading(false);
        gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 280);
    },
    [page],
  );

  /* ── Cart helpers ────────────────────────────────────────── */
  const addToCart = useCallback((product: Product) => {
    // If product has variants, show selector modal first
    if (product.variants && product.variants.length > 0) {
      setVariantSelections({});
      setVariantProduct(product);
      return;
    }
    setCart((prev) => {
      const key = product.id;
      const existing = prev.find((c) => c.product.id === key && Object.keys(c.selectedVariants || {}).length === 0);
      if (existing) return prev.map((c) => c === existing ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { product, quantity: 1, selectedVariants: {}, totalPrice: product.price }];
    });
  }, []);

  const addToCartWithVariants = useCallback((product: Product, variants: Record<string, string>) => {
    setCart((prev) => {
      // Find existing item with same product + same variant combo
      const varKey = JSON.stringify(variants);
      const existing = prev.find((c) => c.product.id === product.id && JSON.stringify(c.selectedVariants) === varKey);
      if (existing) return prev.map((c) => c === existing ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { product, quantity: 1, selectedVariants: variants, totalPrice: product.price }];
    });
    setVariantProduct(null);
  }, []);

  const updateCartQty = useCallback((item: CartItem, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i !== item);
      return prev.map((i) => i === item ? { ...i, quantity: qty } : i);
    });
  }, []);

  const removeFromCart = useCallback((item: CartItem) => {
    setCart((prev) => prev.filter((i) => i !== item));
  }, []);

  const cartTotal = cart.reduce((sum, c) => sum + (c.totalPrice || c.product.price) * c.quantity, 0);
  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  /* ── Cols class ──────────────────────────────────────────── */
  // We use inline CSS grid for the responsive columns
  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(var(--shop-cols, 4), minmax(0, 1fr))',
    gap: '1.25rem',
    transition: 'opacity 0.28s ease',
    opacity: pageLoading ? 0 : 1,
  };

  /* ─────────────────────────────────────────────────────────────
     RENDER
  ───────────────────────────────────────────────────────────── */
  return (
    <>
      {/* ═══════════════════════════════════════════════════════
          Scoped Styles
      ════════════════════════════════════════════════════════ */}
      <style>{`
        /* ── CSS vars ─────────────────────────────────────── */
        :root {
          --shop-cols: 2;
        }
        @media (min-width: 640px) { :root { --shop-cols: 3; } }
        @media (min-width: 1024px) { :root { --shop-cols: 4; } }

        /* ── Hero Custom Removed to use Tailwind ── */

        /* ── Control Bar ──────────────────────────────────── */
        .shop-control-bar {
          position: relative;
          z-index: 30; /* Less than navbar (40) */
          transition: box-shadow 0.3s, background 0.3s;
        }
        .shop-control-bar--inline {
          margin-top: -2.75rem;
          padding: 0 1.5rem;
        }
        .shop-control-bar--sticky {
          position: sticky;
          top: 64px !important; /* Force offset below navbar */
          padding: 0.75rem 1.5rem;
          background: rgba(255, 252, 248, 0.92);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 2px 20px rgba(66, 30, 10, 0.1);
          border-bottom: 1px solid rgba(232, 220, 200, 0.6);
        }
        @media (min-width: 1024px) {
          .shop-control-bar--sticky {
            top: 66px !important;
          }
        }
        .shop-control-inner {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: #ffffff;
          border-radius: var(--radius-lg);
          border: 1px solid #e8dcc8;
          box-shadow: 0 4px 24px rgba(66, 30, 10, 0.09);
          padding: 0.75rem 1rem;
          flex-wrap: wrap;
        }
        .shop-control-bar--sticky .shop-control-inner {
          background: transparent;
          border: none;
          box-shadow: none;
          padding: 0;
        }

        /* ── Search input ─────────────────────────────────── */
        .shop-search {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex: 1;
          min-width: 160px;
          background: #fdf8f3;
          border: 1.5px solid #e8dcc8;
          border-radius: var(--radius-full);
          padding: 0.5rem 1.25rem;
          transition: border-color 0.2s;
        }
        .shop-search:focus-within { border-color: #8a6240; }
        .shop-search input {
          border: none;
          background: transparent;
          outline: none;
          font-size: 0.875rem;
          color: #3d1f0d;
          width: 100%;
        }
        .shop-search input::placeholder { color: #b8967a; }

        /* ── Filter selects ───────────────────────────────── */
        .shop-filter-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        .shop-select {
          appearance: none;
          background: #fdf8f3 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a6240' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") no-repeat right 0.625rem center;
          border: 1.5px solid #e8dcc8;
          border-radius: var(--radius-full);
          padding: 0.5rem 2.25rem 0.5rem 1.25rem;
          font-size: 0.8125rem;
          color: #3d1f0d;
          font-weight: 600;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
          outline: none;
        }
        .shop-select:focus, .shop-select:hover { border-color: #8a6240; }

        /* ── Cart button ──────────────────────────────────── */
        .shop-cart-btn {
          position: relative;
          display: flex;
          align-items: center;
          gap: 0.4375rem;
          padding: 0.5rem 1.125rem;
          background: #66371b;
          color: #fff;
          border: none;
          border-radius: var(--radius-full);
          font-size: 0.8125rem;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.02em;
          transition: background 0.2s, transform 0.15s;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .shop-cart-btn:hover { background: #8a6240; }
        .shop-cart-btn:active { transform: scale(0.97); }
        .shop-cart-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 18px;
          height: 18px;
          padding: 0 4px;
          background: #d4a877;
          color: #3d1f0d;
          border-radius: 999px;
          font-size: 0.6875rem;
          font-weight: 800;
        }

        /* ── Product Grid ─────────────────────────────────── */
        .shop-product-card {
          position: relative;
          border-radius: var(--radius-lg);
          overflow: hidden;
          background: #ffffff;
          border: 1px solid #f0e6d8;
          box-shadow: 0 2px 10px rgba(66, 30, 10, 0.06);
          transition: box-shadow 0.3s ease, transform 0.3s ease;
          cursor: pointer;
        }
        .shop-product-card:hover {
          box-shadow: 0 10px 32px rgba(66, 30, 10, 0.15);
          transform: translateY(-3px);
        }

        .shop-product-card__img-wrap {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: #f5efe6;
        }
        .shop-product-card__img-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
        .shop-product-card:hover .shop-product-card__img-wrap img {
          transform: scale(1.06);
        }

        /* Out of stock badge */
        .shop-product-card__oos {
          position: absolute;
          top: 0.625rem;
          left: 0.625rem;
          background: rgba(0,0,0,0.45);
          color: #fff;
          font-size: 0.6875rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 0.25rem 0.625rem;
          border-radius: 6px;
          backdrop-filter: blur(4px);
        }

        /* Add to cart hover overlay */
        .shop-product-card__overlay {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 0.875rem;
          background: linear-gradient(to top, rgba(66, 30, 10, 0.88), transparent);
          transform: translateY(100%);
          transition: transform 0.28s cubic-bezier(0.34, 1.2, 0.64, 1);
        }
        .shop-product-card:hover .shop-product-card__overlay { transform: translateY(0); }

        .shop-atc-btn {
          width: 100%;
          padding: 0.625rem;
          background: #fff;
          color: #66371b;
          border: none;
          border-radius: var(--radius-full);
          font-size: 0.8125rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.18s;
          letter-spacing: 0.03em;
        }
        .shop-atc-btn:hover { background: #fdf8f3; }
        .shop-atc-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .shop-product-card__body {
          padding: 0.875rem;
        }
        .shop-product-card__cat {
          font-size: 0.6875rem;
          font-weight: 700;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #8a6240;
          margin: 0 0 0.3rem;
        }
        .shop-product-card__name {
          font-family: 'Cormorant Garamond', serif;
          font-size: 1.125rem;
          font-weight: 700;
          color: #3d1f0d;
          margin: 0 0 0.375rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .shop-product-card__price {
          font-size: 0.9375rem;
          font-weight: 800;
          color: #66371b;
          margin: 0;
        }

        /* ── Skeleton loaders ─────────────────────────────── */
        @keyframes shimmer {
          0% { background-position: -400px 0; }
          100% { background-position: 400px 0; }
        }
        .shop-skeleton {
          border-radius: 14px;
          overflow: hidden;
          background: #f5efe6;
          border: 1px solid #ede4d5;
        }
        .shop-skeleton__img {
          aspect-ratio: 3 / 4;
          background: linear-gradient(90deg, #ede4d5 25%, #f5efe6 50%, #ede4d5 75%);
          background-size: 800px 100%;
          animation: shimmer 1.4s infinite;
        }
        .shop-skeleton__line {
          height: 12px;
          border-radius: 6px;
          background: linear-gradient(90deg, #ede4d5 25%, #f5efe6 50%, #ede4d5 75%);
          background-size: 800px 100%;
          animation: shimmer 1.4s infinite;
          margin: 0.875rem 0.875rem 0.5rem;
        }
        .shop-skeleton__line--short {
          width: 50%;
          height: 10px;
          margin: 0 0.875rem 0.875rem;
        }

        /* ── Pagination ───────────────────────────────────── */
        .shop-pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          margin-top: 2.5rem;
          flex-wrap: wrap;
        }
        .shop-page-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 38px;
          height: 38px;
          padding: 0 0.625rem;
          border-radius: var(--radius-full);
          border: 1.5px solid #e8dcc8;
          background: #fff;
          color: #66371b;
          font-size: 0.875rem;
          font-weight: 650;
          cursor: pointer;
          transition: background 0.18s, border-color 0.18s, color 0.18s;
        }
        .shop-page-btn:hover { border-color: #8a6240; background: #fdf8f3; }
        .shop-page-btn--active { background: #66371b; color: #fff; border-color: #66371b; }
        .shop-page-btn:disabled { opacity: 0.35; cursor: default; }

        /* ── Cart Sidebar ─────────────────────────────────── */
        .shop-cart-backdrop {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: rgba(10, 6, 4, 0.5);
          backdrop-filter: blur(2px);
          animation: fade-in 0.22s ease;
        }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }

        .shop-cart-drawer {
          position: fixed;
          top: 0;
          right: 0;
          bottom: 0;
          z-index: 201;
          width: min(400px, 100vw);
          background: #fff;
          box-shadow: -8px 0 40px rgba(66, 30, 10, 0.18);
          display: flex;
          flex-direction: column;
          animation: slide-in 0.3s cubic-bezier(0.34, 1.1, 0.64, 1);
        }
        @keyframes slide-in { from { transform: translateX(100%); } to { transform: translateX(0); } }

        .shop-cart-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid #f0e6d8;
        }
        .shop-cart-header h2 { margin: 0; font-size: 1.25rem; font-family: 'Cormorant Garamond', serif; font-weight: 800; color: #3d1f0d; }

        .shop-cart-body {
          flex: 1;
          overflow-y: auto;
          padding: 1rem 1.5rem;
        }
        .shop-cart-item {
          display: flex;
          gap: 0.875rem;
          align-items: flex-start;
          padding: 0.875rem 0;
          border-bottom: 1px solid #f5efe6;
        }
        .shop-cart-item img {
          width: 60px;
          height: 70px;
          border-radius: 8px;
          object-fit: cover;
          background: #f5efe6;
          flex-shrink: 0;
        }
        .shop-cart-item__info { flex: 1; min-width: 0; }
        .shop-cart-item__name { font-size: 0.875rem; font-weight: 700; color: #3d1f0d; margin: 0 0 0.25rem; }
        .shop-cart-item__price { font-size: 0.875rem; color: #66371b; font-weight: 650; }
        .shop-cart-item__remove {
          background: none;
          border: none;
          color: #b8967a;
          cursor: pointer;
          padding: 0.25rem;
          border-radius: 6px;
          transition: color 0.18s;
          flex-shrink: 0;
        }
        .shop-cart-item__remove:hover { color: #66371b; }

        .shop-cart-empty {
          text-align: center;
          color: #9b7a5c;
          font-size: 0.9375rem;
          padding: 2rem;
        }

        .shop-cart-footer {
          padding: 1.25rem 1.5rem;
          border-top: 1px solid #f0e6d8;
        }
        .shop-cart-footer__total {
          display: flex;
          justify-content: space-between;
          font-size: 1rem;
          font-weight: 800;
          color: #3d1f0d;
          margin-bottom: 1rem;
        }
        .shop-checkout-btn {
          width: 100%;
          padding: 0.875rem;
          background: #66371b;
          color: #fff;
          border: none;
          border-radius: var(--radius-full);
          font-size: 0.9375rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s;
        }
        .shop-checkout-btn:hover { background: #8a6240; }

        /* ── Empty state ──────────────────────────────────── */
        .shop-empty {
          grid-column: 1 / -1;
          text-align: center;
          padding: 4rem 1rem;
          color: #9b7a5c;
          font-size: 0.9375rem;
        }
        .shop-empty-icon {
          font-size: 2.5rem;
          display: block;
          margin-bottom: 0.75rem;
        }

        /* ── Results summary ──────────────────────────────── */
        .shop-summary {
          font-size: 0.8125rem;
          color: #9b7a5c;
          margin-bottom: 1.25rem;
          font-weight: 500;
        }

        /* ── Icon button ──────────────────────────────────── */
        .shop-icon-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #66371b;
          padding: 0.375rem;
          border-radius: 8px;
          display: flex;
          align-items: center;
          transition: background 0.18s;
        }
        .shop-icon-btn:hover { background: #f5efe6; }
      `}</style>

      {/* ═══════════════════════════════════════════════════════
          Hero
      ════════════════════════════════════════════════════════ */}
      <div ref={heroRef} className="relative overflow-hidden py-16 sm:py-24 px-4 text-center" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full opacity-20 -translate-x-1/3 -translate-y-1/3" style={{ backgroundColor: 'var(--color-tan, #8A6240)' }} />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-10 translate-x-1/3 translate-y-1/3" style={{ backgroundColor: 'var(--color-dark, #66371B)' }} />

        <div className="relative max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase mb-4 px-4 py-2 rounded-full" style={{ backgroundColor: 'rgba(138,98,64,0.12)', color: 'var(--color-tan, #8A6240)' }}>
            <FaLeaf size={10} /> Yoga in the Park · Shop
          </span>
          <h1 className="text-4xl sm:text-6xl font-bold leading-tight mb-4" style={{ color: 'var(--color-dark, #66371B)', fontFamily: 'var(--font-heading)' }}>
            Mindful Goods<br />for Your Practice
          </h1>
          <p className="text-base sm:text-lg leading-relaxed" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
            Curated yoga essentials — sustainably sourced, made to accompany your journey under the Nairobi sky.
          </p>
        </div>

        {/* ── Control Bar (inline position inside hero) ── */}
        {!isSticky && (
          <div className="relative z-10 shop-control-bar shop-control-bar--inline" style={{ width: '100%', maxWidth: 860, margin: '2.5rem auto 0' }}>
            <ControlBar
              search={search}
              onSearch={setSearch}
              priceBracketIdx={priceBracketIdx}
              onPriceBracket={setPriceBracketIdx}
              category={category}
              onCategory={setCategory}
              cartCount={cartCount}
              onCartOpen={() => setCartOpen(true)}
            />
          </div>
        )}
      </div>

      {/* ── Control Bar (sticky) ── */}
      {isSticky && (
        <div className="shop-control-bar shop-control-bar--sticky">
          <ControlBar
            search={search}
            onSearch={setSearch}
            priceBracketIdx={priceBracketIdx}
            onPriceBracket={setPriceBracketIdx}
            category={category}
            onCategory={setCategory}
            cartCount={cartCount}
            onCartOpen={() => setCartOpen(true)}
          />
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          Product Grid
      ════════════════════════════════════════════════════════ */}
      <div
        style={{ maxWidth: 1200, margin: '0 auto', padding: '2.5rem 1.5rem 3rem' }}
        ref={gridRef}
      >
        {/* Results summary */}
        {!loading && (
          <p className="shop-summary">
            {filtered.length === 0
              ? 'No products match your filters.'
              : `Showing ${Math.min((page - 1) * pageSize + 1, filtered.length)}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length} product${filtered.length !== 1 ? 's' : ''}`}
          </p>
        )}

        {/* Grid */}
        <div style={gridStyle}>
          {loading
            ? Array.from({ length: pageSize }).map((_, i) => (
              <div key={i} className="shop-skeleton">
                <div className="shop-skeleton__img" />
                <div className="shop-skeleton__line" />
                <div className="shop-skeleton__line shop-skeleton__line--short" />
              </div>
            ))
            : paginated.length === 0
              ? (
                <div className="shop-empty">
                  <span className="shop-empty-icon">🌿</span>
                  No products match your search.
                  <br />
                  <button
                    type="button"
                    style={{
                      marginTop: '0.875rem',
                      background: 'none',
                      border: '1.5px solid #8a6240',
                      borderRadius: 8,
                      color: '#66371b',
                      padding: '0.4rem 1rem',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                    onClick={() => { setSearch(''); setCategory('All'); setPriceBracketIdx(0); }}
                  >
                    Clear filters
                  </button>
                </div>
              )
              : paginated.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={addToCart}
                />
              ))}
        </div>

        {/* ── Pagination ────────────────────────────────── */}
        {!loading && totalPages > 1 && (
          <div className="shop-pagination">
            <button
              type="button"
              className="shop-page-btn"
              disabled={page === 1}
              onClick={() => goToPage(page - 1)}
              aria-label="Previous page"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .reduce<(number | '…')[]>((acc, p, idx, arr) => {
                if (idx > 0 && (p as number) - (arr[idx - 1] as number) > 1) acc.push('…');
                acc.push(p);
                return acc;
              }, [])
              .map((item, i) =>
                item === '…' ? (
                  <span key={`ellipsis-${i}`} style={{ color: '#9b7a5c', fontSize: '0.875rem', padding: '0 0.25rem' }}>…</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className={`shop-page-btn${page === item ? ' shop-page-btn--active' : ''}`}
                    onClick={() => goToPage(item as number)}
                    aria-label={`Page ${item}`}
                    aria-current={page === item ? 'page' : undefined}
                  >
                    {item}
                  </button>
                ),
              )}

            <button
              type="button"
              className="shop-page-btn"
              disabled={page === totalPages}
              onClick={() => goToPage(page + 1)}
              aria-label="Next page"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════
          Cart Drawer
      ════════════════════════════════════════════════════════ */}
      {cartOpen && (
        <CartDrawer
          cart={cart}
          onClose={() => setCartOpen(false)}
          onUpdateQty={updateCartQty}
          onRemove={removeFromCart}
          onCheckout={() => router.push('/checkout/products')}
        />
      )}

      {/* ═══════════════════════════════════════════════════════
          Variant Picker Modal
      ════════════════════════════════════════════════════════ */}
      {variantProduct && (
        <>
          <div
            className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm"
            onClick={() => setVariantProduct(null)}
          />
          <div className="fixed z-[201] bottom-0 left-0 right-0 md:bottom-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-md w-full bg-white md:rounded-[2rem] rounded-t-[2rem] p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#9B7A5C] mb-1">Select Options</p>
                <h3 className="font-bold text-[#3d1f0d] text-xl leading-tight">{variantProduct.name}</h3>
              </div>
              <button onClick={() => setVariantProduct(null)} className="p-2 rounded-full hover:bg-[#f5efe6] text-[#8a6240]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="space-y-5 mb-6">
              {(variantProduct.variants || []).map((variant: any) => (
                <div key={variant.id || variant.name}>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#9B7A5C] mb-2">{variant.name || variant.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {(variant.options || []).map((opt: any) => {
                      const label = typeof opt === 'object' ? opt.name : opt;
                      const hex = typeof opt === 'object' ? opt.hex : null;
                      const selected = variantSelections[variant.name || variant.label] === label;
                      return (
                        <button
                          key={label}
                          onClick={() => setVariantSelections(prev => ({ ...prev, [variant.name || variant.label]: label }))}
                          className={`px-3 py-1.5 rounded-full text-sm font-semibold border-2 transition-all ${selected ? 'border-[#66371B] bg-[#66371B] text-white' : 'border-[#E8DCC8] text-[#66371B] hover:border-[#8A6240]'}`}
                        >
                          {hex && <span className="inline-block w-3 h-3 rounded-full mr-1.5 border border-white/50" style={{ backgroundColor: hex }} />}
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                const allSelected = (variantProduct.variants || []).every(
                  (v: any) => variantSelections[v.name || v.label]
                );
                if (!allSelected) return;
                addToCartWithVariants(variantProduct, variantSelections);
              }}
              disabled={(variantProduct.variants || []).some(
                (v: any) => !variantSelections[v.name || v.label]
              )}
              className="w-full py-3.5 bg-[#66371B] text-white rounded-2xl font-bold text-sm disabled:opacity-40 hover:bg-[#8A6240] transition-colors"
            >
              Add to Cart — Ksh {variantProduct.price.toLocaleString()}
            </button>
            {(variantProduct.variants || []).some((v: any) => !variantSelections[v.name || v.label]) && (
              <p className="text-center text-[11px] text-[#9B7A5C] mt-2">Please select all options above</p>
            )}
          </div>
        </>
      )}
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────────────────────────────────────── */

/* ── Control Bar ────────────────────────────────────────────────────────── */
function ControlBar({
  search,
  onSearch,
  priceBracketIdx,
  onPriceBracket,
  category,
  onCategory,
  cartCount,
  onCartOpen,
}: {
  search: string;
  onSearch: (v: string) => void;
  priceBracketIdx: number;
  onPriceBracket: (i: number) => void;
  category: string;
  onCategory: (v: string) => void;
  cartCount: number;
  onCartOpen: () => void;
}) {
  return (
    <div className="shop-control-inner">
      {/* Search */}
      <label className="shop-search" style={{ flex: 1 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8a6240" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="search"
          placeholder="Search products…"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          aria-label="Search products"
        />
      </label>

      {/* Filters */}
      <div className="shop-filter-group">
        <select
          className="shop-select"
          value={category}
          onChange={(e) => onCategory(e.target.value)}
          aria-label="Filter by category"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          className="shop-select"
          value={priceBracketIdx}
          onChange={(e) => onPriceBracket(Number(e.target.value))}
          aria-label="Filter by price range"
        >
          {PRICE_BRACKETS.map((b, i) => (
            <option key={i} value={i}>{b.label}</option>
          ))}
        </select>
      </div>

      {/* Cart */}
      <button type="button" className="shop-cart-btn" onClick={onCartOpen} aria-label={`Open cart (${cartCount} items)`}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
        Cart
        {cartCount > 0 && (
          <span className="shop-cart-badge">{cartCount}</span>
        )}
      </button>
    </div>
  );
}

/* ── Product Card ────────────────────────────────────────────────────────── */
function ProductCard({
  product,
  onAddToCart,
}: {
  product: Product;
  onAddToCart: (p: Product) => void;
}) {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div className="shop-product-card">
      {/* Image */}
      <Link href={`/shop/${toSlug(product.name)}`} className="shop-product-card__img-wrap" style={{ display: 'block', textDecoration: 'none' }}>
        {!imgLoaded && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, #ede4d5 25%, #f5efe6 50%, #ede4d5 75%)',
              backgroundSize: '800px 100%',
              animation: 'shimmer 1.4s infinite',
            }}
          />
        )}
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          style={{ opacity: imgLoaded ? 1 : 0, transition: 'opacity 0.3s' }}
        />

        {/* OOS badge */}
        {product.stock === 0 && (
          <span className="shop-product-card__oos">Out of Stock</span>
        )}

        {/* Add to cart overlay */}
        <div className="shop-product-card__overlay" onClick={(e) => e.preventDefault()}>
          <button
            type="button"
            className="shop-atc-btn"
            disabled={product.stock === 0}
            onClick={(e) => {
              e.preventDefault();
              onAddToCart(product);
            }}
          >
            {product.stock === 0 ? 'Out of Stock' : '+ Add to Cart'}
          </button>
        </div>
      </Link>

      {/* Info */}
      <Link href={`/shop/${toSlug(product.name)}`} style={{ textDecoration: 'none', display: 'block' }} className="shop-product-card__body group">
        <p className="shop-product-card__cat">{product.category}</p>
        <p className="shop-product-card__name">{product.name}</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.375rem' }}>
          <p className="shop-product-card__price" style={{ margin: 0 }}>Ksh {product.price.toLocaleString()}</p>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.75rem', borderRadius: '0.75rem', backgroundColor: '#f0e8d8', color: '#8a6240', transition: 'opacity 0.2s' }}>
            View →
          </span>
        </div>
      </Link>
    </div>
  );
}