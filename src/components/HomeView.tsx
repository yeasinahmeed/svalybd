import React, { useState } from 'react';
import {
  ArrowRight,
  Baby,
  Briefcase,
  CheckCircle2,
  Coffee,
  Droplets,
  Headphones,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ProductCard } from './ProductCard.tsx';
import { HERO_IMAGE_URL, PARTNER_BRANDS, TESTIMONIALS } from '../data/catalog.ts';
import { UI_COPY } from '../data/bangladesh.ts';
import { subscribeToNewsletter } from '../lib/storeService.ts';
import type { AppView, Category, Language, Product } from '../types/ecommerce.ts';

interface HomeViewProps {
  language: Language;
  categories: Category[];
  products: Product[];
  wishlistIds: string[];
  onNavigate: (view: AppView, categorySlug?: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

function CategoryIcon({ name }: { name: string }) {
  const cls = 'w-5 h-5 text-emerald-800';
  switch (name) {
    case 'Headphones':
      return <Headphones className={cls} />;
    case 'Shirt':
      return <Shirt className={cls} />;
    case 'Sparkles':
      return <Sparkles className={cls} />;
    case 'Coffee':
      return <Coffee className={cls} />;
    case 'Droplets':
      return <Droplets className={cls} />;
    case 'ShoppingBag':
      return <ShoppingBag className={cls} />;
    case 'Baby':
      return <Baby className={cls} />;
    default:
      return <Briefcase className={cls} />;
  }
}

export const HomeView: React.FC<HomeViewProps> = ({
  language,
  categories,
  products,
  wishlistIds,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
}) => {
  const [collectionTab, setCollectionTab] = useState<'featured' | 'flash'>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const copy = UI_COPY[language];

  const activeProducts = products.filter((p) => p.active);
  const displayedProducts =
    collectionTab === 'flash'
      ? activeProducts.filter((p) => p.isFlashDeal).slice(0, 8)
      : activeProducts.filter((p) => p.isFeatured).slice(0, 8);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !email.includes('@')) {
      setNewsletterStatus('error');
      return;
    }
    setNewsletterStatus('saving');
    try {
      await subscribeToNewsletter(email);
      setNewsletterStatus('done');
      setNewsletterEmail('');
    } catch {
      setNewsletterStatus('error');
    }
  };

  return (
    <div className="space-y-16 pb-20">
      {/* 1. Architectural Hero Showcase */}
      <section className="bg-[#F8F8F6] border-b border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-800">
              {copy.heroTag}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-zinc-900 leading-[1.12] [text-wrap:balance]">
              {copy.heroTitle}
            </h1>
            <p className="text-[15px] text-zinc-600 leading-relaxed max-w-xl">
              {copy.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'all')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-800 text-white text-sm font-semibold rounded-lg hover:bg-emerald-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{copy.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'flash')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-zinc-300 text-zinc-900 text-sm font-medium rounded-lg hover:border-zinc-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{copy.heroSecondaryCta}</span>
              </button>
            </div>
            <div className="pt-4 border-t border-zinc-200 grid grid-cols-3 gap-4 text-xs text-zinc-600">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-800 shrink-0" />
                <span>24h Dhaka Dispatch</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
                <span>100% Authentic</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                <span>bKash · Nagad · COD</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-full min-h-[260px] lg:min-h-[420px] rounded-xl overflow-hidden border border-zinc-200 bg-white">
              <img
                src={HERO_IMAGE_URL}
                alt="SVALY Flagship Collection — Electronics, Apparel, and Home Living"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-zinc-900">{copy.shopByCategory}</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog', 'all')}
            className="text-sm font-medium text-emerald-800 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{copy.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories
            .filter((c) => c.active)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate('catalog', cat.slug)}
                className="p-4 bg-white border border-zinc-200 rounded-xl flex flex-col items-start gap-2.5 text-left hover:border-emerald-700 hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg bg-[#F4F4F1] flex items-center justify-center">
                  <CategoryIcon name={cat.iconName} />
                </div>
                <span className="text-xs font-semibold text-zinc-900 leading-tight">
                  {language === 'bn' ? cat.nameBn : cat.name}
                </span>
              </button>
            ))}
        </div>
      </section>

      {/* 3. Featured & Flash Deals Marketplace Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl font-bold text-zinc-900">
              {collectionTab === 'flash' ? copy.flashTitle : copy.featuredTitle}
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              {collectionTab === 'flash' ? copy.flashSubtitle : copy.featuredSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setCollectionTab('featured')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                collectionTab === 'featured'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Featured Picks
            </button>
            <button
              type="button"
              onClick={() => setCollectionTab('flash')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                collectionTab === 'flash'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Flash Deals
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedProducts.map((product) => (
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

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => onNavigate('catalog', 'all')}
            className="inline-flex items-center gap-2 px-6 py-2.5 border border-zinc-300 bg-white text-zinc-900 text-sm font-medium rounded-lg hover:border-zinc-400 transition-colors cursor-pointer"
          >
            <span>{copy.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. Partner Brands, Testimonials & Newsletter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        <div className="border-t border-zinc-200 pt-10">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-5">
            {copy.trustedBrands}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {PARTNER_BRANDS.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => onNavigate('catalog', 'all')}
                className="h-12 px-3 bg-[#F8F8F6] border border-zinc-200/80 rounded-lg text-xs font-semibold text-zinc-700 hover:border-zinc-300 hover:text-zinc-900 transition-colors cursor-pointer truncate"
              >
                {brand}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.id} className="p-6 bg-[#F8F8F6] border border-zinc-200/80 rounded-xl flex flex-col justify-between gap-4">
              <p className="text-sm text-zinc-700 leading-relaxed">"{t.quote}"</p>
              <div className="pt-3 border-t border-zinc-200/70">
                <p className="text-sm font-semibold text-zinc-900">{t.name}</p>
                <p className="text-xs text-zinc-500">
                  {t.city} · {t.item}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-zinc-900 text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="font-display text-2xl font-bold [text-wrap:balance]">
              {copy.newsletterTitle}
            </h3>
            <p className="text-sm text-zinc-300 mt-1.5">{copy.newsletterSubtitle}</p>
          </div>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => {
                setNewsletterEmail(e.target.value);
                if (newsletterStatus !== 'idle') setNewsletterStatus('idle');
              }}
              placeholder="you@example.com"
              className="h-11 px-4 rounded-lg bg-white text-zinc-900 text-sm placeholder:text-zinc-400 focus:outline-none min-w-[250px]"
            />
            <button
              type="submit"
              disabled={newsletterStatus === 'saving'}
              className="h-11 px-6 bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {newsletterStatus === 'done'
                ? 'Subscribed'
                : newsletterStatus === 'saving'
                  ? 'Saving...'
                  : copy.subscribe}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
