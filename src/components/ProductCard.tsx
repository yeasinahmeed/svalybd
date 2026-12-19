import React, { useState } from 'react';
import { Check, Heart, ShoppingBag, Star } from 'lucide-react';
import { ProductVisual } from './ProductVisual.tsx';
import { UI_COPY, formatBDT } from '../data/bangladesh.ts';
import type { Language, Product } from '../types/ecommerce.ts';

interface ProductCardProps {
  product: Product;
  language: Language;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  language,
  isWishlisted,
  onSelect,
  onAddToCart,
  onToggleWishlist,
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const copy = UI_COPY[language];

  const discountPercent =
    product.regularPrice > product.price
      ? Math.round(((product.regularPrice - product.price) / product.regularPrice) * 100)
      : 0;

  const title = language === 'bn' ? product.nameBn : product.name;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.stock <= 0) return;
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <article
      className="group bg-white border border-zinc-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div
        onClick={() => onSelect(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(product);
          }
        }}
        className="relative aspect-[4/3] bg-[#F4F4F1] overflow-hidden cursor-pointer"
      >
        <ProductVisual
          imageUrl={product.imageUrl}
          illustrationKey={product.illustrationKey}
          alt={title}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-zinc-200 flex items-center justify-center transition-colors cursor-pointer ${
            isWishlisted ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-600' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div
          onClick={() => onSelect(product)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(product);
            }
          }}
          className="cursor-pointer space-y-1.5"
        >
          {/* Unboxed metadata with typographic separator */}
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
            <span className="truncate uppercase tracking-wider font-medium">
              {product.brand} · {product.subcategory || product.category}
            </span>
            {discountPercent > 0 && (
              <span className="text-red-700 font-semibold tabular-nums shrink-0">
                -{discountPercent}%
              </span>
            )}
          </div>

          <h3 className="text-[15px] font-semibold text-zinc-900 leading-snug line-clamp-2 min-h-[2.6rem]">
            {title}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span className="font-medium text-zinc-800 tabular-nums">{product.rating.toFixed(1)}</span>
            <span className="text-zinc-400 tabular-nums">({product.reviewCount})</span>
            {product.stock > 0 && product.stock <= 5 && (
              <span className="text-amber-700 font-medium ml-auto">Only {product.stock} left</span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-base font-bold text-zinc-900 font-mono tabular-nums">
              {formatBDT(product.price)}
            </div>
            {product.regularPrice > product.price && (
              <div className="text-xs text-zinc-400 line-through font-mono tabular-nums">
                {formatBDT(product.regularPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              justAdded
                ? 'bg-emerald-700 text-white'
                : 'bg-zinc-900 text-white hover:bg-emerald-800'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{copy.added}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{product.stock > 0 ? copy.addToBag : copy.outOfStock}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
