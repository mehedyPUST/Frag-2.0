import React from 'react';
import {
  AbilityIconType,
  CHEST_TIERS,
  ChestTier,
  HeroSpec,
  RARITY_COLOR,
} from '../data/fraggoModels';
import { Crosshair, Flame, Heart, Shield, Wrench, Zap } from 'lucide-react';

export const OutlinedFragText: React.FC<{
  children: React.ReactNode;
  className?: string;
  playStyle?: boolean;
  md?: boolean;
}> = ({ children, className = '', playStyle = false, md = false }) => {
  return (
    <span
      className={`font-display font-black italic tracking-wide uppercase ${
        playStyle ? 'frag-play-stroke' : md ? 'frag-stroke-md' : 'frag-stroke-sm'
      } ${className}`}
    >
      {children}
    </span>
  );
};

export const FragButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  variant?: 'gold' | 'cyan' | 'pink' | 'green' | 'navy' | 'red';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  shimmer?: boolean;
  className?: string;
  title?: string;
}> = ({
  onClick,
  children,
  variant = 'gold',
  size = 'md',
  disabled = false,
  shimmer = false,
  className = '',
  title,
}) => {
  const palette = {
    gold: {
      top: 'from-[#FFF066] via-[#FFD426] to-[#FF9500]',
      lip: 'bg-[#A14D00]',
      border: 'border-[#572B00]',
      text: 'text-white',
    },
    cyan: {
      top: 'from-[#5FF5FF] via-[#22D3EE] to-[#0284C7]',
      lip: 'bg-[#075985]',
      border: 'border-[#082F49]',
      text: 'text-white',
    },
    pink: {
      top: 'from-[#FF7BC0] via-[#F43F8E] to-[#BE185D]',
      lip: 'bg-[#831843]',
      border: 'border-[#500724]',
      text: 'text-white',
    },
    green: {
      top: 'from-[#6EE7B7] via-[#10B981] to-[#047857]',
      lip: 'bg-[#064E3B]',
      border: 'border-[#022C22]',
      text: 'text-white',
    },
    red: {
      top: 'from-[#FF6B81] via-[#FF334B] to-[#B91C1C]',
      lip: 'bg-[#7F1D1D]',
      border: 'border-[#450A0A]',
      text: 'text-white',
    },
    navy: {
      top: 'from-[#1E3A78] via-[#10244E] to-[#0B1E44]',
      lip: 'bg-[#061028]',
      border: 'border-[#38BDF8]/60',
      text: 'text-white',
    },
  }[variant];

  const pad =
    size === 'lg'
      ? 'px-8 py-3.5 text-2xl'
      : size === 'sm'
        ? 'px-3 py-1.5 text-xs'
        : 'px-5 py-2.5 text-base';

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`group relative select-none cursor-pointer transition-transform active:translate-y-0.5 disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
    >
      <div className={`absolute inset-0 translate-y-1 chamfer-md ${palette.lip}`} />
      <div
        className={`relative overflow-hidden chamfer-md border-2 ${palette.border} bg-gradient-to-b ${palette.top} ${pad} ${palette.text} flex items-center justify-center gap-2 font-display font-black italic uppercase tracking-wider shadow-[inset_0_2px_0_rgba(255,255,255,0.45)]`}
      >
        {shimmer && !disabled && (
          <div className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-frag-shimmer" />
        )}
        <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
      </div>
    </button>
  );
};

export const AbilityIcon: React.FC<{ type: AbilityIconType; className?: string }> = ({
  type,
  className = 'w-5 h-5',
}) => {
  switch (type) {
    case 'FLAME':
      return <Flame className={className} />;
    case 'SHIELD':
      return <Shield className={className} />;
    case 'CROSSHAIR':
      return <Crosshair className={className} />;
    case 'HEART':
      return <Heart className={className} />;
    case 'WRENCH':
      return <Wrench className={className} />;
    case 'ZAP':
    default:
      return <Zap className={className} />;
  }
};

/**
 * Rich, stylized 3D-looking SVG Loot Box graphic tailored to the 3 user-requested tiers:
 * - COMMON: Blue steel tactical crate (3H open, 50-100 coins + common cards)
 * - RARE: Violet & cyan crystal tech vault (6H open, 100-200 coins + rare cards)
 * - LEGENDARY: Royal gold & blazing orange crown inferno chest (12H open, 200-1000 coins + legendary cards)
 */
export const BoxGraphic: React.FC<{
  tier: ChestTier;
  size?: number;
  open?: boolean;
  crackStage?: 0 | 1 | 2;
  glowing?: boolean;
  className?: string;
}> = ({ tier, size = 64, open = false, crackStage = 0, glowing = false, className = '' }) => {
  const cfg = CHEST_TIERS[tier];
  const uid = `box_${tier}_${open ? 'o' : 'c'}_${crackStage}`;

  const bodyGrad =
    tier === 'LEGENDARY'
      ? ['#FFF066', '#FF9500', '#B45309']
      : tier === 'RARE'
        ? ['#C084FC', '#7C3AED', '#2E1065']
        : ['#7DD3FC', '#0284C7', '#0C4A6E'];

  const lidGrad =
    tier === 'LEGENDARY'
      ? ['#FEF08A', '#F59E0B', '#9A3412']
      : tier === 'RARE'
        ? ['#67E8F9', '#6366F1', '#3B0764']
        : ['#BAE6FD', '#0EA5E9', '#075985'];

  const trimColor = tier === 'LEGENDARY' ? '#FFFBEB' : tier === 'RARE' ? '#22E5F6' : '#E0F2FE';
  const strapColor = tier === 'LEGENDARY' ? '#78350F' : tier === 'RARE' ? '#1E1B4B' : '#082F49';
  const lockColor = tier === 'LEGENDARY' ? '#FFE135' : tier === 'RARE' ? '#38BDF8' : '#CBD5E1';

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {glowing && (
        <div
          className="absolute inset-0 rounded-full blur-xl opacity-75 animate-pulse"
          style={{ background: cfg.glowHex }}
        />
      )}
      <svg viewBox="0 0 120 120" className="relative z-10 w-full h-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]">
        <defs>
          <linearGradient id={`${uid}_body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={bodyGrad[0]} />
            <stop offset="55%" stopColor={bodyGrad[1]} />
            <stop offset="100%" stopColor={bodyGrad[2]} />
          </linearGradient>
          <linearGradient id={`${uid}_lid`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lidGrad[0]} />
            <stop offset="60%" stopColor={lidGrad[1]} />
            <stop offset="100%" stopColor={lidGrad[2]} />
          </linearGradient>
          <radialGradient id={`${uid}_inner`} cx="50%" cy="60%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor={cfg.glowHex} />
            <stop offset="100%" stopColor="#0A142B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="60" cy="106" rx="44" ry="8" fill="rgba(0,0,0,0.45)" />

        {/* Radiant light emerging when open or cracked */}
        {(open || crackStage > 0) && (
          <ellipse
            cx="60"
            cy={open ? 42 : 52}
            rx={open ? 42 : 24 + crackStage * 10}
            ry={open ? 28 : 10 + crackStage * 5}
            fill={`url(#${uid}_inner)`}
            opacity={open ? 0.95 : 0.45 + crackStage * 0.25}
          />
        )}

        {/* Base Box Body */}
        <path
          d="M18 54 L102 54 L96 98 L24 98 Z"
          fill={`url(#${uid}_body)`}
          stroke="#0A142B"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        {/* Side shadow bevel */}
        <path d="M24 98 L18 54 L34 54 L38 98 Z" fill="rgba(255,255,255,0.16)" />
        <path d="M96 98 L102 54 L86 54 L82 98 Z" fill="rgba(0,0,0,0.22)" />

        {/* Vertical armor straps */}
        <rect x="30" y="54" width="11" height="44" fill={strapColor} stroke="#0A142B" strokeWidth="2.5" />
        <rect x="79" y="54" width="11" height="44" fill={strapColor} stroke="#0A142B" strokeWidth="2.5" />

        {/* Corner rivets */}
        <circle cx="35.5" cy="64" r="2.2" fill={trimColor} />
        <circle cx="35.5" cy="88" r="2.2" fill={trimColor} />
        <circle cx="84.5" cy="64" r="2.2" fill={trimColor} />
        <circle cx="84.5" cy="88" r="2.2" fill={trimColor} />

        {/* Lid Group (flips back when open!) */}
        <g transform={open ? 'translate(0 -28) rotate(-26 24 44)' : crackStage === 2 ? 'translate(0 -8) rotate(-6 24 44)' : crackStage === 1 ? 'translate(0 -3) rotate(-2 24 44)' : ''}>
          {/* Lid Crown / Accent for Legendary */}
          {tier === 'LEGENDARY' && (
            <path
              d="M42 26 L48 12 L60 22 L72 12 L78 26 Z"
              fill="#FACC15"
              stroke="#0A142B"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          {tier === 'RARE' && (
            <polygon
              points="60,12 72,26 60,34 48,26"
              fill="#22E5F6"
              stroke="#0A142B"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          <path
            d="M15 48 C15 26, 105 26, 105 48 L104 56 L16 56 Z"
            fill={`url(#${uid}_lid)`}
            stroke="#0A142B"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          {/* Lid glossy specular highlight */}
          <path d="M26 42 C36 33, 66 32, 82 36" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" strokeLinecap="round" />
          {/* Lid straps */}
          <rect x="29" y="33" width="12" height="23" rx="2" fill={strapColor} stroke="#0A142B" strokeWidth="2.5" />
          <rect x="79" y="33" width="12" height="23" rx="2" fill={strapColor} stroke="#0A142B" strokeWidth="2.5" />
        </g>

        {/* Center glowing crack seams during taps */}
        {!open && crackStage >= 1 && (
          <path
            d="M44 54 L56 64 L51 74 L65 86"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={crackStage === 2 ? '4' : '2.5'}
            strokeLinecap="round"
          />
        )}
        {!open && crackStage >= 2 && (
          <path
            d="M78 54 L68 65 L75 76 L62 84"
            fill="none"
            stroke={cfg.glowHex}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}

        {/* Center Lock Emblem */}
        {!open && (
          <g>
            <rect
              x="47"
              y="47"
              width="26"
              height="24"
              rx="6"
              fill={lockColor}
              stroke="#0A142B"
              strokeWidth="4"
            />
            {tier === 'LEGENDARY' ? (
              <polygon points="60,52 64,58 60,65 56,58" fill="#B45309" stroke="#0A142B" strokeWidth="1.5" />
            ) : tier === 'RARE' ? (
              <circle cx="60" cy="59" r="5" fill="#7C3AED" stroke="#0A142B" strokeWidth="1.5" />
            ) : (
              <rect x="57" y="55" width="6" height="8" rx="2" fill="#0C4A6E" />
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

export const LockedBoxSilhouette: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <svg viewBox="0 0 80 80" width={size} height={size} className="opacity-35">
    <path d="M14 38 C14 22, 66 22, 66 38 L64 66 L16 66 Z" fill="#1E3A78" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="5 4" />
    <rect x="33" y="38" width="14" height="14" rx="3" fill="#0B1E44" stroke="#38BDF8" strokeWidth="2" />
  </svg>
);

export const FragHeroCard: React.FC<{
  hero: HeroSpec;
  level: number;
  cards: number;
  needed: number;
  inDeck?: boolean;
  selected?: boolean;
  onClick?: () => void;
}> = ({ hero, level, cards, needed, inDeck = false, selected = false, onClick }) => {
  const rarityHex = RARITY_COLOR[hero.rarity];
  const pct = Math.min(100, Math.round((cards / Math.max(1, needed)) * 100));
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative text-left rounded-xl overflow-hidden border-2 transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
        selected ? 'border-[#FFD426] shadow-[0_0_18px_rgba(255,212,38,0.45)]' : 'border-[#0A142B]'
      }`}
      style={{ background: `linear-gradient(155deg, ${hero.gradFrom}, ${hero.gradTo})` }}
    >
      <div className="relative h-28 w-full overflow-hidden">
        <img
          src={hero.portraitUrl}
          alt={hero.name}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061028] via-transparent to-transparent" />
        <span
          className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider text-[#061028]"
          style={{ background: rarityHex }}
        >
          {hero.rarity}
        </span>
        {inDeck && (
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-[#2EE8A5] text-[#061028]">
            SQUAD
          </span>
        )}
        <span className="absolute bottom-1 right-2 font-display font-black italic text-sm text-[#FFD426] frag-stroke-sm">
          LV.{level}
        </span>
      </div>
      <div className="p-2 bg-[#0B1E44]">
        <div className="font-display font-black italic text-base leading-none text-white frag-stroke-sm truncate">
          {hero.name}
        </div>
        <div className="text-[10px] text-sky-300/80 truncate mt-0.5">{hero.role}</div>
        <div className="mt-1.5 h-2 rounded-full bg-[#061028] border border-sky-400/25 overflow-hidden">
          <div
            className="h-full transition-all"
            style={{
              width: `${pct}%`,
              background: cards >= needed ? '#9AF21D' : rarityHex,
            }}
          />
        </div>
        <div className="flex justify-between text-[9px] font-bold mt-0.5 tabular-nums text-white/80">
          <span>{cards}/{needed}</span>
          {cards >= needed && <span className="text-[#9AF21D]">READY</span>}
        </div>
      </div>
    </button>
  );
};

export const CurrencyBadge: React.FC<{
  kind: 'coins' | 'gems' | 'gifts' | 'trophies';
  value: number;
  onAdd?: () => void;
}> = ({ kind, value, onAdd }) => {
  const color =
    kind === 'coins' ? '#FFD426' : kind === 'gems' ? '#22E5F6' : kind === 'gifts' ? '#FF4DA6' : '#FB923C';
  const symbol = kind === 'coins' ? '●' : kind === 'gems' ? '◆' : kind === 'gifts' ? '★' : '🏆';
  return (
    <div className="flex items-center gap-1.5 bg-[#061028]/90 border-2 border-[#0A142B] rounded-lg px-2 py-1 shadow-inner">
      <span className="text-xs leading-none" style={{ color }}>
        {symbol}
      </span>
      <span className="font-display font-black italic text-sm text-white tabular-nums tracking-wide">
        {value.toLocaleString()}
      </span>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="ml-0.5 w-4 h-4 rounded bg-[#9AF21D] text-[#061028] text-xs font-black leading-none flex items-center justify-center hover:brightness-110 cursor-pointer"
        >
          +
        </button>
      )}
    </div>
  );
};
