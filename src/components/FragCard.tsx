import { useRef, useState } from 'react';
import { Crosshair, Flame, Heart, Lock, Rotate3D, Shield, Wrench, Zap } from 'lucide-react';
import type { HeroSpec } from '../game/types';
import { getHeroById, mapEngineHeroToFraggo, type FraggoHeroSpec } from '../game/roster';

interface FragCardProps {
  spec: HeroSpec;
  level?: number;
  selected?: boolean;
  locked?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  footer?: React.ReactNode;
  show3DBadge?: boolean;
  skinFilter?: string;
}

const RARITY_BORDER: Record<HeroSpec['rarity'], string> = {
  common: '#38bdf8',
  rare: '#22d3ee',
  epic: '#c084fc',
  legendary: '#facc15',
};

export function AbilityIconGlyph({
  icon,
  className = 'w-3.5 h-3.5',
}: {
  icon: FraggoHeroSpec['abilityIcon'];
  className?: string;
}) {
  switch (icon) {
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'crosshair':
      return <Crosshair className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
  }
}

export function FragCard({
  spec,
  level = 1,
  selected = false,
  locked = false,
  onClick,
  size = 'md',
  footer,
  show3DBadge = false,
  skinFilter = 'none',
}: FragCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  const hero = getHeroById(mapEngineHeroToFraggo(spec.id));
  const portraitSrc = spec.assets?.portrait || hero.portraitUrl;

  const dims =
    size === 'sm'
      ? 'w-[86px] h-[118px]'
      : size === 'lg'
      ? 'w-[172px] h-[234px]'
      : 'w-[144px] h-[196px]';

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (size === 'sm') return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  };

  const transformStr =
    tilt.active
      ? `perspective(680px) skewX(-4deg) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px) scale(1.06)`
      : selected
      ? 'perspective(680px) skewX(-4deg) translateY(-6px) scale(1.04)'
      : 'perspective(680px) skewX(-4deg)';

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={(e) => {
        e.currentTarget.blur();
        onClick?.();
      }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border-[3px] text-left cursor-pointer shrink-0 ${dims} ${
        selected
          ? 'border-[#facc15] shadow-[0_10px_0_rgba(15,23,42,0.85),0_0_22px_rgba(250,204,21,0.55)]'
          : 'border-slate-950 shadow-[0_6px_0_rgba(15,23,42,0.9)]'
      }`}
      style={{
        background: `linear-gradient(160deg, ${hero.cardGradFrom} 0%, ${hero.cardGradTo} 100%)`,
        transform: transformStr,
        transition: tilt.active ? 'transform 60ms linear' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Matching character portrait filling the card window */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={portraitSrc}
          alt={spec.name}
          draggable={false}
          className={`w-full h-full object-cover object-top select-none pointer-events-none ${
            locked ? 'grayscale-[0.55] opacity-75' : ''
          }`}
          style={{
            transform: 'skewX(4deg) scale(1.12)',
            filter: skinFilter === 'none' ? undefined : skinFilter,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent" />
      </div>

      {/* Holographic foil sheen following cursor */}
      <div
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
        style={{
          opacity: tilt.active ? 0.34 : 0.1,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.18) 38%, rgba(255,255,255,0) 68%)`,
        }}
      />

      {/* Top rarity sheen & level / key / ability icon */}
      <div
        className="relative z-10 flex items-center justify-between px-1.5 pt-1"
        style={{ transform: 'skewX(4deg)' }}
      >
        <span
          className="px-1.5 py-0.5 rounded text-[10px] font-display font-extrabold uppercase tracking-wide text-slate-950 border border-slate-950/60 leading-none"
          style={{ backgroundColor: RARITY_BORDER[spec.rarity] }}
        >
          {locked ? 'LOCKED' : `LV ${level}`}
        </span>
        <div className="flex items-center gap-1">
          <span
            className="w-5 h-5 rounded bg-slate-950/90 border border-white/25 flex items-center justify-center"
            style={{ color: hero.accentHex }}
            title={hero.abilityName}
          >
            <AbilityIconGlyph icon={hero.abilityIcon} className="w-3 h-3" />
          </span>
          {spec.keyHint && size === 'sm' && (
            <span className="min-w-[18px] h-[18px] px-1 rounded bg-slate-950/90 text-[#facc15] border border-amber-300/60 font-display text-[11px] font-extrabold flex items-center justify-center leading-none">
              {spec.keyHint}
            </span>
          )}
          {show3DBadge && size !== 'sm' && (
            <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-amber-300 font-display text-[9px] font-extrabold uppercase leading-none">
              <Rotate3D className="w-2.5 h-2.5" />
              3D
            </span>
          )}
        </div>
      </div>

      {/* Lock overlay */}
      {locked && (
        <div
          className="relative z-10 flex-1 flex items-center justify-center"
          style={{ transform: 'skewX(4deg)' }}
        >
          <div className="p-2 rounded-full bg-slate-950/75 border border-amber-400/70">
            <Lock className="w-5 h-5 text-amber-300 drop-shadow" />
          </div>
        </div>
      )}

      {/* Bottom heavy nameplate */}
      <div className="relative z-10 bg-slate-950/95 px-1.5 py-1 text-white border-t border-white/10">
        <div
          className="font-display font-extrabold uppercase italic tracking-wide leading-none truncate"
          style={{
            fontSize: size === 'sm' ? 12 : size === 'lg' ? 18 : 15,
            transform: 'skewX(4deg)',
          }}
        >
          {spec.name}
        </div>
        {size !== 'sm' && (
          <div
            className="text-[10px] text-slate-300 leading-tight mt-0.5 truncate"
            style={{ transform: 'skewX(4deg)' }}
          >
            {hero.heroClass} · {spec.rarity.toUpperCase()}
          </div>
        )}
        {footer}
      </div>
    </button>
  );
}
