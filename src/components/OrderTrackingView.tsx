import React, { useEffect, useState } from 'react';
import { CheckCircle2, Package, Search, Truck, XCircle } from 'lucide-react';
import { ORDER_TIMELINE, formatBDT } from '../data/bangladesh.ts';
import { lookupOrderTracking } from '../lib/storeService.ts';
import type { OrderTrackingSummary } from '../types/ecommerce.ts';

interface OrderTrackingViewProps {
  initialOrderNumber?: string;
}

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  initialOrderNumber = '',
}) => {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OrderTrackingSummary | null>(null);
  const [notFound, setNotFound] = useState(false);

  const runLookup = async (code: string, last4: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setNotFound(false);
    try {
      const data = await lookupOrderTracking(code, last4);
      setResult(data);
      if (!data) setNotFound(true);
    } catch {
      setNotFound(true);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber) {
      setOrderNumber(initialOrderNumber);
      runLookup(initialOrderNumber, '');
    }
  }, [initialOrderNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(orderNumber, phoneLast4);
  };

  const currentStageIndex = result ? ORDER_TIMELINE.indexOf(result.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-zinc-900">Track Your Order</h1>
        <p className="text-sm text-zinc-600">
          Enter your SVALY Order ID (e.g. <span className="font-mono">SVALY-48219</span>) and
          optionally the last 4 digits of your phone number for real-time dispatch status across all
          64 districts.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 bg-[#F8F8F6] border border-zinc-200 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-6">
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Order ID *</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="SVALY-12345"
            className="w-full h-10 px-3.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono uppercase focus:outline-none focus:border-emerald-700"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
            Phone Last 4 Digits
          </label>
          <input
            type="text"
            maxLength={4}
            value={phoneLast4}
            onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, ''))}
            placeholder="Optional"
            className="w-full h-10 px-3.5 bg-white border border-zinc-300 rounded-lg text-sm font-mono focus:outline-none focus:border-emerald-700"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 px-4 bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {notFound && (
        <div className="p-6 bg-white border border-zinc-200 rounded-2xl text-center space-y-2">
          <Package className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-900">Order not found</p>
          <p className="text-xs text-zinc-500">
            Double-check your Order ID and phone digits, or sign in to view all orders in your
            Customer Account.
          </p>
        </div>
      )}

      {result && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-zinc-200 text-xs">
            <div>
              <p className="text-zinc-500">Order Number</p>
              <p className="font-mono font-bold text-zinc-900 mt-1">{result.orderNumber}</p>
            </div>
            <div>
              <p className="text-zinc-500">Destination</p>
              <p className="font-semibold text-zinc-900 mt-1">{result.district}</p>
            </div>
            <div>
              <p className="text-zinc-500">Items &amp; Total</p>
              <p className="font-mono font-bold text-zinc-900 mt-1 tabular-nums">
                {result.itemCount} item(s) · {formatBDT(result.total)}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Estimated Delivery</p>
              <p className="font-semibold text-emerald-800 mt-1">{result.estimatedDelivery}</p>
            </div>
          </div>

          {result.status === 'Cancelled' ? (
            <div className="p-5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-800">
              <XCircle className="w-6 h-6 shrink-0" />
              <div>
                <p className="text-sm font-bold">Order Cancelled</p>
                <p className="text-xs mt-0.5">
                  This shipment was cancelled. Contact {result.paymentMethod} support or SVALY Care
                  for refund timelines.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-800" />
                Live Fulfillment Progress
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                {ORDER_TIMELINE.map((step, idx) => {
                  const completed = idx <= currentStageIndex;
                  const active = idx === currentStageIndex;
                  return (
                    <div
                      key={step}
                      className={`p-3.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'border-emerald-800 bg-emerald-50'
                          : completed
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-zinc-200 bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-mono font-bold text-zinc-500">
                          0{idx + 1}
                        </span>
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            completed ? 'text-emerald-700' : 'text-zinc-300'
                          }`}
                        />
                      </div>
                      <p
                        className={`text-xs font-semibold ${
                          completed ? 'text-zinc-900' : 'text-zinc-400'
                        }`}
                      >
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
