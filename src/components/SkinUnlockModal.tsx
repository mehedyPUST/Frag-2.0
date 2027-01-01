import { Check, Sparkles, X } from 'lucide-react';
import type { HeroClassId, HeroSkinDef, HeroSpec } from '../game/types';

interface SkinUnlockModalProps {
  heroSpec: HeroSpec;
  skin: HeroSkinDef;
  bonusText?: string;
  onEquip: (heroId: HeroClassId, skinId: string) => void;
  onClose: () => void;
}

const RARITY_COLOR: Record<HeroSkinDef['rarity'], string> = {
  common: '#38bdf8',
  rare: '#fb923c',
  epic: '#c084fc',
  legendary: '#facc15',
};

export function SkinUnlockModal({
  heroSpec,
  skin,
  bonusText,
  onEquip,
  onClose,
}: SkinUnlockModalProps) {
  const accent = RARITY_COLOR[skin.rarity];
  const imgSrc = heroSpec.assets.front ?? heroSpec.assets.art;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.9)' }}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border-[4px] border-slate-950 p-6 text-center text-white overflow-hidden shadow-[0_14px_0_#020617]"
        style={{
          background: `radial-gradient(circle at 50% 35%, ${skin.auraHex}55 0%, #0f172a 58%, #020617 100%)`,
        }}
      >
        {/* Starburst backdrop */}
        <div
          className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[360px] h-[360px] rounded-full opacity-25"
          style={{
            background: `repeating-conic-gradient(${accent} 0deg 14deg, transparent 14deg 30deg)`,
          }}
        />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-xl bg-slate-950/90 hover:bg-slate-800 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
          aria-label="Close unlock modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/90 border-2 border-amber-400 text-amber-300 font-display text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Skin Unlocked!</span>
          </div>

          <h2 className="mt-2 font-display text-4xl font-extrabold italic uppercase text-white frag-text-stroke leading-none">
            {skin.name}
          </h2>
          <div className="mt-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <span className="text-sky-300">{heroSpec.name}</span>
            <span
              className="px-2 py-0.5 rounded text-slate-950 font-display font-extrabold border border-slate-950"
              style={{ backgroundColor: accent }}
            >
              {skin.rarity}
            </span>
          </div>

          {/* Real extracted PNG cutout styled with the newly unlocked skin */}
          <div className="relative my-4 flex items-end justify-center h-[235px]">
            <div
              className="pointer-events-none absolute bottom-2 w-40 h-10 rounded-[50%] blur-md opacity-75"
              style={{ backgroundColor: skin.auraHex }}
            />
            <img
              src={imgSrc}
              alt={`${heroSpec.name} ${skin.name}`}
              draggable={false}
              className="relative z-10 h-[225px] w-auto object-contain select-none"
              style={{
                filter: `${skin.cssFilter === 'none' ? '' : skin.cssFilter + ' '}drop-shadow(0 10px 18px rgba(0,0,0,0.75)) drop-shadow(0 0 18px ${skin.auraHex})`,
                animation: 'hero-breathe 2.4s ease-in-out infinite',
              }}
            />
          </div>

          {bonusText && (
            <div className="mb-4 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-extrabold uppercase">
              {bonusText}
            </div>
          )}

          <div className="w-full flex gap-2.5">
            <button
              type="button"
              onClick={() => onEquip(heroSpec.id as HeroClassId, skin.id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#f59e0b] hover:brightness-105 text-slate-950 border-[3px] border-slate-950 font-display text-2xl font-extrabold italic uppercase shadow-[0_5px_0_#020617] cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Equip Now</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border-[3px] border-slate-950 font-display text-lg font-extrabold uppercase shadow-[0_5px_0_#020617] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
