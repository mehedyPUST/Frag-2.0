import React from 'react';
import { Award, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ArenaMatchResult,
  Team,
  heroById,
} from '../data/fraggoModels';
import { MatchHudSnapshot } from '../game/arenaEngine';
import { FragButton, HeroImg, OutlinedText } from './FragComponents';

export const TacticalRadar: React.FC<{ snap: MatchHudSnapshot }> = ({ snap }) => {
  const w = 88;
  const h = 112;
  return (
    <div
      className="relative rounded-xl border-2 border-[#38BDF8]/50 bg-[#061028]/82 overflow-hidden shadow-lg"
      style={{ width: w, height: h }}
    >
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#38BDF8]/25" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-[#38BDF8]/25" />
      {snap.radarBlips.map((b) => {
        const px = ((b.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * w;
        const py = ((b.z + ARENA_HALF_L) / (ARENA_HALF_L * 2)) * h;
        const size = b.isPlayer ? 8 : b.kind === 'core' ? 9 : b.kind === 'bunker' ? 7 : 5.5;
        const col = b.isPlayer
          ? '#FFD426'
          : b.team === Team.BLUE
            ? '#38BDF8'
            : '#FF334B';
        return (
          <div
            key={b.id}
            style={{
              left: px - size / 2,
              top: py - size / 2,
              width: size,
              height: size,
              backgroundColor: col,
              borderRadius: b.kind === 'bunker' || b.kind === 'core' ? 2 : 999,
            }}
            className="absolute border border-[#0A142B]"
          />
        );
      })}
    </div>
  );
};

export const ScopeAdsOverlay: React.FC<{ scopeType: 'none' | 'reddot' | 'scope'; visible: boolean }> = ({
  scopeType,
  visible,
}) => {
  if (!visible || scopeType === 'none') return null;
  if (scopeType === 'scope') {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(circle at center, transparent 27%, rgba(3,8,18,0.96) 41%)',
          }}
        />
        <div className="relative w-64 h-64 rounded-full border-2 border-[#38BDF8]/80 flex items-center justify-center">
          <div className="absolute inset-x-0 top-1/2 h-px bg-[#38BDF8]/70" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-[#38BDF8]/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#FF334B] shadow-[0_0_8px_#FF334B]" />
          <div className="absolute bottom-3 text-[10px] font-black tracking-widest text-[#38BDF8]">4.0x RAIL OPTIC</div>
        </div>
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <div className="w-24 h-24 rounded-full border border-[#38BDF8]/40 flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-[#FF334B] shadow-[0_0_10px_#FF334B]" />
      </div>
    </div>
  );
};

export const ScoreboardOverlay: React.FC<{ snap: MatchHudSnapshot; onClose: () => void }> = ({ snap, onClose }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#061028]/78 p-3" onClick={onClose}>
    <div className="w-full max-w-xl rounded-2xl border-2 border-[#38BDF8]/60 bg-[#0B1E44] p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-white/15 pb-2 mb-3">
        <OutlinedText className="text-2xl text-[#FFD426]">Match Scoreboard</OutlinedText>
        <div className="font-display font-black text-xl tabular-nums">
          <span className="text-[#38BDF8]">{snap.blueScore}</span>
          <span className="mx-2 text-white/40">—</span>
          <span className="text-[#FF334B]">{snap.redScore}</span>
        </div>
      </div>
      <div className="space-y-1.5">
        {snap.scoreboard.map((e) => (
          <div
            key={e.id}
            className={`rounded-lg px-3 py-1.5 flex items-center gap-2.5 text-xs border ${
              e.isPlayer ? 'border-[#FFD426] bg-[#172f61]' : 'border-white/10 bg-[#061028]/70'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${e.team === Team.BLUE ? 'bg-[#38BDF8]' : 'bg-[#FF334B]'}`} />
            <span className="font-bold flex-1">{e.name} {e.isPlayer ? '(YOU)' : ''}</span>
            <span className="text-[#2EE8A5] font-black tabular-nums">{e.kills} K</span>
            <span className="text-[#FF5C8A] font-black tabular-nums">{e.deaths} D</span>
            <span className="text-[#FFD426] font-bold tabular-nums w-16 text-right">{e.damage} DMG</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const PauseOverlay: React.FC<{ onResume: () => void; onLobby: () => void }> = ({ onResume, onLobby }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#061028]/80 p-4">
    <div className="w-full max-w-xs rounded-2xl border-2 border-[#FFD426] bg-[#0B1E44] p-5 text-center space-y-3 shadow-2xl">
      <OutlinedText className="text-3xl text-[#FFD426]">Paused</OutlinedText>
      <div className="text-xs text-sky-200/80 space-y-1">
        <div>WASD Move · Mouse/Drag Look · Space Jump</div>
        <div>Click/F Fire · E/RClick Aim · Shift Sprint · C Crouch</div>
        <div>V Ability · Q Ultimate · R Reload · 1-4 Squad</div>
      </div>
      <FragButton variant="gold" onClick={onResume} className="w-full py-3 text-lg flex items-center justify-center gap-2">
        <Play className="w-5 h-5" /> Resume
      </FragButton>
      <FragButton variant="crimson" onClick={onLobby} className="w-full py-2.5 text-sm flex items-center justify-center gap-2">
        <Home className="w-4 h-4" /> Return to Lobby
      </FragButton>
    </div>
  </div>
);

export const MatchResultOverlay: React.FC<{
  result: ArenaMatchResult;
  heroId: string;
  onRematch: () => void;
  onLobby: () => void;
}> = ({ result, heroId, onRematch, onLobby }) => {
  const hero = heroById(heroId);
  const grade = result.playerKills >= 8 ? 'S+' : result.playerKills >= 5 ? 'S' : result.playerKills >= 3 ? 'A' : result.victory ? 'B' : 'C';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061028]/88 p-4">
      <div
        className="w-full max-w-lg rounded-3xl border-2 bg-[#0B1E44] p-5 text-center shadow-2xl"
        style={{ borderColor: result.victory ? '#FFD426' : '#FF334B' }}
      >
        <div
          className="font-display font-black text-5xl tracking-wider frag-stroke-lg"
          style={{ color: result.victory ? '#FFD426' : '#FF334B' }}
        >
          {result.victory ? 'VICTORY!' : 'DEFEAT'}
        </div>
        <div className="mt-1 font-display font-black text-2xl tabular-nums">
          <span className="text-[#38BDF8]">{result.blueScore}</span>
          <span className="mx-3 text-white/40">vs</span>
          <span className="text-[#FF334B]">{result.redScore}</span>
        </div>

        <div className="mt-4 flex items-center justify-center gap-4">
          <div className="w-20 h-20 rounded-2xl border-2 border-[#FFD426] overflow-hidden">
            <HeroImg src={hero.portraitSrc} alt={hero.name} className="w-full h-full" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FFD426]" />
              <span className="font-display font-black text-2xl text-white">Grade {grade}</span>
            </div>
            <div className="text-xs text-sky-200 mt-0.5 tabular-nums">
              {result.playerKills} KOs · {result.playerDeaths} Deaths · {result.playerDamage} DMG
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="rounded-xl bg-[#061028] border border-[#FFD426]/40 p-2">
            <div className="text-[10px] font-black text-sky-300">Coins</div>
            <div className="font-display font-black text-xl text-[#FFD426]">+{result.rewardCoins}</div>
          </div>
          <div className="rounded-xl bg-[#061028] border border-[#2EE8A5]/40 p-2">
            <div className="text-[10px] font-black text-sky-300">Gems</div>
            <div className="font-display font-black text-xl text-[#2EE8A5]">+{result.rewardGems}</div>
          </div>
          <div className="rounded-xl bg-[#061028] border border-[#38BDF8]/40 p-2">
            <div className="text-[10px] font-black text-sky-300 flex items-center justify-center gap-1">
              <Trophy className="w-3 h-3" /> Trophies
            </div>
            <div className={`font-display font-black text-xl ${result.rewardTrophies >= 0 ? 'text-[#38BDF8]' : 'text-[#FF334B]'}`}>
              {result.rewardTrophies >= 0 ? `+${result.rewardTrophies}` : result.rewardTrophies}
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <FragButton variant="gold" onClick={onRematch} className="flex-1 py-3 text-lg flex items-center justify-center gap-2">
            <RotateCcw className="w-5 h-5" /> Rematch
          </FragButton>
          <FragButton variant="blue" onClick={onLobby} className="flex-1 py-3 text-lg flex items-center justify-center gap-2">
            <Home className="w-5 h-5" /> Lobby
          </FragButton>
        </div>
      </div>
    </div>
  );
};
