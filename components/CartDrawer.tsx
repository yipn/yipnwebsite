'use client';

import React from 'react';
import Image from 'next/image';
import { FaTimes, FaShoppingBag, FaTrash, FaMinus, FaPlus } from 'react-icons/fa';
import { CartItem } from '@/lib/shop';

interface CartDrawerProps {
  cart: CartItem[];
  onClose: () => void;
  onUpdateQty: (item: CartItem, qty: number) => void;
  onRemove: (item: CartItem) => void;
  onCheckout: () => void;
}

const CartDrawer: React.FC<CartDrawerProps> = ({ cart, onClose, onUpdateQty, onRemove, onCheckout }) => {
  const total = cart.reduce((s, i) => s + (i.totalPrice || i.product.price) * i.quantity, 0);
  const count = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]" onClick={onClose} />
      <aside className="fixed top-0 right-0 h-full w-full max-w-md z-[101] flex flex-col shadow-2xl" style={{ backgroundColor: '#fff' }}>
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
                  {item.product.imageUrl && (
                    <Image 
                      src={item.product.imageUrl} 
                      alt={item.product.name} 
                      width={72} 
                      height={72} 
                      className="w-full h-full object-cover" 
                    />
                  )}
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
              Proceed to Checkout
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

export default CartDrawer;
