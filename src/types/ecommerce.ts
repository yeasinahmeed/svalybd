export type Language = 'en' | 'bn';

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'bKash' | 'Nagad' | 'SSLCommerz';
export type PaymentStatus = 'Pending' | 'Verified' | 'Failed' | 'Refunded';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  language: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  district: string;
  upazila: string;
  streetAddress: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  description: string;
  iconName: string;
  sortOrder: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  nameBn: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  regularPrice: number;
  stock: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isFlashDeal: boolean;
  colors: string[];
  sizes: string[];
  description: string;
  descriptionBn: string;
  imageUrl: string;
  illustrationKey: string;
  deliveryDays: string;
  active: boolean;
  specs?: Record<string, string>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  nameBn: string;
  brand: string;
  price: number;
  regularPrice: number;
  imageUrl: string;
  illustrationKey: string;
  color: string;
  size: string;
  qty: number;
  maxStock: number;
}

export interface OrderItemSummary {
  productId: string;
  sku: string;
  name: string;
  price: number;
  qty: number;
  color: string;
  size: string;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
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
  status: OrderStatus;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  couponCode: string;
  cancelReason: string;
  items: OrderItemSummary[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTrackingSummary {
  orderNumber: string;
  userId: string;
  phoneLast4: string;
  district: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  itemCount: number;
  total: number;
  estimatedDelivery: string;
  updatedAt?: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt?: unknown;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  requestType: 'return' | 'refund';
  reason: string;
  amount: number;
  status: 'Pending' | 'Approved' | 'Refunded' | 'Rejected';
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minSpend: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  orderNumber: string;
  read: boolean;
  createdAt?: unknown;
}

export interface StoreSettings {
  announcementEn: string;
  announcementBn: string;
  dhakaDeliveryFee: number;
  outsideDhakaDeliveryFee: number;
  freeDeliveryThreshold: number;
  supportPhone: string;
  supportEmail: string;
  updatedAt?: unknown;
}

export interface InventoryLog {
  id: string;
  productId: string;
  sku: string;
  delta: number;
  reason: string;
  actorUid: string;
  createdAt?: unknown;
}

export type AppView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'checkout'
  | 'tracking'
  | 'account'
  | 'admin';
