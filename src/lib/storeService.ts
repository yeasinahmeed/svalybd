import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from './firebase.ts';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
} from '../data/catalog.ts';
import { normalizeBdPhone } from '../data/bangladesh.ts';
import type {
  Address,
  Category,
  Coupon,
  InventoryLog,
  Language,
  Order,
  OrderItemSummary,
  OrderStatus,
  OrderTrackingSummary,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductReview,
  ReturnRequest,
  StoreSettings,
  UserNotification,
  UserProfile,
} from '../types/ecommerce.ts';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'item';
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(
  user: User,
  preferredLang: Language = 'en',
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      name: (user.displayName || user.email?.split('@')[0] || 'SVALY Shopper').slice(0, 120),
      email: (user.email || '').slice(0, 180),
      phone: '',
      language: preferredLang,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { name: string; phone: string; language: Language },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanPhone = updates.phone.trim() ? normalizeBdPhone(updates.phone.trim()) : '';
    await updateDoc(doc(db, 'users', uid), {
      name: updates.name.trim().slice(0, 120),
      phone: cleanPhone,
      language: updates.language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchStorefrontData(): Promise<{
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  isSeeded: boolean;
}> {
  try {
    const [catSnap, prodSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(40))),
      getDocs(query(collection(db, 'products'), limit(100))),
      getDoc(doc(db, 'settings', 'store')),
    ]);

    const categories = catSnap.empty
      ? DEFAULT_CATEGORIES
      : catSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category);

    const products = prodSnap.empty
      ? DEFAULT_PRODUCTS
      : prodSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Product);

    const settings = settingsSnap.exists()
      ? (settingsSnap.data() as StoreSettings)
      : DEFAULT_SETTINGS;

    return {
      categories,
      products,
      settings,
      isSeeded: !prodSnap.empty && !catSnap.empty,
    };
  } catch (error) {
    console.warn('Using bundled catalog fallback due to fetch error:', error);
    return {
      categories: DEFAULT_CATEGORIES,
      products: DEFAULT_PRODUCTS,
      settings: DEFAULT_SETTINGS,
      isSeeded: false,
    };
  }
}

export async function seedCatalogToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of DEFAULT_CATEGORIES) {
    const ref = doc(db, 'categories', cat.id);
    batch.set(ref, {
      slug: cat.slug,
      name: cat.name,
      nameBn: cat.nameBn,
      description: cat.description,
      iconName: cat.iconName,
      sortOrder: cat.sortOrder,
      active: cat.active,
      updatedAt: serverTimestamp(),
    });
  }

  for (const prod of DEFAULT_PRODUCTS) {
    const ref = doc(db, 'products', prod.id);
    batch.set(ref, {
      sku: prod.sku,
      name: prod.name,
      nameBn: prod.nameBn,
      brand: prod.brand,
      category: prod.category,
      subcategory: prod.subcategory,
      price: prod.price,
      regularPrice: prod.regularPrice,
      stock: prod.stock,
      rating: prod.rating,
      reviewCount: prod.reviewCount,
      isFeatured: prod.isFeatured,
      isFlashDeal: prod.isFlashDeal,
      colors: prod.colors,
      sizes: prod.sizes,
      description: prod.description,
      descriptionBn: prod.descriptionBn,
      imageUrl: prod.imageUrl,
      illustrationKey: prod.illustrationKey,
      deliveryDays: prod.deliveryDays,
      active: prod.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const coupon of DEFAULT_COUPONS) {
    const ref = doc(db, 'coupons', coupon.code);
    batch.set(ref, {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minSpend: coupon.minSpend,
      active: coupon.active,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'settings', 'store'), {
    ...DEFAULT_SETTINGS,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products/seed');
  }
}

export async function validateCoupon(codeRaw: string): Promise<Coupon | null> {
  const code = codeRaw.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,30}$/.test(code)) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (snap.exists()) {
      const data = snap.data() as Coupon;
      return data.active ? { ...data, id: snap.id } : null;
    }
  } catch {
    // Fallback to default coupons if not signed in or rules restrict before login
  }
  const fallback = DEFAULT_COUPONS.find((c) => c.code === code && c.active);
  return fallback || null;
}

export async function fetchUserDashboardData(uid: string): Promise<{
  addresses: Address[];
  wishlistIds: string[];
  orders: Order[];
  notifications: UserNotification[];
  returns: ReturnRequest[];
}> {
  try {
    const [addrSnap, wishSnap, ordSnap, notifSnap, retSnap] = await Promise.all([
      getDocs(query(collection(db, `users/${uid}/addresses`), limit(20))),
      getDocs(query(collection(db, `users/${uid}/wishlist`), limit(60))),
      getDocs(query(collection(db, 'orders'), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, `users/${uid}/notifications`), limit(30))),
      getDocs(query(collection(db, 'returns'), where('userId', '==', uid), limit(30))),
    ]);

    const addresses = addrSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Address);
    const wishlistIds = wishSnap.docs.map((d) => d.id);
    const orders = ordSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Order)
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number })?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number })?.seconds ?? 0;
        return tb - ta;
      });
    const notifications = notifSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as UserNotification)
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number })?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number })?.seconds ?? 0;
        return tb - ta;
      });
    const returns = retSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as ReturnRequest);

    return { addresses, wishlistIds, orders, notifications, returns };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function toggleWishlistProduct(
  uid: string,
  productId: string,
  currentlySaved: boolean,
): Promise<boolean> {
  const path = `users/${uid}/wishlist/${productId}`;
  try {
    const ref = doc(db, 'users', uid, 'wishlist', productId);
    if (currentlySaved) {
      await deleteDoc(ref);
      return false;
    } else {
      await setDoc(ref, {
        productId,
        userId: uid,
        createdAt: serverTimestamp(),
      });
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAddress(
  uid: string,
  address: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<void> {
  const id = existingId || `addr-${Date.now()}`;
  const path = `users/${uid}/addresses/${id}`;
  try {
    const ref = doc(db, 'users', uid, 'addresses', id);
    if (existingId) {
      await updateDoc(ref, {
        label: address.label.trim().slice(0, 40),
        recipientName: address.recipientName.trim().slice(0, 120),
        phone: normalizeBdPhone(address.phone),
        district: address.district,
        upazila: address.upazila,
        streetAddress: address.streetAddress.trim().slice(0, 300),
        isDefault: address.isDefault,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        label: address.label.trim().slice(0, 40),
        recipientName: address.recipientName.trim().slice(0, 120),
        phone: normalizeBdPhone(address.phone),
        district: address.district,
        upazila: address.upazila,
        streetAddress: address.streetAddress.trim().slice(0, 300),
        isDefault: address.isDefault,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function markNotificationRead(uid: string, notifId: string): Promise<void> {
  const path = `users/${uid}/notifications/${notifId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notifId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function placeOrder(params: {
  user: User;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  district: string;
  upazila: string;
  streetAddress: string;
  deliveryInstructions: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionRef: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  couponCode: string;
  items: OrderItemSummary[];
}): Promise<Order> {
  const cleanPhone = normalizeBdPhone(params.customerPhone);
  const randCode = Math.floor(10000 + Math.random() * 89999);
  const orderNumber = `SVALY-${randCode}`;
  const orderId = `ord-${Date.now()}-${randCode}`;

  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', orderId);
  const trackingRef = doc(db, 'orderTracking', orderNumber);
  const notifId = `notif-${Date.now()}`;
  const notifRef = doc(db, 'users', params.user.uid, 'notifications', notifId);

  const orderPayload = {
    orderNumber,
    userId: params.user.uid,
    customerName: params.customerName.trim().slice(0, 120),
    customerEmail: params.customerEmail.trim().slice(0, 180),
    customerPhone: cleanPhone,
    district: params.district,
    upazila: params.upazila,
    streetAddress: params.streetAddress.trim().slice(0, 300),
    deliveryInstructions: params.deliveryInstructions.trim().slice(0, 300),
    paymentMethod: params.paymentMethod,
    paymentStatus: params.paymentMethod === 'COD' ? 'Pending' : params.paymentStatus,
    transactionRef: params.transactionRef.trim().slice(0, 80),
    status: 'Order Placed' as OrderStatus,
    subtotal: Math.round(params.subtotal),
    discount: Math.round(params.discount),
    deliveryCharge: Math.round(params.deliveryCharge),
    total: Math.round(params.total),
    couponCode: params.couponCode.trim().toUpperCase().slice(0, 40),
    cancelReason: '',
    items: params.items.slice(0, 30),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const totalQty = params.items.reduce((acc, item) => acc + item.qty, 0);
  const estDelivery =
    params.district === 'Dhaka' ? '1–2 Business Days (Dhaka Hub)' : '2–4 Business Days (Nationwide)';

  batch.set(orderRef, orderPayload);
  batch.set(trackingRef, {
    orderNumber,
    userId: params.user.uid,
    phoneLast4: cleanPhone.slice(-4),
    district: params.district,
    status: 'Order Placed',
    paymentMethod: params.paymentMethod,
    itemCount: totalQty,
    total: Math.round(params.total),
    estimatedDelivery: estDelivery,
    updatedAt: serverTimestamp(),
  });
  batch.set(notifRef, {
    userId: params.user.uid,
    title: `Order ${orderNumber} Placed`,
    message: `Your order of ৳${Math.round(params.total).toLocaleString('en-IN')} via ${params.paymentMethod} is received and awaiting confirmation.`,
    orderNumber,
    read: false,
    createdAt: serverTimestamp(),
  });

  // Decrement stock on Firestore product docs if they exist
  for (const item of params.items) {
    const prodSnap = await getDoc(doc(db, 'products', item.productId));
    if (prodSnap.exists()) {
      const currentStock = Number(prodSnap.data().stock ?? 0);
      if (currentStock > 0) {
        const nextStock = Math.max(0, currentStock - item.qty);
        if (nextStock < currentStock) {
          batch.update(doc(db, 'products', item.productId), {
            stock: nextStock,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }

  try {
    await batch.commit();
    return { id: orderId, ...orderPayload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function cancelOrderByCustomer(
  order: Order,
  cancelReason: string,
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: 'Cancelled',
      cancelReason: cancelReason.trim().slice(0, 200) || 'Cancelled by customer',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTracking', order.orderNumber), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupOrderTracking(
  orderNumberRaw: string,
  phoneLast4: string,
): Promise<OrderTrackingSummary | null> {
  const cleanCode = orderNumberRaw.trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,40}$/.test(cleanCode)) return null;
  const path = `orderTracking/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', cleanCode));
    if (!snap.exists()) return null;
    const data = snap.data() as OrderTrackingSummary;
    if (phoneLast4.trim() && data.phoneLast4 !== phoneLast4.trim()) {
      return null;
    }
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitReturnRequest(params: {
  order: Order;
  userId: string;
  requestType: 'return' | 'refund';
  reason: string;
}): Promise<void> {
  const retId = `ret-${Date.now()}`;
  const path = `returns/${retId}`;
  try {
    await setDoc(doc(db, 'returns', retId), {
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      userId: params.userId,
      requestType: params.requestType,
      reason: params.reason.trim().slice(0, 500),
      amount: params.order.total,
      status: 'Pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('productId', '==', productId), limit(40)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ProductReview);
  } catch {
    return [];
  }
}

export async function submitProductReview(params: {
  productId: string;
  user: User;
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = `rev-${Date.now()}-${params.user.uid.slice(0, 6)}`;
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      productId: params.productId,
      userId: params.user.uid,
      authorName: (params.user.displayName || 'SVALY Customer').slice(0, 80),
      rating: Math.min(5, Math.max(1, Math.round(params.rating))),
      comment: params.comment.trim().slice(0, 1000),
      verifiedPurchase: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function subscribeToNewsletter(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 180);
  const subId = `sub-${sanitizeId(cleanEmail)}`;
  const path = `subscribers/${subId}`;
  try {
    await setDoc(doc(db, 'subscribers', subId), {
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin Operations ---

export async function fetchAdminDashboardBundle(): Promise<{
  orders: Order[];
  customers: UserProfile[];
  coupons: Coupon[];
  returns: ReturnRequest[];
  inventoryLogs: InventoryLog[];
  subscriberCount: number;
}> {
  try {
    const [ordSnap, custSnap, coupSnap, retSnap, logSnap, subSnap] = await Promise.all([
      getDocs(query(collection(db, 'orders'), limit(100))),
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'coupons'), limit(50))),
      getDocs(query(collection(db, 'returns'), limit(50))),
      getDocs(query(collection(db, 'inventoryLogs'), limit(50))),
      getDocs(query(collection(db, 'subscribers'), limit(100))),
    ]);

    return {
      orders: ordSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Order)
        .sort((a, b) => {
          const ta = (a.createdAt as { seconds?: number })?.seconds ?? 0;
          const tb = (b.createdAt as { seconds?: number })?.seconds ?? 0;
          return tb - ta;
        }),
      customers: custSnap.docs.map((d) => d.data() as UserProfile),
      coupons: coupSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Coupon),
      returns: retSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as ReturnRequest),
      inventoryLogs: logSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as InventoryLog),
      subscriberCount: subSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin/bundle');
  }
}

export async function saveProductAdmin(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = sanitizeId(product.id || `prod-${Date.now()}`);
  const path = `products/${id}`;
  try {
    const ref = doc(db, 'products', id);
    const payload = {
      sku: product.sku.trim().slice(0, 40),
      name: product.name.trim().slice(0, 160),
      nameBn: (product.nameBn || product.name).trim().slice(0, 200),
      brand: product.brand.trim().slice(0, 80),
      category: product.category,
      subcategory: (product.subcategory || 'General').slice(0, 80),
      price: Number(product.price),
      regularPrice: Math.max(Number(product.price), Number(product.regularPrice)),
      stock: Math.max(0, Math.round(Number(product.stock))),
      rating: Number(product.rating || 4.8),
      reviewCount: Math.max(0, Math.round(Number(product.reviewCount || 0))),
      isFeatured: Boolean(product.isFeatured),
      isFlashDeal: Boolean(product.isFlashDeal),
      colors: product.colors.slice(0, 10),
      sizes: product.sizes.slice(0, 10),
      description: product.description.trim().slice(0, 2000),
      descriptionBn: (product.descriptionBn || product.description).trim().slice(0, 2400),
      imageUrl: product.imageUrl.trim().slice(0, 400),
      illustrationKey: product.illustrationKey || 'headphones',
      deliveryDays: product.deliveryDays || '1–3 Days Nationwide',
      active: product.active,
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adjustInventoryAdmin(params: {
  product: Product;
  newStock: number;
  reason: string;
  actorUid: string;
}): Promise<void> {
  const cleanStock = Math.max(0, Math.round(params.newStock));
  const delta = cleanStock - params.product.stock;
  const logId = `inv-${Date.now()}`;
  const batch = writeBatch(db);
  batch.update(doc(db, 'products', params.product.id), {
    stock: cleanStock,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'inventoryLogs', logId), {
    productId: params.product.id,
    sku: params.product.sku,
    delta,
    reason: params.reason.trim().slice(0, 200) || 'Manual stock adjustment',
    actorUid: params.actorUid,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${params.product.id}`);
  }
}

export async function updateOrderStatusAdmin(params: {
  order: Order;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
}): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', params.order.id), {
    status: params.status,
    paymentStatus: params.paymentStatus,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'orderTracking', params.order.orderNumber), {
    status: params.status,
    updatedAt: serverTimestamp(),
  });
  const notifId = `notif-${Date.now()}`;
  batch.set(doc(db, 'users', params.order.userId, 'notifications', notifId), {
    userId: params.order.userId,
    title: `Order ${params.order.orderNumber}: ${params.status}`,
    message: `Your order status is now "${params.status}" (${params.order.paymentMethod} · ${params.paymentStatus}).`,
    orderNumber: params.order.orderNumber,
    read: false,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${params.order.id}`);
  }
}

export async function saveCouponAdmin(coupon: Omit<Coupon, 'id' | 'updatedAt'>): Promise<void> {
  const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);
  const path = `coupons/${code}`;
  try {
    await setDoc(doc(db, 'coupons', code), {
      code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minSpend: Math.max(0, Number(coupon.minSpend)),
      active: coupon.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCategoryAdmin(cat: Omit<Category, 'updatedAt'>): Promise<void> {
  const id = sanitizeId(cat.slug || cat.id);
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      slug: id.toLowerCase(),
      name: cat.name.trim().slice(0, 100),
      nameBn: (cat.nameBn || cat.name).trim().slice(0, 120),
      description: cat.description.trim().slice(0, 300),
      iconName: cat.iconName || 'Package',
      sortOrder: Math.round(Number(cat.sortOrder || 1)),
      active: cat.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateReturnAdmin(
  ret: ReturnRequest,
  status: ReturnRequest['status'],
  adminNote: string,
): Promise<void> {
  const path = `returns/${ret.id}`;
  try {
    await updateDoc(doc(db, 'returns', ret.id), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveStoreSettingsAdmin(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      announcementEn: settings.announcementEn.trim().slice(0, 200),
      announcementBn: settings.announcementBn.trim().slice(0, 240),
      dhakaDeliveryFee: Math.max(0, Number(settings.dhakaDeliveryFee)),
      outsideDhakaDeliveryFee: Math.max(0, Number(settings.outsideDhakaDeliveryFee)),
      freeDeliveryThreshold: Math.max(0, Number(settings.freeDeliveryThreshold)),
      supportPhone: settings.supportPhone.trim().slice(0, 30),
      supportEmail: settings.supportEmail.trim().slice(0, 140),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
