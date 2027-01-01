import { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Gem,
  Gift,
  Lock,
  Shield,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  HERO_SKINS,
  getLevelBonus,
  getUpgradeCost,
  type HeroClassId,
  type HeroSkinDef,
  type HeroSpec,
} from '../game/types';
import { HeroModelViewer } from './HeroModelViewer';

interface HeroInspectorModalProps {
  spec: HeroSpec;
  level: number;
  coins: number;
  gems: number;
  wins: number;
  isEquipped: boolean;
  unlockedSkinIds: string[];
  equippedSkinId: string;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEquip?: (id: HeroClassId) => void;
  onUpgrade?: (id: HeroClassId) => void;
  onEquipSkin?: (heroId: HeroClassId, skinId: string) => void;
  onUnlockSkin?: (heroId: HeroClassId, skin: HeroSkinDef) => void;
  onOpenGiftCodes?: () => void;
}

const RARITY_STYLE: Record<HeroSpec['rarity'], { bg: string; label: string }> = {
  common: { bg: '#38bdf8', label: 'COMMON' },
  rare: { bg: '#fb923c', label: 'RARE' },
  epic: { bg: '#c084fc', label: 'EPIC' },
  legendary: { bg: '#facc15', label: 'LEGENDARY' },
};

export function HeroInspectorModal({
  spec,
  level,
  coins,
  gems,
  wins,
  isEquipped,
  unlockedSkinIds,
  equippedSkinId,
  onClose,
  onPrev,
  onNext,
  onEquip,
  onUpgrade,
  onEquipSkin,
  onUnlockSkin,
  onOpenGiftCodes,
}: HeroInspectorModalProps) {
  const skinList = spec.hasGun ? HERO_SKINS[spec.id as HeroClassId] : [];
  const [previewSkinId, setPreviewSkinId] = useState<string>(equippedSkinId || 'default');

  useEffect(() => {
    setPreviewSkinId(equippedSkinId || 'default');
  }, [spec.id, equippedSkinId]);

  const previewSkin = skinList.find((s) => s.id === previewSkinId) ?? skinList[0] ?? null;
  const isPreviewUnlocked = !previewSkin || unlockedSkinIds.includes(previewSkin.id);
  const isPreviewEquipped = Boolean(previewSkin && previewSkin.id === equippedSkinId);

  const bonus = getLevelBonus(level);
  const cost = getUpgradeCost(level);
  const canUpgrade = spec.hasGun && coins >= cost;
  const rarityInfo = RARITY_STYLE[spec.rarity];

  const stats = spec.hasGun
    ? [
        { label: 'Health', value: Math.round(spec.maxHp * bonus), max: 320, color: '#22c55e' },
        { label: 'Damage', value: Math.round(spec.damage * bonus * Math.max(1, spec.pellets)), max: 110, color: '#ef4444' },
        { label: 'Speed', value: Math.round(spec.speed * 10), max: 140, color: '#38bdf8' },
        { label: 'Fire Rate', value: Math.round(spec.fireRate * 10), max: 90, color: '#facc15' },
        { label: 'Range', value: spec.range, max: 120, color: '#c084fc' },
      ]
    : [
        { label: 'Health', value: spec.maxHp, max: 320, color: '#22c55e' },
        { label: 'Speed', value: Math.round(spec.speed * 10), max: 140, color: '#38bdf8' },
      ];

  const canAffordSkin = (s: HeroSkinDef) => {
    if (s.unlockType === 'free') return true;
    if (s.unlockType === 'coins') return coins >= (s.cost ?? 0);
    if (s.unlockType === 'gems') return gems >= (s.cost ?? 0);
    if (s.unlockType === 'event') return wins >= (s.eventWinsReq ?? 1);
    return false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.88)' }}
    >
      <div
        className="relative w-full max-w-4xl rounded-3xl border-[4px] border-slate-950 overflow-hidden shadow-[0_14px_0_rgba(15,23,42,0.95)] flex flex-col md:flex-row"
        style={{
          background: `linear-gradient(135deg, ${(previewSkin?.auraHex ?? spec.cardGradFrom)}38 0%, #0f172a 48%, #020617 100%)`,
          maxHeight: '92vh',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-30 w-10 h-10 rounded-xl bg-slate-950 hover:bg-slate-800 border-2 border-slate-700 text-white flex items-center justify-center cursor-pointer"
          aria-label="Close inspector"
        >
          <X className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-xl bg-slate-950/90 hover:bg-amber-400 hover:text-slate-950 border-2 border-slate-700 text-white flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Previous hero"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={onNext}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-xl bg-slate-950/90 hover:bg-amber-400 hover:text-slate-950 border-2 border-slate-700 text-white flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Next hero"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* LEFT: Real Cutout 360° Showcase with Live Skin Preview */}
        <div className="relative flex-1 min-h-[280px] md:min-h-[450px] flex flex-col items-center justify-center p-4 bg-gradient-to-b from-sky-900/35 to-slate-950/75 border-b-[3px] md:border-b-0 md:border-r-[3px] border-slate-950">
          <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
            <span
              className="px-2.5 py-0.5 rounded-lg text-[11px] font-display font-extrabold uppercase tracking-wider text-slate-950 border-2 border-slate-950"
              style={{ backgroundColor: rarityInfo.bg }}
            >
              {rarityInfo.label}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-display font-extrabold uppercase tracking-wider bg-slate-950/90 text-white border-2 border-slate-700">
              {spec.role}
            </span>
            {previewSkin && (
              <span
                className="px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold uppercase bg-slate-950/90 border border-white/25"
                style={{ color: previewSkin.auraHex }}
              >
                {previewSkin.name}
              </span>
            )}
          </div>

          <HeroModelViewer
            spec={spec}
            level={level}
            className="w-full h-[250px] md:h-[360px]"
            showControls={true}
            showWeapon={spec.hasGun}
            skinFilter={previewSkin?.cssFilter ?? 'none'}
          />

          {/* SKINS WARDROBE SELECTOR */}
          {spec.hasGun && skinList.length > 0 && (
            <div className="relative z-20 mt-2 flex items-center justify-center gap-2 flex-wrap">
              {skinList.map((s) => {
                const owned = unlockedSkinIds.includes(s.id);
                const selected = previewSkin?.id === s.id;
                const activeEq = equippedSkinId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setPreviewSkinId(s.id)}
                    className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border-2 font-display text-[11px] font-extrabold uppercase cursor-pointer transition-transform ${
                      selected
                        ? 'border-amber-400 bg-slate-900 scale-105 text-white'
                        : 'border-slate-700 bg-slate-950/85 text-slate-300 hover:border-white/50'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                      style={{ backgroundColor: s.auraHex }}
                    />
                    <span className="whitespace-nowrap">{s.name}</span>
                    {!owned ? (
                      <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                    ) : activeEq ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}

          {!spec.hasGun && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-950/95 border-2 border-rose-500 text-rose-200 text-xs font-display font-extrabold uppercase tracking-wider whitespace-nowrap">
              <Lock className="w-3.5 h-3.5" />
              <span>Gallery Only · No Gun</span>
            </div>
          )}
        </div>

        {/* RIGHT: Info, Skin Unlock Action, Weapon, Stats & Equip */}
        <div className="w-full md:w-[365px] p-5 flex flex-col justify-between gap-3.5 overflow-y-auto text-white pr-12">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-4xl font-extrabold italic uppercase leading-none frag-text-stroke">
                {spec.name}
              </h2>
              {spec.hasGun && (
                <span className="font-display text-xl font-extrabold text-amber-300 shrink-0">
                  LV {level}
                </span>
              )}
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mt-1">
              {spec.title}
            </div>
            <p className="text-xs text-slate-200 mt-2 leading-snug">{spec.bio}</p>

            {/* Previewed Skin Action Box */}
            {spec.hasGun && previewSkin && (
              <div className="mt-3 p-2.5 rounded-xl bg-slate-900/95 border-2 border-slate-700 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Skin Wardrobe</span>
                  </div>
                  <div className="font-display text-sm font-extrabold uppercase truncate">
                    {previewSkin.name}
                  </div>
                </div>
                {isPreviewUnlocked ? (
                  <button
                    type="button"
                    disabled={isPreviewEquipped}
                    onClick={() => onEquipSkin?.(spec.id as HeroClassId, previewSkin.id)}
                    className={`px-3 py-1.5 rounded-lg border-2 border-slate-950 font-display text-xs font-extrabold uppercase whitespace-nowrap cursor-pointer disabled:cursor-default ${
                      isPreviewEquipped
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    }`}
                  >
                    {isPreviewEquipped ? 'Equipped' : 'Equip Skin'}
                  </button>
                ) : previewSkin.unlockType === 'code' ? (
                  <button
                    type="button"
                    onClick={() => onOpenGiftCodes?.()}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-b from-amber-300 to-orange-500 hover:brightness-105 text-slate-950 border-2 border-slate-950 font-display text-xs font-extrabold uppercase whitespace-nowrap cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Code: {previewSkin.codeName}</span>
                  </button>
                ) : previewSkin.unlockType === 'event' ? (
                  <button
                    type="button"
                    disabled={!canAffordSkin(previewSkin)}
                    onClick={() => onUnlockSkin?.(spec.id as HeroClassId, previewSkin)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-slate-950 font-display text-xs font-extrabold uppercase whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      canAffordSkin(previewSkin)
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{canAffordSkin(previewSkin) ? 'Claim Free!' : `${wins}/${previewSkin.eventWinsReq} Win`}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAffordSkin(previewSkin)}
                    onClick={() => onUnlockSkin?.(spec.id as HeroClassId, previewSkin)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-slate-950 font-display text-xs font-extrabold uppercase whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      canAffordSkin(previewSkin)
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {previewSkin.unlockType === 'gems' ? (
                      <Gem className="w-3.5 h-3.5 text-fuchsia-600" />
                    ) : (
                      <Coins className="w-3.5 h-3.5" />
                    )}
                    <span>{previewSkin.cost}</span>
                  </button>
                )}
              </div>
            )}

            {/* Weapon & Ability Strip */}
            <div className="mt-3 grid grid-cols-1 gap-2">
              <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900/90 border-2 border-slate-800">
                {spec.assets.gun ? (
                  <img
                    src={spec.assets.gun}
                    alt={spec.weaponName}
                    className="w-14 h-10 object-contain rounded bg-slate-950/70 p-1 shrink-0"
                    draggable={false}
                  />
                ) : (
                  <div className="w-11 h-10 rounded bg-slate-950 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-amber-300">Primary Weapon</div>
                  <div className="font-display text-base font-extrabold uppercase leading-tight truncate">
                    {spec.weaponName}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900/90 border-2 border-slate-800">
                <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/60 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-amber-400" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-amber-300">{spec.abilityName}</div>
                  <div className="text-[11px] text-slate-300 leading-tight">{spec.abilityDesc}</div>
                </div>
              </div>
            </div>

            {/* Stat Bars */}
            <div className="mt-3 flex flex-col gap-1.5">
              {stats.map((st) => {
                const pct = Math.max(8, Math.min(100, (st.value / st.max) * 100));
                return (
                  <div key={st.label}>
                    <div className="flex justify-between text-[10px] font-bold uppercase mb-0.5">
                      <span className="text-slate-300">{st.label}</span>
                      <span className="tabular-nums text-white">{st.value}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 border border-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: st.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Actions */}
          {spec.hasGun ? (
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onEquip?.(spec.id as HeroClassId)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase shadow-[0_4px_0_#0f172a] cursor-pointer ${
                  isEquipped
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                }`}
              >
                {isEquipped && <Check className="w-5 h-5" />}
                <span>{isEquipped ? 'Active Lead' : 'Select Lead'}</span>
              </button>
              <button
                type="button"
                onClick={() => onUpgrade?.(spec.id as HeroClassId)}
                disabled={!canUpgrade}
                className={`flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl border-[3px] border-slate-950 font-display text-lg font-extrabold uppercase shadow-[0_4px_0_#0f172a] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap ${
                  canUpgrade
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                <ArrowUpCircle className="w-4 h-4" />
                <span>{cost}</span>
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-900 border-2 border-slate-700 text-center text-xs font-bold text-slate-300">
              Locked from shooter matches because this character does not wield a gun in the artwork.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
