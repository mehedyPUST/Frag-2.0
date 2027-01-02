import React, { useState } from 'react';
import {
  DAILY_MISSIONS,
  GIFT_CODES,
  GIFTS_HUNT_TIERS,
  HERO_SKINS,
  LOTTERY_SLICES,
  LobbyState,
  MATCH_MODE_META,
  MatchHistoryRecord,
  MatchMode,
  PlayerProfile,
  RARITY_COLOR,
  SEASON_PASS_TIERS,
  TROPHY_ROAD,
  getCardsNeededForLevel,
  getEquippedSkin,
  getLevelBonus,
  getUpgradeCost,
  heroById,
  powerScore,
  todayKey,
} from '../data/fraggoModels';
import { LobbyStage3D } from '../three/LobbyStage3D';
import { AbilityIcon, BoxGraphic, FragButton, OutlinedFragText } from './FragPrimitives';
import { PWAInstallButton } from './PWAInstallButton';
import { RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';

export const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  accent?: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, subtitle, accent = '#FFD426', onClose, wide = false, children }) => (
  <div className="fixed inset-0 z-50 bg-[#061028]/85 flex items-center justify-center p-4" onClick={onClose}>
    <div
      className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} max-h-[88vh] flex flex-col rounded-2xl border-3 bg-[#0B1E44] shadow-2xl overflow-hidden`}
      style={{ borderColor: accent }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-5 py-3.5 bg-[#061028]/85 border-b border-white/10 flex items-center justify-between shrink-0">
        <div>
          <OutlinedFragText md className="text-2xl sm:text-3xl text-white leading-none">
            {title}
          </OutlinedFragText>
          {subtitle && <div className="text-[11px] font-semibold mt-0.5" style={{ color: accent }}>{subtitle}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-lg bg-[#10244E] border border-white/20 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto frag-scroll p-4">{children}</div>
    </div>
  </div>
);

export const MissionsModal: React.FC<{
  profile: PlayerProfile;
  lobby: LobbyState;
  onClaimMission: (id: string) => void;
  onClaimSeasonTier: (id: string) => void;
  onClose: () => void;
}> = ({ profile, lobby, onClaimMission, onClaimSeasonTier, onClose }) => (
  <ModalShell title="Quests & FRAG Pass" subtitle={`Season XP: ${lobby.seasonXp}`} accent="#9AF21D" onClose={onClose} wide>
    <div className="space-y-5">
      <div>
        <OutlinedFragText className="text-lg text-[#9AF21D] mb-2 block">Daily Quests</OutlinedFragText>
        <div className="space-y-2">
          {DAILY_MISSIONS.map((m) => {
            const cur = m.currentValue(profile);
            const claimed = lobby.claimedMissions.includes(m.id);
            const ready = cur >= m.goal && !claimed;
            return (
              <div key={m.id} className="rounded-xl bg-[#061028] border border-sky-400/20 p-3 flex items-center gap-3">
                <div className="flex-1">
                  <div className="font-bold text-sm text-white">{m.title}</div>
                  <div className="text-[11px] text-white/65">
                    {Math.min(cur, m.goal)}/{m.goal} · ● {m.coins} · ◆ {m.gems} · ★ {m.gifts} · +{m.xp} XP
                  </div>
                </div>
                <FragButton
                  size="sm"
                  variant={ready ? 'green' : 'navy'}
                  disabled={!ready}
                  onClick={() => onClaimMission(m.id)}
                >
                  {claimed ? 'Claimed' : ready ? 'Claim' : 'In Progress'}
                </FragButton>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <OutlinedFragText className="text-lg text-[#FFD426] mb-2 block">FRAG Pass Tiers</OutlinedFragText>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SEASON_PASS_TIERS.map((t) => {
            const claimed = lobby.claimedSeasonTiers.includes(t.id);
            const ready = lobby.seasonXp >= t.xpRequired && !claimed;
            return (
              <div key={t.id} className="rounded-xl bg-[#061028] border border-amber-400/25 p-3 flex items-center gap-3">
                {t.chest ? <BoxGraphic tier={t.chest} size={46} glowing={ready} /> : (
                  <div className="w-11 h-11 rounded-lg bg-[#FFD426]/20 border border-[#FFD426] flex items-center justify-center text-[#FFD426] font-black text-xs">
                    {t.xpRequired}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-white truncate">{t.label}</div>
                  <div className="text-[10px] text-white/60">{t.xpRequired} XP required</div>
                </div>
                <FragButton
                  size="sm"
                  variant={ready ? 'gold' : 'navy'}
                  disabled={!ready}
                  onClick={() => onClaimSeasonTier(t.id)}
                >
                  {claimed ? 'Done' : ready ? 'Claim' : 'Locked'}
                </FragButton>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </ModalShell>
);

export const TrophyRoadModal: React.FC<{
  profile: PlayerProfile;
  lobby: LobbyState;
  onClaim: (id: string) => void;
  onClose: () => void;
}> = ({ profile, lobby, onClaim, onClose }) => (
  <ModalShell title="Trophy Road" subtitle={`Current Trophies: 🏆 ${profile.trophies}`} accent="#38BDF8" onClose={onClose}>
    <div className="space-y-2.5">
      {TROPHY_ROAD.map((m) => {
        const claimed = lobby.claimedTrophyTiers.includes(m.id);
        const ready = profile.trophies >= m.trophies && !claimed;
        return (
          <div key={m.id} className="rounded-xl bg-[#061028] border border-sky-400/25 p-3 flex items-center gap-3">
            {m.chest ? <BoxGraphic tier={m.chest} size={48} glowing={ready} /> : (
              <div className="w-12 h-12 rounded-lg bg-sky-500/20 border border-sky-400 flex items-center justify-center font-display font-black italic text-lg text-[#FFD426]">
                {m.trophies}
              </div>
            )}
            <div className="flex-1">
              <div className="font-bold text-sm text-white">{m.label}</div>
              <div className="text-[11px] text-sky-300/80">{m.arena} · 🏆 {m.trophies}</div>
            </div>
            <FragButton size="sm" variant={ready ? 'gold' : 'navy'} disabled={!ready} onClick={() => onClaim(m.id)}>
              {claimed ? 'Claimed' : ready ? 'Claim' : 'Locked'}
            </FragButton>
          </div>
        );
      })}
    </div>
  </ModalShell>
);

export const GiftsHuntModal: React.FC<{
  lobby: LobbyState;
  onClaim: (id: string) => void;
  onClose: () => void;
}> = ({ lobby, onClaim, onClose }) => (
  <ModalShell title="Gifts Hunt" subtitle={`Stars Collected: ★ ${lobby.gifts}`} accent="#FF4DA6" onClose={onClose}>
    <div className="space-y-2.5">
      {GIFTS_HUNT_TIERS.map((g) => {
        const claimed = lobby.claimedGiftsTiers.includes(g.id);
        const ready = lobby.gifts >= g.giftsRequired && !claimed;
        return (
          <div key={g.id} className="rounded-xl bg-[#061028] border border-pink-400/25 p-3 flex items-center gap-3">
            {g.chest ? <BoxGraphic tier={g.chest} size={46} glowing={ready} /> : (
              <div className="w-11 h-11 rounded-lg bg-pink-500/20 border border-pink-400 flex items-center justify-center text-[#FF4DA6] font-black text-xs">
                ★{g.giftsRequired}
              </div>
            )}
            <div className="flex-1">
              <div className="font-bold text-sm text-white">{g.label}</div>
              <div className="text-[11px] text-pink-200/75">Requires ★ {g.giftsRequired}</div>
            </div>
            <FragButton size="sm" variant={ready ? 'pink' : 'navy'} disabled={!ready} onClick={() => onClaim(g.id)}>
              {claimed ? 'Done' : ready ? 'Claim' : 'Locked'}
            </FragButton>
          </div>
        );
      })}
    </div>
  </ModalShell>
);

export const LotteryModal: React.FC<{
  profile: PlayerProfile;
  lobby: LobbyState;
  onSpinReward: (coins: number, gems: number, isFree: boolean) => void;
  onClose: () => void;
}> = ({ profile, lobby, onSpinReward, onClose }) => {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastWin, setLastWin] = useState<string | null>(null);
  const freeReady = lobby.lotteryFreeUsedDate !== todayKey();

  const handleSpin = (isFree: boolean) => {
    if (spinning) return;
    if (!isFree && profile.gems < 10) return;
    setSpinning(true);
    setLastWin(null);
    const idx = Math.floor(Math.random() * LOTTERY_SLICES.length);
    const sliceAngle = 360 / LOTTERY_SLICES.length;
    const target = angle + 1440 + (360 - (idx * sliceAngle + sliceAngle / 2));
    setAngle(target);
    window.setTimeout(() => {
      const won = LOTTERY_SLICES[idx];
      onSpinReward(won.coins, won.gems, isFree);
      setLastWin(won.label);
      setSpinning(false);
    }, 2600);
  };

  return (
    <ModalShell title="Lucky Lottery" subtitle="Daily free spin for Coins & Gems" accent="#FFD426" onClose={onClose}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-64 h-64">
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#FFD426]" />
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full drop-shadow-xl"
            style={{
              transform: `rotate(${angle}deg)`,
              transition: spinning ? 'transform 2.5s cubic-bezier(0.15, 0.85, 0.2, 1)' : 'none',
            }}
          >
            {LOTTERY_SLICES.map((s, i) => {
              const a1 = (i * 60 - 90) * (Math.PI / 180);
              const a2 = ((i + 1) * 60 - 90) * (Math.PI / 180);
              const x1 = 100 + 94 * Math.cos(a1);
              const y1 = 100 + 94 * Math.sin(a1);
              const x2 = 100 + 94 * Math.cos(a2);
              const y2 = 100 + 94 * Math.sin(a2);
              const mid = ((i + 0.5) * 60 - 90) * (Math.PI / 180);
              const tx = 100 + 58 * Math.cos(mid);
              const ty = 100 + 58 * Math.sin(mid);
              return (
                <g key={s.label}>
                  <path
                    d={`M100,100 L${x1},${y1} A94,94 0 0,1 ${x2},${y2} Z`}
                    fill={s.colorHex}
                    stroke="#0A142B"
                    strokeWidth="3"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="900"
                    transform={`rotate(${(i + 0.5) * 60}, ${tx}, ${ty})`}
                  >
                    {s.label}
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="18" fill="#0B1E44" stroke="#FFD426" strokeWidth="4" />
          </svg>
        </div>

        {lastWin && (
          <div className="px-4 py-1.5 rounded-full bg-[#9AF21D]/20 border border-[#9AF21D] text-[#9AF21D] font-bold text-sm flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Won {lastWin}!
          </div>
        )}

        <div className="flex gap-3 w-full max-w-sm">
          <FragButton
            variant="gold"
            shimmer={freeReady}
            disabled={!freeReady || spinning}
            onClick={() => handleSpin(true)}
            className="flex-1"
          >
            {freeReady ? 'Free Spin' : 'Used Today'}
          </FragButton>
          <FragButton
            variant="cyan"
            disabled={profile.gems < 10 || spinning}
            onClick={() => handleSpin(false)}
            className="flex-1"
          >
            Spin ◆ 10
          </FragButton>
        </div>
      </div>
    </ModalShell>
  );
};

export const ModesModal: React.FC<{
  selectedMode: MatchMode;
  onSelect: (mode: MatchMode) => void;
  onClose: () => void;
}> = ({ selectedMode, onSelect, onClose }) => (
  <ModalShell title="Game Modes" subtitle="Select your next battle mode" accent="#FFD426" onClose={onClose}>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {(['CLASSIC', 'SUDDEN_DEATH', 'DUEL_1V1', 'PRACTICE'] as MatchMode[]).map((mode) => {
        const meta = MATCH_MODE_META[mode];
        const active = mode === selectedMode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => {
              onSelect(mode);
              onClose();
            }}
            className="text-left rounded-xl border-2 p-4 transition-transform hover:scale-[1.02] cursor-pointer"
            style={{
              borderColor: active ? '#FFD426' : meta.accent,
              background: active ? `${meta.accent}33` : '#061028',
            }}
          >
            <OutlinedFragText className="text-2xl text-white">{meta.label}</OutlinedFragText>
            <div className="text-xs text-white/75 mt-0.5">{meta.subtitle}</div>
            {mode !== 'PRACTICE' && (
              <div className="text-[10px] font-bold uppercase text-[#FFD426] mt-2">
                Counts for Win-Streak Boxes
              </div>
            )}
          </button>
        );
      })}
    </div>
  </ModalShell>
);

export const SettingsModal: React.FC<{
  lobby: LobbyState;
  profile: PlayerProfile;
  matchHistory: MatchHistoryRecord[];
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onChangeCamera: (mode: 'THIRD' | 'FIRST') => void;
  onChangeSensitivity: (val: number) => void;
  onRedeemCode: (code: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
}> = ({
  lobby,
  profile,
  matchHistory,
  onToggleMute,
  onToggleAutoFire,
  onChangeCamera,
  onChangeSensitivity,
  onRedeemCode,
  onResetProgress,
  onClose,
}) => {
  const [code, setCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <ModalShell title="Settings & Codes" subtitle="Controls, Audio, Gift Codes & History" accent="#38BDF8" onClose={onClose} wide>
      <div className="space-y-4">
        <PWAInstallButton />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            className="rounded-xl bg-[#061028] border border-sky-400/25 p-3 flex items-center justify-between cursor-pointer"
          >
            <span className="font-bold text-sm text-white">Sound Effects</span>
            {lobby.muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-[#2EE8A5]" />}
          </button>

          <button
            type="button"
            onClick={onToggleAutoFire}
            className="rounded-xl bg-[#061028] border border-sky-400/25 p-3 flex items-center justify-between cursor-pointer"
          >
            <span className="font-bold text-sm text-white">Auto-Fire on Target</span>
            <span className={`text-xs font-black px-2 py-0.5 rounded ${lobby.autoFire ? 'bg-[#9AF21D] text-[#061028]' : 'bg-white/10 text-white/60'}`}>
              {lobby.autoFire ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="rounded-xl bg-[#061028] border border-sky-400/25 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-white">Camera Mode</span>
            <div className="flex gap-2">
              {(['THIRD', 'FIRST'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeCamera(m)}
                  className={`px-3 py-1 rounded text-xs font-black cursor-pointer ${
                    lobby.cameraMode === m ? 'bg-[#FFD426] text-[#061028]' : 'bg-[#10244E] text-white/75'
                  }`}
                >
                  {m === 'THIRD' ? '3RD PERSON' : '1ST PERSON'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <span className="text-xs font-bold text-white/80 w-24">Aim Sens</span>
            <input
              type="range"
              min="0.4"
              max="2.0"
              step="0.05"
              value={lobby.sensitivity}
              onChange={(e) => onChangeSensitivity(Number(e.target.value))}
              className="flex-1 accent-[#FFD426]"
            />
            <span className="text-xs font-bold text-[#FFD426] tabular-nums w-10 text-right">
              {lobby.sensitivity.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Gift Codes */}
        <div className="rounded-xl bg-[#061028] border border-amber-400/30 p-3">
          <div className="text-xs font-bold uppercase text-[#FFD426] mb-2">Redeem Gift Code</div>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. FRAGGO, FREESKIN, SOLARIS"
              className="flex-1 bg-[#10244E] border border-sky-400/30 rounded-lg px-3 py-2 text-sm text-white uppercase font-bold focus:outline-none focus:border-[#FFD426]"
            />
            <FragButton
              size="sm"
              variant="gold"
              onClick={() => {
                onRedeemCode(code.trim());
                setCode('');
              }}
            >
              Redeem
            </FragButton>
          </div>
          <div className="text-[10px] text-white/55 mt-2">
            Active codes: {GIFT_CODES.map((g) => g.code).join(' · ')} ({profile.redeemedCodes.length} used)
          </div>
        </div>

        {/* Recent Match History */}
        {matchHistory.length > 0 && (
          <div className="rounded-xl bg-[#061028] border border-sky-400/20 p-3">
            <div className="text-xs font-bold uppercase text-sky-300 mb-2">Recent Matches</div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto frag-scroll">
              {matchHistory.slice(0, 8).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs bg-[#10244E]/60 px-2.5 py-1.5 rounded">
                  <span className={r.victory ? 'text-[#2EE8A5] font-bold' : 'text-red-400 font-bold'}>
                    {r.victory ? 'WIN' : 'LOSS'} · {r.mode}
                  </span>
                  <span className="text-white/80 tabular-nums">{r.kills} KO / {r.deaths} D</span>
                  <span className="text-[#FFD426] font-bold">{r.chestEarned ? `${r.chestEarned} BOX` : '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Local Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-300 font-bold">Erase all saves?</span>
              <FragButton size="sm" variant="red" onClick={() => { onResetProgress(); setConfirmReset(false); onClose(); }}>
                Confirm Reset
              </FragButton>
              <FragButton size="sm" variant="navy" onClick={() => setConfirmReset(false)}>
                Cancel
              </FragButton>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

export const HeroInspectorModal: React.FC<{
  heroId: string;
  profile: PlayerProfile;
  lobby: LobbyState;
  onUpgrade: (heroId: string) => void;
  onSelectAsLead: (heroId: string) => void;
  onSkinAction: (heroId: string, skinId: string) => void;
  onClose: () => void;
}> = ({ heroId, profile, lobby, onUpgrade, onSelectAsLead, onSkinAction, onClose }) => {
  const hero = heroById(heroId);
  const lvl = profile.heroLevels[heroId] ?? 1;
  const bonus = getLevelBonus(lvl);
  const cards = lobby.heroCards[heroId] ?? 0;
  const needed = getCardsNeededForLevel(lvl);
  const upgradeCost = getUpgradeCost(lvl);
  const canUpgrade = cards >= needed && profile.coins >= upgradeCost;
  const skins = HERO_SKINS[heroId] ?? [];
  const equipped = getEquippedSkin(profile, heroId);
  const unlockedList = profile.unlockedSkins[heroId] ?? ['default'];

  return (
    <ModalShell
      title={hero.name}
      subtitle={`${hero.rarity} · ${hero.role} · ${hero.tagline}`}
      accent={RARITY_COLOR[hero.rarity]}
      onClose={onClose}
      wide
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-72 md:h-80 rounded-xl overflow-hidden border-2 border-[#0A142B] bg-[#061028] relative">
          <LobbyStage3D
            heroId={heroId}
            profile={profile}
            showFlankers={false}
            cameraY={1.8}
            cameraZ={3.9}
          />
          <div className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded bg-[#061028]/80 text-[10px] font-bold text-[#FFD426]">
            LV.{lvl} · PWR {powerScore(hero, lvl)}
          </div>
          <div className="pointer-events-none absolute bottom-2 inset-x-0 text-center text-[10px] text-white/70">
            Drag to rotate 3D hero
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-white/80 leading-relaxed">{hero.bio}</p>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#061028] rounded-lg p-2 border border-sky-400/20">
              <div className="text-[9px] uppercase text-white/55">HP</div>
              <div className="font-display font-black italic text-xl text-[#2EE8A5]">{Math.round(hero.maxHp * bonus)}</div>
            </div>
            <div className="bg-[#061028] rounded-lg p-2 border border-sky-400/20">
              <div className="text-[9px] uppercase text-white/55">DMG</div>
              <div className="font-display font-black italic text-xl text-[#FF7A1A]">{Math.round(hero.damage * bonus)}</div>
            </div>
            <div className="bg-[#061028] rounded-lg p-2 border border-sky-400/20">
              <div className="text-[9px] uppercase text-white/55">SPD</div>
              <div className="font-display font-black italic text-xl text-[#38BDF8]">{hero.speed.toFixed(1)}</div>
            </div>
          </div>

          <div className="bg-[#061028] rounded-xl p-3 border border-sky-400/20 space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <AbilityIcon type={hero.abilityIcon} className="w-4 h-4 text-[#22E5F6]" />
              <span className="font-bold text-white">{hero.abilityName}:</span>
              <span className="text-white/70 truncate">{hero.abilityDesc}</span>
            </div>
            <div className="text-xs text-amber-200/90">
              <strong>ULT · {hero.ultimateName}:</strong> {hero.ultimateDesc}
            </div>
          </div>

          {/* Upgrade & Select */}
          <div className="flex gap-2">
            <FragButton
              variant="green"
              size="sm"
              disabled={!canUpgrade}
              onClick={() => onUpgrade(heroId)}
              className="flex-1"
            >
              Upgrade ({cards}/{needed} · ● {upgradeCost})
            </FragButton>
            <FragButton
              variant={lobby.selectedHeroId === heroId ? 'navy' : 'gold'}
              size="sm"
              onClick={() => onSelectAsLead(heroId)}
            >
              {lobby.selectedHeroId === heroId ? 'Selected' : 'Use Hero'}
            </FragButton>
          </div>

          {/* Skins */}
          <div>
            <div className="text-[10px] font-bold uppercase text-sky-300 mb-1.5">Skins</div>
            <div className="flex flex-wrap gap-2">
              {skins.map((sk) => {
                const isUnlocked = unlockedList.includes(sk.id);
                const isEq = equipped.id === sk.id;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => onSkinAction(heroId, sk.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                      isEq
                        ? 'bg-[#FFD426] text-[#061028] border-[#0A142B]'
                        : isUnlocked
                          ? 'bg-[#10244E] text-white border-sky-400/40'
                          : 'bg-[#061028] text-white/70 border-white/15'
                    }`}
                  >
                    {sk.name} {!isUnlocked && (sk.unlockType === 'coins' ? `· ●${sk.cost}` : sk.unlockType === 'gems' ? `· ◆${sk.cost}` : `· Code`)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
