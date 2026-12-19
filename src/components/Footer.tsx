import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SvalyLogo } from './SvalyLogo.tsx';
import type { AppView, StoreSettings } from '../types/ecommerce.ts';

interface FooterProps {
  settings: StoreSettings;
  onNavigate: (view: AppView, categorySlug?: string) => void;
}

const POLICIES: Record<string, { title: string; body: string }> = {
  privacy: {
    title: 'Privacy Policy',
    body: 'SVALY collects only essential order, delivery, and verification data required to fulfill purchases across Bangladesh. Customer phone numbers, delivery addresses, and order records are strictly isolated per user account and never shared with unauthorized third parties.',
  },
  terms: {
    title: 'Terms & Conditions',
    body: 'All prices on SVALY are listed in Bangladeshi Taka (BDT ৳) inclusive of applicable VAT. Orders placed with Cash on Delivery require valid Bangladeshi mobile verification. SVALY reserves the right to verify high-value electronic orders before dispatch.',
  },
  returns: {
    title: '7-Day Return & Refund Policy',
    body: 'Unopened or defective products may be returned within 7 days of delivery from any of the 64 districts. Verified refunds for bKash, Nagad, and SSLCommerz payments are processed within 3–5 business days after warehouse inspection.',
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    body: 'Inside Dhaka Metro: 24–48 hour delivery (৳60 flat rate, free over ৳2,500). Outside Dhaka (all 64 districts): 2–4 business days via our nationwide courier network (৳120 flat rate).',
  },
};

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  const [activePolicy, setActivePolicy] = useState<string | null>(null);

  return (
    <footer className="bg-[#F8F8F6] border-t border-zinc-200 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <SvalyLogo />
          <p className="text-xs text-zinc-600 leading-relaxed max-w-xs">
            SVALY Commerce Ltd. · Banani Road 11, Dhaka 1213, Bangladesh. Delivering authentic
            electronics, heritage handloom, and modern living essentials nationwide.
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-zinc-900 uppercase tracking-wider">Marketplace</p>
          <ul className="space-y-2 text-zinc-600">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'electronics')}
                className="hover:text-zinc-900 cursor-pointer"
              >
                Electronics &amp; Audio
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'womens-fashion')}
                className="hover:text-zinc-900 cursor-pointer"
              >
                Dhakai Jamdani &amp; Fashion
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'mens-fashion')}
                className="hover:text-zinc-900 cursor-pointer"
              >
                Men's Panjabi &amp; Footwear
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('tracking')}
                className="hover:text-zinc-900 cursor-pointer"
              >
                Track Your Order
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-zinc-900 uppercase tracking-wider">Policies</p>
          <ul className="space-y-2 text-zinc-600">
            {Object.entries(POLICIES).map(([key, pol]) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => setActivePolicy(key)}
                  className="hover:text-zinc-900 cursor-pointer"
                >
                  {pol.title}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <p className="font-semibold text-zinc-900 uppercase tracking-wider">
            Customer Support &amp; Payments
          </p>
          <p className="text-zinc-600">
            Helpline: <span className="font-mono text-zinc-900">{settings.supportPhone}</span>
          </p>
          <p className="text-zinc-600">Email: {settings.supportEmail}</p>
          <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-zinc-700">
            <span className="px-2.5 py-1 bg-white border border-zinc-200 rounded">bKash</span>
            <span className="px-2.5 py-1 bg-white border border-zinc-200 rounded">Nagad</span>
            <span className="px-2.5 py-1 bg-white border border-zinc-200 rounded">SSLCommerz</span>
            <span className="px-2.5 py-1 bg-white border border-zinc-200 rounded">Cash on Delivery</span>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} SVALY Commerce Ltd. All rights reserved.</p>
          <p>Currency: Bangladeshi Taka (BDT ৳) · Serving 64 Districts</p>
        </div>
      </div>

      {activePolicy && POLICIES[activePolicy] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-zinc-900">
                {POLICIES[activePolicy].title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed">{POLICIES[activePolicy].body}</p>
          </div>
        </div>
      )}
    </footer>
  );
};
