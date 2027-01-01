import type { FraggoHeroSpec } from '../game/roster';
import { RARITY_COLORS } from '../game/roster';

interface HeroEmblemProps {
  hero: FraggoHeroSpec;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Character portrait frame displaying each hero's exact matching reference
 * portrait artwork (1:1 synchronized with the sculpted 3D hero model).
 */
export function HeroEmblem({ hero, size = 'md' }: HeroEmblemProps) {
  const px = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-20 h-20' : 'w-12 h-12';
  const rarity = RARITY_COLORS[hero.rarity];

  return (
    <div
      className={`relative rounded-xl border-2 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_3px_0_#020617] ${px}`}
      style={{
        borderColor: rarity.hex,
        background: `linear-gradient(145deg, ${hero.cardGradFrom} 0%, ${hero.cardGradTo} 100%)`,
      }}
    >
      {hero.portraitCrop ? (
        <div
          role="img"
          aria-label={hero.name}
          className="w-full h-full select-none pointer-events-none"
          style={{
            backgroundImage: `url(${hero.portraitUrl})`,
            backgroundSize: hero.portraitCrop.size,
            backgroundPosition: `${hero.portraitCrop.x} ${hero.portraitCrop.y}`,
            backgroundRepeat: 'no-repeat',
          }}
        />
      ) : (
        <img
          src={hero.portraitUrl}
          alt={hero.name}
          className="w-full h-full object-cover object-top select-none pointer-events-none"
          draggable={false}
        />
      )}
    </div>
  );
}
