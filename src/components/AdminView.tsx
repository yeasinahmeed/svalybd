import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Database,
  FolderTree,
  PackageCheck,
  Plus,
  Settings as SettingsIcon,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ORDER_TIMELINE, formatBDT } from '../data/bangladesh.ts';
import {
  adjustInventoryAdmin,
  deleteProductAdmin,
  fetchAdminDashboardBundle,
  saveCategoryAdmin,
  saveCouponAdmin,
  saveProductAdmin,
  saveStoreSettingsAdmin,
  seedCatalogToFirestore,
  updateOrderStatusAdmin,
  updateReturnAdmin,
} from '../lib/storeService.ts';
import type {
  Category,
  Coupon,
  InventoryLog,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ReturnRequest,
  StoreSettings,
  UserProfile,
} from '../types/ecommerce.ts';

interface AdminViewProps {
  user: User | null;
  isAdmin: boolean;
  isSeeded: boolean;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  onRefreshStorefront: () => Promise<void>;
}

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'marketing' | 'customers';

export const AdminView: React.FC<AdminViewProps> = ({
  user,
  isAdmin,
  isSeeded,
  products,
  categories,
  settings,
  onRefreshStorefront,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const [subscriberCount, setSubscriberCount] = useState(0);

  // New/Edit Product modal state
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pNameBn, setPNameBn] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCat, setPCat] = useState('electronics');
  const [pPrice, setPPrice] = useState('1990');
  const [pRegPrice, setPRegPrice] = useState('2490');
  const [pStock, setPStock] = useState('20');
  const [pDesc, setPDesc] = useState('');
  const [pFeatured, setPFeatured] = useState(true);
  const [pFlash, setPFlash] = useState(false);

  // Stock adjustment
  const [stockTarget, setStockTarget] = useState<Product | null>(null);
  const [stockNextVal, setStockNextVal] = useState('0');
  const [stockReason, setStockReason] = useState('Warehouse restock');

  // New Category
  const [cName, setCName] = useState('');
  const [cNameBn, setCNameBn] = useState('');
  const [cSlug, setCSlug] = useState('');

  // New Coupon
  const [cpCode, setCpCode] = useState('');
  const [cpType, setCpType] = useState<'percent' | 'fixed'>('percent');
  const [cpVal, setCpVal] = useState('10');
  const [cpMin, setCpMin] = useState('1000');

  // Settings form
  const [setForm, setSetForm] = useState<StoreSettings>(settings);

  useEffect(() => {
    setSetForm(settings);
  }, [settings]);

  const loadBundle = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const data = await fetchAdminDashboardBundle();
      setOrders(data.orders);
      setCustomers(data.customers);
      setCoupons(data.coupons);
      setReturns(data.returns);
      setInventoryLogs(data.inventoryLogs);
      setSubscriberCount(data.subscriberCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) loadBundle();
  }, [isAdmin]);

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = validOrders.reduce((acc, o) => acc + o.total, 0);
    const pending = orders.filter(
      (o) => o.status === 'Order Placed' || o.status === 'Order Confirmed' || o.status === 'Processing',
    ).length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const cancelled = orders.filter((o) => o.status === 'Cancelled').length;
    const lowStock = products.filter((p) => p.stock <= 5).length;

    const paymentBreakdown = ['COD', 'bKash', 'Nagad', 'SSLCommerz'].map((method) => ({
      method,
      revenue: validOrders
        .filter((o) => o.paymentMethod === method)
        .reduce((a, b) => a + b.total, 0),
    }));

    return {
      totalSales,
      pending,
      delivered,
      cancelled,
      lowStock,
      paymentBreakdown,
    };
  }, [orders, products]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Admin Access Required</h1>
        <p className="text-sm text-zinc-600">
          Sign in with an authorized SVALY administrator account to manage inventory, orders,
          coupons, and storefront configuration.
        </p>
      </div>
    );
  }

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setNotice('');
    try {
      await seedCatalogToFirestore();
      await onRefreshStorefront();
      await loadBundle();
      setNotice('Marketplace catalog, categories, coupons, and settings synced to Firestore.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSeeding(false);
    }
  };

  const openProductModal = (prod?: Product) => {
    if (prod) {
      setEditingProd(prod);
      setPName(prod.name);
      setPNameBn(prod.nameBn);
      setPSku(prod.sku);
      setPBrand(prod.brand);
      setPCat(prod.category);
      setPPrice(String(prod.price));
      setPRegPrice(String(prod.regularPrice));
      setPStock(String(prod.stock));
      setPDesc(prod.description);
      setPFeatured(prod.isFeatured);
      setPFlash(prod.isFlashDeal);
    } else {
      setEditingProd(null);
      setPName('');
      setPNameBn('');
      setPSku(`SV-NEW-${Math.floor(100 + Math.random() * 899)}`);
      setPBrand('SVALY Curated');
      setPCat(categories[0]?.slug || 'electronics');
      setPPrice('1990');
      setPRegPrice('2490');
      setPStock('25');
      setPDesc('');
      setPFeatured(true);
      setPFlash(false);
    }
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveProductAdmin(
      {
        id: editingProd?.id || `sv-${Date.now()}`,
        sku: pSku,
        name: pName,
        nameBn: pNameBn || pName,
        brand: pBrand,
        category: pCat,
        subcategory: editingProd?.subcategory || 'Featured',
        price: Number(pPrice),
        regularPrice: Number(pRegPrice),
        stock: Number(pStock),
        rating: editingProd?.rating ?? 4.8,
        reviewCount: editingProd?.reviewCount ?? 0,
        isFeatured: pFeatured,
        isFlashDeal: pFlash,
        colors: editingProd?.colors || ['Standard'],
        sizes: editingProd?.sizes || ['One Size'],
        description: pDesc || 'Authentic SVALY marketplace product.',
        descriptionBn: editingProd?.descriptionBn || pDesc || 'এসভ্যালি অরিজিনাল পণ্য।',
        imageUrl: editingProd?.imageUrl || '',
        illustrationKey: editingProd?.illustrationKey || 'headphones',
        deliveryDays: editingProd?.deliveryDays || '1–3 Days Nationwide',
        active: true,
      },
      !editingProd,
    );
    setProdModalOpen(false);
    setNotice(editingProd ? 'Product updated.' : 'New product added to catalog.');
    await onRefreshStorefront();
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockTarget) return;
    await adjustInventoryAdmin({
      product: stockTarget,
      newStock: Number(stockNextVal),
      reason: stockReason,
      actorUid: user.uid,
    });
    setStockTarget(null);
    setNotice('Stock updated and logged.');
    await onRefreshStorefront();
    await loadBundle();
  };

  const maxRev = Math.max(1, ...stats.paymentBreakdown.map((b) => b.revenue));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900">
            SVALY Admin Console
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Live Firestore operations · {products.length} products · {orders.length} orders
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={handleSeedCatalog}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60 self-start sm:self-auto"
        >
          <Database className="w-4 h-4" />
          <span>
            {seeding
              ? 'Syncing...'
              : isSeeded
                ? 'Re-sync Starter Catalog'
                : 'Seed Starter Catalog to Firestore'}
          </span>
        </button>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-900">
          {notice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-xl overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'products', label: 'Products & Stock', icon: Boxes },
            { id: 'categories', label: 'Categories', icon: FolderTree },
            { id: 'orders', label: 'Orders & Returns', icon: PackageCheck },
            { id: 'marketing', label: 'Coupons & Settings', icon: SettingsIcon },
            { id: 'customers', label: 'Customers', icon: Users },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading && <p className="text-xs text-zinc-500">Refreshing Firestore metrics...</p>}

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl">
              <p className="text-xs text-zinc-500">Total Sales</p>
              <p className="font-mono text-xl font-bold text-zinc-900 mt-1 tabular-nums">
                {formatBDT(stats.totalSales)}
              </p>
            </div>
            <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl">
              <p className="text-xs text-zinc-500">Total Orders</p>
              <p className="font-mono text-xl font-bold text-zinc-900 mt-1 tabular-nums">
                {orders.length}
              </p>
            </div>
            <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl">
              <p className="text-xs text-zinc-500">Pending / Active</p>
              <p className="font-mono text-xl font-bold text-emerald-800 mt-1 tabular-nums">
                {stats.pending}
              </p>
            </div>
            <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl">
              <p className="text-xs text-zinc-500">Delivered</p>
              <p className="font-mono text-xl font-bold text-zinc-900 mt-1 tabular-nums">
                {stats.delivered}
              </p>
            </div>
            <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl">
              <p className="text-xs text-zinc-500">Low Stock (≤5)</p>
              <p className="font-mono text-xl font-bold text-amber-700 mt-1 tabular-nums">
                {stats.lowStock}
              </p>
            </div>
            <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl">
              <p className="text-xs text-zinc-500">Customers / Subs</p>
              <p className="font-mono text-xl font-bold text-zinc-900 mt-1 tabular-nums">
                {customers.length} / {subscriberCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 p-6 bg-white border border-zinc-200 rounded-2xl space-y-4">
              <h2 className="font-display text-lg font-bold text-zinc-900">
                Revenue by Payment Gateway
              </h2>
              <div className="space-y-3">
                {stats.paymentBreakdown.map((item) => (
                  <div key={item.method} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-zinc-700">{item.method}</span>
                      <span className="font-mono tabular-nums text-zinc-900">
                        {formatBDT(item.revenue)}
                      </span>
                    </div>
                    <div className="h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-800 rounded-full"
                        style={{ width: `${Math.round((item.revenue / maxRev) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 p-6 bg-white border border-zinc-200 rounded-2xl space-y-4">
              <h2 className="font-display text-lg font-bold text-zinc-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Inventory Attention &amp; Logs
              </h2>
              <div className="space-y-2 text-xs">
                {products
                  .filter((p) => p.stock <= 10)
                  .slice(0, 5)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="py-2 border-b border-zinc-100 flex items-center justify-between"
                    >
                      <span className="font-medium text-zinc-900 truncate">{p.name}</span>
                      <span className="font-mono font-bold text-amber-700 tabular-nums">
                        {p.stock} left
                      </span>
                    </div>
                  ))}
                {inventoryLogs.slice(0, 3).map((log) => (
                  <p key={log.id} className="text-zinc-500">
                    Log: {log.sku} ({log.delta >= 0 ? `+${log.delta}` : log.delta}) — {log.reason}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Products & Inventory Tab */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Catalog &amp; Inventory ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => openProductModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>

          <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3 font-mono text-zinc-600">{p.sku}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{p.name}</td>
                    <td className="px-4 py-3 text-zinc-600">{p.category}</td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums">
                      {formatBDT(p.price)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <span
                        className={`font-semibold ${
                          p.stock === 0
                            ? 'text-red-700'
                            : p.stock <= 5
                              ? 'text-amber-700'
                              : 'text-emerald-800'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setStockTarget(p);
                          setStockNextVal(String(p.stock));
                        }}
                        className="text-emerald-800 font-semibold hover:underline cursor-pointer"
                      >
                        Adjust Stock
                      </button>
                      <button
                        type="button"
                        onClick={() => openProductModal(p)}
                        className="text-zinc-700 font-semibold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteProductAdmin(p.id);
                          await onRefreshStorefront();
                        }}
                        className="text-red-600 hover:text-red-800 inline-flex items-center cursor-pointer"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Categories Tab */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="p-4 bg-white border border-zinc-200 rounded-xl flex justify-between items-center text-sm"
              >
                <div>
                  <p className="font-semibold text-zinc-900">
                    {c.name} · {c.nameBn}
                  </p>
                  <p className="text-xs text-zinc-500 font-mono">/{c.slug}</p>
                </div>
                <span className="text-xs font-medium text-emerald-800">
                  {c.active ? 'Active' : 'Hidden'}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const slug = cSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
              await saveCategoryAdmin({
                id: slug,
                slug,
                name: cName,
                nameBn: cNameBn || cName,
                description: 'Marketplace category',
                iconName: 'Package',
                sortOrder: categories.length + 1,
                active: true,
              });
              setCName('');
              setCNameBn('');
              setCSlug('');
              await onRefreshStorefront();
            }}
            className="lg:col-span-5 p-6 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-zinc-900">Create Category</h3>
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Category Name (English)"
              className="w-full h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={cNameBn}
              onChange={(e) => setCNameBn(e.target.value)}
              placeholder="Category Name (Bangla)"
              className="w-full h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
            />
            <input
              type="text"
              required
              value={cSlug}
              onChange={(e) => setCSlug(e.target.value)}
              placeholder="slug-name (e.g. sports-gear)"
              className="w-full h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm font-mono"
            />
            <button
              type="submit"
              className="w-full h-10 bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Save Category
            </button>
          </form>
        </div>
      )}

      {/* Orders & Returns Tab */}
      {tab === 'orders' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-zinc-900">
              All Customer Orders ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="p-6 bg-[#F8F8F6] border border-zinc-200 rounded-xl text-sm text-zinc-600">
                No orders recorded in Firestore yet.
              </p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 bg-white border border-zinc-200 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <p className="font-mono text-sm font-bold text-zinc-900">
                      {ord.orderNumber} · {formatBDT(ord.total)}
                    </p>
                    <p className="text-zinc-700">
                      {ord.customerName} ({ord.customerPhone}) · {ord.upazila}, {ord.district}
                    </p>
                    <p className="text-zinc-500">
                      Payment: {ord.paymentMethod} ({ord.paymentStatus}) · Ref: {ord.transactionRef}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={ord.status}
                      onChange={async (e) => {
                        await updateOrderStatusAdmin({
                          order: ord,
                          status: e.target.value as OrderStatus,
                          paymentStatus: ord.paymentStatus,
                        });
                        await loadBundle();
                      }}
                      className="h-9 px-3 border border-zinc-300 rounded-lg text-xs bg-white font-medium"
                    >
                      {[...ORDER_TIMELINE, 'Cancelled'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <select
                      value={ord.paymentStatus}
                      onChange={async (e) => {
                        await updateOrderStatusAdmin({
                          order: ord,
                          status: ord.status,
                          paymentStatus: e.target.value as PaymentStatus,
                        });
                        await loadBundle();
                      }}
                      className="h-9 px-3 border border-zinc-300 rounded-lg text-xs bg-white font-medium"
                    >
                      {(['Pending', 'Verified', 'Failed', 'Refunded'] as const).map((ps) => (
                        <option key={ps} value={ps}>
                          Payment: {ps}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>

          {returns.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-bold text-zinc-900">
                Return &amp; Refund Queue ({returns.length})
              </h3>
              {returns.map((ret) => (
                <div
                  key={ret.id}
                  className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl flex flex-wrap items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-zinc-900">
                      {ret.orderNumber} · {ret.requestType.toUpperCase()} ({formatBDT(ret.amount)})
                    </p>
                    <p className="text-zinc-700 mt-1">{ret.reason}</p>
                  </div>
                  <select
                    value={ret.status}
                    onChange={async (e) => {
                      await updateReturnAdmin(
                        ret,
                        e.target.value as ReturnRequest['status'],
                        `Processed by admin (${e.target.value})`,
                      );
                      await loadBundle();
                    }}
                    className="h-9 px-3 bg-white border border-zinc-300 rounded-lg font-medium"
                  >
                    {(['Pending', 'Approved', 'Refunded', 'Rejected'] as const).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Coupons & Settings Tab */}
      {tab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveCouponAdmin({
                  code: cpCode,
                  discountType: cpType,
                  discountValue: Number(cpVal),
                  minSpend: Number(cpMin),
                  active: true,
                });
                setCpCode('');
                setNotice('Coupon saved.');
                await loadBundle();
              }}
              className="p-6 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-3"
            >
              <h3 className="font-display text-lg font-bold text-zinc-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-800" />
                Create Coupon Code
              </h3>
              <input
                type="text"
                required
                value={cpCode}
                onChange={(e) => setCpCode(e.target.value.toUpperCase())}
                placeholder="CODE (e.g. EID20)"
                className="w-full h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm font-mono uppercase"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cpType}
                  onChange={(e) => setCpType(e.target.value as 'percent' | 'fixed')}
                  className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed (BDT ৳)</option>
                </select>
                <input
                  type="number"
                  required
                  value={cpVal}
                  onChange={(e) => setCpVal(e.target.value)}
                  placeholder="Value"
                  className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm font-mono"
                />
              </div>
              <input
                type="number"
                required
                value={cpMin}
                onChange={(e) => setCpMin(e.target.value)}
                placeholder="Minimum Spend (BDT)"
                className="w-full h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm font-mono"
              />
              <button
                type="submit"
                className="w-full h-10 bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Save Coupon
              </button>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="p-3.5 bg-white border border-zinc-200 rounded-xl flex justify-between text-xs"
                >
                  <span className="font-mono font-bold text-zinc-900">{c.code}</span>
                  <span className="text-zinc-600">
                    {c.discountType === 'percent' ? `${c.discountValue}%` : formatBDT(c.discountValue)}{' '}
                    off · Min {formatBDT(c.minSpend)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveStoreSettingsAdmin(setForm);
              setNotice('Storefront delivery & banner settings updated.');
              await onRefreshStorefront();
            }}
            className="lg:col-span-7 p-6 bg-white border border-zinc-200 rounded-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-zinc-900">
              Delivery Charges &amp; Storefront Settings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Dhaka Fee (৳)
                </label>
                <input
                  type="number"
                  value={setForm.dhakaDeliveryFee}
                  onChange={(e) =>
                    setSetForm({ ...setForm, dhakaDeliveryFee: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Outside Dhaka Fee (৳)
                </label>
                <input
                  type="number"
                  value={setForm.outsideDhakaDeliveryFee}
                  onChange={(e) =>
                    setSetForm({ ...setForm, outsideDhakaDeliveryFee: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Free Delivery Threshold (৳)
                </label>
                <input
                  type="number"
                  value={setForm.freeDeliveryThreshold}
                  onChange={(e) =>
                    setSetForm({ ...setForm, freeDeliveryThreshold: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Announcement Banner (English)
              </label>
              <input
                type="text"
                value={setForm.announcementEn}
                onChange={(e) => setSetForm({ ...setForm, announcementEn: e.target.value })}
                className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Announcement Banner (Bangla)
              </label>
              <input
                type="text"
                value={setForm.announcementBn}
                onChange={(e) => setSetForm({ ...setForm, announcementBn: e.target.value })}
                className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-zinc-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Save Store Settings
            </button>
          </form>
        </div>
      )}

      {/* Customers Tab */}
      {tab === 'customers' && (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Registered Customers ({customers.length})
          </h2>
          <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Language</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {customers.map((c) => (
                  <tr key={c.uid}>
                    <td className="px-4 py-3 font-medium text-zinc-900">{c.name}</td>
                    <td className="px-4 py-3 text-zinc-600">{c.email}</td>
                    <td className="px-4 py-3 font-mono text-zinc-600">{c.phone || '—'}</td>
                    <td className="px-4 py-3 uppercase">{c.language}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleSaveProduct}
            className="max-w-lg w-full bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-display text-lg font-bold text-zinc-900">
              {editingProd ? 'Edit Product' : 'Add Marketplace Product'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Product Name (EN)"
                className="sm:col-span-2 h-10 px-3 border border-zinc-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={pNameBn}
                onChange={(e) => setPNameBn(e.target.value)}
                placeholder="Product Name (BN)"
                className="sm:col-span-2 h-10 px-3 border border-zinc-300 rounded-lg text-sm"
              />
              <input
                type="text"
                required
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                placeholder="SKU"
                className="h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
              />
              <input
                type="text"
                required
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
                placeholder="Brand"
                className="h-10 px-3 border border-zinc-300 rounded-lg text-sm"
              />
              <select
                value={pCat}
                onChange={(e) => setPCat(e.target.value)}
                className="h-10 px-3 border border-zinc-300 rounded-lg text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
                placeholder="Stock Qty"
                className="h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
              />
              <input
                type="number"
                required
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                placeholder="Sale Price (৳)"
                className="h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
              />
              <input
                type="number"
                required
                value={pRegPrice}
                onChange={(e) => setPRegPrice(e.target.value)}
                placeholder="Regular Price (৳)"
                className="h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
              />
              <textarea
                rows={3}
                required
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Product description..."
                className="sm:col-span-2 p-3 border border-zinc-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pFeatured}
                  onChange={(e) => setPFeatured(e.target.checked)}
                />
                <span>Featured</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pFlash}
                  onChange={(e) => setPFlash(e.target.checked)}
                />
                <span>Flash Deal</span>
              </label>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="flex-1 h-10 border border-zinc-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-10 bg-emerald-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {stockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleAdjustStock}
            className="max-w-sm w-full bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-zinc-900">
              Adjust Stock: {stockTarget.sku}
            </h3>
            <input
              type="number"
              required
              min={0}
              value={stockNextVal}
              onChange={(e) => setStockNextVal(e.target.value)}
              className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
            />
            <input
              type="text"
              required
              value={stockReason}
              onChange={(e) => setStockReason(e.target.value)}
              placeholder="Adjustment reason"
              className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="flex-1 h-10 border border-zinc-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-10 bg-emerald-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Update &amp; Log
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
