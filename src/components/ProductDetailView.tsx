import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ProductVisual } from './ProductVisual.tsx';
import { ProductCard } from './ProductCard.tsx';
import { formatBDT } from '../data/bangladesh.ts';
import { fetchProductReviews, submitProductReview } from '../lib/storeService.ts';
import type { Language, Product, ProductReview } from '../types/ecommerce.ts';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  language: Language;
  user: User | null;
  isSeeded: boolean;
  isWishlisted: boolean;
  wishlistIds: string[];
  onBack: () => void;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (p: Product, qty: number, color: string, size: string) => void;
  onBuyNow: (p: Product, qty: number, color: string, size: string) => void;
  onToggleWishlist: (productId: string) => void;
  onRequireAuth: () => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  allProducts,
  language,
  user,
  isSeeded,
  isWishlisted,
  wishlistIds,
  onBack,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onRequireAuth,
}) => {
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Standard');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [qty, setQty] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedColor(product.colors[0] || 'Standard');
    setSelectedSize(product.sizes[0] || 'Standard');
    setQty(1);
    setZoomed(false);
    setReviewNotice('');
    fetchProductReviews(product.id).then(setReviews);
  }, [product]);

  const title = language === 'bn' ? product.nameBn : product.name;
  const desc = language === 'bn' ? product.descriptionBn : product.description;
  const discountPercent =
    product.regularPrice > product.price
      ? Math.round(((product.regularPrice - product.price) / product.regularPrice) * 100)
      : 0;

  const related = allProducts
    .filter((p) => p.active && p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const bundleCompanion = allProducts.find(
    (p) => p.active && p.id !== product.id && p.stock > 0,
  );

  const handleAdd = () => {
    if (product.stock <= 0) return;
    onAddToCart(product, qty, selectedColor, selectedSize);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!isSeeded) {
      setReviewNotice('Catalog is syncing; reviews become writable once synced by admin.');
      return;
    }
    if (commentInput.trim().length < 3) {
      setReviewNotice('Please write at least 3 characters.');
      return;
    }
    setSubmittingReview(true);
    setReviewNotice('');
    try {
      await submitProductReview({
        productId: product.id,
        user,
        rating: ratingInput,
        comment: commentInput,
      });
      setCommentInput('');
      setReviewNotice('Thank you! Your review has been published.');
      const updated = await fetchProductReviews(product.id);
      setReviews(updated);
    } catch (err) {
      setReviewNotice(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Catalog</span>
      </button>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-24">
          <div
            onClick={() => setZoomed((z) => !z)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setZoomed((z) => !z);
            }}
            className="relative aspect-[4/3] bg-[#F4F4F1] border border-zinc-200 rounded-2xl overflow-hidden cursor-zoom-in"
          >
            <ProductVisual
              imageUrl={product.imageUrl}
              illustrationKey={product.illustrationKey}
              alt={title}
              className={`transition-transform duration-300 ${zoomed ? 'scale-125' : 'scale-100'}`}
            />
            <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-white/90 border border-zinc-200 rounded-md text-[11px] font-medium text-zinc-700 inline-flex items-center gap-1">
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomed ? 'Click to reset' : 'Click to zoom'}
            </span>
          </div>
        </div>

        {/* Right: Contiguous Purchase Panel */}
        <div className="lg:col-span-6 space-y-6 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs text-zinc-500">
              <span className="uppercase tracking-wider font-semibold text-emerald-800">
                {product.brand} · SKU {product.sku}
              </span>
              <span
                className={`font-semibold ${
                  product.stock > 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {product.stock > 0 ? `In Stock (${product.stock} units)` : 'Out of Stock'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 leading-tight [text-wrap:balance]">
              {title}
            </h1>

            <div className="flex items-center gap-2 text-sm text-zinc-600">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {product.rating.toFixed(1)}
                </span>
              </div>
              <span className="text-zinc-400">·</span>
              <span className="tabular-nums">{product.reviewCount + reviews.length} reviews</span>
            </div>
          </div>

          <div className="py-4 border-y border-zinc-100 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-zinc-900 font-mono tabular-nums">
              {formatBDT(product.price)}
            </span>
            {product.regularPrice > product.price && (
              <>
                <span className="text-base text-zinc-400 line-through font-mono tabular-nums">
                  {formatBDT(product.regularPrice)}
                </span>
                <span className="text-sm font-semibold text-red-700">
                  Save {discountPercent}%
                </span>
              </>
            )}
          </div>

          {/* Variants */}
          {product.colors.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2">
                Color / Edition: <span className="text-zinc-900">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedColor === c
                        ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                        : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2">
                Size / Option: <span className="text-zinc-900">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedSize === s
                        ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                        : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="inline-flex items-center border border-zinc-300 rounded-lg h-11 px-1 self-start">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-9 h-9 flex items-center justify-center text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                aria-label="Increase quantity"
                className="w-9 h-9 flex items-center justify-center text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAdd}
              className="flex-1 h-11 px-5 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {addedFeedback ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>{addedFeedback ? 'Added to Bag' : 'Add to Bag'}</span>
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => onBuyNow(product, qty, selectedColor, selectedSize)}
              className="flex-1 h-11 px-5 bg-emerald-800 text-white text-sm font-semibold rounded-lg hover:bg-emerald-900 transition-colors cursor-pointer disabled:opacity-50"
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Save to wishlist"
              className={`h-11 w-11 border rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                isWishlisted
                  ? 'border-red-200 bg-red-50 text-red-600'
                  : 'border-zinc-300 bg-white text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-600' : ''}`} />
            </button>
          </div>

          <div className="p-4 bg-[#F8F8F6] rounded-xl space-y-2 text-xs text-zinc-700">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>
                Estimated Delivery: <strong>{product.deliveryDays}</strong> · Dhaka ৳60 / Nationwide ৳120
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>7-Day Easy Return &amp; Official Brand Warranty · COD, bKash, Nagad, SSLCommerz</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description, Specs & Frequently Bought Together */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-zinc-900">Product Details</h2>
            <p className="text-sm text-zinc-700 leading-relaxed">{desc}</p>
          </div>

          {product.specs && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-zinc-900">
                Technical Specifications
              </h3>
              <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200 overflow-hidden">
                {Object.entries(product.specs).map(([key, val]) => (
                  <div key={key} className="grid grid-cols-3 px-4 py-3 text-sm bg-white">
                    <span className="font-medium text-zinc-500">{key}</span>
                    <span className="col-span-2 text-zinc-900">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Frequently Bought Together */}
        {bundleCompanion && (
          <div className="lg:col-span-5">
            <div className="p-6 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-4">
              <h3 className="font-display text-lg font-bold text-zinc-900">
                Frequently Bought Together
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-zinc-900 truncate">{product.name}</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {formatBDT(product.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-700 truncate">+ {bundleCompanion.name}</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {formatBDT(bundleCompanion.price)}
                  </span>
                </div>
              </div>
              <div className="pt-3 border-t border-zinc-200 flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500">Combined Bundle Total</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-zinc-900">
                    {formatBDT(product.price + bundleCompanion.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, 1, selectedColor, selectedSize);
                    onAddToCart(
                      bundleCompanion,
                      1,
                      bundleCompanion.colors[0] || 'Standard',
                      bundleCompanion.sizes[0] || 'Standard',
                    );
                  }}
                  className="px-4 py-2 bg-emerald-800 text-white text-xs font-semibold rounded-lg hover:bg-emerald-900 cursor-pointer"
                >
                  Add Both to Bag
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Customer Reviews */}
      <section className="border-t border-zinc-200 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-zinc-900">Write a Review</h2>
          <form
            onSubmit={handleSubmitReview}
            className="p-5 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRatingInput(n)}
                    className={`p-2 rounded-lg border cursor-pointer ${
                      ratingInput >= n
                        ? 'bg-amber-50 border-amber-300 text-amber-500'
                        : 'bg-white border-zinc-200 text-zinc-300'
                    }`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="review-comment" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Your Experience
              </label>
              <textarea
                id="review-comment"
                rows={3}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Share build quality, sizing, or delivery feedback..."
                className="w-full p-3 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-emerald-700"
              />
            </div>
            {reviewNotice && <p className="text-xs text-emerald-800 font-medium">{reviewNotice}</p>}
            <button
              type="submit"
              disabled={submittingReview}
              className="px-5 py-2.5 bg-zinc-900 text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer disabled:opacity-60"
            >
              {user ? (submittingReview ? 'Publishing...' : 'Publish Review') : 'Sign in to Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-display text-xl font-bold text-zinc-900">
            Verified Reviews ({reviews.length})
          </h3>
          {reviews.length === 0 ? (
            <p className="text-sm text-zinc-500 p-6 border border-zinc-200 rounded-xl">
              Be the first verified shopper to review this item on SVALY.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="p-4 border border-zinc-200 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-900">{r.authorName}</span>
                    <span className="text-xs text-amber-600 font-semibold">
                      {'★'.repeat(r.rating)}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-700">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="border-t border-zinc-200 pt-10 space-y-6">
          <h2 className="font-display text-xl font-bold text-zinc-900">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                language={language}
                isWishlisted={wishlistIds.includes(item.id)}
                onSelect={onSelectProduct}
                onAddToCart={(p) => onAddToCart(p, 1, p.colors[0] || 'Standard', p.sizes[0] || 'Standard')}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
