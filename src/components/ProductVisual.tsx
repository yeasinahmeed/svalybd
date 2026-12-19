import React, { useEffect, useState } from 'react';
import {
  Baby,
  Backpack,
  Coffee,
  Droplets,
  Footprints,
  Headphones,
  Package,
  Sparkles,
  Watch,
} from 'lucide-react';
import { resolveAssetUrl } from '../data/catalog.ts';

interface ProductVisualProps {
  imageUrl?: string;
  illustrationKey?: string;
  alt: string;
  className?: string;
}

function StudioVectorArtwork({ illustrationKey }: { illustrationKey?: string }) {
  switch (illustrationKey) {
    case 'earbuds':
      return (
        <svg viewBox="0 0 200 150" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="44" y="42" width="112" height="72" rx="32" fill="#27272A" />
          <rect x="52" y="50" width="96" height="56" rx="26" fill="#3F3F46" />
          <path d="M52 74H148" stroke="#18181B" strokeWidth="2.5" />
          <circle cx="80" cy="66" r="10" fill="#E4E4E7" />
          <circle cx="120" cy="66" r="10" fill="#E4E4E7" />
          <rect x="92" y="84" width="16" height="4" rx="2" fill="#10B981" />
        </svg>
      );
    case 'footwear':
      return (
        <svg viewBox="0 0 200 150" className="w-40 h-28" fill="none" aria-hidden="true">
          <path
            d="M36 96C36 82 54 68 78 68C94 68 106 54 116 46L144 62C154 68 164 78 166 96H36Z"
            fill="#78350F"
          />
          <path d="M34 96H168V106C168 110 164 112 158 112H42C36 112 34 108 34 96Z" fill="#27272A" />
          <path d="M74 72L92 84" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'serum':
      return (
        <svg viewBox="0 0 200 150" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="74" y="54" width="52" height="68" rx="10" fill="#92400E" />
          <rect x="82" y="70" width="36" height="38" rx="4" fill="#FEF3C7" />
          <rect x="88" y="36" width="24" height="18" rx="3" fill="#27272A" />
          <path d="M94 20C94 16 106 16 106 20V36H94V20Z" fill="#18181B" />
          <circle cx="100" cy="89" r="7" fill="#D97706" />
        </svg>
      );
    case 'honey':
      return (
        <svg viewBox="0 0 200 150" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="66" y="44" width="68" height="78" rx="14" fill="#D97706" />
          <rect x="74" y="64" width="52" height="38" rx="4" fill="#FFFBEB" />
          <rect x="72" y="30" width="56" height="14" rx="4" fill="#065F46" />
          <polygon points="100,72 110,78 110,90 100,96 90,90 90,78" fill="#F59E0B" />
        </svg>
      );
    case 'backpack':
      return (
        <svg viewBox="0 0 200 150" className="w-36 h-28" fill="none" aria-hidden="true">
          <path d="M84 30C84 22 116 22 116 30V42H84V30Z" stroke="#27272A" strokeWidth="6" />
          <rect x="60" y="38" width="80" height="86" rx="20" fill="#27272A" />
          <rect x="72" y="68" width="56" height="42" rx="10" fill="#3F3F46" />
          <path d="M72 78H128" stroke="#10B981" strokeWidth="2.5" />
        </svg>
      );
    case 'kettle':
      return (
        <svg viewBox="0 0 200 150" className="w-36 h-28" fill="none" aria-hidden="true">
          <path d="M58 104C58 76 62 56 72 44H120L128 104H58Z" fill="#18181B" />
          <path d="M124 54C144 54 146 92 126 96" stroke="#27272A" strokeWidth="7" strokeLinecap="round" />
          <path d="M62 84C42 74 42 54 34 48" stroke="#27272A" strokeWidth="5" strokeLinecap="round" />
          <rect x="52" y="106" width="82" height="10" rx="3" fill="#52525B" />
        </svg>
      );
    case 'swaddle':
      return (
        <svg viewBox="0 0 200 150" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="52" y="42" width="96" height="24" rx="8" fill="#D1FAE5" />
          <rect x="52" y="68" width="96" height="24" rx="8" fill="#F4F4F5" />
          <rect x="52" y="94" width="96" height="24" rx="8" fill="#E4E4E7" />
          <rect x="92" y="40" width="16" height="80" rx="2" fill="#065F46" fillOpacity="0.22" />
        </svg>
      );
    default:
      return null;
  }
}

function FallbackIcon({ illustrationKey }: { illustrationKey?: string }) {
  const iconCls = 'w-10 h-10 text-zinc-400';
  switch (illustrationKey) {
    case 'headphones':
      return <Headphones className={iconCls} />;
    case 'smartwatch':
      return <Watch className={iconCls} />;
    case 'espresso':
      return <Coffee className={iconCls} />;
    case 'jamdani':
      return <Sparkles className={iconCls} />;
    case 'serum':
      return <Droplets className={iconCls} />;
    case 'footwear':
      return <Footprints className={iconCls} />;
    case 'backpack':
      return <Backpack className={iconCls} />;
    case 'swaddle':
      return <Baby className={iconCls} />;
    default:
      return <Package className={iconCls} />;
  }
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  illustrationKey,
  alt,
  className = '',
}) => {
  const resolvedUrl = resolveAssetUrl(imageUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedUrl]);

  if (resolvedUrl && !failed) {
    return (
      <img
        src={resolvedUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const customSvg = <StudioVectorArtwork illustrationKey={illustrationKey} />;
  return (
    <div
      className={`w-full h-full bg-[#F4F4F1] flex flex-col items-center justify-center p-6 select-none ${className}`}
      aria-label={alt}
    >
      <div className="w-full h-full rounded-lg border border-zinc-200/70 bg-gradient-to-b from-white/70 to-zinc-100/60 flex flex-col items-center justify-center gap-2">
        {customSvg || <FallbackIcon illustrationKey={illustrationKey} />}
        <span className="text-[11px] font-medium tracking-wide uppercase text-zinc-500">
          SVALY Studio Edition
        </span>
      </div>
    </div>
  );
};
