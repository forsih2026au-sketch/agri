import { useState } from 'react';
import type { Product } from '../types';

interface ProduceVisualProps {
  product: Pick<Product, 'name' | 'cropKey' | 'category' | 'imageUrl' | 'imagePosition' | 'accentTone'>;
  className?: string;
}

const BOTANICAL_COLORS: Record<string, { primary: string; secondary: string; leaf: string }> = {
  Brinjal: { primary: '#5B2A6B', secondary: '#804593', leaf: '#2E6A3A' },
  Cabbage: { primary: '#7BAE68', secondary: '#A4C993', leaf: '#4D7F3C' },
  Cauliflower: { primary: '#ECEAE0', secondary: '#D5D1C2', leaf: '#4E8242' },
  "Lady's finger": { primary: '#4F8B41', secondary: '#76AD65', leaf: '#2F6428' },
  'Bottle gourd': { primary: '#92BD79', secondary: '#B6D5A1', leaf: '#4D7A39' },
  'Bitter gourd': { primary: '#467D38', secondary: '#6BA05B', leaf: '#2A5520' },
  Apple: { primary: '#C13D38', secondary: '#DF6960', leaf: '#3B6F36' },
  Banana: { primary: '#E5BD42', secondary: '#F2D66D', leaf: '#6A5B2C' },
  Papaya: { primary: '#E38A3E', secondary: '#F0AE6A', leaf: '#3D7136' },
  Watermelon: { primary: '#3A6F3B', secondary: '#C94B53', leaf: '#254C26' },
  Grapes: { primary: '#7EAB49', secondary: '#A7CC74', leaf: '#3D6830' },
  Guava: { primary: '#8FB862', secondary: '#D87D7B', leaf: '#3E6B33' },
  Pineapple: { primary: '#D99F2B', secondary: '#EBC35E', leaf: '#3A7039' },
  Mosambi: { primary: '#AFC454', secondary: '#D0DF86', leaf: '#497334' },
};

function BotanicalGlyph({ cropKey, category }: { cropKey: string; category: 'vegetable' | 'fruit' }) {
  const palette = BOTANICAL_COLORS[cropKey] || {
    primary: category === 'fruit' ? '#C97B35' : '#3F7D45',
    secondary: category === 'fruit' ? '#E4A86B' : '#73AA76',
    leaf: '#285630',
  };

  const renderShape = () => {
    switch (cropKey) {
      case 'Brinjal':
        return (
          <g>
            <path d="M56 32 C66 44, 70 68, 56 82 C42 94, 24 88, 22 72 C20 56, 36 42, 56 32Z" fill={palette.primary} />
            <ellipse cx="42" cy="64" rx="7" ry="15" transform="rotate(28 42 64)" fill={palette.secondary} opacity="0.45" />
            <path d="M52 34 C56 26, 62 20, 68 18" stroke={palette.leaf} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M44 38 C50 31, 60 32, 65 39 C58 39, 52 40, 44 38Z" fill={palette.leaf} />
          </g>
        );
      case 'Banana':
        return (
          <g>
            <path d="M24 30 C28 66, 56 84, 80 76 C64 72, 46 58, 38 30Z" fill={palette.secondary} />
            <path d="M32 24 C36 60, 62 76, 84 68 C68 64, 52 48, 44 24Z" fill={palette.primary} />
            <path d="M34 22 L42 20" stroke={palette.leaf} strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case 'Apple':
        return (
          <g>
            <path d="M50 34 C34 28, 22 44, 26 64 C29 80, 40 86, 50 82 C60 86, 71 80, 74 64 C78 44, 66 28, 50 34Z" fill={palette.primary} />
            <ellipse cx="38" cy="52" rx="6" ry="11" transform="rotate(-18 38 52)" fill={palette.secondary} opacity="0.55" />
            <path d="M50 34 C50 25, 53 20, 56 17" stroke="#5A402A" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M53 25 C61 18, 69 20, 68 27 C62 30, 56 28, 53 25Z" fill={palette.leaf} />
          </g>
        );
      case 'Watermelon':
        return (
          <g>
            <path d="M18 58 A34 34 0 0 0 82 58 Z" fill={palette.primary} />
            <path d="M23 58 A29 29 0 0 0 77 58 Z" fill="#E8E4D3" />
            <path d="M26 58 A26 26 0 0 0 74 58 Z" fill={palette.secondary} />
            <circle cx="40" cy="67" r="2" fill="#2A1F1F" />
            <circle cx="50" cy="72" r="2" fill="#2A1F1F" />
            <circle cx="60" cy="67" r="2" fill="#2A1F1F" />
            <circle cx="45" cy="63" r="1.7" fill="#2A1F1F" />
            <circle cx="55" cy="63" r="1.7" fill="#2A1F1F" />
          </g>
        );
      case 'Grapes':
        return (
          <g>
            <path d="M50 26 C50 18, 54 14, 58 12" stroke="#5B442A" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M50 20 C42 14, 34 17, 36 24 C42 26, 47 24, 50 20Z" fill={palette.leaf} />
            {[
              [40, 38], [52, 38], [62, 38],
              [35, 49], [46, 49], [57, 49], [66, 49],
              [41, 60], [52, 60], [61, 60],
              [46, 71], [56, 71],
              [51, 81],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="7.5" fill={idx % 3 === 0 ? palette.secondary : palette.primary} />
            ))}
          </g>
        );
      case 'Pineapple':
        return (
          <g>
            <path d="M50 38 L36 16 L47 26 L50 10 L55 26 L66 16 L52 38 Z" fill={palette.leaf} />
            <ellipse cx="50" cy="62" rx="20" ry="25" fill={palette.primary} />
            <path d="M34 52 L66 72 M34 72 L66 52 M40 42 L68 60 M32 60 L60 42" stroke={palette.secondary} strokeWidth="2.5" opacity="0.65" />
          </g>
        );
      case 'Cabbage':
      case 'Cauliflower':
        return (
          <g>
            <circle cx="50" cy="54" r="28" fill={palette.leaf} opacity="0.9" />
            <circle cx="50" cy="52" r="22" fill={palette.primary} />
            <circle cx="42" cy="46" r="10" fill={palette.secondary} opacity="0.65" />
            <circle cx="58" cy="48" r="9" fill={palette.secondary} opacity="0.55" />
            <circle cx="50" cy="61" r="10" fill={palette.secondary} opacity="0.5" />
          </g>
        );
      case 'Bottle gourd':
        return (
          <g>
            <ellipse cx="50" cy="64" rx="18" ry="22" fill={palette.primary} />
            <ellipse cx="50" cy="36" rx="10" ry="14" fill={palette.primary} />
            <ellipse cx="44" cy="62" rx="5" ry="11" fill={palette.secondary} opacity="0.55" />
            <path d="M50 22 L53 15" stroke={palette.leaf} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="50" cy="57" r="25" fill={palette.primary} />
            <circle cx="42" cy="48" r="9" fill={palette.secondary} opacity="0.5" />
            <path d="M50 32 C51 24, 54 19, 57 16" stroke={palette.leaf} strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M52 24 C60 18, 69 20, 66 28 C60 30, 54 28, 52 24Z" fill={palette.leaf} />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 100 100" className="w-24 h-24 drop-shadow-sm" aria-hidden="true">
      {renderShape()}
    </svg>
  );
}

const CROP_ZOOM_PRESETS: Record<string, { origin: string; scale: number }> = {
  Potato: { origin: '16% 62%', scale: 2.15 },
  Onion: { origin: '48% 58%', scale: 2.15 },
  Carrot: { origin: '86% 58%', scale: 1.95 },
  'Green chilli': { origin: '22% 72%', scale: 1.75 },
  Capsicum: { origin: '57% 50%', scale: 2.0 },
  Spinach: { origin: '28% 52%', scale: 1.75 },
  Cucumber: { origin: '74% 52%', scale: 1.85 },
  Beans: { origin: '82% 84%', scale: 2.05 },
  Mango: { origin: '22% 58%', scale: 2.0 },
  Pomegranate: { origin: '54% 54%', scale: 2.15 },
  Orange: { origin: '86% 56%', scale: 2.0 },
};

export function ProduceVisual({ product, className = '' }: ProduceVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    const zoom = CROP_ZOOM_PRESETS[product.cropKey];
    return (
      <div className={`relative overflow-hidden bg-[#ECEEE9] ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={
            zoom
              ? {
                  transformOrigin: zoom.origin,
                  transform: `scale(${zoom.scale})`,
                }
              : { objectPosition: product.imagePosition || 'center' }
          }
          className="h-full w-full object-cover transition-transform duration-300"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden ${className}`}
      style={{ backgroundColor: product.accentTone || '#F0F2ED' }}
    >
      <div className="transition-transform duration-300 group-hover:scale-105">
        <BotanicalGlyph cropKey={product.cropKey} category={product.category} />
      </div>
      <span className="mt-1 text-[11px] font-medium tracking-wide text-[#56645B]">
        {product.cropKey}
      </span>
    </div>
  );
}
