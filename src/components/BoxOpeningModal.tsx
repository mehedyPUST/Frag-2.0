import React, { useEffect, useMemo, useState } from 'react';
import {
  CHEST_TIERS,
  ChestRewardRoll,
  RARITY_COLOR,
  heroById,
} from '../data/fraggoModels';
import { fraggoAudio } from '../audio/fraggoAudio';
import { BoxGraphic, FragButton, OutlinedFragText } from './FragPrimitives';

type OpenPhase = 'SEALED' | 'CRACK_1' | 'CRACK_2' | 'BURST' | 'REVEAL' | 'SUMMARY';

interface RevealItem {
  id: string;
  kind: 'COINS' | 'GEMS' | 'GIFTS' | 'CARD';
  title: string;
  subtitle: string;
  amount: number;
  rarity: string;
  accent: string;
  heroId?: string;
}

interface BoxOpeningModalProps {
  reward: ChestRewardRoll;
  onCollect: () => void;
}

export const BoxOpeningModal: React.FC<BoxOpeningModalProps> = ({ reward, onCollect }) => {
  const cfg = CHEST_TIERS[reward.tier];
  const [phase, setPhase] = useState<OpenPhase>('SEALED');
  const [shakeKey, setShakeKey] = useState(0);
  const [revealIdx, setRevealIdx] = useState(0);

  const items: RevealItem[] = useMemo(() => {
    const list: RevealItem[] = [
      {
        id: 'coins',
        kind: 'COINS',
        title: 'COINS',
        subtitle: `${cfg.coinsMin}–${cfg.coinsMax} ${cfg.shortTitle} DROP`,
        amount: reward.coins,
        rarity: reward.tier,
        accent: '#FFD426',
      },
    ];
    if (reward.gems > 0) {
      list.push({
        id: 'gems',
        kind: 'GEMS',
        title: 'GEMS',
        subtitle: 'BONUS CURRENCY',
        amount: reward.gems,
        rarity: 'RARE',
        accent: '#22E5F6',
      });
    }
    if (reward.gifts > 0) {
      list.push({
        id: 'gifts',
        kind: 'GIFTS',
        title: 'GIFTS',
        subtitle: 'EVENT PROGRESS',
        amount: reward.gifts,
        rarity: 'EPIC',
        accent: '#FF4DA6',
      });
    }
    reward.cards.forEach((c, i) => {
      const hero = heroById(c.heroId);
      list.push({
        id: `card_${c.heroId}_${i}`,
        kind: 'CARD',
        title: hero.name,
        subtitle: `${hero.role} · ${hero.weaponName}`,
        amount: c.amount,
        rarity: c.rarity,
        accent: RARITY_COLOR[c.rarity],
        heroId: c.heroId,
      });
    });
    return list;
  }, [reward, cfg]);

  const confetti = useMemo(() => {
    const colors = [cfg.glowHex, '#FFD426', '#FFFFFF', '#FF4DA6', '#22E5F6', '#9AF21D'];
    return Array.from({ length: 34 }, (_, i) => {
      const ang = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const dist = 140 + Math.random() * 210;
      return {
        id: i,
        dx: `${Math.round(Math.cos(ang) * dist)}px`,
        dy: `${Math.round(Math.sin(ang) * dist - 40)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 720)}deg`,
        color: colors[i % colors.length],
        size: 8 + Math.round(Math.random() * 10),
        delay: `${(Math.random() * 0.1).toFixed(2)}s`,
      };
    });
  }, [cfg.glowHex]);

  // Auto-advance from BURST to first card reveal
  useEffect(() => {
    if (phase !== 'BURST') return;
    const t = window.setTimeout(() => {
      setRevealIdx(0);
      setPhase('REVEAL');
      fraggoAudio.playCardReveal(items[0]?.rarity ?? 'COMMON');
    }, 820);
    return () => window.clearTimeout(t);
  }, [phase, items]);

  const handleStageTap = () => {
    if (phase === 'SEALED') {
      setPhase('CRACK_1');
      setShakeKey((k) => k + 1);
      fraggoAudio.playBoxTap(1);
    } else if (phase === 'CRACK_1') {
      setPhase('CRACK_2');
      setShakeKey((k) => k + 1);
      fraggoAudio.playBoxTap(2);
    } else if (phase === 'CRACK_2') {
      setPhase('BURST');
      fraggoAudio.playBoxBurst(reward.tier);
    } else if (phase === 'REVEAL') {
      if (revealIdx < items.length - 1) {
        const nextIdx = revealIdx + 1;
        setRevealIdx(nextIdx);
        fraggoAudio.playCardReveal(items[nextIdx].rarity);
      } else {
        setPhase('SUMMARY');
        fraggoAudio.playVictory();
      }
    }
  };

  const currentItem = items[revealIdx];
  const remainingAfterCurrent = Math.max(0, items.length - 1 - revealIdx);
  const tapsLeft = phase === 'SEALED' ? 3 : phase === 'CRACK_1' ? 2 : phase === 'CRACK_2' ? 1 : 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden select-none"
      style={{
        background: `radial-gradient(circle at 50% 45%, ${cfg.primaryHex}CC 0%, #0A142B 58%, #040918 100%)`,
      }}
      onClick={phase === 'SUMMARY' || phase === 'BURST' ? undefined : handleStageTap}
    >
      {/* Spinning conic light rays */}
      <div
        className="pointer-events-none absolute w-[160vmax] h-[160vmax] opacity-25 animate-rays-spin"
        style={{
          background: `repeating-conic-gradient(from 0deg, ${cfg.glowHex} 0deg 12deg, transparent 12deg 30deg)`,
        }}
      />

      {/* Burst flash explosion */}
      {phase === 'BURST' && (
        <div
          className="pointer-events-none absolute w-80 h-80 rounded-full"
          style={{
            background: `radial-gradient(circle, #FFFFFF 0%, ${cfg.glowHex} 45%, transparent 75%)`,
            animation: 'box-explode-flash 0.78s ease-out forwards',
          }}
        />
      )}

      {/* Confetti burst */}
      {(phase === 'BURST' || phase === 'REVEAL') && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          {confetti.map((c) => (
            <div
              key={`${c.id}_${phase}`}
              style={
                {
                  position: 'absolute',
                  width: c.size,
                  height: c.size * 0.6,
                  borderRadius: 2,
                  background: c.color,
                  '--dx': c.dx,
                  '--dy': c.dy,
                  '--rot': c.rot,
                  animation: `confetti-fall 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${c.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Top Header */}
      <div className="absolute top-5 inset-x-6 flex items-center justify-between z-20">
        <div className="flex flex-col">
          <span
            className="text-xs font-black uppercase tracking-[0.22em]"
            style={{ color: cfg.glowHex }}
          >
            {cfg.unlockLabel} · {cfg.rarityLabel} BOX
          </span>
          <OutlinedFragText md className="text-3xl sm:text-4xl text-white leading-none">
            {cfg.title}
          </OutlinedFragText>
        </div>

        {(phase === 'SEALED' || phase === 'CRACK_1' || phase === 'CRACK_2' || phase === 'REVEAL') && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPhase('SUMMARY');
              fraggoAudio.playVictory();
            }}
            className="px-4 py-1.5 rounded-lg bg-[#061028]/75 border border-white/25 text-xs font-bold uppercase tracking-wider text-white/85 hover:text-white cursor-pointer"
          >
            Skip
          </button>
        )}
      </div>

      {/* Main Animated Stage */}
      {(phase === 'SEALED' || phase === 'CRACK_1' || phase === 'CRACK_2' || phase === 'BURST') && (
        <div className="relative z-10 flex flex-col items-center cursor-pointer">
          <div
            key={`${phase}_${shakeKey}`}
            className={
              phase === 'SEALED'
                ? 'animate-box-float'
                : phase === 'CRACK_1'
                  ? 'animate-box-shake-1'
                  : phase === 'CRACK_2'
                    ? 'animate-box-shake-2'
                    : 'scale-115 transition-transform duration-300'
            }
          >
            <BoxGraphic
              tier={reward.tier}
              size={220}
              open={phase === 'BURST'}
              crackStage={phase === 'CRACK_1' ? 1 : phase === 'CRACK_2' ? 2 : 0}
              glowing
            />
          </div>

          {phase !== 'BURST' && (
            <div className="mt-6 flex flex-col items-center gap-3">
              {/* 3 Tap Pips */}
              <div className="flex items-center gap-2">
                {[3, 2, 1].map((n) => {
                  const hit = tapsLeft < n;
                  return (
                    <div
                      key={n}
                      className="w-8 h-2.5 rounded-full border-2 border-[#0A142B] transition-all"
                      style={{
                        background: hit ? cfg.glowHex : 'rgba(6,16,40,0.75)',
                        boxShadow: hit ? `0 0 12px ${cfg.glowHex}` : 'none',
                      }}
                    />
                  );
                })}
              </div>

              <OutlinedFragText md className="text-3xl text-[#FFD426] animate-pulse">
                {phase === 'SEALED' ? 'TAP TO OPEN!' : phase === 'CRACK_1' ? 'KEEP TAPPING!' : 'ONE MORE TAP!'}
              </OutlinedFragText>
              <span className="text-xs font-semibold text-white/75 uppercase tracking-wider">
                {cfg.dropSummary}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Sequential One-by-One Card Reveal (video style!) */}
      {phase === 'REVEAL' && currentItem && (
        <div className="relative z-10 flex flex-col items-center cursor-pointer">
          {/* Opened mini box anchor below */}
          <div
            key={currentItem.id}
            className="animate-reward-pop flex flex-col items-center"
          >
            <div
              className="relative w-64 sm:w-72 rounded-2xl border-4 p-5 flex flex-col items-center shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
              style={{
                borderColor: currentItem.accent,
                background:
                  currentItem.kind === 'CARD' && currentItem.heroId
                    ? `linear-gradient(160deg, ${heroById(currentItem.heroId).gradFrom}, #061028 75%)`
                    : 'linear-gradient(160deg, #10244E, #061028)',
                boxShadow: `0 0 42px ${currentItem.accent}66`,
              }}
            >
              <span
                className="px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-widest text-[#061028]"
                style={{ background: currentItem.accent }}
              >
                {currentItem.kind === 'CARD' ? `${currentItem.rarity} HERO CARD` : currentItem.rarity}
              </span>

              {currentItem.kind === 'CARD' && currentItem.heroId ? (
                <div className="mt-4 w-36 h-36 rounded-xl overflow-hidden border-3 border-white/60 shadow-xl">
                  <img
                    src={heroById(currentItem.heroId).portraitUrl}
                    alt={currentItem.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ) : (
                <div
                  className="mt-5 w-28 h-28 rounded-full flex items-center justify-center border-4 text-6xl shadow-xl"
                  style={{
                    borderColor: currentItem.accent,
                    background: `${currentItem.accent}25`,
                    color: currentItem.accent,
                  }}
                >
                  {currentItem.kind === 'COINS' ? '●' : currentItem.kind === 'GEMS' ? '◆' : '★'}
                </div>
              )}

              <OutlinedFragText md className="text-4xl text-white mt-4 leading-none text-center">
                {currentItem.kind === 'CARD' ? currentItem.title : `+${currentItem.amount.toLocaleString()}`}
              </OutlinedFragText>

              <div
                className="font-display font-black italic text-2xl mt-1 frag-stroke-sm"
                style={{ color: currentItem.accent }}
              >
                {currentItem.kind === 'CARD' ? `×${currentItem.amount} CARDS` : currentItem.title}
              </div>

              <div className="text-[11px] font-semibold text-white/75 mt-1 text-center">
                {currentItem.subtitle}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="px-4 py-1.5 rounded-full bg-[#061028]/85 border-2 border-[#FFD426]/60 text-xs font-black uppercase tracking-wider text-[#FFD426]">
              {remainingAfterCurrent > 0 ? `${remainingAfterCurrent} MORE LEFT · TAP` : 'TAP FOR SUMMARY'}
            </div>
          </div>
        </div>
      )}

      {/* Full Rewards Summary */}
      {phase === 'SUMMARY' && (
        <div
          className="relative z-20 w-full max-w-2xl mx-4 rounded-2xl border-4 bg-[#0B1E44]/95 p-6 shadow-2xl flex flex-col items-center animate-reward-pop"
          style={{ borderColor: cfg.glowHex }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-3 mb-4">
            <BoxGraphic tier={reward.tier} size={74} open glowing />
            <div>
              <span className="text-xs font-black uppercase tracking-widest" style={{ color: cfg.glowHex }}>
                {cfg.title} Opened!
              </span>
              <OutlinedFragText md className="block text-4xl text-white leading-none">
                All Rewards
              </OutlinedFragText>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full my-2">
            {items.map((it) => (
              <div
                key={it.id}
                className="rounded-xl border-2 p-3 flex flex-col items-center text-center bg-[#061028]/85"
                style={{ borderColor: it.accent }}
              >
                {it.kind === 'CARD' && it.heroId ? (
                  <img
                    src={heroById(it.heroId).portraitUrl}
                    alt={it.title}
                    className="w-16 h-16 rounded-lg object-cover object-top border border-white/40"
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-3xl border-2"
                    style={{ borderColor: it.accent, color: it.accent, background: `${it.accent}22` }}
                  >
                    {it.kind === 'COINS' ? '●' : it.kind === 'GEMS' ? '◆' : '★'}
                  </div>
                )}
                <div className="font-display font-black italic text-xl text-white leading-tight mt-2 tabular-nums">
                  {it.kind === 'CARD' ? `×${it.amount}` : `+${it.amount.toLocaleString()}`}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wide" style={{ color: it.accent }}>
                  {it.title}
                </div>
                <div className="text-[9px] text-white/60 uppercase">{it.rarity}</div>
              </div>
            ))}
          </div>

          <FragButton variant="gold" size="lg" shimmer onClick={onCollect} className="mt-5 w-full max-w-xs">
            Collect Rewards
          </FragButton>
        </div>
      )}
    </div>
  );
};
