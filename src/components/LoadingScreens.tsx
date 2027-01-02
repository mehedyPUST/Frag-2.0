import React, { useEffect, useState } from 'react';
import { MATCH_MODE_META, MatchMode, heroById } from '../data/fraggoModels';
import { OutlinedFragText } from './FragPrimitives';

export const FirstLoadSplashOverlay: React.FC<{ onSkip: () => void }> = ({ onSkip }) => {
  const [pct, setPct] = useState(8);
  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const p = Math.min(100, Math.round(((performance.now() - start) / 1800) * 100));
      setPct(p);
    }, 50);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      onClick={onSkip}
      className="fixed inset-0 z-50 bg-[#061028] overflow-hidden cursor-pointer select-none flex flex-col justify-between"
    >
      <img
        src="/assets/fraggo/splash_first_load.jpg"
        alt="FRAGGO"
        className="absolute inset-0 w-full h-full object-cover animate-frag-ken-burns opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061028] via-[#061028]/25 to-[#061028]/60" />

      <div className="relative z-10 flex justify-between items-center p-5">
        <div className="px-3 py-1 rounded bg-[#061028]/80 border border-sky-400/40 text-[11px] font-bold tracking-widest uppercase text-sky-300">
          SOLARIS ARENA · OB43
        </div>
        <div className="text-[11px] font-bold tracking-wider uppercase text-white/75">
          Tap to skip
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center px-6 pb-10">
        <OutlinedFragText md className="text-6xl sm:text-7xl text-[#FFD426] leading-none">
          FRAGGO
        </OutlinedFragText>
        <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-sky-200 mt-1">
          4-Hero Squad Arena Shooter
        </p>

        <div className="mt-6 w-full max-w-md flex items-center gap-3">
          <div className="w-5 h-5 rotate-45 border-2 border-[#FFD426] bg-[#38BDF8]/30 animate-frag-spin-slow shrink-0" />
          <div className="flex-1 h-3 rounded-full bg-[#061028]/90 border-2 border-[#0A142B] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#22E5F6] via-[#FFD426] to-[#FF7A1A] transition-all duration-100"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-display font-black italic text-base text-[#FFD426] tabular-nums w-10 text-right">
            {pct}%
          </span>
        </div>
      </div>
    </div>
  );
};

export const PreMatchLoadingOverlay: React.FC<{
  mode: MatchMode;
  squadHeroIds: string[];
  playerHeroId: string;
  duelRivalHeroId?: string;
  secondsLeft: number;
  onCancel: () => void;
}> = ({ mode, squadHeroIds, playerHeroId, duelRivalHeroId, secondsLeft, onCancel }) => {
  const meta = MATCH_MODE_META[mode];
  const progress = Math.min(100, Math.max(0, ((4 - secondsLeft) / 4) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-[#061028] overflow-hidden flex flex-col justify-between">
      <img
        src="/assets/fraggo/splash_match_loading.jpg"
        alt="Loading Match"
        className="absolute inset-0 w-full h-full object-cover animate-frag-ken-burns opacity-75"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061028] via-[#061028]/45 to-[#061028]/75" />

      <div className="relative z-10 p-5 flex items-center justify-between">
        <div>
          <div
            className="text-xs font-black uppercase tracking-widest"
            style={{ color: meta.accent }}
          >
            Deploying to Arena
          </div>
          <OutlinedFragText md className="text-4xl text-white leading-none">
            {meta.label}
          </OutlinedFragText>
          <div className="text-xs text-sky-200/80 font-medium">{meta.subtitle}</div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg bg-[#061028]/85 border-2 border-red-400/60 text-xs font-bold uppercase tracking-wider text-red-200 hover:bg-red-900/40 cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {/* Deployed Lineup */}
      <div className="relative z-10 px-6 flex items-center justify-center">
        {mode === 'DUEL_1V1' ? (
          <div className="flex items-center gap-6">
            <LineupCard heroId={playerHeroId} label="YOU" accent="#22E5F6" />
            <OutlinedFragText md className="text-5xl text-[#FFD426]">
              VS
            </OutlinedFragText>
            <LineupCard heroId={duelRivalHeroId || 'ronin'} label="RIVAL" accent="#FF334B" />
          </div>
        ) : (
          <div className="flex items-center gap-3 flex-wrap justify-center">
            {squadHeroIds.slice(0, 4).map((hid) => (
              <LineupCard
                key={hid}
                heroId={hid}
                label={hid === playerHeroId ? 'LEAD' : 'SQUAD'}
                accent={hid === playerHeroId ? '#FFD426' : '#38BDF8'}
              />
            ))}
          </div>
        )}
      </div>

      {/* Loading Rail */}
      <div className="relative z-10 px-6 pb-8 flex flex-col items-center">
        <div className="w-full max-w-lg flex items-center gap-3">
          <div className="flex-1 h-3.5 rounded-full bg-[#061028]/90 border-2 border-[#0A142B] overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${progress}%`,
                background: `linear-gradient(90deg, ${meta.accent}, #FFD426)`,
              }}
            />
          </div>
          <OutlinedFragText className="text-2xl text-[#FFD426] tabular-nums w-12 text-right">
            {Math.max(1, Math.ceil(secondsLeft))}S
          </OutlinedFragText>
        </div>
        <div className="text-[11px] text-white/70 font-semibold mt-2 uppercase tracking-wider">
          Win streak rewards: 1 Win = Common (3H) · 2 Wins = Rare (6H) · 3 Wins = Legendary (12H)
        </div>
      </div>
    </div>
  );
};

const LineupCard: React.FC<{ heroId: string; label: string; accent: string }> = ({ heroId, label, accent }) => {
  const hero = heroById(heroId);
  return (
    <div
      className="w-24 sm:w-28 rounded-xl overflow-hidden border-2 bg-[#0B1E44]/95 shadow-2xl"
      style={{ borderColor: accent }}
    >
      <div className="h-24 sm:h-28 relative overflow-hidden">
        <img src={hero.portraitUrl} alt={hero.name} className="w-full h-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061028] via-transparent to-transparent" />
        <span
          className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-black text-[#061028]"
          style={{ background: accent }}
        >
          {label}
        </span>
      </div>
      <div className="py-1.5 text-center font-display font-black italic text-sm text-white frag-stroke-sm">
        {hero.name}
      </div>
    </div>
  );
};
