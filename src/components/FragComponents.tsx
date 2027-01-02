import React from 'react';
import { Crosshair, Flame, Heart, Shield, Wrench, Zap } from 'lucide-react';
import {
  AbilityIconType,
  CARD_RARITY_META,
  CHEST_TIER_META,
  ChestTier,
  HeroSpec,
} from '../data/fraggoModels';

export function abilityIcon(type: AbilityIconType, className = 'w-4 h-4') {
  switch (type) {
    case AbilityIconType.FLAME:
      return <Flame className={className} />;
    case AbilityIconType.SHIELD:
      return <Shield className={className} />;
    case AbilityIconType.CROSSHAIR:
      return <Crosshair className={className} />;
    case AbilityIconType.HEART:
      return <Heart className={className} />;
    case AbilityIconType.ZAP:
      return <Zap className={className} />;
    case AbilityIconType.WRENCH:
      return <Wrench className={className} />;
  }
}

export const HeroImg: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => (
  <img
    src={src}
    alt={alt}
    referrerPolicy="no-referrer"
    draggable={false}
    className={`object-cover object-top select-none ${className}`}
  />
);

export const OutlinedText: React.FC<{
  children: React.ReactNode;
  className?: string;
  large?: boolean;
}> = ({ children, className = '', large = false }) => (
  <span className={`font-display font-black uppercase tracking-wide ${large ? 'frag-stroke-lg' : 'frag-stroke'} ${className}`}>
    {children}
  </span>
);

export const FragButton: React.FC<{
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'gold' | 'blue' | 'orange' | 'purple' | 'emerald' | 'crimson' | 'pink' | 'dark';
  className?: string;
  children: React.ReactNode;
}> = ({ onClick, disabled, loading = false, variant = 'blue', className = '', children }) => {
  const styles: Record<string, string> = {
    gold: 'from-[#FFE055] via-[#FFD426] to-[#F59E0B] border-[#4D2A00] text-white shadow-[0_4px_0_#78350F]',
    blue: 'from-[#38BDF8] to-[#1D4ED8] border-[#0A142B] text-white shadow-[0_4px_0_#0A142B]',
    orange: 'from-[#FFA033] to-[#EA580C] border-[#0A142B] text-white shadow-[0_4px_0_#4D1E00]',
    purple: 'from-[#C084FC] to-[#7E22CE] border-[#0A142B] text-white shadow-[0_4px_0_#2E1065]',
    emerald: 'from-[#34D399] to-[#059669] border-[#0A142B] text-white shadow-[0_4px_0_#064E3B]',
    crimson: 'from-[#FF5C8A] to-[#DC2626] border-[#0A142B] text-white shadow-[0_4px_0_#450A0A]',
    pink: 'from-[#FF6CB5] to-[#DB2777] border-[#0A142B] text-white shadow-[0_4px_0_#500724]',
    dark: 'from-[#1E2F55] to-[#0B1E44] border-[#38BDF8]/40 text-white shadow-[0_3px_0_#061028]',
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        if (disabled || loading) return;
        e.currentTarget.blur();
        onClick?.();
      }}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`relative overflow-hidden rounded-xl border-2 bg-gradient-to-b font-display font-black uppercase tracking-wider transition-transform active:translate-y-0.5 disabled:opacity-45 disabled:pointer-events-none cursor-pointer touch-manipulation select-none ${styles[variant]} ${className}`}
    >
      {loading ? (
        <span className="inline-flex items-center justify-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          {children}
        </span>
      ) : (
        children
      )}
    </button>
  );
};

export const PulsingBadge: React.FC<{
  count: string | number;
  color?: string;
  className?: string;
}> = ({ count, color = '#FF334B', className = '' }) => (
  <span
    style={{ backgroundColor: color }}
    className={`inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full border-2 border-[#0A142B] text-[10px] font-black text-white leading-none shadow-md ${className}`}
  >
    {count}
  </span>
);

export const ChestSvg: React.FC<{
  tier?: ChestTier;
  locked?: boolean;
  className?: string;
}> = ({ tier = ChestTier.WOOD, locked = false, className = 'w-12 h-12' }) => {
  if (locked) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="24" width="44" height="28" rx="6" fill="#0F1F40" stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="2.5" strokeDasharray="5 4" />
        <path d="M12 24 C12 14, 52 14, 52 24 Z" fill="#162A52" stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="2.5" strokeDasharray="5 4" />
        <rect x="27" y="30" width="10" height="10" rx="2" fill="#38BDF8" fillOpacity="0.35" />
      </svg>
    );
  }
  const m = CHEST_TIER_META[tier];
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="8" y="26" width="48" height="26" rx="5" fill={m.colorHex} stroke="#0A142B" strokeWidth="3.2" />
      <path d="M8 28 Q32 10 56 28 Z" fill={m.accentHex} stroke="#0A142B" strokeWidth="3.2" />
      <rect x="16" y="16" width="7" height="36" fill={m.bandHex} stroke="#0A142B" strokeWidth="2" />
      <rect x="41" y="16" width="7" height="36" fill={m.bandHex} stroke="#0A142B" strokeWidth="2" />
      <rect x="8" y="26" width="48" height="6" fill={m.bandHex} />
      <rect x="26" y="24" width="12" height="12" rx="2.5" fill="#FFD426" stroke="#0A142B" strokeWidth="2.5" />
      <circle cx="32" cy="30" r="2.2" fill="#78350F" />
    </svg>
  );
};

export const TargetBadgeSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <circle cx="24" cy="24" r="19" fill="#FF334B" stroke="#0A142B" strokeWidth="3" />
    <circle cx="24" cy="24" r="13" fill="#FFFFFF" />
    <circle cx="24" cy="24" r="7" fill="#FF334B" />
    <circle cx="24" cy="24" r="2.8" fill="#FFD426" />
  </svg>
);

export const PiggyBankSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <ellipse cx="24" cy="26" rx="15" ry="12" fill="#FF5C8A" stroke="#0A142B" strokeWidth="2.8" />
    <ellipse cx="38" cy="27" rx="5" ry="4" fill="#FF92B2" stroke="#0A142B" strokeWidth="2.2" />
    <rect x="19" y="13" width="10" height="3.2" rx="1.5" fill="#0A142B" />
    <circle cx="30" cy="23" r="1.8" fill="#0A142B" />
    <rect x="14" y="35" width="5" height="6" rx="1.5" fill="#DB2777" stroke="#0A142B" strokeWidth="2" />
    <rect x="29" y="35" width="5" height="6" rx="1.5" fill="#DB2777" stroke="#0A142B" strokeWidth="2" />
    <polygon points="24,6 28,11 24,15 20,11" fill="#2EE8A5" stroke="#0A142B" strokeWidth="1.8" />
  </svg>
);

export const FragHeroCard: React.FC<{
  hero: HeroSpec;
  level: number;
  cards?: number;
  cardsNeeded?: number;
  selected?: boolean;
  inDeck?: boolean;
  onClick?: () => void;
  compact?: boolean;
}> = ({ hero, level, cards, cardsNeeded, selected, inDeck, onClick, compact }) => {
  const rarity = CARD_RARITY_META[hero.rarity];
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: `linear-gradient(160deg, ${hero.gradFrom}, ${hero.gradTo})`,
        borderColor: selected ? '#FFD426' : inDeck ? '#38BDF8' : rarity.hex,
      }}
      className={`group relative overflow-hidden rounded-xl border-2 text-left transition-transform active:scale-95 hover:scale-[1.02] cursor-pointer shadow-lg ${compact ? 'h-28' : 'h-40'} w-full`}
    >
      <HeroImg src={hero.portraitSrc} alt={hero.name} className="w-full h-full opacity-95 group-hover:scale-105 transition-transform duration-300" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061028]/95 via-[#061028]/25 to-transparent" />
      <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#061028]/85 border border-white/15 text-[10px] font-black text-[#FFD426]">
        LV {level}
      </div>
      {inDeck && (
        <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#0EA5E9] border border-[#0A142B] text-[9px] font-black text-white uppercase">
          DECK
        </div>
      )}
      <div className="absolute bottom-1.5 left-1.5 right-1.5">
        <div className="font-display font-black text-sm leading-none tracking-wide text-white frag-stroke truncate">
          {hero.name}
        </div>
        {typeof cards === 'number' && typeof cardsNeeded === 'number' && (
          <div className="mt-1 h-2 rounded-full bg-[#061028]/90 border border-white/15 overflow-hidden relative">
            <div
              className="h-full transition-all"
              style={{
                width: `${Math.min(100, (cards / Math.max(1, cardsNeeded)) * 100)}%`,
                background: cards >= cardsNeeded ? '#9AF21D' : '#38BDF8',
              }}
            />
          </div>
        )}
      </div>
    </button>
  );
};
