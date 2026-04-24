'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  FaArrowLeft, FaShoppingBag, FaHeart, FaLeaf, FaCheck,
  FaMinus, FaPlus, FaChevronLeft, FaChevronRight, FaShare,
  FaTruck, FaUndoAlt, FaStar, FaTrash, FaTimes,
} from 'react-icons/fa';
import { collection, getDocs, query } from 'firebase/firestore';
import { clientDb } from '@/lib/firebase/firestore';
import { normalizeImageUrl } from '@/lib/media';

const PaymentProgress = ({ status }: { status: string }) => {
  const step = status.includes('Awaiting') ? 2 : status.includes('Initiating') ? 1 : status.includes('successful') ? 4 : 3;
  const labels = ['Start', 'Initiated', 'Customer PIN', 'Confirming', 'Complete'];
  return (
    <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
      <p className="text-xs font-semibold mb-2" style={{ color: 'var(--color-muted, #9B7A5C)' }}>{status || 'Processing payment...'}</p>
      <div className="flex items-center gap-2">
        {labels.map((label, i) => (
          <div key={label} className="flex-1">
            <div style={{ height: 5, borderRadius: 999, backgroundColor: i + 1 <= step ? 'var(--color-tan, #8A6240)' : 'var(--color-pale, #E8DCC8)' }} />
            <p className="text-[10px] mt-1" style={{ color: 'var(--color-muted, #9B7A5C)' }}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Re-use types & helpers from shop/page ────────────────────────────────────
interface ProductVariant {
  id: string;
  name: string;
  type: 'color' | 'size' | 'text' | 'custom';
  options: (string | { hex: string; name: string } | { hex: string; name: string; price: number } | { name: string; price: number })[];
  priceModifier?: number;
}

type RawVariant = ProductVariant | { label?: string; values?: string[]; name?: string; options?: unknown[]; type?: string };

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  imageUrl?: string;
  additionalUrls?: string[];
  tags: string[];
  isActive: boolean;
  variants?: ProductVariant[];
  featured?: boolean;
}

interface CartItem {
  product: Product;
  quantity: number;
  selectedVariants?: { [key: string]: string };
  totalPrice?: number;
}

const toSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const getVariantLabel = (option: ProductVariant['options'][number]): string => {
  if (typeof option === 'object' && 'name' in option) return option.name;
  return String(option);
};

const getColorHex = (option: ProductVariant['options'][number]): string | null => {
  if (typeof option === 'object' && 'hex' in option) return option.hex;
  return null;
};

const inferVariantType = (name: string): ProductVariant['type'] => {
  const n = name.toLowerCase();
  if (n.includes('color') || n.includes('colour')) return 'color';
  if (n.includes('size')) return 'size';
  if (n.includes('text')) return 'text';
  return 'custom';
};

const normalizeVariants = (variants: RawVariant[] | undefined): ProductVariant[] => {
  if (!Array.isArray(variants)) return [];
  return variants
    .map((variant, i) => {
      const label = (variant as { label?: string }).label ?? (variant as { name?: string }).name ?? `Option ${i + 1}`;
      const rawOptions = (variant as { options?: unknown[] }).options;
      const rawValues = (variant as { values?: string[] }).values;
      const options = Array.isArray(rawOptions)
        ? (rawOptions as ProductVariant['options'])
        : Array.isArray(rawValues)
          ? rawValues
          : [];
      return {
        id: (variant as { id?: string }).id ?? `${label}-${i}`,
        name: label,
        type: (variant as { type?: ProductVariant['type'] }).type ?? inferVariantType(label),
        options,
      } satisfies ProductVariant;
    })
    .filter((variant) => variant.options.length > 0 || variant.type === 'text');
};

const getCartFromStorage = (): CartItem[] => {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem('yitp_cart') || '[]'); } catch { return []; }
};

const saveCartToStorage = (cart: CartItem[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('yitp_cart', JSON.stringify(cart));
};

// ─── Sample Data (mirrors shop/page) ─────────────────────────────────────────
const ALL_PRODUCTS: Product[] = [
  {
    id: '1', name: 'Eco Cork Yoga Mat', description: 'Sustainable cork yoga mat for grounding your practice. Made from natural cork and rubber for optimal grip and comfort during outdoor sessions. The textured cork surface naturally improves with use, becoming more grippy as your hands press in. Doubles as a surface for meditation and breathwork.', price: 2500, category: 'Mats', stock: 15,
    imageUrl: '/images/cards/card-outdoor-yoga-real-sm.webp',
    additionalUrls: ['/images/sections/section-holistic-real.webp', '/images/sections/section-community-real.webp'],
    tags: ['eco-friendly', 'cork', 'yoga'], isActive: true, featured: true,
    variants: [
      { id: 'size-1', name: 'Size', type: 'size', options: ['Standard (68" x 24")', 'Extra Long (72" x 24")'] },
      { id: 'color-1', name: 'Color', type: 'color', options: [{ hex: '#8A6240', name: 'Natural Brown' }, { hex: '#F7F1E1', name: 'Cream' }, { hex: '#66371B', name: 'Dark Brown' }] },
    ],
  },
  {
    id: '2', name: 'Breathwork Journal', description: 'Track your mindfulness journey with this elegant, handcrafted journal. Perfect for meditation notes and breathwork practices. Acid-free pages, lay-flat binding, and a ribbon bookmark make it a joy to write in daily. 200 pages, A5 size.', price: 800, category: 'Accessories', stock: 25,
    imageUrl: '/images/sections/section-community-real.webp',
    additionalUrls: ['/images/cards/card-outdoor-yoga-real-sm.webp'],
    tags: ['journal', 'mindfulness', 'meditation'], isActive: true,
  },
  {
    id: '3', name: 'Organic Cotton Tee', description: 'Comfortable, breathable organic cotton tee for your yoga sessions. Ethically sourced and sustainably produced in Kenya. Features a relaxed fit with side slits for unrestricted movement. Naturally pre-washed for softness from day one.', price: 1500, category: 'Clothing', stock: 30,
    imageUrl: '/images/sections/section-holistic-real.webp',
    additionalUrls: ['/images/sections/section-community-real.webp', '/images/cards/card-outdoor-yoga-real-sm.webp'],
    tags: ['organic', 'cotton', 'clothing'], isActive: true, featured: true,
    variants: [
      { id: 'size-2', name: 'Size', type: 'size', options: ['XS', 'S', 'M', 'L', 'XL'] },
      { id: 'color-2', name: 'Color', type: 'color', options: [{ hex: '#FFFFFF', name: 'White' }, { hex: '#F7F1E1', name: 'Cream' }, { hex: '#E8DCC8', name: 'Pale Sand' }] },
    ],
  },
  {
    id: '4', name: 'Meditation Cushion', description: 'Ergonomic buckwheat hull cushion for deeper meditation. Adjustable height and supportive for long sitting sessions in the park. Removable, washable cotton cover in natural tones. Supports neutral spine alignment for seated practices.', price: 1200, category: 'Accessories', stock: 20,
    imageUrl: '/images/cards/card-outdoor-yoga-real-sm.webp',
    additionalUrls: ['/images/sections/section-holistic-real.webp'],
    tags: ['meditation', 'cushion', 'buckwheat'], isActive: true,
  },
  {
    id: '5', name: 'Essential Oil Blend', description: 'Calming lavender and eucalyptus blend for aromatherapy. Perfect for creating a peaceful atmosphere before and after your session. 10ml amber bottle. Dilute in a carrier oil or diffuse during practice. 100% pure, no synthetic additives.', price: 600, category: 'Wellness', stock: 40,
    imageUrl: '/images/sections/section-community-real.webp',
    additionalUrls: ['/images/cards/card-outdoor-yoga-real-sm.webp'],
    tags: ['essential-oils', 'aromatherapy', 'lavender'], isActive: true,
  },
  {
    id: '6', name: 'Cork Yoga Block Set', description: 'A pair of premium cork yoga blocks for enhanced poses, stability, and prop-assisted stretching. Non-slip surface, park-safe. Set of 2 standard blocks (9" x 6" x 4"). Firm and supportive, lightweight enough to carry to the park.', price: 900, category: 'Accessories', stock: 35,
    imageUrl: '/images/sections/section-holistic-real.webp',
    tags: ['blocks', 'cork', 'props'], isActive: true,
  },
  {
    id: '7', name: 'Organic Cotton Strap', description: 'Adjustable organic cotton yoga strap for stretching and alignment. Multiple loops for different hand positions and flexibility work. 6ft length with a D-ring buckle for easy size adjustment. Machine washable.', price: 400, category: 'Accessories', stock: 50,
    imageUrl: '/images/cards/card-outdoor-yoga-real-sm.webp',
    tags: ['strap', 'stretching', 'alignment'], isActive: true,
  },
  {
    id: '8', name: 'Lavender Eye Pillow', description: 'Weighted silk eye pillow filled with lavender and flaxseed for deep relaxation. A must-have for savasana and restorative yoga. Gently blocks light and applies mild pressure to ease tension. Remove filling for washing.', price: 550, category: 'Wellness', stock: 28,
    imageUrl: '/images/sections/section-community-real.webp',
    tags: ['eye-pillow', 'lavender', 'relaxation'], isActive: true,
  },
  {
    id: '9', name: 'Park Session Bundle', description: 'Everything you need to start your Yoga in the Park journey. Includes a strap, eye pillow, essential oil blend, and breathwork journal — thoughtfully bundled and beautifully packaged. A perfect starter kit or gift for someone new to the practice.', price: 2100, category: 'Bundles', stock: 10,
    imageUrl: '/images/sections/section-holistic-real.webp',
    additionalUrls: ['/images/sections/section-community-real.webp'],
    tags: ['bundle', 'starter', 'gift'], isActive: true, featured: true,
  },
];

// ─── Cart Drawer (shared with shop page via localStorage) ─────────────────────
const CartDrawer: React.FC<{
  cart: CartItem[];
  onClose: () => void;
  onUpdateQty: (item: CartItem, qty: number) => void;
  onRemove: (item: CartItem) => void;
  onCheckout: () => void;
}> = ({ cart, onClose, onUpdateQty, onRemove, onCheckout }) => {
  const total = cart.reduce((s, i) => s + (i.totalPrice || i.product.price) * i.quantity, 0);
  const count = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={onClose} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-md z-50 flex flex-col shadow-2xl" style={{ backgroundColor: '#fff' }}>
        <div className="flex items-center justify-between px-6 py-5 border-b" style={{ borderColor: 'var(--color-pale, #E8DCC8)', background: 'linear-gradient(180deg, rgba(240,232,216,0.6) 0%, rgba(255,255,255,1) 100%)' }}>
          <div>
            <h2 className="text-xl font-bold" style={{ color: 'var(--color-dark, #66371B)', fontFamily: "'Cormorant Garamond', serif" }}>Your Cart</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--color-muted, #9B7A5C)' }}>{count} {count === 1 ? 'item' : 'items'}</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)', color: 'var(--color-dark, #66371B)' }}>
            <FaTimes size={14} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center space-y-3">
              <FaShoppingBag size={36} style={{ color: 'var(--color-pale, #E8DCC8)' }} />
              <p className="text-base font-medium" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Your Cart is empty</p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={idx} className="flex gap-4 py-4 border rounded-2xl px-3" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'rgba(240,232,216,0.25)' }}>
                <div className="rounded-xl overflow-hidden flex-shrink-0" style={{ width: 72, height: 72, backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
                  {item.product.imageUrl && <Image src={item.product.imageUrl} alt={item.product.name} width={72} height={72} className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold" style={{ color: 'var(--color-dark, #66371B)' }}>{item.product.name}</h4>
                    <button onClick={() => onRemove(item)} className="opacity-40 hover:opacity-80">
                      <FaTrash size={12} style={{ color: 'var(--color-dark, #66371B)' }} />
                    </button>
                  </div>
                  {item.selectedVariants && Object.keys(item.selectedVariants).length > 0 && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
                      {Object.entries(item.selectedVariants).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2 rounded-full px-1" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
                      <button onClick={() => onUpdateQty(item, item.quantity - 1)} className="w-7 h-7 rounded-full flex items-center justify-center hover:opacity-70" style={{ color: 'var(--color-dark, #66371B)' }}><FaMinus size={10} /></button>
                      <span className="text-sm font-semibold w-5 text-center" style={{ color: 'var(--color-dark, #66371B)' }}>{item.quantity}</span>
                      <button onClick={() => onUpdateQty(item, item.quantity + 1)} className="w-7 h-7 rounded-full flex items-center justify-center hover:opacity-70" style={{ color: 'var(--color-dark, #66371B)' }}><FaPlus size={10} /></button>
                    </div>
                    <span className="text-sm font-bold" style={{ color: 'var(--color-tan, #8A6240)' }}>KSh {((item.totalPrice || item.product.price) * item.quantity).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div className="px-6 py-5 border-t space-y-3" style={{ borderColor: 'var(--color-pale, #E8DCC8)', background: 'linear-gradient(180deg, rgba(247,241,225,0.8) 0%, rgba(240,232,216,1) 100%)' }}>
            <div className="flex justify-between items-center">
              <span className="font-semibold" style={{ color: 'var(--color-dark, #66371B)' }}>Subtotal</span>
              <span className="text-xl font-bold" style={{ color: 'var(--color-tan, #8A6240)' }}>KSh {total.toLocaleString()}</span>
            </div>
            <button onClick={onCheckout}
              className="w-full py-4 rounded-2xl text-base font-semibold transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, var(--color-dark, #66371B) 0%, var(--color-tan, #8A6240) 100%)', color: '#fff', boxShadow: '0 10px 24px rgba(102,55,27,0.24)' }}>
              Checkout · KSh {total.toLocaleString()}
            </button>
            <button onClick={onClose} className="w-full py-2.5 text-sm font-medium opacity-60 hover:opacity-100 transition-opacity" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
              Continue Shopping
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

const BuyNowDrawer: React.FC<{
  open: boolean;
  product: Product;
  quantity: number;
  selectedVariants: { [key: string]: string };
  checkoutInfo: { name: string; email: string; phone: string; address: string };
  setCheckoutInfo: React.Dispatch<React.SetStateAction<{ name: string; email: string; phone: string; address: string }>>;
  isProcessing: boolean;
  paymentStatusMsg: string;
  checkoutStep: 'init' | 'confirming';
  mpesaMessage: string;
  setMpesaMessage: (msg: string) => void;
  onClose: () => void;
  onPay: () => void;
  onConfirm: () => void;
}> = ({ open, product, quantity, selectedVariants, checkoutInfo, setCheckoutInfo, isProcessing, paymentStatusMsg, checkoutStep, mpesaMessage, setMpesaMessage, onClose, onPay, onConfirm }) => {
  if (!open) return null;
  const total = product.price * quantity;
  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={onClose} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-md z-50 flex flex-col shadow-2xl" style={{ backgroundColor: '#fff' }}>
        <div className="flex items-center justify-between px-6 py-5 border-b" style={{ borderColor: 'var(--color-pale, #E8DCC8)' }}>
          <div>
            <h2 className="text-xl font-bold" style={{ color: 'var(--color-dark, #66371B)', fontFamily: "'Cormorant Garamond', serif" }}>Buy Now</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Secure M-Pesa payment</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)', color: 'var(--color-dark, #66371B)' }}>
            <FaTimes size={14} />
          </button>
        </div>
        <div className="px-6 pt-4">
          <div className="rounded-full h-2 overflow-hidden" style={{ backgroundColor: 'var(--color-pale, #E8DCC8)' }}>
            <div className="h-full" style={{ width: '100%', background: 'linear-gradient(90deg, var(--color-tan, #8A6240), var(--color-dark, #66371B))' }} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {checkoutStep === 'init' ? (
            <>
              {isProcessing && <PaymentProgress status={paymentStatusMsg} />}
              <div className="rounded-2xl p-4 border" style={{ borderColor: 'var(--color-pale, #E8DCC8)', background: 'linear-gradient(180deg, rgba(240,232,216,0.8) 0%, rgba(247,241,225,1) 100%)' }}>
                <p className="font-semibold" style={{ color: 'var(--color-dark, #66371B)' }}>{product.name}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Qty: {quantity}</p>
                {Object.keys(selectedVariants).length > 0 ? (
                  <p className="text-xs mt-1" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
                    {Object.entries(selectedVariants).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                  </p>
                ) : null}
                <p className="text-lg font-bold mt-2" style={{ color: 'var(--color-tan, #8A6240)' }}>KSh {total.toLocaleString()}</p>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1 block" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Full Name</label>
                <input type="text" className="w-full px-4 py-2.5 rounded-xl border outline-none" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }} value={checkoutInfo.name} onChange={e => setCheckoutInfo(c => ({ ...c, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1 block" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Email</label>
                <input type="email" className="w-full px-4 py-2.5 rounded-xl border outline-none" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }} value={checkoutInfo.email} onChange={e => setCheckoutInfo(c => ({ ...c, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1 block" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Phone (M-Pesa)</label>
                <input type="tel" placeholder="07XX XXX XXX" className="w-full px-4 py-2.5 rounded-xl border outline-none" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }} value={checkoutInfo.phone} onChange={e => setCheckoutInfo(c => ({ ...c, phone: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1 block" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Address (optional)</label>
                <input type="text" className="w-full px-4 py-2.5 rounded-xl border outline-none" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }} value={checkoutInfo.address} onChange={e => setCheckoutInfo(c => ({ ...c, address: e.target.value }))} />
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl p-5 border" style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
                <h3 className="font-bold mb-2" style={{ color: 'var(--color-dark, #66371B)' }}>Confirm your Payment</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
                  A payment prompt has been sent to your phone. Please enter your PIN. Once complete, copy the M-Pesa confirmation message and paste it below.
                </p>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1 block" style={{ color: 'var(--color-muted, #9B7A5C)' }}>M-Pesa Message</label>
                <textarea 
                  rows={4}
                  placeholder="e.g. QEF... Confirmed. Ksh. 1,500 sent to..." 
                  className="w-full px-4 py-2.5 rounded-xl border outline-none resize-none" 
                  style={{ borderColor: 'var(--color-pale, #E8DCC8)', backgroundColor: '#fff', color: 'var(--color-dark, #66371B)' }} 
                  value={mpesaMessage} 
                  onChange={e => setMpesaMessage(e.target.value)} 
                />
              </div>
            </div>
          )}
        </div>
        <div className="px-6 py-5 border-t" style={{ borderColor: 'var(--color-pale, #E8DCC8)' }}>
          {checkoutStep === 'init' ? (
            <button
              onClick={onPay}
              disabled={!checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone || isProcessing}
              className="w-full py-4 rounded-2xl text-base font-semibold transition-all"
              style={{ background: 'linear-gradient(135deg, var(--color-dark, #66371B) 0%, var(--color-tan, #8A6240) 100%)', color: '#fff', opacity: (!checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone || isProcessing) ? 0.6 : 1, boxShadow: '0 10px 24px rgba(102,55,27,0.24)' }}
            >
              {isProcessing ? (paymentStatusMsg || 'Processing...') : `Pay KSh ${total.toLocaleString()} via M-Pesa`}
            </button>
          ) : (
            <button
              onClick={onConfirm}
              disabled={!mpesaMessage.trim() || isProcessing}
              className="w-full py-4 rounded-2xl text-base font-semibold transition-all"
              style={{ background: 'var(--color-dark, #66371B)', color: '#fff', opacity: (!mpesaMessage.trim() || isProcessing) ? 0.6 : 1, boxShadow: '0 10px 24px rgba(102,55,27,0.24)' }}
            >
              {isProcessing ? 'Confirming...' : 'Confirm Order'}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

// ─── Related Product Card (compact) ──────────────────────────────────────────
const RelatedCard: React.FC<{ product: Product }> = ({ product }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <Link href={`/shop/${toSlug(product.name)}`}
      className="group flex flex-col rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        backgroundColor: '#fff',
        boxShadow: hovered ? '0 12px 40px rgba(102,55,27,0.12)' : '0 2px 8px rgba(102,55,27,0.05)',
        transform: hovered ? 'translateY(-3px)' : 'none',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative overflow-hidden" style={{ aspectRatio: '4/3' }}>
        <div className="relative" style={{ transform: hovered ? 'scale(1.05)' : 'scale(1)', transition: 'transform 0.4s ease', height: '100%' }}>
          {product.imageUrl ? (
            <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="(max-width: 640px) 50vw, 25vw" />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
              <FaLeaf style={{ color: 'var(--color-pale, #E8DCC8)' }} size={28} />
            </div>
          )}
        </div>
        <div className="absolute top-2.5 left-2.5">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--color-tan, #8A6240)', color: '#fff' }}>
            {product.category}
          </span>
        </div>
      </div>
      <div className="p-4">
        <h4 className="text-sm font-bold leading-snug mb-1" style={{ color: 'var(--color-dark, #66371B)', fontFamily: "'Cormorant Garamond', serif" }}>{product.name}</h4>
        <p className="text-xs line-clamp-2 mb-3" style={{ color: 'var(--color-muted, #9B7A5C)' }}>{product.description}</p>
        <div className="flex items-center justify-between">
          <span className="text-base font-bold" style={{ color: 'var(--color-tan, #8A6240)', fontFamily: "'Cormorant Garamond', serif" }}>
            KSh {product.price.toLocaleString()}
          </span>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl transition-all" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)', color: 'var(--color-tan, #8A6240)' }}>
            View →
          </span>
        </div>
      </div>
    </Link>
  );
};

// ─── Main Product Detail Page ─────────────────────────────────────────────────
export default function ProductPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [allProducts, setAllProducts] = useState<Product[]>(ALL_PRODUCTS);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState<{ [key: string]: string }>({});
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showBuyNow, setShowBuyNow] = useState(false);
  const [variantError, setVariantError] = useState<string | null>(null);
  const [checkoutInfo, setCheckoutInfo] = useState({ name: '', email: '', phone: '', address: '' });
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'confirming'>('init');
  const [mpesaMessage, setMpesaMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [lastOrderRef, setLastOrderRef] = useState('');
  const [isFetching, setIsFetching] = useState(true);

  // Load cart
  useEffect(() => { setCart(getCartFromStorage()); }, []);

  // Fetch products from Firestore, fallback to sample
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const q = query(collection(clientDb, 'products'));
        const snap = await getDocs(q);
        if (!mounted || snap.empty) {
          if (mounted) setIsFetching(false);
          return;
        }
        const live: Product[] = snap.docs.map(doc => {
          const d = doc.data() as { name?: string; description?: string; price?: number; images?: string[]; imageUrl?: string; variants?: RawVariant[]; category?: string; stock?: number; tags?: string[] };
          return {
            id: doc.id, name: d.name ?? 'Product', description: d.description ?? '',
            price: d.price ?? 0, category: d.category ?? 'Shop', stock: d.stock ?? 999,
            imageUrl: normalizeImageUrl(d.images?.[0] ?? d.imageUrl ?? '/images/fallback.webp'),
            additionalUrls: (d.images ?? (d.imageUrl ? [d.imageUrl] : [])).map(normalizeImageUrl),
            tags: d.tags ?? [], isActive: true, variants: normalizeVariants(d.variants),
          };
        });
        if (mounted) {
          setAllProducts(live);
          setIsFetching(false);
        }
      } catch {
        if (mounted) setIsFetching(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Find product by slug
  useEffect(() => {
    if (!slug) return;
    const found = allProducts.find(p => toSlug(p.name) === slug && p.isActive);
    if (found) {
      setProduct(found);
      setSelectedImage(0);
      setSelectedVariants({});
      setNotFound(false);
    } else if (!isFetching) {
      setNotFound(true);
    }
    if (found || !isFetching) {
      setLoading(false);
    }
  }, [slug, allProducts, isFetching]);

  const images = product ? [product.imageUrl, ...(product.additionalUrls || [])].filter(Boolean) as string[] : [];
  const relatedProducts = product ? allProducts.filter(p => p.isActive && p.id !== product.id && (p.category === product.category || p.tags.some(t => product.tags.includes(t)))).slice(0, 4) : [];
  const requiredVariants = product?.variants?.filter(v => v.type === 'color' || v.type === 'size') ?? [];
  const allVariantsSelected = requiredVariants.every(v => selectedVariants[v.name]);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const handleAddToCart = () => {
    if (!product) return;
    if (requiredVariants.length > 0 && !allVariantsSelected) {
      setVariantError(`Please select: ${requiredVariants.filter(v => !selectedVariants[v.name]).map(v => v.name).join(', ')}`);
      return;
    }
    setVariantError(null);
    const newCart = [...cart];
    const existIdx = newCart.findIndex(i =>
      i.product.id === product.id &&
      JSON.stringify(i.selectedVariants) === JSON.stringify(selectedVariants)
    );
    if (existIdx >= 0) {
      newCart[existIdx] = { ...newCart[existIdx], quantity: newCart[existIdx].quantity + quantity };
    } else {
      newCart.push({ product, quantity, selectedVariants, totalPrice: product.price });
    }
    setCart(newCart);
    saveCartToStorage(newCart);
    setAddedToCart(true);
    setTimeout(() => { setAddedToCart(false); setShowCart(true); }, 600);
  };

  const updateCartQty = useCallback((item: CartItem, qty: number) => {
    const next = qty <= 0 ? cart.filter(i => i !== item) : cart.map(i => i === item ? { ...i, quantity: qty } : i);
    setCart(next); saveCartToStorage(next);
  }, [cart]);

  const removeFromCart = useCallback((item: CartItem) => {
    const next = cart.filter(i => i !== item);
    setCart(next); saveCartToStorage(next);
  }, [cart]);

  const formatPhone = (p: string) => {
    const num = p.replace(/\D/g, '');
    if (num.startsWith('0')) return '254' + num.slice(1);
    if (num.startsWith('7') || num.startsWith('1')) return '254' + num;
    if (num.startsWith('2540')) return '254' + num.slice(4);
    return num;
  };

  const handleOpenBuyNow = () => {
    if (!product) return;
    if (requiredVariants.length > 0 && !allVariantsSelected) {
      setVariantError(`Please select: ${requiredVariants.filter(v => !selectedVariants[v.name]).map(v => v.name).join(', ')}`);
      return;
    }
    setVariantError(null);
    setCheckoutStep('init');
    setMpesaMessage('');
    setShowBuyNow(true);
  };

  const handlePayNow = async () => {
    if (!product || !checkoutInfo.name || !checkoutInfo.email || !checkoutInfo.phone) return;
    if (checkoutInfo.phone.replace(/\D/g, '').length < 9) {
      alert('Please enter a valid M-Pesa phone number.');
      return;
    }

    const total = product.price * quantity;
    setIsProcessing(true);
    setPaymentStatusMsg('Initiating M-Pesa...');
    try {
      const pushRes = await fetch('/api/payhero/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: total,
          phone: formatPhone(checkoutInfo.phone),
          type: 'shop_buy_now',
          meta: {
            ...checkoutInfo,
            productId: product.id,
            productName: product.name,
            quantity,
            variants: selectedVariants,
          },
        }),
      });
      const pushData = await pushRes.json();
      if (!pushRes.ok || !pushData.success) {
        alert('Failed to initiate payment: ' + (pushData.message || 'Unknown error'));
        setIsProcessing(false);
        setPaymentStatusMsg('');
        return;
      }

      if (pushData.promptSuccess === false) {
        alert(pushData.message || 'Could not send STK prompt. Please pay manually and paste your M-Pesa message.');
      }

      setLastOrderRef(pushData.reference);
      setCheckoutStep('confirming');
      setIsProcessing(false);
      setPaymentStatusMsg('');
    } catch {
      alert('Payment processing error');
      setIsProcessing(false);
      setPaymentStatusMsg('');
    }
  };

  const handleConfirmPayment = async () => {
    if (!mpesaMessage.trim()) return;
    setIsProcessing(true);
    setPaymentStatusMsg('Confirming payment...');
    try {
      const res = await fetch('/api/checkout/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: lastOrderRef,
          email: checkoutInfo.email,
          mpesaMessage
        })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Payment successful! Order Number: ${data.orderNumber}`);
        setShowBuyNow(false);
        setCheckoutStep('init');
        setMpesaMessage('');
      } else {
        alert('Failed to confirm payment: ' + data.message);
      }
    } catch (err) {
      alert('Error confirming payment.');
    }
    setIsProcessing(false);
    setPaymentStatusMsg('');
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#fff' }}>
      <div className="text-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin mx-auto" style={{ borderColor: 'var(--color-pale, #E8DCC8)', borderTopColor: 'var(--color-tan, #8A6240)' }} />
        <p className="text-sm" style={{ color: 'var(--color-muted, #9B7A5C)' }}>Loading product…</p>
      </div>
    </div>
  );

  if (notFound || !product) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-4" style={{ backgroundColor: '#fff' }}>
      <div className="text-6xl">🌿</div>
      <h1 className="text-2xl font-bold" style={{ color: 'var(--color-dark, #66371B)', fontFamily: "'Cormorant Garamond', serif" }}>Product not found</h1>
      <p style={{ color: 'var(--color-muted, #9B7A5C)' }}>This item may no longer be available.</p>
      <Link href="/shop" className="px-6 py-3 rounded-2xl font-semibold text-sm transition-opacity hover:opacity-80" style={{ backgroundColor: 'var(--color-tan, #8A6240)', color: '#fff' }}>
        Back to Shop
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#fff', fontFamily: "'Lato', sans-serif" }}>

      {/* ── Top Bar ── */}
      <div className="sticky top-0 z-30 border-b" style={{ backgroundColor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderColor: 'var(--color-pale, #E8DCC8)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <button onClick={() => router.back()} className="flex items-center gap-2 text-sm font-medium transition-opacity hover:opacity-60" style={{ color: 'var(--color-dark, #66371B)' }}>
            <FaArrowLeft size={13} /> Back
          </button>

          {/* Breadcrumb */}
          <nav className="hidden sm:flex items-center gap-2 text-xs" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
            <Link href="/" className="hover:opacity-70">Home</Link>
            <span>/</span>
            <Link href="/shop" className="hover:opacity-70">Shop</Link>
            <span>/</span>
            <span style={{ color: 'var(--color-dark, #66371B)' }}>{product.name}</span>
          </nav>

          <button
            onClick={() => setShowCart(true)}
            className="relative flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-2xl transition-all hover:opacity-90"
            style={{ backgroundColor: 'var(--color-tan, #8A6240)', color: '#fff' }}
          >
            <FaShoppingBag size={14} />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center" style={{ backgroundColor: 'var(--color-dark, #66371B)', color: '#fff' }}>
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Product Detail ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20">

          {/* ── Left: Image Gallery ── */}
          <div className="flex flex-col gap-4">
            {/* Main Image */}
            <div className="relative rounded-3xl overflow-hidden" style={{ aspectRatio: '1/1', backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
              {images[selectedImage] ? (
                <Image
                  src={images[selectedImage]}
                  alt={product.name}
                  fill
                  className="object-cover transition-opacity duration-300"
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <FaLeaf size={60} style={{ color: 'var(--color-pale, #E8DCC8)' }} />
                </div>
              )}

              {/* Badge */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                <span className="text-xs font-bold px-3 py-1.5 rounded-full" style={{ backgroundColor: 'var(--color-tan, #8A6240)', color: '#fff' }}>
                  {product.category}
                </span>
                {product.featured && (
                  <span className="text-xs font-bold px-3 py-1.5 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: 'var(--color-dark, #66371B)' }}>
                    ✦ Featured
                  </span>
                )}
              </div>

              {/* Navigation arrows */}
              {images.length > 1 && (
                <>
                  <button onClick={() => setSelectedImage(p => (p - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg"
                    style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: 'var(--color-dark, #66371B)' }}>
                    <FaChevronLeft size={13} />
                  </button>
                  <button onClick={() => setSelectedImage(p => (p + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg"
                    style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: 'var(--color-dark, #66371B)' }}>
                    <FaChevronRight size={13} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setSelectedImage(i)}
                    className="relative rounded-2xl overflow-hidden flex-shrink-0 transition-all duration-200"
                    style={{
                      width: 80, height: 80,
                      outline: selectedImage === i ? '2.5px solid var(--color-tan, #8A6240)' : '2.5px solid transparent',
                      outlineOffset: 2,
                      opacity: selectedImage === i ? 1 : 0.6,
                      backgroundColor: 'var(--color-light-cream, #F0E8D8)',
                    }}>
                    <Image src={img} alt={`${product.name} view ${i + 1}`} fill className="object-cover" sizes="80px" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Right: Product Info ── */}
          <div className="flex flex-col gap-6 lg:py-2">
            {/* Name + Wishlist */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: 'var(--color-tan, #8A6240)' }}>
                  {product.category}
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold leading-tight" style={{ color: 'var(--color-dark, #66371B)', fontFamily: "'Cormorant Garamond', serif" }}>
                  {product.name}
                </h1>
              </div>
              <div className="flex gap-2 flex-shrink-0 mt-1">
                <button onClick={() => setWishlisted(p => !p)}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110"
                  style={{ backgroundColor: wishlisted ? 'var(--color-tan, #8A6240)' : 'var(--color-light-cream, #F0E8D8)', color: wishlisted ? '#fff' : 'var(--color-tan, #8A6240)' }}>
                  <FaHeart size={15} />
                </button>
                <button onClick={() => navigator.share?.({ title: product.name, url: window.location.href })}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110"
                  style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)', color: 'var(--color-muted, #9B7A5C)' }}>
                  <FaShare size={13} />
                </button>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold" style={{ color: 'var(--color-tan, #8A6240)', fontFamily: "'Cormorant Garamond', serif" }}>
                KSh {product.price.toLocaleString()}
              </span>
              <span className="text-sm px-3 py-1 rounded-full" style={{ backgroundColor: product.stock > 0 ? '#E8F5E9' : '#FFEBEE', color: product.stock > 0 ? '#2E7D32' : '#C62828' }}>
                {product.stock > 10 ? 'In Stock' : product.stock > 0 ? `Only ${product.stock} left` : 'Out of Stock'}
              </span>
            </div>

            {/* Description */}
            <p className="text-base leading-relaxed" style={{ color: 'var(--color-muted, #9B7A5C)', lineHeight: 1.8 }}>
              {product.description}
            </p>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-5">
                {product.variants.map((variant) => (
                  <div key={variant.id}>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-bold" style={{ color: 'var(--color-dark, #66371B)' }}>
                        {variant.name}
                        {requiredVariants.some(v => v.name === variant.name) && (
                          <span className="ml-1" style={{ color: 'var(--color-tan, #8A6240)' }}>*</span>
                        )}
                      </p>
                      {selectedVariants[variant.name] && (
                        <span className="text-xs" style={{ color: 'var(--color-muted, #9B7A5C)' }}>
                          {selectedVariants[variant.name]}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(variant.options) ? variant.options : []).map((option, i) => {
                        const label = getVariantLabel(option);
                        const hex = variant.type === 'color' ? getColorHex(option) : null;
                        const isSelected = selectedVariants[variant.name] === label;
                        return (
                          <button
                            key={i}
                            onClick={() => {
                              setSelectedVariants(p => ({ ...p, [variant.name]: label }));
                              setVariantError(null);
                            }}
                            className="transition-all duration-200 flex items-center gap-2"
                            style={{
                              padding: hex ? '8px 14px' : '8px 18px',
                              borderRadius: '12px',
                              border: `2px solid ${isSelected ? 'var(--color-tan, #8A6240)' : 'var(--color-pale, #E8DCC8)'}`,
                              backgroundColor: isSelected ? 'var(--color-light-cream, #F0E8D8)' : '#fff',
                              color: 'var(--color-dark, #66371B)',
                              fontWeight: isSelected ? '700' : '500',
                              fontSize: '0.875rem',
                            }}
                          >
                            {hex && (
                              <span className="w-4 h-4 rounded-full border border-black/10 flex-shrink-0" style={{ backgroundColor: hex }} />
                            )}
                            {label}
                            {isSelected && <FaCheck size={10} style={{ color: 'var(--color-tan, #8A6240)' }} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {variantError && (
                  <p className="text-sm font-medium" style={{ color: '#C62828' }}>⚠ {variantError}</p>
                )}
              </div>
            )}

            {/* Quantity */}
            <div>
              <p className="text-sm font-bold mb-3" style={{ color: 'var(--color-dark, #66371B)' }}>Quantity</p>
              <div className="inline-flex items-center gap-3 rounded-2xl px-2 py-1.5" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
                <button onClick={() => setQuantity(p => Math.max(1, p - 1))} className="w-9 h-9 rounded-xl flex items-center justify-center hover:opacity-70 transition-opacity" style={{ backgroundColor: '#fff', color: 'var(--color-dark, #66371B)' }}>
                  <FaMinus size={11} />
                </button>
                <span className="w-10 text-center text-base font-bold" style={{ color: 'var(--color-dark, #66371B)' }}>{quantity}</span>
                <button onClick={() => setQuantity(p => Math.min(product.stock, p + 1))} className="w-9 h-9 rounded-xl flex items-center justify-center hover:opacity-70 transition-opacity" style={{ backgroundColor: '#fff', color: 'var(--color-dark, #66371B)' }}>
                  <FaPlus size={11} />
                </button>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className="flex-1 py-4 rounded-2xl font-semibold text-base transition-all hover:opacity-90 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: addedToCart ? '#4CAF50' : 'var(--color-tan, #8A6240)', color: '#fff' }}
              >
                {addedToCart ? <><FaCheck /> Added to Cart</> : <><FaShoppingBag size={16} /> Add to Cart</>}
              </button>
              <button
                onClick={handleOpenBuyNow}
                className="flex-1 py-4 rounded-2xl font-semibold text-base transition-all hover:opacity-80 border-2"
                style={{ borderColor: 'var(--color-tan, #8A6240)', color: 'var(--color-tan, #8A6240)', backgroundColor: '#fff' }}
              >
                Buy Now
              </button>
            </div>

            {/* Perks */}
            <div className="grid grid-cols-3 gap-3 pt-2 border-t" style={{ borderColor: 'var(--color-pale, #E8DCC8)' }}>
              {[
                { icon: FaTruck, label: 'Free delivery', sub: 'Orders over KSh 3,000' },
                { icon: FaUndoAlt, label: 'Easy returns', sub: '7-day return policy' },
                { icon: FaLeaf, label: 'Eco conscious', sub: 'Sustainably sourced' },
              ].map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex flex-col items-center text-center gap-1.5 p-3 rounded-2xl" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)' }}>
                  <Icon size={16} style={{ color: 'var(--color-tan, #8A6240)' }} />
                  <p className="text-xs font-semibold leading-tight" style={{ color: 'var(--color-dark, #66371B)' }}>{label}</p>
                  <p className="text-xs leading-tight" style={{ color: 'var(--color-muted, #9B7A5C)' }}>{sub}</p>
                </div>
              ))}
            </div>

            {/* Tags */}
            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map(tag => (
                  <span key={tag} className="text-xs px-3 py-1.5 rounded-full" style={{ backgroundColor: 'var(--color-light-cream, #F0E8D8)', color: 'var(--color-muted, #9B7A5C)' }}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Related Products ── */}
        {relatedProducts.length > 0 && (
          <div className="mt-20 sm:mt-28">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: 'var(--color-tan, #8A6240)' }}>You may also like</p>
                <h2 className="text-3xl sm:text-4xl font-bold" style={{ color: 'var(--color-dark, #66371B)', fontFamily: "'Cormorant Garamond', serif" }}>
                  Related Products
                </h2>
              </div>
              <Link href="/shop" className="text-sm font-semibold hidden sm:block transition-opacity hover:opacity-60" style={{ color: 'var(--color-tan, #8A6240)' }}>
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map(p => <RelatedCard key={p.id} product={p} />)}
            </div>
            <div className="text-center mt-8 sm:hidden">
              <Link href="/shop" className="text-sm font-semibold" style={{ color: 'var(--color-tan, #8A6240)' }}>View all products →</Link>
            </div>
          </div>
        )}
      </div>

      {/* ── Cart Drawer ── */}
      {showCart && (
        <CartDrawer 
          cart={cart} 
          onClose={() => setShowCart(false)} 
          onUpdateQty={updateCartQty} 
          onRemove={removeFromCart} 
          onCheckout={() => router.push('/shop')}
        />
      )}
      {showBuyNow && product && (
        <BuyNowDrawer
          open={showBuyNow}
          product={product}
          quantity={quantity}
          selectedVariants={selectedVariants}
          checkoutInfo={checkoutInfo}
          setCheckoutInfo={setCheckoutInfo}
          isProcessing={isProcessing}
          paymentStatusMsg={paymentStatusMsg}
          checkoutStep={checkoutStep}
          mpesaMessage={mpesaMessage}
          setMpesaMessage={setMpesaMessage}
          onClose={() => setShowBuyNow(false)}
          onPay={handlePayNow}
          onConfirm={handleConfirmPayment}
        />
      )}
      {lastOrderRef ? (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm shadow-xl" style={{ backgroundColor: '#fff', border: '1px solid var(--color-pale, #E8DCC8)', color: 'var(--color-dark, #66371B)' }}>
          Payment successful. Ref: {lastOrderRef}
          <div className="mt-2 flex gap-2 text-xs">
            <Link href="/events" style={{ color: 'var(--color-tan, #8A6240)' }}>Buy tickets</Link>
            <span>·</span>
            <Link href="/shop" style={{ color: 'var(--color-tan, #8A6240)' }}>Continue shopping</Link>
            <span>·</span>
            <Link href="/classes" style={{ color: 'var(--color-tan, #8A6240)' }}>Classes</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}