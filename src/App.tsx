import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Header } from './components/Header.tsx';
import { HomeView } from './components/HomeView.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { OrderTrackingView } from './components/OrderTrackingView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { Footer } from './components/Footer.tsx';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from './data/catalog.ts';
import { auth, signInWithGoogle, signOutUser, testConnection } from './lib/firebase.ts';
import {
  checkIsAdmin,
  ensureUserProfile,
  fetchStorefrontData,
  fetchUserDashboardData,
  toggleWishlistProduct,
} from './lib/storeService.ts';
import type {
  Address,
  AppView,
  CartItem,
  Category,
  Coupon,
  Language,
  Order,
  Product,
  ReturnRequest,
  StoreSettings,
  UserNotification,
  UserProfile,
} from './types/ecommerce.ts';

function SvalyAppContent() {
  const [view, setView] = useState<AppView>('home');
  const [language, setLanguage] = useState<Language>('en');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [trackingOrderCode, setTrackingOrderCode] = useState<string>('');

  // Storefront data
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [isSeeded, setIsSeeded] = useState<boolean>(false);

  // Auth & User data
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);

  // Cart state (persisted in localStorage for seamless guest-to-login checkout)
  const [cartOpen, setCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('svaly_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('svaly_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignore storage failures
    }
  }, [cart]);

  const refreshStorefront = useCallback(async () => {
    const data = await fetchStorefrontData();
    setCategories(data.categories);
    setProducts(data.products);
    setSettings(data.settings);
    setIsSeeded(data.isSeeded);
  }, []);

  const refreshUserBundle = useCallback(async (activeUser: User) => {
    const [prof, adminFlag, dash] = await Promise.all([
      ensureUserProfile(activeUser, 'en'),
      checkIsAdmin(activeUser),
      fetchUserDashboardData(activeUser.uid),
    ]);
    setProfile(prof);
    setIsAdmin(adminFlag);
    setAddresses(dash.addresses);
    setOrders(dash.orders);
    setWishlistIds(dash.wishlistIds);
    setNotifications(dash.notifications);
    setReturns(dash.returns);
  }, []);

  useEffect(() => {
    testConnection();
    refreshStorefront();
  }, [refreshStorefront]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await refreshUserBundle(nextUser);
        } catch (err) {
          console.error('Failed loading user bundle:', err);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setAddresses([]);
        setOrders([]);
        setWishlistIds([]);
        setNotifications([]);
        setReturns([]);
      }
    });
    return unsub;
  }, [refreshUserBundle]);

  const handleNavigate = (nextView: AppView, categorySlug?: string) => {
    if (categorySlug) setSelectedCategory(categorySlug);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    qty = 1,
    color = product.colors[0] || 'Standard',
    size = product.sizes[0] || 'Standard',
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.color === color && i.size === size,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: Math.min(product.stock, next[idx].qty + qty),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          nameBn: product.nameBn,
          brand: product.brand,
          price: product.price,
          regularPrice: product.regularPrice,
          imageUrl: product.imageUrl,
          illustrationKey: product.illustrationKey,
          color,
          size,
          qty: Math.min(product.stock, qty),
          maxStock: product.stock,
        },
      ];
    });
  };

  const handleBuyNow = (
    product: Product,
    qty: number,
    color: string,
    size: string,
  ) => {
    handleAddToCart(product, qty, color, size);
    setCartOpen(false);
    setView('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWishlist = async (productId: string) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    const currentlySaved = wishlistIds.includes(productId);
    await toggleWishlistProduct(user.uid, productId, currentlySaved);
    setWishlistIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-In failed:', err);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    if (view === 'admin') setView('home');
  };

  const cartCount = cart.reduce((acc, item) => acc + item.qty, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900">
      <Header
        view={view}
        onNavigate={handleNavigate}
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === 'en' ? 'bn' : 'en'))}
        settings={settings}
        categories={categories}
        products={products}
        selectedCategory={selectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectProduct={handleSelectProduct}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setCartOpen(true)}
        user={authReady ? user : null}
        isAdmin={isAdmin}
      />

      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            language={language}
            categories={categories}
            products={products}
            wishlistIds={wishlistIds}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {view === 'catalog' && (
          <CatalogView
            language={language}
            categories={categories}
            products={products}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            wishlistIds={wishlistIds}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {view === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            allProducts={products}
            language={language}
            user={user}
            isSeeded={isSeeded}
            isWishlisted={wishlistIds.includes(selectedProduct.id)}
            wishlistIds={wishlistIds}
            onBack={() => handleNavigate('catalog')}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            onRequireAuth={handleSignIn}
          />
        )}

        {view === 'checkout' && (
          <CheckoutView
            user={user}
            items={cart}
            savedAddresses={addresses}
            settings={settings}
            appliedCoupon={appliedCoupon}
            onBack={() => handleNavigate('home')}
            onRequireAuth={handleSignIn}
            onOrderSuccess={async () => {
              setCart([]);
              setAppliedCoupon(null);
              await refreshStorefront();
              if (user) await refreshUserBundle(user);
            }}
            onTrackOrder={(orderNum) => {
              setTrackingOrderCode(orderNum);
              handleNavigate('tracking');
            }}
          />
        )}

        {view === 'tracking' && (
          <OrderTrackingView initialOrderNumber={trackingOrderCode} />
        )}

        {view === 'account' && (
          <AccountView
            user={user}
            profile={profile}
            addresses={addresses}
            orders={orders}
            wishlistIds={wishlistIds}
            products={products}
            notifications={notifications}
            returns={returns}
            language={language}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onRefreshData={async () => {
              if (user) await refreshUserBundle(user);
            }}
            onSelectProduct={handleSelectProduct}
            onAddToCart={(p) => handleAddToCart(p)}
            onToggleWishlist={handleToggleWishlist}
            onTrackOrder={(orderNum) => {
              setTrackingOrderCode(orderNum);
              handleNavigate('tracking');
            }}
          />
        )}

        {view === 'admin' && (
          <AdminView
            user={user}
            isAdmin={isAdmin}
            isSeeded={isSeeded}
            products={products}
            categories={categories}
            settings={settings}
            onRefreshStorefront={refreshStorefront}
          />
        )}
      </main>

      <Footer settings={settings} onNavigate={handleNavigate} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        settings={settings}
        appliedCoupon={appliedCoupon}
        onApplyCoupon={setAppliedCoupon}
        onUpdateQty={(idx, nextQty) => {
          setCart((prev) => {
            if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
            const next = [...prev];
            next[idx] = { ...next[idx], qty: nextQty };
            return next;
          });
        }}
        onRemoveItem={(idx) => setCart((prev) => prev.filter((_, i) => i !== idx))}
        onProceedToCheckout={() => {
          setCartOpen(false);
          handleNavigate('checkout');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SvalyAppContent />
    </ErrorBoundary>
  );
}
