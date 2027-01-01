import type { FraggoHeroSpec } from '../game/roster';

interface HeroEmblemProps {
  hero: FraggoHeroSpec;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Original stylized geometric emblem for each FRAGGO hero card
 * (matches the sculpted 3D silhouette & color identity — zero emojis).
 */
export function HeroEmblem({ hero, size = 'md' }: HeroEmblemProps) {
  const px = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';

  return (
    <div
      className={`relative rounded-xl border-2 border-slate-950 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_3px_0_#020617] ${px}`}
      style={{
        background: `linear-gradient(145deg, ${hero.primaryHex} 0%, ${hero.secondaryHex} 100%)`,
      }}
    >
      <div
        className="pointer-events-none absolute -top-2 -right-2 w-8 h-8 rounded-full opacity-45 blur-sm"
        style={{ backgroundColor: hero.emissiveHex }}
      />
      <svg viewBox="0 0 48 48" className="w-[78%] h-[78%] relative z-10" aria-hidden="true">
        {hero.id === 'vex' && (
          <>
            <path d="M12 34 L18 12 L24 22 L30 10 L36 34 Z" fill={hero.accentHex} stroke="#020617" strokeWidth="2.5" />
            <path d="M16 24 H32" stroke={hero.emissiveHex} strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
        {hero.id === 'bastion' && (
          <>
            <path d="M24 7 L38 14 V27 C38 35 24 41 24 41 C24 41 10 35 10 27 V14 Z" fill={hero.accentHex} stroke="#020617" strokeWidth="2.5" />
            <rect x="16" y="20" width="16" height="5" rx="2" fill={hero.emissiveHex} />
          </>
        )}
        {hero.id === 'kestrel' && (
          <>
            <circle cx="24" cy="24" r="14" fill="none" stroke={hero.accentHex} strokeWidth="3" />
            <path d="M24 6 V16 M24 32 V42 M6 24 H16 M32 24 H42" stroke={hero.emissiveHex} strokeWidth="3" strokeLinecap="round" />
            <circle cx="24" cy="24" r="4" fill={hero.emissiveHex} />
          </>
        )}
        {hero.id === 'lyra' && (
          <>
            <circle cx="24" cy="24" r="13" fill="none" stroke={hero.emissiveHex} strokeWidth="3" />
            <path d="M24 14 V34 M14 24 H34" stroke={hero.accentHex} strokeWidth="5" strokeLinecap="round" />
          </>
        )}
        {hero.id === 'torque' && (
          <>
            <polygon points="24,6 39,15 39,33 24,42 9,33 9,15" fill="none" stroke={hero.accentHex} strokeWidth="3.5" />
            <circle cx="24" cy="24" r="7" fill={hero.emissiveHex} stroke="#020617" strokeWidth="2.5" />
            <path d="M24 10 V17 M24 31 V38 M12 18 L18 21 M30 27 L36 30" stroke={hero.accentHex} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {hero.id === 'pyrox' && (
          <>
            <path d="M24 7 C31 15 36 22 36 29 C36 36 30.5 41 24 41 C17.5 41 12 36 12 29 C12 22 17 15 24 7 Z" fill={hero.accentHex} stroke="#020617" strokeWidth="2.5" />
            <path d="M24 19 C28 24 29 28 29 31 C29 34.5 26.8 36 24 36 C21.2 36 19 34.5 19 31 C19 28 20 24 24 19 Z" fill={hero.primaryHex} />
          </>
        )}
        {hero.id === 'nyx' && (
          <>
            <path d="M6 28 L18 14 L24 23 L30 14 L42 28 L30 27 L24 38 L18 27 Z" fill={hero.emissiveHex} stroke="#020617" strokeWidth="2.2" />
            <circle cx="24" cy="23" r="3.5" fill={hero.accentHex} />
          </>
        )}
        {hero.id === 'orion' && (
          <>
            <polygon points="24,6 29,18 42,24 29,30 24,42 19,30 6,24 19,18" fill={hero.accentHex} stroke="#020617" strokeWidth="2.2" />
            <circle cx="24" cy="24" r="4.5" fill={hero.emissiveHex} />
          </>
        )}
      </svg>
    </div>
  );
}
