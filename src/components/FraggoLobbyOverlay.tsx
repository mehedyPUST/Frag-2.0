import { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Bell,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Gem,
  Gift,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Rotate3D,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Ticket,
  Timer,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  GIFT_CODES,
  getUpgradeCost,
  type MatchMode,
  type PlayerProfile,
} from '../game/types';
import {
  FRAGGO_HEROES,
  HERO_CLASS_COLOR,
  RARITY_COLORS,
  getHeroById,
  type FraggoHeroId,
  type FraggoProgress,
  type HeroRoleClass,
} from '../game/roster';
import {
  CHEST_META,
  GIFTS_HUNT_TIERS,
  SEASON_PASS_TIERS,
  TROPHY_ROAD,
  getArenaForTrophies,
  getCardsNeededForLevel,
  type ChestRewardRoll,
  type ChestSlot,
  type ChestTier,
  type GiftsHuntTier,
  type LobbyState,
  type SeasonPassTier,
  type TrophyMilestone,
} from '../game/lobbyState';
import { AbilityIconGlyph } from './FragCard';
import { HeroEmblem } from './HeroEmblem';
import type { LobbyCameraPreset, LobbyPoseMode } from './FraggoLobby3D';
import { toggleFullscreenLandscape, useMobileEnv } from '../hooks/useMobileEnv';

export type LobbyNavTab = 'shop' | 'deck' | 'home' | 'heroes' | 'events' | 'club' | 'profile';
type RoleFilter = 'All' | HeroRoleClass;

export interface LobbyMissionDef {
  id: string;
  title: string;
  goal: number;
  getCurrent: (p: PlayerProfile) => number;
  coins: number;
  gems: number;
  gifts: number;
  xp: number;
}

export const LOBBY_DAILY_MISSIONS: LobbyMissionDef[] = [
  { id: 'play_1', title: 'Play 1 Arena Match', goal: 1, getCurrent: (p) => p.matches, coins: 120, gems: 5, gifts: 6, xp: 60 },
  { id: 'elim_3', title: 'Score 3 Eliminations', goal: 3, getCurrent: (p) => p.totalElims, coins: 150, gems: 8, gifts: 10, xp: 90 },
  { id: 'elim_10', title: 'Score 10 Eliminations', goal: 10, getCurrent: (p) => p.totalElims, coins: 260, gems: 15, gifts: 20, xp: 140 },
  { id: 'win_1', title: 'Win 1 Team Battle', goal: 1, getCurrent: (p) => p.wins, coins: 220, gems: 12, gifts: 14, xp: 120 },
];

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function ChestArt({ tier, size = 'md' }: { tier: ChestTier; size?: 'sm' | 'md' | 'lg' }) {
  const meta = CHEST_META[tier];
  const dims = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-20 h-20' : 'w-11 h-11';
  const accent =
    tier === 'inferno' ? '#fde047' : tier === 'gold' ? '#fef08a' : tier === 'silver' ? '#f8fafc' : '#fbbf24';
  const band =
    tier === 'inferno' ? '#7f1d1d' : tier === 'gold' ? '#92400e' : tier === 'silver' ? '#475569' : '#78350f';

  return (
    <svg viewBox="0 0 64 64" className={`${dims} shrink-0 drop-shadow-[0_3px_0_rgba(2,6,23,0.9)]`}>
      <rect x="8" y="26" width="48" height="28" rx="6" fill={meta.color} stroke="#020617" strokeWidth="4" />
      <path d="M10 28 C10 14, 54 14, 54 28 Z" fill={accent} stroke="#020617" strokeWidth="4" />
      <rect x="14" y="26" width="8" height="28" fill={band} opacity="0.85" />
      <rect x="42" y="26" width="8" height="28" fill={band} opacity="0.85" />
      <rect x="25" y="24" width="14" height="14" rx="3" fill={accent} stroke="#020617" strokeWidth="3.5" />
      <circle cx="32" cy="31" r="2.8" fill="#020617" />
      {tier === 'inferno' && (
        <path d="M22 14 L26 4 L32 12 L38 4 L42 14 Z" fill="#f97316" stroke="#020617" strokeWidth="2.5" />
      )}
    </svg>
  );
}

interface FraggoLobbyOverlayProps {
  profile: PlayerProfile;
  roster: FraggoProgress;
  lobby: LobbyState;
  navTab: LobbyNavTab;
  setNavTab: (t: LobbyNavTab) => void;
  roleFilter: RoleFilter;
  setRoleFilter: (r: RoleFilter) => void;
  cameraPreset: LobbyCameraPreset;
  setCameraPreset: (p: LobbyCameraPreset) => void;
  poseMode: LobbyPoseMode;
  setPoseMode: (p: LobbyPoseMode) => void;
  selectedMode: MatchMode;
  setSelectedMode: (m: MatchMode) => void;
  muted: boolean;
  autoFire: boolean;
  cameraMode: 'first' | 'third';
  sensitivity: number;
  setSensitivity: (v: number) => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onToggleCameraMode: () => void;
  onPlayUiSound: () => void;
  onSelectHero: (id: FraggoHeroId) => void;
  onUnlockHero: (id: FraggoHeroId) => void;
  onUpgradeHero: (id: FraggoHeroId) => void;
  onStartBattle: (mode?: MatchMode) => void;
  onClaimDaily: () => void;
  onClaimFreeChest: () => void;
  onClaimMission: (m: LobbyMissionDef) => void;
  onRedeemCode: (raw: string) => void;
  onStartChestUnlock: (slotIndex: number) => void;
  onGemOpenChest: (slotIndex: number) => void;
  onOpenReadyChest: (slotIndex: number) => void;
  onBuyShopChest: (tier: ChestTier, costCoins?: number, costGems?: number) => void;
  onBuyCardDeal: (dealId: string, heroId: FraggoHeroId, amount: number, costCoins: number) => void;
  onExchangeGemsForCoins: (gems: number, coins: number) => void;
  onSwapDeckSlot: (slotIndex: number, heroId: FraggoHeroId) => void;
  onSetLeadHero: (heroId: FraggoHeroId) => void;
  onClaimGiftsTier: (t: GiftsHuntTier) => void;
  onClaimTrophyTier: (t: TrophyMilestone) => void;
  onClaimSeasonTier: (t: SeasonPassTier) => void;
  onClaimClubChest: () => void;
  onUpdatePlayerName: (name: string) => void;
  chestReveal: ChestRewardRoll | null;
  onCloseChestReveal: () => void;
  toast: { id: number; text: string } | null;
  showMissions: boolean;
  setShowMissions: (v: boolean) => void;
  showNotifications: boolean;
  setShowNotifications: (v: boolean) => void;
  showGiftModal: boolean;
  setShowGiftModal: (v: boolean) => void;
  showSettings: boolean;
  setShowSettings: (v: boolean) => void;
  codeInput: string;
  setCodeInput: (v: string) => void;
  codeError: string;
  setCodeError: (v: string) => void;
}

const DAILY_DEALS: { id: string; heroId: FraggoHeroId; amount: number; costCoins: number }[] = [
  { id: 'deal_ranger', heroId: 'ranger', amount: 4, costCoins: 140 },
  { id: 'deal_luna', heroId: 'luna', amount: 3, costCoins: 160 },
  { id: 'deal_bolt', heroId: 'bolt', amount: 3, costCoins: 240 },
  { id: 'deal_drake', heroId: 'drake', amount: 2, costCoins: 320 },
];

const CLUB_MEMBERS: { name: string; role: string; trophies: number; heroId: FraggoHeroId; contributed: number }[] = [
  { name: 'NovaStrike', role: 'Leader', trophies: 780, heroId: 'vex', contributed: 12 },
  { name: 'IronFist', role: 'Co-Lead', trophies: 620, heroId: 'titan', contributed: 7 },
  { name: 'VoltRunner', role: 'Member', trophies: 495, heroId: 'bolt', contributed: 5 },
  { name: 'ShadeCraft', role: 'Member', trophies: 410, heroId: 'drake', contributed: 4 },
];

export function FraggoLobbyOverlay(props: FraggoLobbyOverlayProps) {
  const {
    profile,
    roster,
    lobby,
    navTab,
    setNavTab,
    roleFilter,
    setRoleFilter,
    cameraPreset,
    setCameraPreset,
    poseMode,
    setPoseMode,
    selectedMode,
    setSelectedMode,
    muted,
    autoFire,
    cameraMode,
    sensitivity,
    setSensitivity,
    onToggleMute,
    onToggleAutoFire,
    onToggleCameraMode,
    onPlayUiSound,
    onSelectHero,
    onUnlockHero,
    onUpgradeHero,
    onStartBattle,
    onClaimDaily,
    onClaimFreeChest,
    onClaimMission,
    onRedeemCode,
    onStartChestUnlock,
    onGemOpenChest,
    onOpenReadyChest,
    onBuyShopChest,
    onBuyCardDeal,
    onExchangeGemsForCoins,
    onSwapDeckSlot,
    onSetLeadHero,
    onClaimGiftsTier,
    onClaimTrophyTier,
    onClaimSeasonTier,
    onClaimClubChest,
    onUpdatePlayerName,
    chestReveal,
    onCloseChestReveal,
    toast,
    showMissions,
    setShowMissions,
    showNotifications,
    setShowNotifications,
    showGiftModal,
    setShowGiftModal,
    showSettings,
    setShowSettings,
    codeInput,
    setCodeInput,
    codeError,
    setCodeError,
  } = props;

  const { isFullscreen } = useMobileEnv();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showGiftsModal, setShowGiftsModal] = useState(false);
  const [showTrophyModal, setShowTrophyModal] = useState(false);
  const [missionSubTab, setMissionSubTab] = useState<'daily' | 'pass'>('daily');
  const [selectedDeckSlot, setSelectedDeckSlot] = useState<number>(0);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(lobby.playerName);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setNameDraft(lobby.playerName);
  }, [lobby.playerName]);

  const activeHero = getHeroById(roster.selectedHeroId);
  const activeLevel = roster.heroLevels[activeHero.id] ?? 1;
  const activeUnlocked = roster.unlockedHeroIds.includes(activeHero.id);
  const activeCards = lobby.heroCards[activeHero.id] ?? 0;
  const cardsNeeded = getCardsNeededForLevel(activeLevel);
  const rarityInfo = RARITY_COLORS[activeHero.rarity];
  const lvlBonus = 1 + (activeLevel - 1) * 0.08;

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyAvailable = profile.dailyClaimedDate !== todayKey;
  const freeChestAvailable = lobby.freeChestClaimedDate !== todayKey;

  const playerLevel = 1 + Math.floor(profile.trophies / 55) + Math.floor(profile.wins / 2);
  const xpValue = (profile.totalElims * 180 + profile.trophies * 15 + profile.matches * 90) % 1000;
  const arena = getArenaForTrophies(profile.trophies);
  const rankTier =
    profile.trophies >= 500
      ? 'Champion'
      : profile.trophies >= 300
      ? 'Diamond'
      : profile.trophies >= 180
      ? 'Gold'
      : profile.trophies >= 100
      ? 'Silver'
      : 'Bronze';

  const filteredHeroes =
    roleFilter === 'All' ? FRAGGO_HEROES : FRAGGO_HEROES.filter((h) => h.heroClass === roleFilter);

  const readyMissionsCount = LOBBY_DAILY_MISSIONS.filter(
    (m) => m.getCurrent(profile) >= m.goal && !roster.claimedMissions.includes(m.id)
  ).length;

  const readySeasonCount = SEASON_PASS_TIERS.filter(
    (t) => lobby.seasonXp >= t.xpRequired && !lobby.claimedSeasonTiers.includes(t.id)
  ).length;

  const readyGiftsCount = GIFTS_HUNT_TIERS.filter(
    (t) => lobby.gifts >= t.giftsRequired && !lobby.claimedGiftsTiers.includes(t.id)
  ).length;

  const readyTrophyCount = TROPHY_ROAD.filter(
    (t) => profile.trophies >= t.trophies && !lobby.claimedTrophyTiers.includes(t.id)
  ).length;

  const readyChestsCount = lobby.chestSlots.filter(
    (s) => s !== null && s.unlockEndsAt !== null && s.unlockEndsAt <= nowMs
  ).length;

  const anyUnlocking = lobby.chestSlots.some(
    (s) => s !== null && s.unlockEndsAt !== null && s.unlockEndsAt > nowMs
  );

  const nextGiftTier =
    GIFTS_HUNT_TIERS.find((t) => !lobby.claimedGiftsTiers.includes(t.id)) ??
    GIFTS_HUNT_TIERS[GIFTS_HUNT_TIERS.length - 1];

  const cycleHero = (dir: -1 | 1) => {
    const idx = FRAGGO_HEROES.findIndex((h) => h.id === activeHero.id);
    const nextIdx = (idx + dir + FRAGGO_HEROES.length) % FRAGGO_HEROES.length;
    onSelectHero(FRAGGO_HEROES[nextIdx].id);
  };

  const renderChestSlot = (slot: ChestSlot | null, i: number) => {
    if (!slot) {
      return (
        <div
          key={`empty_${i}`}
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/25 bg-slate-950/60 h-[74px] sm:h-[82px] short:h-[46px] text-center px-1"
        >
          <Box className="w-4 h-4 short:w-3.5 short:h-3.5 text-slate-400/70" />
          <span className="text-[8px] short:text-[7px] font-display font-bold uppercase text-slate-400 leading-tight mt-0.5">
            Empty
          </span>
        </div>
      );
    }

    const meta = CHEST_META[slot.tier];
    const isReady = slot.unlockEndsAt !== null && slot.unlockEndsAt <= nowMs;
    const isUnlocking = slot.unlockEndsAt !== null && slot.unlockEndsAt > nowMs;
    const secsLeft = isUnlocking && slot.unlockEndsAt ? (slot.unlockEndsAt - nowMs) / 1000 : 0;

    return (
      <button
        key={slot.id}
        type="button"
        onClick={() => {
          if (isReady) onOpenReadyChest(i);
          else if (isUnlocking) onGemOpenChest(i);
          else if (!anyUnlocking) onStartChestUnlock(i);
          else onGemOpenChest(i);
        }}
        className={`relative flex flex-col items-center justify-between rounded-xl border-[2.5px] p-1 short:p-0.5 h-[74px] sm:h-[82px] short:h-[46px] cursor-pointer transition-transform active:scale-95 shadow-[0_4px_0_#020617] short:shadow-[0_2px_0_#020617] overflow-hidden ${
          isReady
            ? 'border-amber-300 bg-gradient-to-b from-amber-500/90 to-orange-700/95'
            : isUnlocking
            ? 'border-sky-400 bg-gradient-to-b from-sky-900/95 to-slate-950/95'
            : 'border-slate-950 bg-slate-950/90 hover:border-white/50'
        }`}
      >
        <div className="short:scale-[0.72] short:-my-1.5 flex items-center justify-center">
          <ChestArt tier={slot.tier} size="sm" />
        </div>
        {isReady ? (
          <span className="w-full py-0.5 rounded bg-emerald-400 text-slate-950 font-display text-[9px] short:text-[8px] font-extrabold uppercase leading-none text-center">
            Open!
          </span>
        ) : isUnlocking ? (
          <div className="w-full flex flex-col short:flex-row short:justify-center items-center gap-0.5">
            <span className="flex items-center gap-0.5 font-display text-[9px] short:text-[8px] font-extrabold text-sky-200 tabular-nums leading-none">
              <Timer className="w-2.5 h-2.5 short:hidden" />
              {formatCountdown(secsLeft)}
            </span>
            <span className="flex items-center gap-0.5 text-[8px] short:hidden font-bold text-fuchsia-300 leading-none">
              <Gem className="w-2 h-2" />
              {meta.gemSkipCost}
            </span>
          </div>
        ) : (
          <span className="w-full py-0.5 rounded bg-amber-400/90 text-slate-950 font-display text-[8px] short:text-[7px] font-extrabold uppercase leading-none text-center truncate px-0.5">
            {anyUnlocking ? `${meta.gemSkipCost}G` : 'Unlock'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Notification Toast */}
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-[70] px-5 py-2 rounded-xl bg-slate-950 border-[3px] border-amber-400 text-amber-300 font-display text-lg font-extrabold italic uppercase shadow-[0_5px_0_#020617] whitespace-nowrap"
        >
          {toast.text}
        </div>
      )}

      {/* ---------- TOP BAR (Profile + Trophy Road · Currencies + Gifts + Alerts + Settings) ---------- */}
      <header className="pointer-events-auto relative z-30 flex items-center justify-between gap-1.5 sm:gap-2 safe-px safe-pt pt-2.5 short:pt-1">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {/* Player Profile Pill */}
          <button
            type="button"
            onClick={() => {
              setNavTab('profile');
              onPlayUiSound();
            }}
            className="flex items-center gap-2 pr-2.5 py-1 pl-1 rounded-2xl bg-slate-950/92 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_4px_0_#020617] cursor-pointer text-left shrink-0"
          >
            <HeroEmblem hero={activeHero} size="sm" />
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs md:text-sm font-extrabold uppercase tracking-wide whitespace-nowrap">
                  {lobby.playerName}
                </span>
                <span className="px-1.5 rounded bg-sky-500 text-slate-950 font-display text-[9px] font-extrabold whitespace-nowrap">
                  LV {playerLevel}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <div className="w-16 md:w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-amber-300"
                    style={{ width: `${Math.max(12, Math.round((xpValue / 1000) * 100))}%` }}
                  />
                </div>
                <span className="hidden sm:inline text-[9px] font-bold text-sky-300 tabular-nums">{xpValue}/1K</span>
              </div>
            </div>
          </button>

          {/* Trophy Road Widget */}
          <button
            type="button"
            onClick={() => {
              setShowTrophyModal(true);
              onPlayUiSound();
            }}
            className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-slate-950/92 hover:bg-slate-900 border-[2.5px] border-amber-400/70 shadow-[0_4px_0_#020617] cursor-pointer shrink-0"
          >
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="text-left leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-extrabold text-amber-300 tabular-nums">
                  {profile.trophies}
                </span>
                <span className="hidden md:inline text-[9px] font-bold uppercase text-sky-300 whitespace-nowrap">
                  {arena.name}
                </span>
              </div>
              <div className="hidden sm:block w-16 md:w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                  style={{ width: `${Math.min(100, Math.round((profile.trophies / arena.nextAt) * 100))}%` }}
                />
              </div>
            </div>
            {readyTrophyCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border-2 border-slate-950 font-display text-[10px] font-extrabold text-white flex items-center justify-center">
                {readyTrophyCount}
              </span>
            )}
          </button>
        </div>

        {/* Right Currencies, Gifts Token & Quick Icons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNavTab('shop');
              onPlayUiSound();
            }}
            className="flex items-center gap-1 px-2 md:px-2.5 py-1.5 rounded-xl bg-slate-950/92 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] cursor-pointer whitespace-nowrap"
          >
            <Coins className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-display text-xs md:text-sm font-extrabold tabular-nums text-amber-300">
              {profile.coins}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setNavTab('shop');
              onPlayUiSound();
            }}
            className="flex items-center gap-1 px-2 md:px-2.5 py-1.5 rounded-xl bg-slate-950/92 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] cursor-pointer whitespace-nowrap"
          >
            <Gem className="w-4 h-4 text-fuchsia-400 shrink-0" />
            <span className="font-display text-xs md:text-sm font-extrabold tabular-nums text-fuchsia-200">
              {profile.gems}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowGiftsModal(true);
              onPlayUiSound();
            }}
            className="relative hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-rose-600 to-rose-800 hover:brightness-110 border-[2.5px] border-amber-300 shadow-[0_3px_0_#020617] cursor-pointer whitespace-nowrap"
            title="Gifts Hunt Event"
          >
            <Gift className="w-4 h-4 text-amber-200 shrink-0" />
            <span className="font-display text-xs md:text-sm font-extrabold tabular-nums text-white">
              {lobby.gifts}
            </span>
            {readyGiftsCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-0.5 rounded-full bg-emerald-400 text-slate-950 border border-slate-950 font-display text-[9px] font-extrabold flex items-center justify-center">
                {readyGiftsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative w-9 h-9 short:w-8 short:h-8 rounded-xl bg-slate-950/92 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center cursor-pointer"
            aria-label="Alerts"
          >
            <Bell className="w-4 h-4 text-sky-300" />
            {(dailyAvailable || freeChestAvailable || readyMissionsCount > 0 || readyGiftsCount > 0 || readyTrophyCount > 0) && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 border-2 border-slate-950" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="hidden sm:flex w-9 h-9 short:w-8 short:h-8 rounded-xl bg-slate-950/92 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] items-center justify-center cursor-pointer"
            aria-label="Toggle Mute"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreenLandscape()}
            className="w-9 h-9 short:w-8 short:h-8 rounded-xl bg-slate-950/92 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center cursor-pointer"
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Landscape'}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Landscape'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-amber-300" />
            ) : (
              <Maximize2 className="w-4 h-4 text-amber-300" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="w-9 h-9 short:w-8 short:h-8 rounded-xl bg-slate-950/92 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center cursor-pointer"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4 text-white" />
          </button>
        </div>
      </header>

      {/* ---------- CENTER CONTENT PER TAB ---------- */}
      <main className="relative flex-1 min-h-0 flex items-center justify-center safe-px overflow-hidden">
        {/* ===== HOME (FIGHT): AUTHENTIC FRAG 3D LOBBY ===== */}
        {navTab === 'home' && (
          <div className="w-full h-full flex flex-col justify-between py-2 md:py-3 short:py-1">
            {/* Mid row: Left Chest Queue · Open 3D Center w/ Cycle Arrows · Right Gifts Hunt & Quests */}
            <div className="flex-1 min-h-0 flex items-center justify-between gap-2">
              {/* LEFT RAIL: Free Chest + 4-Slot Chest Queue */}
              <div className="pointer-events-auto flex flex-col gap-2 short:gap-1 w-[92px] sm:w-[116px] short:w-[104px] shrink-0">
                <button
                  type="button"
                  disabled={!freeChestAvailable}
                  onClick={onClaimFreeChest}
                  className={`flex items-center gap-1.5 px-2 py-1.5 short:py-1 rounded-xl border-[2.5px] shadow-[0_4px_0_#020617] short:shadow-[0_2px_0_#020617] text-left cursor-pointer disabled:cursor-default ${
                    freeChestAvailable
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 border-amber-300 text-white hover:brightness-110'
                      : 'bg-slate-950/85 border-slate-800 text-slate-400'
                  }`}
                >
                  <Gift className="w-4 h-4 short:w-3.5 short:h-3.5 shrink-0" />
                  <div className="leading-none min-w-0">
                    <div className="font-display text-[10px] short:text-[9px] font-extrabold uppercase truncate">
                      {freeChestAvailable ? 'Free Chest' : 'Claimed'}
                    </div>
                    <div className="text-[8px] short:hidden font-bold opacity-90 truncate">
                      {freeChestAvailable ? 'Tap to Open' : 'Daily Ready'}
                    </div>
                  </div>
                </button>

                <div className="rounded-2xl bg-slate-950/75 border-2 border-white/15 p-1.5 short:p-1">
                  <div className="flex items-center justify-between px-1 mb-1 short:mb-0.5">
                    <span className="font-display text-[9px] short:text-[8px] font-extrabold uppercase text-amber-300">
                      Chests
                    </span>
                    <span className="text-[8px] font-bold text-slate-300 tabular-nums">
                      {readyChestsCount > 0 ? `${readyChestsCount} Ready` : `${lobby.chestSlots.filter(Boolean).length}/4`}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 short:gap-1">
                    {lobby.chestSlots.map((slot, i) => renderChestSlot(slot, i))}
                  </div>
                </div>
              </div>

              {/* CENTER: Hero Quick-Cycle Left Arrow */}
              <button
                type="button"
                onClick={() => cycleHero(-1)}
                aria-label="Previous hero"
                className="pointer-events-auto hidden md:flex w-10 h-10 rounded-full bg-slate-950/80 hover:bg-amber-400 hover:text-slate-950 border-2 border-white/25 items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Open unobstructed center window for live 3D rotating hero */}
              <div className="flex-1 h-full" />

              {/* CENTER: Hero Quick-Cycle Right Arrow */}
              <button
                type="button"
                onClick={() => cycleHero(1)}
                aria-label="Next hero"
                className="pointer-events-auto hidden md:flex w-10 h-10 rounded-full bg-slate-950/80 hover:bg-amber-400 hover:text-slate-950 border-2 border-white/25 items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* RIGHT RAIL: GIFTS HUNT Event · Season Pass & Missions · Promo Code */}
              <div className="pointer-events-auto flex flex-col gap-2 short:gap-1 w-[112px] sm:w-[152px] short:w-[126px] shrink-0">
                {/* Featured Event: GIFTS HUNT (from referenced video) */}
                <button
                  type="button"
                  onClick={() => {
                    setShowGiftsModal(true);
                    onPlayUiSound();
                  }}
                  className="relative flex flex-col p-2 short:p-1.5 rounded-2xl bg-gradient-to-br from-rose-600 via-red-700 to-amber-700 hover:brightness-110 border-[2.5px] border-amber-300 shadow-[0_5px_0_#020617] short:shadow-[0_2px_0_#020617] text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-[11px] sm:text-xs short:text-[10px] font-extrabold italic uppercase text-amber-200 leading-none whitespace-nowrap">
                      Gifts Hunt
                    </span>
                    <Gift className="w-4 h-4 short:w-3.5 short:h-3.5 text-amber-200 shrink-0" />
                  </div>
                  <div className="mt-1.5 short:mt-1 w-full h-2 short:h-1.5 rounded-full bg-slate-950/60 overflow-hidden border border-white/20">
                    <div
                      className="h-full bg-gradient-to-r from-amber-300 to-yellow-200"
                      style={{
                        width: `${Math.min(100, Math.round((lobby.gifts / nextGiftTier.giftsRequired) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="mt-1 short:mt-0.5 flex items-center justify-between text-[9px] short:text-[8px] font-bold text-white tabular-nums">
                    <span>
                      {lobby.gifts}/{nextGiftTier.giftsRequired}
                    </span>
                    <span className="text-amber-200 truncate">{readyGiftsCount > 0 ? 'CLAIM!' : '+2/KO'}</span>
                  </div>
                  {readyGiftsCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-slate-950 border-2 border-slate-950 font-display text-[10px] font-extrabold flex items-center justify-center">
                      {readyGiftsCount}
                    </span>
                  )}
                </button>

                {/* Season Pass & Daily Missions */}
                <button
                  type="button"
                  onClick={() => {
                    setMissionSubTab(readySeasonCount > 0 && readyMissionsCount === 0 ? 'pass' : 'daily');
                    setShowMissions(true);
                    onPlayUiSound();
                  }}
                  className="relative flex flex-col p-2 short:p-1.5 rounded-2xl bg-slate-950/90 hover:bg-slate-900 border-[2.5px] border-sky-400/70 shadow-[0_4px_0_#020617] short:shadow-[0_2px_0_#020617] text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-[11px] sm:text-xs short:text-[10px] font-extrabold uppercase text-sky-300 leading-none whitespace-nowrap">
                      Pass &amp; Quests
                    </span>
                    <Sparkles className="w-3.5 h-3.5 short:w-3 short:h-3 text-amber-300 shrink-0" />
                  </div>
                  <div className="text-[9px] short:text-[8px] font-bold text-slate-300 mt-1 short:mt-0.5 tabular-nums truncate">
                    {lobby.seasonXp} XP ·{' '}
                    <span className="text-emerald-300">
                      {readyMissionsCount + readySeasonCount > 0
                        ? `${readyMissionsCount + readySeasonCount} Ready`
                        : `${LOBBY_DAILY_MISSIONS.length - roster.claimedMissions.length} Active`}
                    </span>
                  </div>
                  {readyMissionsCount + readySeasonCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 border-2 border-slate-950 font-display text-[10px] font-extrabold flex items-center justify-center">
                      {readyMissionsCount + readySeasonCount}
                    </span>
                  )}
                </button>

                {/* Promo Code */}
                <button
                  type="button"
                  onClick={() => {
                    setCodeError('');
                    setShowGiftModal(true);
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 short:py-1 rounded-xl bg-slate-950/90 hover:bg-emerald-500 hover:text-slate-950 border-2 border-emerald-400/75 shadow-[0_3px_0_#020617] short:shadow-[0_2px_0_#020617] text-emerald-300 font-display text-[10px] short:text-[9px] font-extrabold uppercase cursor-pointer transition-colors"
                >
                  <Ticket className="w-3.5 h-3.5 short:w-3 short:h-3 shrink-0" />
                  <span className="whitespace-nowrap">Promo Code</span>
                </button>
              </div>
            </div>

            {/* Bottom row: Hero Identity (Left) · Mini Battle Deck + Mode + Giant FIGHT! (Right) */}
            <div className="flex flex-col sm:flex-row short:flex-row sm:items-end short:items-end justify-between gap-2.5 short:gap-2 pt-1 short:pt-0.5">
              {/* Left: Active Hero Badge */}
              <div className="pointer-events-auto flex items-center gap-2.5 short:gap-2 p-2 short:p-1.5 pr-3.5 short:pr-2.5 rounded-2xl bg-slate-950/90 border-[3px] border-slate-950 shadow-[0_5px_0_#020617] short:shadow-[0_3px_0_#020617] max-w-[310px] short:max-w-[235px]">
                <div className="short:scale-90 short:-m-1 shrink-0">
                  <HeroEmblem hero={activeHero} size="md" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 short:gap-1 text-[9px] short:text-[8px] font-display font-extrabold uppercase whitespace-nowrap">
                    <span style={{ color: rarityInfo.hex }}>{rarityInfo.label}</span>
                    <span className="text-slate-500">·</span>
                    <span style={{ color: HERO_CLASS_COLOR[activeHero.heroClass] }}>{activeHero.heroClass}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-amber-300">LV {activeLevel}</span>
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl short:text-xl font-extrabold italic uppercase leading-none mt-0.5 frag-text-stroke truncate">
                    {activeHero.name}
                  </h1>
                  <div className="text-[10px] short:text-[9px] font-semibold text-sky-200 truncate">
                    {activeHero.weaponName} · <span className="text-amber-300">{activeHero.abilityName}</span>
                  </div>
                </div>
              </div>

              {/* Right: Mini 4-Hero Battle Deck + Mode + Giant FIGHT! */}
              <div className="pointer-events-auto flex items-end justify-end gap-2 short:gap-1.5 self-end flex-wrap sm:flex-nowrap short:flex-nowrap">
                {/* Active Battle Deck mini strip */}
                <button
                  type="button"
                  onClick={() => {
                    setNavTab('deck');
                    onPlayUiSound();
                  }}
                  className="hidden lg:flex items-center gap-1 p-1.5 rounded-2xl bg-slate-950/90 hover:border-amber-300 border-[2.5px] border-slate-800 shadow-[0_4px_0_#020617] cursor-pointer"
                  title="Edit Battle Deck"
                >
                  {lobby.battleDeck.map((hid) => {
                    const dh = getHeroById(hid);
                    const isLead = hid === activeHero.id;
                    return (
                      <div
                        key={hid}
                        className={`relative w-10 h-12 rounded-lg overflow-hidden border-2 ${
                          isLead ? 'border-amber-300' : 'border-slate-700'
                        }`}
                      >
                        <img
                          src={dh.portraitUrl}
                          alt={dh.name}
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-slate-950/85 text-[7px] font-display font-extrabold uppercase text-center leading-tight">
                          {dh.name}
                        </div>
                      </div>
                    );
                  })}
                </button>

                {/* Mode Picker */}
                <button
                  type="button"
                  onClick={() => {
                    const next: MatchMode =
                      selectedMode === 'classic'
                        ? 'suddendeath'
                        : selectedMode === 'suddendeath'
                        ? 'practice'
                        : 'classic';
                    setSelectedMode(next);
                    onPlayUiSound();
                  }}
                  className="flex flex-col items-center justify-center px-3.5 short:px-2.5 py-2 short:py-1.5 rounded-2xl bg-slate-950/92 hover:bg-slate-900 border-[3px] border-sky-400/75 shadow-[0_5px_0_#020617] short:shadow-[0_3px_0_#020617] cursor-pointer min-h-[58px] short:min-h-[44px]"
                  title="Tap to cycle Arena Mode"
                >
                  <span className="text-[9px] short:text-[8px] font-bold uppercase text-sky-300 leading-none">Mode</span>
                  <span className="font-display text-sm short:text-xs font-extrabold italic uppercase whitespace-nowrap mt-0.5">
                    {selectedMode === 'classic'
                      ? '4v4 Classic'
                      : selectedMode === 'suddendeath'
                      ? '2x Mayhem'
                      : 'Practice'}
                  </span>
                </button>

                {/* Giant Golden FIGHT! Button */}
                <button
                  type="button"
                  onClick={() => onStartBattle()}
                  className="flex items-center justify-center gap-2 short:gap-1.5 px-7 md:px-11 short:px-5 py-3 short:py-1.5 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#f59e0b] hover:brightness-105 border-[4px] short:border-[3px] border-slate-950 shadow-[0_6px_0_#020617] short:shadow-[0_3px_0_#020617] active:translate-y-1 transition-transform cursor-pointer"
                >
                  <Play className="w-6 h-6 short:w-5 short:h-5 fill-slate-950 text-slate-950 shrink-0" />
                  <span className="font-display text-3xl md:text-4xl short:text-2xl font-extrabold italic uppercase text-slate-950 tracking-wide leading-none whitespace-nowrap">
                    BATTLE
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== DECK: 4-HERO ACTIVE BATTLE DECK BUILDER ===== */}
        {navTab === 'deck' && (
          <div className="pointer-events-auto w-full max-w-4xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold italic uppercase frag-text-stroke leading-none">
                  Battle Deck
                </h2>
                <p className="text-xs text-sky-200 mt-1">
                  Pick a squad slot below, then click any hero to swap them into your active 4v4 lineup.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNavTab('heroes')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] font-display text-sm font-extrabold uppercase cursor-pointer"
              >
                <Rotate3D className="w-4 h-4" />
                <span>Open 3D Viewer</span>
              </button>
            </div>

            {/* Active 4-Slot Squad */}
            <div className="p-4 rounded-3xl bg-slate-950/92 border-[3px] border-amber-400/75 shadow-[0_8px_0_#020617]">
              <div className="flex items-center justify-between mb-3">
                <span className="font-display text-base font-extrabold uppercase text-amber-300">
                  Active Squad (4 Heroes)
                </span>
                <span className="text-[11px] font-bold text-slate-300">
                  Editing Slot #{selectedDeckSlot + 1}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {lobby.battleDeck.map((hid, idx) => {
                  const h = getHeroById(hid);
                  const lv = roster.heroLevels[hid] ?? 1;
                  const cards = lobby.heroCards[hid] ?? 0;
                  const need = getCardsNeededForLevel(lv);
                  const isSel = selectedDeckSlot === idx;
                  const isLead = hid === activeHero.id;
                  return (
                    <button
                      key={`slot_${idx}`}
                      type="button"
                      onClick={() => {
                        setSelectedDeckSlot(idx);
                        onSetLeadHero(hid);
                      }}
                      className={`group relative rounded-2xl overflow-hidden border-[3px] text-left cursor-pointer transition-transform ${
                        isSel ? 'border-amber-300 scale-[1.03] ring-2 ring-amber-400/60' : 'border-slate-800 hover:border-white/40'
                      }`}
                      style={{
                        background: `linear-gradient(160deg, ${h.cardGradFrom} 0%, ${h.cardGradTo} 100%)`,
                      }}
                    >
                      <div className="h-[138px] relative overflow-hidden">
                        <img src={h.portraitUrl} alt={h.name} className="w-full h-full object-cover object-top" />
                        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent" />
                        <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between">
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/90 text-[9px] font-display font-extrabold text-amber-300">
                            {isLead ? 'LEAD' : `SLOT ${idx + 1}`}
                          </span>
                          <span
                            className="w-5 h-5 rounded bg-slate-950/90 border border-white/25 flex items-center justify-center"
                            style={{ color: h.accentHex }}
                          >
                            <AbilityIconGlyph icon={h.abilityIcon} className="w-3 h-3" />
                          </span>
                        </div>
                        <div className="absolute inset-x-2 bottom-1.5">
                          <div className="font-display text-lg font-extrabold italic uppercase leading-none text-white">
                            {h.name}
                          </div>
                          <div className="text-[9px] font-bold text-slate-200 mt-0.5">
                            {h.heroClass} · LV {lv}
                          </div>
                        </div>
                      </div>
                      <div className="bg-slate-950 p-2">
                        <div className="flex justify-between text-[9px] font-bold text-slate-300 tabular-nums mb-1">
                          <span>Cards</span>
                          <span className={cards >= need ? 'text-emerald-400' : 'text-sky-300'}>
                            {cards}/{need}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${cards >= need ? 'bg-emerald-400' : 'bg-sky-400'}`}
                            style={{ width: `${Math.min(100, Math.round((cards / need) * 100))}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full 6-Hero Bench Collection */}
            <div className="p-4 rounded-3xl bg-slate-950/92 border-[3px] border-slate-950 shadow-[0_8px_0_#020617]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="font-display text-base font-extrabold uppercase text-sky-300">
                  All Heroes ({FRAGGO_HEROES.length})
                </span>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['All', 'Assault', 'Tank', 'Sniper', 'Support', 'Specialist', 'Engineer'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setRoleFilter(cls)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold uppercase shrink-0 cursor-pointer border ${
                        roleFilter === cls
                          ? 'bg-sky-400 text-slate-950 border-slate-950'
                          : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/30'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {filteredHeroes.map((h) => {
                  const inDeck = lobby.battleDeck.includes(h.id);
                  const lv = roster.heroLevels[h.id] ?? 1;
                  const cards = lobby.heroCards[h.id] ?? 0;
                  const need = getCardsNeededForLevel(lv);
                  const canUpgrade = profile.coins >= getUpgradeCost(lv);
                  return (
                    <div
                      key={h.id}
                      className={`rounded-2xl overflow-hidden border-[2.5px] bg-slate-900 flex flex-col ${
                        inDeck ? 'border-amber-400' : 'border-slate-700'
                      }`}
                    >
                      <div className="relative h-24 overflow-hidden">
                        <img src={h.portraitUrl} alt={h.name} className="w-full h-full object-cover object-top" />
                        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950 to-transparent" />
                        <div className="absolute bottom-1 left-1.5 font-display text-sm font-extrabold italic uppercase text-white leading-none">
                          {h.name}
                        </div>
                        <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-slate-950/90 text-[8px] font-display font-extrabold text-amber-300">
                          LV {lv}
                        </span>
                      </div>
                      <div className="p-1.5 flex flex-col gap-1">
                        <div className="text-[8px] font-bold uppercase text-slate-300 flex justify-between tabular-nums">
                          <span style={{ color: HERO_CLASS_COLOR[h.heroClass] }}>{h.heroClass}</span>
                          <span>{cards}/{need}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSwapDeckSlot(selectedDeckSlot, h.id)}
                          className={`w-full py-1 rounded-lg font-display text-[10px] font-extrabold uppercase cursor-pointer ${
                            inDeck
                              ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                              : 'bg-sky-400 text-slate-950'
                          }`}
                        >
                          {inDeck ? 'In Deck' : `Slot #${selectedDeckSlot + 1}`}
                        </button>
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgradeHero(h.id)}
                          className="w-full py-1 rounded-lg bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display text-[10px] font-extrabold uppercase cursor-pointer"
                        >
                          Up · {getUpgradeCost(lv)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ===== HEROES: IMMERSIVE 3D SHOWCASE + COLLECTION & UPGRADE ===== */}
        {navTab === 'heroes' && (
          <div className="w-full h-full flex flex-col short:flex-row lg:flex-row items-stretch justify-between gap-3 short:gap-2 py-2 short:py-1 overflow-hidden">
            <div className="flex-1 flex flex-col justify-between min-h-[190px] short:min-h-0 pointer-events-none">
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/90 border border-white/20 text-[10px] font-display font-bold uppercase tracking-wider text-amber-300">
                  <Rotate3D className="w-3.5 h-3.5" />
                  <span>Drag 360° · Scroll Zoom</span>
                </div>
                {(
                  [
                    { id: 'idle', label: 'Idle' },
                    { id: 'shoot', label: 'Fire' },
                    { id: 'ability', label: 'Ability' },
                    { id: 'victory', label: 'Victory' },
                    { id: 'defeat', label: 'Defeat' },
                    { id: 'inspect', label: 'Inspect' },
                  ] as const
                ).map((pose) => (
                  <button
                    key={pose.id}
                    type="button"
                    onClick={() => {
                      setPoseMode(pose.id);
                      if (pose.id === 'inspect') setCameraPreset('inspect');
                    }}
                    className={`pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-display font-extrabold uppercase cursor-pointer transition-colors ${
                      poseMode === pose.id
                        ? 'bg-amber-400 text-slate-950 border-slate-950'
                        : 'bg-slate-950/90 text-white border-white/20 hover:border-amber-300'
                    }`}
                  >
                    <span>{pose.label}</span>
                  </button>
                ))}
              </div>

              <div className="pointer-events-auto self-start flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border-2 border-slate-950 shadow-[0_3px_0_#020617]">
                {(
                  [
                    { id: 'hero', label: 'Hero' },
                    { id: 'closeup', label: 'Close-Up' },
                    { id: 'inspect', label: 'Weapon' },
                    { id: 'side', label: 'Side' },
                    { id: 'back', label: 'Back' },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      setCameraPreset(cam.id);
                      if (cam.id === 'inspect') setPoseMode('inspect');
                    }}
                    className={`px-2.5 py-1 rounded-lg font-display text-[11px] font-extrabold uppercase cursor-pointer transition-colors ${
                      cameraPreset === cam.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            </div>

            <aside className="pointer-events-auto w-full short:w-[320px] lg:w-[405px] max-h-[56vh] short:max-h-full lg:max-h-full rounded-3xl bg-slate-950/94 border-[3px] border-slate-950 shadow-[0_10px_0_#020617] p-4 short:p-2.5 flex flex-col gap-3 short:gap-2 overflow-y-auto">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-display font-extrabold uppercase">
                    <span style={{ color: rarityInfo.hex }}>{rarityInfo.label}</span>
                    <span className="text-slate-500">·</span>
                    <span style={{ color: HERO_CLASS_COLOR[activeHero.heroClass] }}>{activeHero.heroClass}</span>
                    {activeUnlocked && (
                      <>
                        <span className="text-slate-500">·</span>
                        <span className="text-amber-300">LV {activeLevel}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-3xl font-extrabold italic uppercase leading-none mt-1 frag-text-stroke">
                    {activeHero.name}
                  </h2>
                  <p className="text-[11px] text-sky-200 mt-0.5">{activeHero.personality}</p>
                </div>
                <HeroEmblem hero={activeHero} size="md" />
              </div>

              {/* Card Count bar */}
              <div className="p-2 rounded-xl bg-slate-900 border border-white/10">
                <div className="flex justify-between text-[10px] font-bold uppercase text-slate-300 tabular-nums">
                  <span>Hero Cards</span>
                  <span className={activeCards >= cardsNeeded ? 'text-emerald-400' : 'text-sky-300'}>
                    {activeCards} / {cardsNeeded}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    className={`h-full ${activeCards >= cardsNeeded ? 'bg-emerald-400' : 'bg-sky-400'}`}
                    style={{ width: `${Math.min(100, Math.round((activeCards / cardsNeeded) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                {[
                  { label: 'HP', val: Math.round(activeHero.hp * lvlBonus), max: 320, col: '#22c55e' },
                  { label: 'DMG', val: Math.round(activeHero.damage * lvlBonus), max: 90, col: '#ef4444' },
                  { label: 'Speed', val: Math.round(activeHero.speed * 10), max: 140, col: '#38bdf8' },
                  { label: 'Range', val: activeHero.range, max: 130, col: '#c084fc' },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between text-[10px] font-bold uppercase text-slate-300">
                      <span>{s.label}</span>
                      <span className="text-white tabular-nums">{s.val}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden mt-0.5">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (s.val / s.max) * 100)}%`, backgroundColor: s.col }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-amber-400/25">
                  <div className="text-[9px] font-bold uppercase text-amber-300">Weapon · {activeHero.weaponType}</div>
                  <div className="font-display text-sm font-extrabold uppercase leading-tight truncate mt-0.5">
                    {activeHero.weaponName}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-sky-400/25">
                  <div className="flex items-center gap-1 text-[9px] font-bold uppercase text-sky-300">
                    <span style={{ color: activeHero.accentHex }}>
                      <AbilityIconGlyph icon={activeHero.abilityIcon} className="w-3 h-3" />
                    </span>
                    <span>Ability (E)</span>
                  </div>
                  <div className="font-display text-sm font-extrabold uppercase leading-tight truncate mt-0.5">
                    {activeHero.abilityName}
                  </div>
                  <div className="text-[9px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                    {activeHero.abilityDesc}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-slate-900 border border-amber-400/45 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[9px] font-bold uppercase text-amber-300">
                    Ultimate (U) · {activeHero.ultimateName}
                  </div>
                  <div className="text-[10px] text-slate-200 leading-snug mt-0.5">{activeHero.ultimateDesc}</div>
                </div>
              </div>

              {activeUnlocked ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onUpgradeHero(activeHero.id)}
                    disabled={profile.coins < getUpgradeCost(activeLevel)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 border-2 border-slate-950 font-display text-base font-extrabold uppercase cursor-pointer"
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>Upgrade · {getUpgradeCost(activeLevel)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartBattle()}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 font-display text-base font-extrabold italic uppercase cursor-pointer"
                  >
                    Play
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onUnlockHero(activeHero.id)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    Unlock · {activeHero.unlockCoins ? `${activeHero.unlockCoins} Coins` : `${activeHero.unlockGems} Gems`}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(['All', 'Assault', 'Tank', 'Sniper', 'Support', 'Specialist', 'Engineer'] as const).map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setRoleFilter(cls)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold uppercase shrink-0 cursor-pointer border ${
                      roleFilter === cls
                        ? 'bg-sky-400 text-slate-950 border-slate-950'
                        : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {filteredHeroes.map((h) => {
                  const unlocked = roster.unlockedHeroIds.includes(h.id);
                  const isSel = h.id === activeHero.id;
                  const hRarity = RARITY_COLORS[h.rarity];
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onSelectHero(h.id)}
                      className={`group relative h-[120px] rounded-2xl border-[2.5px] overflow-hidden cursor-pointer text-left transition-transform ${
                        isSel ? 'scale-[1.04] ring-2 ring-amber-300' : 'hover:scale-[1.02]'
                      }`}
                      style={{
                        borderColor: isSel ? '#facc15' : hRarity.hex,
                        background: `linear-gradient(155deg, ${h.cardGradFrom} 0%, ${h.cardGradTo} 100%)`,
                      }}
                    >
                      <img
                        src={h.portraitUrl}
                        alt={h.name}
                        draggable={false}
                        className={`w-full h-full object-cover object-top select-none pointer-events-none ${
                          !unlocked ? 'grayscale opacity-65' : ''
                        }`}
                      />
                      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
                      <div className="absolute top-1 left-1 right-1 flex items-center justify-between gap-1">
                        <span
                          className="px-1 py-0.5 rounded text-[8px] font-display font-extrabold uppercase text-slate-950 leading-none"
                          style={{ backgroundColor: hRarity.hex }}
                        >
                          {unlocked ? `LV ${roster.heroLevels[h.id] ?? 1}` : 'LOCK'}
                        </span>
                        <span
                          className="w-4 h-4 rounded bg-slate-950/90 border border-white/25 flex items-center justify-center shrink-0"
                          style={{ color: h.accentHex }}
                        >
                          <AbilityIconGlyph icon={h.abilityIcon} className="w-2.5 h-2.5" />
                        </span>
                      </div>
                      <div className="absolute inset-x-1.5 bottom-1">
                        <div className="font-display text-xs font-extrabold uppercase italic leading-none text-white truncate">
                          {h.name}
                        </div>
                        <div
                          className="text-[8px] font-bold uppercase leading-tight mt-0.5 truncate"
                          style={{ color: HERO_CLASS_COLOR[h.heroClass] }}
                        >
                          {h.heroClass}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        )}

        {/* ===== EVENTS: GIFTS HUNT + TROPHY ROAD + ARENA MODES ===== */}
        {navTab === 'events' && (
          <div className="pointer-events-auto w-full max-w-4xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
            <h2 className="font-display text-4xl font-extrabold italic uppercase text-center frag-text-stroke">
              Events &amp; Arena Modes
            </h2>

            {/* Featured GIFTS HUNT Banner */}
            <div className="p-5 rounded-3xl bg-gradient-to-r from-rose-700 via-red-800 to-amber-700 border-[3px] border-amber-300 shadow-[0_8px_0_#020617] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-950/50 border-2 border-amber-300 flex items-center justify-center shrink-0">
                  <Gift className="w-9 h-9 text-amber-300" />
                </div>
                <div>
                  <div className="text-[10px] font-display font-extrabold uppercase tracking-wider text-amber-200">
                    Special Event · +2 Gifts per KO · +10 per Win
                  </div>
                  <h3 className="font-display text-3xl font-extrabold italic uppercase leading-none mt-0.5">
                    Gifts Hunt Track
                  </h3>
                  <div className="text-xs text-white/90 mt-1 tabular-nums">
                    {lobby.gifts} Gifts Collected · Next Reward: {nextGiftTier.label} ({nextGiftTier.giftsRequired})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGiftsModal(true)}
                className="px-6 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 border-[3px] border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer whitespace-nowrap"
              >
                Open Track {readyGiftsCount > 0 ? `(${readyGiftsCount})` : ''}
              </button>
            </div>

            {/* Arena Modes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { id: 'classic' as MatchMode, title: 'Classic Arena', sub: 'Team Objective', desc: 'Destroy enemy bunkers and shatter the Base Core to earn chests & trophies.', grad: 'from-sky-600 to-blue-900' },
                { id: 'suddendeath' as MatchMode, title: '2x Mayhem', sub: 'High-Speed Kills', desc: 'Double damage for rapid KO streaks and fast Gifts Hunt farming.', grad: 'from-rose-600 to-orange-800' },
                { id: 'practice' as MatchMode, title: 'Practice Range', sub: 'Zero Risk', desc: 'Test your Battle Deck weapons, abilities, turrets, and jump pads.', grad: 'from-emerald-600 to-teal-900' },
              ].map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between p-5 rounded-3xl bg-gradient-to-br ${m.grad} border-[3px] border-slate-950 shadow-[0_8px_0_#020617]`}
                >
                  <div>
                    <span className="text-[10px] font-display font-extrabold uppercase tracking-wider text-amber-300">
                      {m.sub}
                    </span>
                    <h3 className="font-display text-3xl font-extrabold italic uppercase mt-0.5 frag-text-stroke">
                      {m.title}
                    </h3>
                    <p className="text-xs text-white/90 mt-2">{m.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartBattle(m.id)}
                    className="mt-5 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase shadow-[0_4px_0_#020617] cursor-pointer"
                  >
                    Deploy
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== SHOP: DAILY CRATE · CHESTS · CARD DEALS · PROMO CODES ===== */}
        {navTab === 'shop' && (
          <div className="pointer-events-auto w-full max-w-4xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
            <h2 className="font-display text-4xl font-extrabold italic uppercase text-center frag-text-stroke">
              FRAGGO Shop
            </h2>

            {/* Free Daily Crate */}
            <div className="p-4 rounded-3xl bg-slate-950/92 border-[3px] border-amber-400 shadow-[0_7px_0_#020617] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 border-2 border-slate-950 flex items-center justify-center shrink-0">
                  <Gift className="w-8 h-8 text-slate-950" />
                </div>
                <div>
                  <div className="font-display text-2xl font-extrabold italic uppercase">Free Daily Supply Crate</div>
                  <div className="text-xs text-slate-300">+150 Coins · +10 Gems · +10 Gifts</div>
                </div>
              </div>
              <button
                type="button"
                disabled={!dailyAvailable}
                onClick={onClaimDaily}
                className={`px-6 py-2.5 rounded-xl border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer disabled:opacity-50 ${
                  dailyAvailable ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {dailyAvailable ? 'Claim Free' : 'Claimed'}
              </button>
            </div>

            {/* Buy Chests */}
            <div>
              <div className="font-display text-lg font-extrabold uppercase text-amber-300 mb-2">Chests</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(
                  [
                    { tier: 'wood' as ChestTier, costCoins: 120 },
                    { tier: 'silver' as ChestTier, costCoins: 260 },
                    { tier: 'gold' as ChestTier, costGems: 25 },
                    { tier: 'inferno' as ChestTier, costGems: 45 },
                  ] as const
                ).map((c) => {
                  const meta = CHEST_META[c.tier];
                  return (
                    <div
                      key={c.tier}
                      className="p-3 rounded-2xl border-[3px] border-slate-950 shadow-[0_6px_0_#020617] flex flex-col items-center text-center"
                      style={{ background: `linear-gradient(160deg, ${meta.gradFrom} 0%, ${meta.gradTo} 100%)` }}
                    >
                      <ChestArt tier={c.tier} size="lg" />
                      <div className="font-display text-lg font-extrabold italic uppercase mt-1">{meta.name}</div>
                      <div className="text-[10px] text-white/85 tabular-nums">
                        {meta.cardsCount} Cards · +{meta.giftsBonus} Gifts
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onBuyShopChest(
                            c.tier,
                            'costCoins' in c ? c.costCoins : undefined,
                            'costGems' in c ? c.costGems : undefined
                          )
                        }
                        className="mt-3 w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 font-display text-sm font-extrabold uppercase cursor-pointer flex items-center justify-center gap-1"
                      >
                        {'costCoins' in c ? (
                          <>
                            <Coins className="w-3.5 h-3.5" />
                            <span>{c.costCoins}</span>
                          </>
                        ) : (
                          <>
                            <Gem className="w-3.5 h-3.5" />
                            <span>{c.costGems}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daily Hero Card Deals */}
            <div>
              <div className="font-display text-lg font-extrabold uppercase text-sky-300 mb-2">Daily Card Deals</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {DAILY_DEALS.map((d) => {
                  const h = getHeroById(d.heroId);
                  const bought = lobby.claimedDealIds.includes(d.id);
                  return (
                    <div
                      key={d.id}
                      className="p-3 rounded-2xl bg-slate-950/92 border-[3px] border-slate-800 shadow-[0_5px_0_#020617] flex flex-col items-center text-center"
                    >
                      <HeroEmblem hero={h} size="md" />
                      <div className="font-display text-base font-extrabold uppercase mt-2">
                        {h.name} ×{d.amount}
                      </div>
                      <div className="text-[10px] text-slate-400">{h.heroClass} Cards</div>
                      <button
                        type="button"
                        disabled={bought}
                        onClick={() => onBuyCardDeal(d.id, d.heroId, d.amount, d.costCoins)}
                        className="mt-2.5 w-full py-1.5 rounded-xl bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display text-xs font-extrabold uppercase cursor-pointer flex items-center justify-center gap-1"
                      >
                        {bought ? (
                          <span>Sold Out</span>
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" />
                            <span>{d.costCoins}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gem Exchange & Promo Code */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-slate-950/92 border-[3px] border-fuchsia-500/60 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display text-xl font-extrabold uppercase">Coin Vault</div>
                  <div className="text-xs text-slate-300">Trade 20 Gems → 300 Coins</div>
                </div>
                <button
                  type="button"
                  onClick={() => onExchangeGemsForCoins(20, 300)}
                  className="px-4 py-2 rounded-xl bg-fuchsia-400 hover:bg-fuchsia-300 text-slate-950 border-2 border-slate-950 font-display text-sm font-extrabold uppercase cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Gem className="w-3.5 h-3.5" />
                  <span>20</span>
                </button>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950/92 border-[3px] border-emerald-400/70 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display text-xl font-extrabold uppercase">Promo Codes</div>
                  <div className="text-xs text-slate-300">FRAGGO · FREESKIN · SOLARIS</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCodeError('');
                    setShowGiftModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-2 border-slate-950 font-display text-sm font-extrabold uppercase cursor-pointer shrink-0"
                >
                  Redeem
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== CLUB ===== */}
        {navTab === 'club' && (
          <div className="pointer-events-auto w-full max-w-3xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
            <div className="p-5 rounded-3xl bg-slate-950/92 border-[3px] border-sky-400 shadow-[0_8px_0_#020617] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-sky-500 border-2 border-slate-950 flex items-center justify-center shrink-0">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="font-display text-3xl font-extrabold italic uppercase leading-none">Solaris Vanguard</h2>
                  <div className="text-xs text-sky-300 font-bold mt-1">
                    {CLUB_MEMBERS.length + 1} Members · {CLUB_MEMBERS.reduce((s, m) => s + m.trophies, profile.trophies)} Club Trophies
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNavTab('profile')}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 font-display text-sm font-extrabold uppercase cursor-pointer whitespace-nowrap"
              >
                My Profile
              </button>
            </div>

            {/* Club Chest */}
            <div className="p-4 rounded-3xl bg-slate-950/92 border-[3px] border-amber-400/70 shadow-[0_6px_0_#020617] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <ChestArt tier="gold" size="md" />
                <div className="flex-1 min-w-0">
                  <div className="font-display text-xl font-extrabold uppercase">Weekly Club Chest</div>
                  <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                      style={{
                        width: `${Math.min(100, Math.round((lobby.clubChestProgress / lobby.clubChestMax) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="text-[10px] font-bold text-slate-300 mt-1 tabular-nums">
                    {lobby.clubChestProgress} / {lobby.clubChestMax} Club Eliminations
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={lobby.clubChestProgress < lobby.clubChestMax || lobby.clubChestClaimed}
                onClick={onClaimClubChest}
                className="px-4 py-2 rounded-xl bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 border-2 border-slate-950 font-display text-sm font-extrabold uppercase cursor-pointer shrink-0"
              >
                {lobby.clubChestClaimed ? 'Claimed' : lobby.clubChestProgress >= lobby.clubChestMax ? 'Open' : 'In Progress'}
              </button>
            </div>

            {/* Member List */}
            <div className="p-4 rounded-3xl bg-slate-950/92 border-[3px] border-slate-950 shadow-[0_8px_0_#020617] flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400 px-2">
                <span>Member</span>
                <span>Trophies / KOs</span>
              </div>
              {[
                { name: `${lobby.playerName} (You)`, role: 'Pilot', trophies: profile.trophies, heroId: activeHero.id, contributed: profile.totalElims },
                ...CLUB_MEMBERS,
              ]
                .sort((a, b) => b.trophies - a.trophies)
                .map((m) => {
                  const mh = getHeroById(m.heroId);
                  return (
                    <div
                      key={m.name}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-slate-900 border border-white/10"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <HeroEmblem hero={mh} size="sm" />
                        <div className="min-w-0">
                          <div className="font-display text-base font-extrabold uppercase truncate leading-none">
                            {m.name}
                          </div>
                          <div className="text-[10px] text-sky-300 font-bold mt-0.5">
                            {m.role} · {mh.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-display tabular-nums shrink-0">
                        <div className="text-sm font-extrabold text-amber-300">{m.trophies} 🏆</div>
                        <div className="text-[10px] font-bold text-slate-400">{m.contributed} KOs</div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ===== PROFILE ===== */}
        {navTab === 'profile' && (
          <div className="pointer-events-auto w-full max-w-3xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
            <div className="p-5 rounded-3xl bg-slate-950/92 border-[3px] border-amber-400 shadow-[0_8px_0_#020617] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <HeroEmblem hero={activeHero} size="lg" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span className="font-display text-sm font-extrabold uppercase text-amber-300">
                      {rankTier} · {arena.name}
                    </span>
                  </div>
                  {editingName ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = nameDraft.trim().slice(0, 14) || 'Pilot';
                        onUpdatePlayerName(trimmed);
                        setEditingName(false);
                      }}
                      className="flex items-center gap-2 mt-1"
                    >
                      <input
                        type="text"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400 font-display text-xl font-extrabold uppercase text-white outline-none w-36"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-display text-xs font-extrabold uppercase cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2 mt-1">
                      <h2 className="font-display text-3xl font-extrabold italic uppercase leading-none">
                        {lobby.playerName} LV {playerLevel}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingName(true)}
                        className="text-[10px] font-bold uppercase text-sky-300 hover:text-amber-300 underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                  <div className="text-xs text-sky-300 mt-1">
                    Lead Hero: {activeHero.name} ({activeHero.heroClass})
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-4xl font-extrabold text-amber-400 tabular-nums leading-none">
                  {profile.trophies}
                </div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Trophies</div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Wins', val: profile.wins, color: 'text-emerald-400' },
                { label: 'Matches', val: profile.matches, color: 'text-sky-400' },
                { label: 'Best Score', val: profile.bestScore, color: 'text-amber-400' },
                { label: 'Total KOs', val: profile.totalElims, color: 'text-rose-400' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="p-4 rounded-2xl bg-slate-950/92 border-[3px] border-slate-950 shadow-[0_5px_0_#020617] text-center"
                >
                  <div className={`font-display text-4xl font-extrabold tabular-nums ${s.color}`}>{s.val}</div>
                  <div className="text-[11px] font-bold uppercase text-slate-400 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ---------- BOTTOM NAVIGATION (SHOP · DECK · FIGHT · HEROES · EVENTS · CLUB) ---------- */}
      <nav className="pointer-events-auto relative z-30 flex items-stretch justify-center bg-slate-950/96 border-t-[3px] border-slate-800 safe-px safe-pb">
        {(
          [
            { id: 'shop', label: 'Shop', icon: ShoppingBag, badge: dailyAvailable ? 1 : 0 },
            { id: 'deck', label: 'Deck', icon: Layers, badge: 0 },
            { id: 'home', label: 'Fight', icon: Swords, badge: readyChestsCount },
            { id: 'heroes', label: 'Heroes', icon: Sparkles, badge: 0 },
            { id: 'events', label: 'Events', icon: Gift, badge: readyGiftsCount },
            { id: 'club', label: 'Club', icon: Users, badge: 0 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = navTab === t.id;
          const isFight = t.id === 'home';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setNavTab(t.id);
                onPlayUiSound();
              }}
              className={`relative flex-1 max-w-[140px] flex flex-col short:flex-row items-center justify-center gap-0.5 short:gap-1.5 py-2 short:py-1.5 px-1 transition-colors cursor-pointer border-t-[3px] ${
                active
                  ? 'border-amber-400 bg-gradient-to-b from-amber-400/22 to-transparent text-amber-300'
                  : isFight
                  ? 'border-sky-400/50 text-sky-200 hover:bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className={isFight ? 'w-5 h-5 short:w-4 short:h-4 text-amber-300' : 'w-5 h-5 short:w-4 short:h-4'} />
                {t.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-500 text-white border border-slate-950 font-display text-[9px] font-extrabold flex items-center justify-center">
                    {t.badge}
                  </span>
                )}
              </div>
              <span className="font-display text-[11px] sm:text-xs short:text-[10px] font-extrabold uppercase italic tracking-wide whitespace-nowrap">
                {t.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ==================== MODAL: CHEST OPENING REVEAL ==================== */}
      {chestReveal && (
        <div
          className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.9)' }}
        >
          <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border-[4px] border-amber-400 p-6 short:p-4 shadow-[0_14px_0_#020617] text-center">
            <div className="flex justify-center">
              <ChestArt tier={chestReveal.tier} size="lg" />
            </div>
            <h2 className="font-display text-3xl font-extrabold italic uppercase text-amber-300 mt-2 frag-text-stroke">
              {chestReveal.chestName} Opened!
            </h2>
            <div className="grid grid-cols-3 gap-2.5 mt-4 tabular-nums">
              <div className="p-2.5 rounded-2xl bg-slate-950 border-2 border-amber-400/40">
                <Coins className="w-5 h-5 text-amber-400 mx-auto" />
                <div className="font-display text-xl font-extrabold text-amber-300">+{chestReveal.coins}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Coins</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-950 border-2 border-fuchsia-400/40">
                <Gem className="w-5 h-5 text-fuchsia-400 mx-auto" />
                <div className="font-display text-xl font-extrabold text-fuchsia-300">+{chestReveal.gems}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Gems</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-950 border-2 border-rose-400/40">
                <Gift className="w-5 h-5 text-rose-400 mx-auto" />
                <div className="font-display text-xl font-extrabold text-rose-300">+{chestReveal.gifts}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Gifts</div>
              </div>
            </div>
            <div className="mt-4 text-[10px] font-display font-extrabold uppercase text-sky-300 mb-2">
              Hero Cards Earned
            </div>
            <div className="grid grid-cols-3 gap-2">
              {chestReveal.cards.map((c) => {
                const h = getHeroById(c.heroId);
                return (
                  <div
                    key={c.heroId}
                    className="rounded-xl overflow-hidden border-2 border-amber-300/60 bg-slate-950"
                  >
                    <div className="h-16 relative">
                      <img src={h.portraitUrl} alt={h.name} className="w-full h-full object-cover object-top" />
                      <span className="absolute bottom-0.5 right-1 px-1.5 rounded bg-emerald-400 text-slate-950 font-display text-[10px] font-extrabold">
                        +{c.amount}
                      </span>
                    </div>
                    <div className="py-1 font-display text-[10px] font-extrabold uppercase text-white">
                      {h.name}
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onCloseChestReveal}
              className="mt-5 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase cursor-pointer"
            >
              Collect All
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: GIFTS HUNT EVENT ==================== */}
      {showGiftsModal && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.88)' }}
        >
          <div className="relative w-full max-w-2xl max-h-[86dvh] short:max-h-[92dvh] flex flex-col rounded-3xl bg-slate-900 border-[4px] border-amber-300 p-5 short:p-3.5 shadow-[0_12px_0_#020617]">
            <button
              onClick={() => setShowGiftsModal(false)}
              className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 border-2 border-slate-950 flex items-center justify-center shrink-0">
                <Gift className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="font-display text-3xl font-extrabold italic uppercase frag-text-stroke leading-none">
                  Gifts Hunt Event
                </h2>
                <div className="text-xs text-amber-200 font-bold mt-1 tabular-nums">
                  {lobby.gifts} Gifts Collected · Earn +2 per KO &amp; +10 per Win in any Arena match!
                </div>
              </div>
            </div>
            <div className="mt-4 overflow-y-auto flex flex-col gap-2 pr-1">
              {GIFTS_HUNT_TIERS.map((t) => {
                const unlocked = lobby.gifts >= t.giftsRequired;
                const claimed = lobby.claimedGiftsTiers.includes(t.id);
                return (
                  <div
                    key={t.id}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                      claimed
                        ? 'bg-slate-950/60 border-slate-800 opacity-75'
                        : unlocked
                        ? 'bg-gradient-to-r from-rose-900/70 to-amber-900/60 border-amber-300'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-slate-900 border border-white/15 flex items-center justify-center shrink-0">
                        {t.chest ? (
                          <ChestArt tier={t.chest} size="sm" />
                        ) : t.cardHero ? (
                          <HeroEmblem hero={getHeroById(t.cardHero)} size="sm" />
                        ) : t.gems ? (
                          <Gem className="w-6 h-6 text-fuchsia-400" />
                        ) : (
                          <Coins className="w-6 h-6 text-amber-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-base font-extrabold uppercase truncate">{t.label}</div>
                        <div className="text-[11px] font-bold text-amber-300 tabular-nums">
                          {t.giftsRequired} Gifts Required
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked || claimed}
                      onClick={() => onClaimGiftsTier(t)}
                      className={`px-4 py-1.5 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer disabled:cursor-default shrink-0 ${
                        claimed
                          ? 'bg-slate-800 text-emerald-400'
                          : unlocked
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {claimed ? <Check className="w-4 h-4" /> : unlocked ? 'Claim' : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: TROPHY ROAD ==================== */}
      {showTrophyModal && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.88)' }}
        >
          <div className="relative w-full max-w-2xl max-h-[86dvh] short:max-h-[92dvh] flex flex-col rounded-3xl bg-slate-900 border-[4px] border-amber-400 p-5 short:p-3.5 shadow-[0_12px_0_#020617]">
            <button
              onClick={() => setShowTrophyModal(false)}
              className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-slate-950 flex items-center justify-center shrink-0">
                <Trophy className="w-7 h-7 text-slate-950" />
              </div>
              <div>
                <h2 className="font-display text-3xl font-extrabold italic uppercase frag-text-stroke leading-none">
                  Trophy Road
                </h2>
                <div className="text-xs text-amber-300 font-bold mt-1 tabular-nums">
                  {profile.trophies} Trophies · {arena.name}
                </div>
              </div>
            </div>
            <div className="mt-4 overflow-y-auto flex flex-col gap-2 pr-1">
              {TROPHY_ROAD.map((t) => {
                const unlocked = profile.trophies >= t.trophies;
                const claimed = lobby.claimedTrophyTiers.includes(t.id);
                return (
                  <div
                    key={t.id}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                      claimed
                        ? 'bg-slate-950/60 border-slate-800 opacity-75'
                        : unlocked
                        ? 'bg-slate-800/90 border-amber-400'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="min-w-[54px] py-1 px-2 rounded-lg bg-slate-950 border border-amber-400/50 text-center font-display text-xs font-extrabold text-amber-300 tabular-nums">
                        {t.trophies} 🏆
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-base font-extrabold uppercase truncate">
                          {t.arena} · {t.label}
                        </div>
                        <div className="text-[10px] font-bold text-slate-300 flex flex-wrap gap-2">
                          {t.coins && <span className="text-amber-300">+{t.coins} Coins</span>}
                          {t.gems && <span className="text-fuchsia-300">+{t.gems} Gems</span>}
                          {t.gifts && <span className="text-rose-300">+{t.gifts} Gifts</span>}
                          {t.chest && <span className="text-emerald-300">{CHEST_META[t.chest].name}</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked || claimed}
                      onClick={() => onClaimTrophyTier(t)}
                      className={`px-4 py-1.5 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer disabled:cursor-default shrink-0 ${
                        claimed
                          ? 'bg-slate-800 text-emerald-400'
                          : unlocked
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {claimed ? <Check className="w-4 h-4" /> : unlocked ? 'Claim' : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: SEASON PASS & DAILY MISSIONS ==================== */}
      {showMissions && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.88)' }}
        >
          <div className="relative w-full max-w-lg max-h-[85dvh] short:max-h-[92dvh] flex flex-col rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-5 short:p-3.5 shadow-[0_12px_0_#020617]">
            <button
              onClick={() => setShowMissions(false)}
              className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-display text-3xl font-extrabold italic uppercase frag-text-stroke">
              Pass &amp; Daily Quests
            </h2>
            <div className="mt-3 flex gap-2 p-1 rounded-xl bg-slate-950">
              <button
                type="button"
                onClick={() => setMissionSubTab('daily')}
                className={`flex-1 py-1.5 rounded-lg font-display text-xs font-extrabold uppercase cursor-pointer ${
                  missionSubTab === 'daily' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                Daily Quests {readyMissionsCount > 0 ? `(${readyMissionsCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setMissionSubTab('pass')}
                className={`flex-1 py-1.5 rounded-lg font-display text-xs font-extrabold uppercase cursor-pointer ${
                  missionSubTab === 'pass' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                Season Pass {readySeasonCount > 0 ? `(${readySeasonCount})` : ''}
              </button>
            </div>
            <div className="mt-3 overflow-y-auto flex flex-col gap-2">
              {missionSubTab === 'daily'
                ? LOBBY_DAILY_MISSIONS.map((m) => {
                    const cur = m.getCurrent(profile);
                    const done = cur >= m.goal;
                    const claimed = roster.claimedMissions.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className="p-3 rounded-2xl bg-slate-950 border-2 border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-display text-base font-extrabold uppercase">{m.title}</div>
                          <div className="text-[11px] text-amber-300 font-bold tabular-nums">
                            {Math.min(cur, m.goal)}/{m.goal} · +{m.coins} Coins · +{m.gems} Gems · +{m.gifts} Gifts
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!done || claimed}
                          onClick={() => onClaimMission(m)}
                          className={`px-3 py-1.5 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer disabled:cursor-default ${
                            claimed
                              ? 'bg-slate-800 text-emerald-400'
                              : done
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {claimed ? <Check className="w-4 h-4" /> : done ? 'Claim' : 'Active'}
                        </button>
                      </div>
                    );
                  })
                : SEASON_PASS_TIERS.map((t) => {
                    const unlocked = lobby.seasonXp >= t.xpRequired;
                    const claimed = lobby.claimedSeasonTiers.includes(t.id);
                    return (
                      <div
                        key={t.id}
                        className="p-3 rounded-2xl bg-slate-950 border-2 border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-display text-base font-extrabold uppercase">{t.label}</div>
                          <div className="text-[11px] text-sky-300 font-bold tabular-nums">
                            {Math.min(lobby.seasonXp, t.xpRequired)}/{t.xpRequired} Season XP
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked || claimed}
                          onClick={() => onClaimSeasonTier(t)}
                          className={`px-3 py-1.5 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer disabled:cursor-default ${
                            claimed
                              ? 'bg-slate-800 text-emerald-400'
                              : unlocked
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {claimed ? <Check className="w-4 h-4" /> : unlocked ? 'Claim' : 'Locked'}
                        </button>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== POPUP: NOTIFICATIONS ==================== */}
      {showNotifications && (
        <div className="pointer-events-auto fixed top-16 short:top-12 right-4 z-50 w-72 max-h-[calc(100dvh-70px)] overflow-y-auto rounded-2xl bg-slate-950 border-[3px] border-sky-400/70 shadow-[0_8px_0_#020617] p-4 short:p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-display text-lg font-extrabold uppercase text-sky-300">Inbox &amp; Alerts</span>
            <button onClick={() => setShowNotifications(false)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col gap-2 text-xs">
            {freeChestAvailable && (
              <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                Free Wooden Chest is ready on the left rail!
              </div>
            )}
            {readyGiftsCount > 0 && (
              <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200">
                {readyGiftsCount} Gifts Hunt milestone(s) ready to claim!
              </div>
            )}
            {readyTrophyCount > 0 && (
              <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200">
                {readyTrophyCount} Trophy Road reward(s) unlocked!
              </div>
            )}
            {dailyAvailable && (
              <div className="p-2 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200">
                Daily Supply Crate waiting in Shop!
              </div>
            )}
            <div className="p-2 rounded-lg bg-slate-900 border border-white/10 text-slate-300">
              Try promo code <strong className="text-amber-300">FRAGGO</strong> for bonus rewards.
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: PROMO CODE ==================== */}
      {showGiftModal && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}
        >
          <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-6 short:p-4 shadow-[0_12px_0_#020617]">
            <button
              onClick={() => setShowGiftModal(false)}
              className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-display text-2xl font-extrabold italic uppercase frag-text-stroke">
              Redeem Promo Code
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRedeemCode(codeInput);
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  if (codeError) setCodeError('');
                }}
                placeholder="FRAGGO / FREESKIN / SOLARIS"
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none font-display text-base font-bold uppercase text-white"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer"
              >
                Claim
              </button>
            </form>
            <div className="mt-2 text-[11px] text-slate-400">
              Available codes: {GIFT_CODES.map((g) => g.code).join(' · ')}
            </div>
            {codeError && <div className="mt-2 text-xs font-bold text-rose-400">{codeError}</div>}
          </div>
        </div>
      )}

      {/* ==================== MODAL: SETTINGS ==================== */}
      {showSettings && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}
        >
          <div className="relative w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-6 short:p-4 shadow-[0_12px_0_#020617]">
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-display text-2xl font-extrabold italic uppercase frag-text-stroke">Settings</h2>
            <div className="mt-5 flex flex-col gap-4">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                <span className="font-display text-sm font-extrabold uppercase">Sound Effects</span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3 py-1 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer flex items-center gap-1.5 ${
                    muted ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950'
                  }`}
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {muted ? 'Muted' : 'ON'}
                </button>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display text-sm font-extrabold uppercase">Aim Sensitivity</span>
                  <span className="font-display text-sm font-extrabold text-amber-300 tabular-nums">
                    {sensitivity.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={sensitivity}
                  onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                <span className="font-display text-sm font-extrabold uppercase">Auto-Fire</span>
                <button
                  type="button"
                  onClick={onToggleAutoFire}
                  className={`px-3 py-1 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer ${
                    autoFire ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {autoFire ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                <span className="font-display text-sm font-extrabold uppercase">Camera View</span>
                <button
                  type="button"
                  onClick={onToggleCameraMode}
                  className="px-3 py-1 rounded-xl bg-sky-400 text-slate-950 font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer"
                >
                  {cameraMode === 'first' ? 'First-Person (1P)' : 'Third-Person (3P)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
