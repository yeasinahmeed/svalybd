import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Heart,
  Home,
  LayoutGrid,
  Package,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { SvalyLogo } from './SvalyLogo.tsx';
import { UI_COPY, formatBDT } from '../data/bangladesh.ts';
import type { AppView, Category, Language, Product, StoreSettings } from '../types/ecommerce.ts';

interface HeaderProps {
  view: AppView;
  onNavigate: (view: AppView, categorySlug?: string) => void;
  language: Language;
  onToggleLanguage: () => void;
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  selectedCategory: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  user: User | null;
  isAdmin: boolean;
}

const POPULAR_SEARCHES = ['Jamdani', 'Headphones', 'Panjabi', 'Smartwatch', 'Espresso', 'Honey'];

export const Header: React.FC<HeaderProps> = ({
  view,
  onNavigate,
  language,
  onToggleLanguage,
  settings,
  categories,
  products,
  selectedCategory,
  searchQuery,
  onSearchChange,
  onSelectProduct,
  cartCount,
  wishlistCount,
  onOpenCart,
  user,
  isAdmin,
}) => {
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('svaly_recent_searches');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const copy = UI_COPY[language];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.active &&
          (p.name.toLowerCase().includes(q) ||
            p.nameBn.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((s) => s !== clean)].slice(0, 5);
    setRecentSearches(next);
    try {
      localStorage.setItem('svaly_recent_searches', JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordSearch(searchQuery);
    setSearchFocused(false);
    onNavigate('catalog');
  };

  return (
    <>
      {showAnnouncement && (
        <div className="bg-zinc-900 text-zinc-100 text-xs h-9 px-4 flex items-center justify-between gap-4">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
            <p className="truncate font-medium">
              {language === 'bn' ? settings.announcementBn : settings.announcementEn}
            </p>
            <div className="flex items-center gap-4 shrink-0">
              <span className="hidden sm:inline text-zinc-400">
                {copy.supportLabel}: {settings.supportPhone}
              </span>
              <button
                type="button"
                onClick={onToggleLanguage}
                className="text-xs font-medium text-emerald-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {language === 'en' ? 'বাংলা' : 'English'}
              </button>
              <button
                type="button"
                onClick={() => setShowAnnouncement(false)}
                aria-label="Dismiss announcement"
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SvalyLogo />
          </button>

          {/* Zone 2: 4-5 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
            <button
              type="button"
              onClick={() => onNavigate('catalog', 'all')}
              className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                view === 'catalog' ? 'border-emerald-800 text-zinc-900' : 'border-transparent'
              }`}
            >
              {copy.shop}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog', 'flash')}
              className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                selectedCategory === 'flash' && view === 'catalog'
                  ? 'border-emerald-800 text-zinc-900'
                  : 'border-transparent'
              }`}
            >
              {copy.flashDeals}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                view === 'tracking' ? 'border-emerald-800 text-zinc-900' : 'border-transparent'
              }`}
            >
              {copy.trackOrder}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                view === 'account' ? 'border-emerald-800 text-zinc-900' : 'border-transparent'
              }`}
            >
              {user ? user.displayName?.split(' ')[0] || copy.account : copy.account}
              {wishlistCount > 0 ? ` (${wishlistCount})` : ''}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                  view === 'admin' ? 'border-emerald-800 text-zinc-900' : 'border-transparent'
                }`}
              >
                {copy.admin}
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-800 text-white text-sm font-medium rounded-lg hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{copy.bag}</span>
              <span className="font-mono tabular-nums text-emerald-100">({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Storefront Search & Category Sub-Toolbar */}
      {view !== 'admin' && (
        <div className="bg-zinc-50 border-b border-zinc-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center gap-3">
            <div ref={searchBoxRef} className="relative flex-1 max-w-2xl">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full h-10 pl-10 pr-24 bg-white border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-700"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-20 text-zinc-400 hover:text-zinc-700 p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="absolute right-1.5 px-3 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-md hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Search
                </button>
              </form>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-11 z-30 bg-white border border-zinc-200 rounded-xl shadow-lg p-3">
                  {searchQuery.trim() ? (
                    suggestions.length > 0 ? (
                      <div className="divide-y divide-zinc-100">
                        {suggestions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              recordSearch(item.name);
                              setSearchFocused(false);
                              onSelectProduct(item);
                            }}
                            className="w-full py-2.5 px-2 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-zinc-900 truncate">
                                {language === 'bn' ? item.nameBn : item.name}
                              </p>
                              <p className="text-xs text-zinc-500">
                                {item.brand} · {item.sku}
                              </p>
                            </div>
                            <span className="text-sm font-semibold text-emerald-800 font-mono tabular-nums shrink-0">
                              {formatBDT(item.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500 py-2 px-1">
                        No products match "{searchQuery}". Try another keyword or SKU.
                      </p>
                    )
                  ) : (
                    <div className="space-y-3">
                      {recentSearches.length > 0 && (
                        <div>
                          <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                            <Clock className="w-3 h-3" /> Recent Searches
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {recentSearches.map((term) => (
                              <button
                                key={term}
                                type="button"
                                onClick={() => {
                                  onSearchChange(term);
                                  setSearchFocused(false);
                                  onNavigate('catalog');
                                }}
                                className="text-xs text-zinc-700 hover:text-emerald-800 bg-zinc-100 hover:bg-zinc-200/70 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                              >
                                {term}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <div>
                        <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                          Popular Searches
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {POPULAR_SEARCHES.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => {
                                onSearchChange(term);
                                recordSearch(term);
                                setSearchFocused(false);
                                onNavigate('catalog');
                              }}
                              className="text-xs text-zinc-700 hover:text-emerald-800 bg-zinc-100 hover:bg-zinc-200/70 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Category Quick Strip */}
            <div className="flex items-center gap-4 overflow-x-auto py-1 text-xs font-medium text-zinc-600">
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'all')}
                className={`whitespace-nowrap shrink-0 hover:text-zinc-900 transition-colors cursor-pointer ${
                  selectedCategory === 'all' && view === 'catalog'
                    ? 'text-emerald-800 font-semibold'
                    : ''
                }`}
              >
                All Categories
              </button>
              {categories
                .filter((c) => c.active)
                .slice(0, 7)
                .map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate('catalog', cat.slug)}
                    className={`whitespace-nowrap shrink-0 hover:text-zinc-900 transition-colors cursor-pointer ${
                      selectedCategory === cat.slug && view === 'catalog'
                        ? 'text-emerald-800 font-semibold'
                        : ''
                    }`}
                  >
                    {language === 'bn' ? cat.nameBn : cat.name}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation (height 56px, well under 15% mobile viewport cap) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white border-t border-zinc-200 grid grid-cols-5 text-[11px] font-medium text-zinc-600">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            view === 'home' ? 'text-emerald-800' : ''
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('catalog', 'all')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            view === 'catalog' ? 'text-emerald-800' : ''
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>Shop</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('tracking')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            view === 'tracking' ? 'text-emerald-800' : ''
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Track</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('account')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            view === 'account' ? 'text-emerald-800' : ''
          }`}
        >
          {wishlistCount > 0 ? <Heart className="w-4 h-4" /> : <UserIcon className="w-4 h-4" />}
          <span>Account</span>
        </button>
        <button
          type="button"
          onClick={onOpenCart}
          className="flex flex-col items-center justify-center gap-0.5 text-emerald-800 font-semibold"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Bag ({cartCount})</span>
        </button>
      </nav>
    </>
  );
};
