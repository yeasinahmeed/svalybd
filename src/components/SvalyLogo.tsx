import React from 'react';

export const SvalyLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#065F46" />
      <path
        d="M21.5 10.5C21.5 10.5 19.6 9 16 9C12.7 9 10.8 10.6 10.8 12.7C10.8 15 13.1 15.8 16.4 16.4C19.7 17 21.8 18 21.8 20.5C21.8 22.8 19.5 24.4 16 24.4C12.4 24.4 10 22.8 10 22.8"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="22.5" cy="9.5" r="2" fill="#34D399" />
    </svg>
    <span className="font-display text-xl font-bold tracking-tight text-zinc-900">
      SVALY
    </span>
  </span>
);
