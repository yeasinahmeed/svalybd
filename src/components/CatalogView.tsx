import React, { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from './ProductCard.tsx';
import { formatBDT } from '../data/bangladesh.ts';
import type { Category, Language, Product } from '../types/ecommerce.ts';

interface CatalogViewProps {
  language: Language;
  categories: Category[];
  products: Product[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  searchQuery: string;
  wishlistIds: string[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export const CatalogView: React.FC<CatalogViewProps> = ({
  language,
  categories,
  products,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  wishlistIds,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
}) => {
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [discountOnly, setDiscountOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const pageSize = 8;

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    products.filter((p) => p.active).forEach((p) => set.add(p.brand));
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategory === 'flash' && !p.isFlashDeal) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'flash' &&
        p.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (p.price > maxPrice) return false;
      if (p.rating < minRating) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (discountOnly && p.regularPrice <= p.price) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    return sorted;
  }, [
    products,
    selectedCategory,
    selectedBrand,
    maxPrice,
    minRating,
    inStockOnly,
    discountOnly,
    searchQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    onSelectCategory('all');
    setSelectedBrand('all');
    setMaxPrice(30000);
    setMinRating(0);
    setInStockOnly(false);
    setDiscountOnly(false);
    setSortBy('featured');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900">
            {selectedCategory === 'flash'
              ? 'Flash Deals'
              : selectedCategory === 'all'
                ? 'All Marketplace Products'
                : categories.find((c) => c.slug === selectedCategory)?.[
                    language === 'bn' ? 'nameBn' : 'name'
                  ] || 'Catalog'}
          </h1>
          <p className="text-sm text-zinc-500 mt-1 tabular-nums">
            Showing {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
            {searchQuery ? ` for "${searchQuery}"` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 border border-zinc-300 rounded-lg text-xs font-medium text-zinc-800 bg-white cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-800 focus:outline-none focus:border-emerald-700"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>
      </div>

      <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="p-5 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">Filter Catalog</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-900 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Category */}
            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2">Category</p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    setPage(1);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-emerald-800 text-white font-medium'
                      : 'text-zinc-700 hover:bg-zinc-200/60'
                  }`}
                >
                  All Categories
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('flash');
                    setPage(1);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                    selectedCategory === 'flash'
                      ? 'bg-emerald-800 text-white font-medium'
                      : 'text-zinc-700 hover:bg-zinc-200/60'
                  }`}
                >
                  Flash Deals Only
                </button>
                {categories
                  .filter((c) => c.active)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.slug);
                        setPage(1);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                        selectedCategory === cat.slug
                          ? 'bg-emerald-800 text-white font-medium'
                          : 'text-zinc-700 hover:bg-zinc-200/60'
                      }`}
                    >
                      {language === 'bn' ? cat.nameBn : cat.name}
                    </button>
                  ))}
              </div>
            </div>

            {/* Price Range */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-zinc-700">Max Price</span>
                <span className="font-mono tabular-nums text-zinc-900 font-semibold">
                  {formatBDT(maxPrice)}
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={30000}
                step={500}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full accent-emerald-800 cursor-pointer"
              />
            </div>

            {/* Brand */}
            <div>
              <label htmlFor="brand-filter" className="block text-xs font-semibold text-zinc-700 mb-2">
                Brand
              </label>
              <select
                id="brand-filter"
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-2.5 bg-white border border-zinc-300 rounded-lg text-xs text-zinc-800"
              >
                <option value="all">All Brands</option>
                {availableBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* Rating */}
            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2">Minimum Rating</p>
              <div className="flex gap-1.5">
                {[0, 4, 4.5, 4.8].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setMinRating(r);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                      minRating === r
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-300'
                    }`}
                  >
                    {r === 0 ? 'Any' : `${r}+`}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-2.5 pt-2 border-t border-zinc-200">
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-emerald-800 rounded"
                />
                <span>In stock only</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={discountOnly}
                  onChange={(e) => {
                    setDiscountOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-emerald-800 rounded"
                />
                <span>Discounted offers only</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-8">
          {pagedProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {pagedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  language={language}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onSelect={onSelectProduct}
                  onAddToCart={onAddToCart}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          ) : (
            <div className="p-12 bg-[#F8F8F6] border border-zinc-200 rounded-xl text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">
                No matching products found
              </p>
              <p className="text-sm text-zinc-600">
                Try clearing some filters or searching with a broader term.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 bg-emerald-800 text-white text-xs font-medium rounded-lg hover:bg-emerald-900 cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`w-9 h-9 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                    safePage === n
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
