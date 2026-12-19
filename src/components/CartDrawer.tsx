import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { ProductVisual } from './ProductVisual.tsx';
import { formatBDT } from '../data/bangladesh.ts';
import { validateCoupon } from '../lib/storeService.ts';
import type { CartItem, Coupon, StoreSettings } from '../types/ecommerce.ts';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: StoreSettings;
  appliedCoupon: Coupon | null;
  onApplyCoupon: (coupon: Coupon | null) => void;
  onUpdateQty: (index: number, nextQty: number) => void;
  onRemoveItem: (index: number) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  settings,
  appliedCoupon,
  onApplyCoupon,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  if (!open) return null;

  const subtotal = items.reduce((acc, item) => acc + item.price * item.qty, 0);
  let discount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minSpend) {
    discount =
      appliedCoupon.discountType === 'percent'
        ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
    discount = Math.min(discount, subtotal);
  }

  const qualifiesFreeShipping = subtotal >= settings.freeDeliveryThreshold;
  const estDelivery = items.length === 0 ? 0 : qualifiesFreeShipping ? 0 : settings.dhakaDeliveryFee;
  const total = Math.max(0, subtotal - discount + estDelivery);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponMsg('');
    try {
      const found = await validateCoupon(couponInput);
      if (!found) {
        setCouponMsg('Invalid or expired coupon code. Try SVALY10 or DHAKA50.');
        onApplyCoupon(null);
      } else if (subtotal < found.minSpend) {
        setCouponMsg(`Minimum spend of ${formatBDT(found.minSpend)} required for ${found.code}.`);
      } else {
        onApplyCoupon(found);
        setCouponMsg(`Applied ${found.code}!`);
      }
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Shopping Bag"
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-zinc-200 shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-800" />
            <h2 className="font-display text-lg font-bold text-zinc-900">
              Shopping Bag ({items.reduce((a, b) => a + b.qty, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-zinc-300 mx-auto" />
              <p className="text-sm font-semibold text-zinc-900">Your SVALY bag is empty</p>
              <p className="text-xs text-zinc-500">
                Add electronics, Jamdani, Panjabi, or daily essentials to get started.
              </p>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.color}-${item.size}`}
                className="flex gap-4 pb-4 border-b border-zinc-100"
              >
                <div className="w-20 h-20 rounded-lg bg-[#F4F4F1] overflow-hidden shrink-0 border border-zinc-200">
                  <ProductVisual
                    imageUrl={item.imageUrl}
                    illustrationKey={item.illustrationKey}
                    alt={item.name}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-900 leading-snug line-clamp-2">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        aria-label="Remove item"
                        className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {item.color} · {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center border border-zinc-200 rounded-md h-8">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, item.qty - 1)}
                        className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, Math.min(item.maxStock, item.qty + 1))}
                        className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold font-mono tabular-nums text-zinc-900">
                      {formatBDT(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 bg-[#F8F8F6] border-t border-zinc-200 space-y-4">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (e.g. SVALY10)"
                  className="w-full h-9 pl-8 pr-3 bg-white border border-zinc-300 rounded-lg text-xs uppercase focus:outline-none focus:border-emerald-700"
                />
              </div>
              <button
                type="submit"
                disabled={checkingCoupon}
                className="px-3.5 h-9 bg-zinc-900 text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer"
              >
                Apply
              </button>
            </form>
            {couponMsg && (
              <p className="text-xs font-medium text-emerald-800">{couponMsg}</p>
            )}

            <div className="space-y-1.5 text-xs text-zinc-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-zinc-900 font-medium">
                  {formatBDT(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">-{formatBDT(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Estimated Delivery (Dhaka)</span>
                <span className="font-mono tabular-nums text-zinc-900 font-medium">
                  {estDelivery === 0 ? 'FREE' : formatBDT(estDelivery)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-zinc-200 text-sm font-bold text-zinc-900">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatBDT(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full h-11 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
