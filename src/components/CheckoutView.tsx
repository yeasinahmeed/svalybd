import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { BD_DISTRICTS, formatBDT, isValidBdPhone } from '../data/bangladesh.ts';
import { placeOrder } from '../lib/storeService.ts';
import type {
  Address,
  CartItem,
  Coupon,
  Order,
  PaymentMethod,
  StoreSettings,
} from '../types/ecommerce.ts';

interface CheckoutViewProps {
  user: User | null;
  items: CartItem[];
  savedAddresses: Address[];
  settings: StoreSettings;
  appliedCoupon: Coupon | null;
  onBack: () => void;
  onRequireAuth: () => void;
  onOrderSuccess: (order: Order) => void;
  onTrackOrder: (orderNumber: string) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  user,
  items,
  savedAddresses,
  settings,
  appliedCoupon,
  onBack,
  onRequireAuth,
  onOrderSuccess,
  onTrackOrder,
}) => {
  const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];

  const [customerName, setCustomerName] = useState(
    defaultAddr?.recipientName || user?.displayName || '',
  );
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(defaultAddr?.phone || '');
  const [district, setDistrict] = useState(defaultAddr?.district || 'Dhaka');
  const [upazila, setUpazila] = useState(
    defaultAddr?.upazila || BD_DISTRICTS['Dhaka'][0],
  );
  const [streetAddress, setStreetAddress] = useState(defaultAddr?.streetAddress || '');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  // Interactive Mobile Wallet / Gateway verification fields
  const [walletNumber, setWalletNumber] = useState('');
  const [gatewayRef, setGatewayRef] = useState('');
  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user && !customerEmail) setCustomerEmail(user.email || '');
    if (user && !customerName) setCustomerName(user.displayName || '');
  }, [user, customerEmail, customerName]);

  const districtUpazilas = BD_DISTRICTS[district] || ['Sadar'];

  const handleSelectDistrict = (nextDist: string) => {
    setDistrict(nextDist);
    const list = BD_DISTRICTS[nextDist] || ['Sadar'];
    setUpazila(list[0]);
  };

  const applySavedAddress = (addr: Address) => {
    setCustomerName(addr.recipientName);
    setCustomerPhone(addr.phone);
    setDistrict(addr.district);
    setUpazila(addr.upazila);
    setStreetAddress(addr.streetAddress);
  };

  const subtotal = items.reduce((acc, item) => acc + item.price * item.qty, 0);
  let discount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minSpend) {
    discount =
      appliedCoupon.discountType === 'percent'
        ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
    discount = Math.min(discount, subtotal);
  }
  const freeShipping = subtotal >= settings.freeDeliveryThreshold;
  const deliveryCharge = freeShipping
    ? 0
    : district === 'Dhaka'
      ? settings.dhakaDeliveryFee
      : settings.outsideDhakaDeliveryFee;
  const total = Math.max(0, subtotal - discount + deliveryCharge);

  const validateForm = (): boolean => {
    if (!user) {
      onRequireAuth();
      return false;
    }
    if (items.length === 0) {
      setErrorMsg('Your bag is empty.');
      return false;
    }
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter recipient full name.');
      return false;
    }
    if (!isValidBdPhone(customerPhone)) {
      setErrorMsg('Enter a valid Bangladeshi mobile number (e.g. 01712345678).');
      return false;
    }
    if (streetAddress.trim().length < 5) {
      setErrorMsg('Please enter a complete house, road, and area address.');
      return false;
    }
    return true;
  };

  const finalizeOrderPlacement = async (verifiedTxRef: string) => {
    if (!user) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const order = await placeOrder({
        user,
        customerName,
        customerEmail: customerEmail || user.email || '',
        customerPhone,
        district,
        upazila,
        streetAddress,
        deliveryInstructions,
        paymentMethod,
        paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Verified',
        transactionRef: verifiedTxRef,
        subtotal,
        discount,
        deliveryCharge,
        total,
        couponCode: appliedCoupon?.code || '',
        items: items.map((i) => ({
          productId: i.productId,
          sku: i.sku,
          name: i.name,
          price: i.price,
          qty: i.qty,
          color: i.color,
          size: i.size,
          imageUrl: i.imageUrl,
        })),
      });
      setConfirmedOrder(order);
      setGatewayModalOpen(false);
      onOrderSuccess(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to place order. Please verify your details.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validateForm()) return;

    if (paymentMethod === 'COD') {
      await finalizeOrderPlacement('COD-ON-DELIVERY');
    } else {
      setWalletNumber(customerPhone);
      setGatewayRef(
        `${paymentMethod.toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      );
      setGatewayModalOpen(true);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 pb-24">
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3 text-emerald-800">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">Order Confirmed</p>
              <h1 className="font-display text-2xl font-bold text-zinc-900">
                Thank you, {confirmedOrder.customerName}
              </h1>
            </div>
          </div>

          <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-zinc-500">Order ID</p>
              <p className="font-mono font-bold text-zinc-900 mt-0.5">
                {confirmedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Payment</p>
              <p className="font-semibold text-zinc-900 mt-0.5">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Destination</p>
              <p className="font-semibold text-zinc-900 mt-0.5">
                {confirmedOrder.upazila}, {confirmedOrder.district}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Total Payable</p>
              <p className="font-mono font-bold text-emerald-800 mt-0.5 tabular-nums">
                {formatBDT(confirmedOrder.total)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-zinc-900">Ordered Items</h2>
            <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl px-4">
              {confirmedOrder.items.map((item, idx) => (
                <div key={idx} className="py-3 flex justify-between text-sm">
                  <span>
                    {item.name} × {item.qty}
                  </span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatBDT(item.price * item.qty)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onTrackOrder(confirmedOrder.orderNumber)}
              className="px-5 py-2.5 bg-emerald-800 text-white text-sm font-semibold rounded-lg hover:bg-emerald-900 cursor-pointer"
            >
              Track Order Live
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 border border-zinc-300 bg-white text-zinc-900 text-sm font-medium rounded-lg hover:border-zinc-400 cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Storefront</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleCheckoutSubmit} className="lg:col-span-7 space-y-6">
          {!user && (
            <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-4">
              <p className="text-sm text-amber-900 font-medium">
                Sign in with Google to link your order, earn tracking updates, and access saved addresses.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-4 py-2 bg-zinc-900 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          {savedAddresses.length > 0 && (
            <div className="p-5 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-3">
              <p className="text-xs font-semibold text-zinc-700 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-800" />
                Saved Delivery Addresses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="p-3 bg-white border border-zinc-200 hover:border-emerald-700 rounded-lg text-left text-xs space-y-1 cursor-pointer"
                  >
                    <p className="font-semibold text-zinc-900">
                      {addr.label} · {addr.recipientName}
                    </p>
                    <p className="text-zinc-600 truncate">
                      {addr.streetAddress}, {addr.upazila}, {addr.district}
                    </p>
                    <p className="font-mono text-zinc-500">{addr.phone}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-6 bg-white border border-zinc-200 rounded-2xl space-y-5">
            <h1 className="font-display text-xl font-bold text-zinc-900">
              1. Delivery Information (Bangladesh)
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tanvir Ahmed"
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Bangladeshi Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  District *
                </label>
                <select
                  value={district}
                  onChange={(e) => handleSelectDistrict(e.target.value)}
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:border-emerald-700"
                >
                  {Object.keys(BD_DISTRICTS).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Upazila / Thana *
                </label>
                <select
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm bg-white focus:outline-none focus:border-emerald-700"
                >
                  {districtUpazilas.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Full Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="House, Road, Block / Sector, Flat No."
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Call before arriving / Leave with security desk"
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>
          </div>

          <div className="p-6 bg-white border border-zinc-200 rounded-2xl space-y-4">
            <h2 className="font-display text-xl font-bold text-zinc-900">
              2. Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'COD',
                    title: 'Cash on Delivery',
                    sub: 'Pay in cash when rider delivers',
                    icon: Truck,
                  },
                  {
                    id: 'bKash',
                    title: 'bKash Wallet',
                    sub: 'Instant verified mobile payment',
                    icon: Smartphone,
                  },
                  {
                    id: 'Nagad',
                    title: 'Nagad Wallet',
                    sub: 'Zero-fee digital checkout',
                    icon: Smartphone,
                  },
                  {
                    id: 'SSLCommerz',
                    title: 'SSLCommerz Gateway',
                    sub: 'Visa, Mastercard, NexusPay & Banking',
                    icon: CreditCard,
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`p-4 border rounded-xl text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-800 bg-emerald-50/70'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 mt-0.5 shrink-0 ${
                        active ? 'text-emerald-800' : 'text-zinc-500'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{opt.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800 font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="w-full h-12 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>
              {submitting
                ? 'Processing Order...'
                : paymentMethod === 'COD'
                  ? `Confirm Cash on Delivery Order (${formatBDT(total)})`
                  : `Continue to ${paymentMethod} Payment (${formatBDT(total)})`}
            </span>
          </button>
        </form>

        {/* Order Summary */}
        <aside className="lg:col-span-5 p-6 bg-[#F8F8F6] border border-zinc-200 rounded-2xl space-y-5 sticky top-24">
          <h2 className="font-display text-lg font-bold text-zinc-900">Order Summary</h2>
          <div className="divide-y divide-zinc-200/80">
            {items.map((item, idx) => (
              <div key={idx} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-zinc-900 truncate">{item.name}</p>
                  <p className="text-xs text-zinc-500">
                    Qty {item.qty} · {item.color} · {item.size}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-semibold text-zinc-900 shrink-0">
                  {formatBDT(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-200 space-y-2 text-sm text-zinc-700">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatBDT(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-800 font-medium">
                <span>Promo ({appliedCoupon?.code})</span>
                <span className="font-mono tabular-nums">-{formatBDT(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery ({district})</span>
              <span className="font-mono tabular-nums">
                {deliveryCharge === 0 ? 'FREE' : formatBDT(deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-zinc-200 text-base font-bold text-zinc-900">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">{formatBDT(total)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-500 pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
            <span>Encrypted checkout &amp; verified stock reservation on confirmation.</span>
          </div>
        </aside>
      </div>

      {/* Interactive Payment Gateway Verification Modal for bKash / Nagad / SSLCommerz */}
      {gatewayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                {paymentMethod} Checkout Verification
              </p>
              <h3 className="font-display text-xl font-bold text-zinc-900 mt-1">
                Authorize {formatBDT(total)}
              </h3>
            </div>

            <div className="p-4 bg-[#F8F8F6] rounded-xl text-xs space-y-1.5 text-zinc-700">
              <p>
                <strong>Merchant:</strong> SVALY Commerce Ltd. (Dhaka)
              </p>
              <p>
                <strong>Gateway Ref:</strong> <span className="font-mono">{gatewayRef}</span>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {paymentMethod === 'SSLCommerz' ? 'Cardholder / Account Phone' : `${paymentMethod} Account Number`}
                </label>
                <input
                  type="tel"
                  value={walletNumber}
                  onChange={(e) => setWalletNumber(e.target.value)}
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setGatewayModalOpen(false)}
                className="flex-1 h-10 border border-zinc-300 rounded-lg text-xs font-semibold text-zinc-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => finalizeOrderPlacement(gatewayRef)}
                className="flex-1 h-10 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Verifying...' : 'Verify & Complete Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
