import React, { useState } from 'react';
import {
  Bell,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ProductVisual } from './ProductVisual.tsx';
import { BD_DISTRICTS, formatBDT, isValidBdPhone } from '../data/bangladesh.ts';
import {
  cancelOrderByCustomer,
  deleteAddress,
  markNotificationRead,
  saveAddress,
  submitReturnRequest,
  updateUserProfile,
} from '../lib/storeService.ts';
import type {
  Address,
  Language,
  Order,
  Product,
  ReturnRequest,
  UserNotification,
  UserProfile,
} from '../types/ecommerce.ts';

interface AccountViewProps {
  user: User | null;
  profile: UserProfile | null;
  addresses: Address[];
  orders: Order[];
  wishlistIds: string[];
  products: Product[];
  notifications: UserNotification[];
  returns: ReturnRequest[];
  language: Language;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefreshData: () => Promise<void>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onTrackOrder: (orderNumber: string) => void;
}

type AccountTab = 'orders' | 'profile' | 'addresses' | 'wishlist' | 'returns' | 'notifications';

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  profile,
  addresses,
  orders,
  wishlistIds,
  products,
  notifications,
  returns,
  language,
  onSignIn,
  onSignOut,
  onRefreshData,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onTrackOrder,
}) => {
  const [tab, setTab] = useState<AccountTab>('orders');

  // Profile + Phone OTP verification
  const [nameInput, setNameInput] = useState(profile?.name || user?.displayName || '');
  const [phoneInput, setPhoneInput] = useState(profile?.phone || '');
  const [langInput, setLangInput] = useState<Language>(profile?.language || language);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(Boolean(profile?.phone));
  const [profileStatus, setProfileStatus] = useState('');

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState(user?.displayName || '');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('Dhaka');
  const [addrUpazila, setAddrUpazila] = useState(BD_DISTRICTS['Dhaka'][0]);
  const [addrStreet, setAddrStreet] = useState('');
  const [addrMsg, setAddrMsg] = useState('');

  // Return modal
  const [returnTarget, setReturnTarget] = useState<Order | null>(null);
  const [returnType, setReturnType] = useState<'return' | 'refund'>('return');
  const [returnReason, setReturnReason] = useState('');

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16 pb-24">
        <div className="p-8 bg-white border border-zinc-200 rounded-2xl text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
            <UserIcon className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-zinc-900">
              Sign in to your SVALY Account
            </h1>
            <p className="text-sm text-zinc-600">
              Manage orders, save Bangladesh delivery addresses, verify your phone, and track
              shipments across all 64 districts.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="w-full h-11 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const handleSendOtp = () => {
    if (!isValidBdPhone(phoneInput)) {
      setProfileStatus('Enter a valid Bangladeshi phone number (01XXXXXXXXX).');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 899999));
    setGeneratedOtp(code);
    setOtpSent(true);
    setProfileStatus(`Verification OTP sent (Preview verification code: ${code}).`);
  };

  const handleVerifyOtp = () => {
    if (otpCode.trim() === generatedOtp && generatedOtp !== '') {
      setPhoneVerified(true);
      setOtpSent(false);
      setProfileStatus('Mobile number verified. Click Save Profile to store it.');
    } else {
      setProfileStatus('Invalid OTP code. Please check and retry.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneInput.trim() && !isValidBdPhone(phoneInput)) {
      setProfileStatus('Invalid Bangladeshi phone format.');
      return;
    }
    await updateUserProfile(user.uid, {
      name: nameInput || user.displayName || 'Customer',
      phone: phoneInput,
      language: langInput,
    });
    setProfileStatus('Profile saved.');
    await onRefreshData();
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidBdPhone(addrPhone)) {
      setAddrMsg('Valid BD phone (01XXXXXXXXX) required.');
      return;
    }
    await saveAddress(user.uid, {
      label: addrLabel,
      recipientName: addrRecipient,
      phone: addrPhone,
      district: addrDistrict,
      upazila: addrUpazila,
      streetAddress: addrStreet,
      isDefault: addresses.length === 0,
    });
    setAddrStreet('');
    setAddrMsg('Address saved.');
    await onRefreshData();
  };

  const handleCancelOrder = async (order: Order) => {
    await cancelOrderByCustomer(order, 'Customer requested cancellation before confirmation');
    await onRefreshData();
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget || returnReason.trim().length < 5) return;
    await submitReturnRequest({
      order: returnTarget,
      userId: user.uid,
      requestType: returnType,
      reason: returnReason,
    });
    setReturnTarget(null);
    setReturnReason('');
    setTab('returns');
    await onRefreshData();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900">
            Welcome, {profile?.name || user.displayName}
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {user.email} {profile?.phone ? `· ${profile.phone}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 border border-zinc-300 rounded-lg text-xs font-semibold text-zinc-700 hover:text-zinc-900 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 space-y-1">
          {(
            [
              { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
              { id: 'profile', label: 'Profile & Phone OTP', icon: ShieldCheck },
              { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
              { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
              { id: 'returns', label: `Returns (${returns.length})`, icon: RotateCcw },
              {
                id: 'notifications',
                label: `Notifications${unreadNotifs ? ` (${unreadNotifs})` : ''}`,
                icon: Bell,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-800 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9">
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-zinc-900">Order History</h2>
              {orders.length === 0 ? (
                <p className="p-8 bg-[#F8F8F6] border border-zinc-200 rounded-xl text-sm text-zinc-600">
                  You have not placed any orders yet.
                </p>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-5 bg-white border border-zinc-200 rounded-xl space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100">
                      <div>
                        <p className="font-mono text-sm font-bold text-zinc-900">
                          {ord.orderNumber}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {ord.upazila}, {ord.district} · {ord.paymentMethod} ({ord.paymentStatus})
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-emerald-800">
                          {ord.status}
                        </span>
                        <p className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
                          {formatBDT(ord.total)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-zinc-700">
                      {ord.items.map((i, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {i.name} × {i.qty}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatBDT(i.price * i.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onTrackOrder(ord.orderNumber)}
                        className="px-3.5 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg cursor-pointer"
                      >
                        Track Status
                      </button>
                      {ord.status === 'Order Placed' && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(ord)}
                          className="px-3.5 py-1.5 border border-red-300 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                      {ord.status === 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => setReturnTarget(ord)}
                          className="px-3.5 py-1.5 border border-zinc-300 text-zinc-800 text-xs font-medium rounded-lg hover:bg-zinc-50 cursor-pointer"
                        >
                          Request Return / Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="p-6 bg-white border border-zinc-200 rounded-xl space-y-5 max-w-xl"
            >
              <h2 className="font-display text-xl font-bold text-zinc-900">
                Profile &amp; Phone Verification
              </h2>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Bangladeshi Mobile Number {phoneVerified && '(Verified)'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => {
                      setPhoneInput(e.target.value);
                      setPhoneVerified(false);
                    }}
                    placeholder="017XXXXXXXX"
                    className="flex-1 h-10 px-3 border border-zinc-300 rounded-lg text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="px-4 h-10 bg-zinc-900 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Send OTP
                  </button>
                </div>
              </div>

              {otpSent && (
                <div className="p-4 bg-[#F8F8F6] border border-zinc-200 rounded-lg flex gap-2">
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="flex-1 h-9 px-3 bg-white border border-zinc-300 rounded-lg text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="px-4 h-9 bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Verify OTP
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Preferred Language
                </label>
                <select
                  value={langInput}
                  onChange={(e) => setLangInput(e.target.value as Language)}
                  className="h-10 px-3 border border-zinc-300 rounded-lg text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা (Bangla)</option>
                </select>
              </div>

              {profileStatus && (
                <p className="text-xs font-medium text-emerald-800">{profileStatus}</p>
              )}

              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Save Profile
              </button>
            </form>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <h2 className="font-display text-xl font-bold text-zinc-900">
                Delivery Addresses
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 bg-white border border-zinc-200 rounded-xl flex justify-between gap-3"
                  >
                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-zinc-900 text-sm">
                        {a.label} · {a.recipientName}
                      </p>
                      <p className="text-zinc-600">{a.streetAddress}</p>
                      <p className="text-zinc-600">
                        {a.upazila}, {a.district}
                      </p>
                      <p className="font-mono text-zinc-500">{a.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAddress(user.uid, a.id);
                        await onRefreshData();
                      }}
                      className="text-zinc-400 hover:text-red-600 p-1 self-start cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="p-6 bg-[#F8F8F6] border border-zinc-200 rounded-xl space-y-4 max-w-2xl"
              >
                <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-800" />
                  Add New Bangladesh Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Office)"
                    className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="Recipient Name"
                    className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm font-mono"
                  />
                  <select
                    value={addrDistrict}
                    onChange={(e) => {
                      const d = e.target.value;
                      setAddrDistrict(d);
                      setAddrUpazila(BD_DISTRICTS[d][0]);
                    }}
                    className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
                  >
                    {Object.keys(BD_DISTRICTS).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={addrUpazila}
                    onChange={(e) => setAddrUpazila(e.target.value)}
                    className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
                  >
                    {(BD_DISTRICTS[addrDistrict] || ['Sadar']).map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="House, Road, Area"
                    className="h-10 px-3 bg-white border border-zinc-300 rounded-lg text-sm"
                  />
                </div>
                {addrMsg && <p className="text-xs text-emerald-800 font-medium">{addrMsg}</p>}
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-zinc-900">Saved Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <p className="p-8 bg-[#F8F8F6] border border-zinc-200 rounded-xl text-sm text-zinc-600">
                  No saved items yet. Tap the heart icon on any product to save it here.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlistProducts.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 bg-white border border-zinc-200 rounded-xl flex gap-4 items-center"
                    >
                      <div
                        onClick={() => onSelectProduct(p)}
                        className="w-20 h-20 rounded-lg bg-[#F4F4F1] overflow-hidden shrink-0 cursor-pointer"
                      >
                        <ProductVisual
                          imageUrl={p.imageUrl}
                          illustrationKey={p.illustrationKey}
                          alt={p.name}
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <p
                          onClick={() => onSelectProduct(p)}
                          className="text-sm font-semibold text-zinc-900 truncate cursor-pointer"
                        >
                          {p.name}
                        </p>
                        <p className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                          {formatBDT(p.price)}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onAddToCart(p)}
                            className="px-3 py-1 bg-zinc-900 text-white text-xs font-medium rounded-md cursor-pointer"
                          >
                            Move to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(p.id)}
                            className="px-3 py-1 border border-zinc-300 text-zinc-600 text-xs rounded-md cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'returns' && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-zinc-900">
                Return &amp; Refund Requests
              </h2>
              {returns.length === 0 ? (
                <p className="p-8 bg-[#F8F8F6] border border-zinc-200 rounded-xl text-sm text-zinc-600">
                  No return or refund requests submitted.
                </p>
              ) : (
                returns.map((r) => (
                  <div
                    key={r.id}
                    className="p-5 bg-white border border-zinc-200 rounded-xl flex justify-between items-start gap-4 text-sm"
                  >
                    <div>
                      <p className="font-mono font-bold text-zinc-900">
                        {r.orderNumber} · {r.requestType.toUpperCase()}
                      </p>
                      <p className="text-zinc-600 mt-1">{r.reason}</p>
                      {r.adminNote && (
                        <p className="text-xs text-emerald-800 mt-1">Admin Note: {r.adminNote}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-semibold text-zinc-900">{r.status}</span>
                      <p className="font-mono font-bold tabular-nums">{formatBDT(r.amount)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-zinc-900">Notifications</h2>
              {notifications.length === 0 ? (
                <p className="p-8 bg-[#F8F8F6] border border-zinc-200 rounded-xl text-sm text-zinc-600">
                  No notifications yet.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 border rounded-xl flex justify-between items-start gap-4 ${
                      n.read ? 'bg-white border-zinc-200' : 'bg-emerald-50/50 border-emerald-200'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{n.title}</p>
                      <p className="text-xs text-zinc-600 mt-1">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markNotificationRead(user.uid, n.id);
                          await onRefreshData();
                        }}
                        className="text-xs font-medium text-emerald-800 hover:underline shrink-0 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Return/Refund Request Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleSubmitReturn}
            className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-zinc-900">
              Return / Refund for {returnTarget.orderNumber}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Request Type</label>
              <select
                value={returnType}
                onChange={(e) => setReturnType(e.target.value as 'return' | 'refund')}
                className="w-full h-10 px-3 border border-zinc-300 rounded-lg text-sm bg-white"
              >
                <option value="return">Product Return &amp; Replacement</option>
                <option value="refund">Full Refund (bKash / Nagad / Card)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Reason</label>
              <textarea
                required
                rows={3}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Describe the issue..."
                className="w-full p-3 border border-zinc-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="flex-1 h-10 border border-zinc-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-10 bg-emerald-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
