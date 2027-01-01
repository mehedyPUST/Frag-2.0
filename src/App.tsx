import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Bell,
  Camera,
  Check,
  Coins,
  Crosshair,
  Crown,
  Gem,
  Gift,
  Home,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Rotate3D,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { FragEngine } from './game/engine';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  GIFT_CODES,
  HERO_SPECS,
  getEquippedSkin,
  getUpgradeCost,
  loadProfile,
  type DamagePopup,
  type HudSnapshot,
  type MatchMode,
  type PlayerProfile,
  type WorldMarker,
} from './game/types';
import {
  FRAGGO_HEROES,
  HERO_CLASS_COLOR,
  RARITY_COLORS,
  getHeroById,
  loadFraggoProgress,
  saveFraggoProgress,
  type FraggoHeroId,
  type FraggoProgress,
  type HeroRoleClass,
} from './game/roster';
import { AbilityIconGlyph, FragCard } from './components/FragCard';
import { FraggoLobby3D, type LobbyCameraPreset, type LobbyPoseMode } from './components/FraggoLobby3D';
import {
  FraggoLobbyOverlay,
  type LobbyMissionDef,
  type LobbyNavTab,
} from './components/FraggoLobbyOverlay';
import {
  CHEST_META,
  createChestInEmptySlot,
  loadLobbyState,
  rollChestReward,
  saveLobbyState,
  type ChestRewardRoll,
  type ChestTier,
  type GiftsHuntTier,
  type LobbyState,
  type SeasonPassTier,
  type TrophyMilestone,
} from './game/lobbyState';
import { HeroEmblem } from './components/HeroEmblem';
import { MobileControls } from './components/MobileControls';
import { DuelRoomModal } from './components/DuelRoomModal';
import {
  DuelRoomClient,
  type DuelCountdownEvent,
  type RoomSnapshot,
  type RoomTransportMode,
} from './game/duelRoom';
import {
  requestLandscapeFullscreen,
  toggleFullscreenLandscape,
  useMobileEnv,
} from './hooks/useMobileEnv';

type NavTab = LobbyNavTab;
type RoleFilter = 'All' | HeroRoleClass;

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function KeyCap({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[10px] font-display font-extrabold uppercase leading-none border ${
        dark
          ? 'bg-slate-950/90 text-amber-300 border-amber-400/50'
          : 'bg-white/90 text-slate-950 border-slate-950/60'
      }`}
    >
      {children}
    </span>
  );
}

interface MissionDef {
  id: string;
  title: string;
  goal: number;
  getCurrent: (p: PlayerProfile) => number;
  coins: number;
  gems: number;
}

const DAILY_MISSIONS: MissionDef[] = [
  { id: 'play_1', title: 'Play 1 Arena Match', goal: 1, getCurrent: (p) => p.matches, coins: 120, gems: 5 },
  { id: 'elim_3', title: 'Score 3 Eliminations', goal: 3, getCurrent: (p) => p.totalElims, coins: 150, gems: 8 },
  { id: 'win_1', title: 'Win 1 Team Battle', goal: 1, getCurrent: (p) => p.wins, coins: 220, gems: 12 },
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FragEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [markers, setMarkers] = useState<WorldMarker[]>([]);
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [hitState, setHitState] = useState<{ id: number; crit: boolean; elim: boolean } | null>(null);
  const [switchToast, setSwitchToast] = useState<{ id: number; slot: number; name: string } | null>(null);
  const [hurtFlash, setHurtFlash] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [roster, setRoster] = useState<FraggoProgress>(() => loadFraggoProgress());
  const [lobby, setLobby] = useState<LobbyState>(() => loadLobbyState());
  const [chestReveal, setChestReveal] = useState<ChestRewardRoll | null>(null);

  const [navTab, setNavTab] = useState<NavTab>('home');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [cameraPreset, setCameraPreset] = useState<LobbyCameraPreset>('hero');
  const [poseMode, setPoseMode] = useState<LobbyPoseMode>('idle');
  const [selectedMode, setSelectedMode] = useState<MatchMode>('classic');
  const [bootProgress, setBootProgress] = useState(0);
  const [showBoot, setShowBoot] = useState(true);
  const [deployingMode, setDeployingMode] = useState<MatchMode | null>(null);
  const [showMissions, setShowMissions] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [showDuelModal, setShowDuelModal] = useState(false);
  const [duelRoom, setDuelRoom] = useState<RoomSnapshot | null>(null);
  const [duelError, setDuelError] = useState('');
  const [duelCountdown, setDuelCountdown] = useState<number | null>(null);
  const duelClientRef = useRef<DuelRoomClient | null>(null);
  const duelRoomRef = useRef<RoomSnapshot | null>(null);
  const duelCountdownTimerRef = useRef<number | null>(null);
  const duelActiveNetworkRef = useRef(false);
  const [sensitivity, setSensitivity] = useState(1.0);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [dismissRotatePrompt, setDismissRotatePrompt] = useState(false);
  const mobileEnv = useMobileEnv();
  const { useMobileHud, isPortraitPhone, isFullscreen } = mobileEnv;

  useEffect(() => {
    duelRoomRef.current = duelRoom;
  }, [duelRoom]);

  const clearDuelCountdown = () => {
    if (duelCountdownTimerRef.current !== null) {
      window.clearInterval(duelCountdownTimerRef.current);
      duelCountdownTimerRef.current = null;
    }
    setDuelCountdown(null);
  };

  const launchDuelCountdown = (
    localHero: FraggoHeroId,
    remoteHero: FraggoHeroId,
    localTeam: 'blue' | 'red',
    remoteMode: 'network' | 'bot'
  ) => {
    clearDuelCountdown();
    duelActiveNetworkRef.current = remoteMode === 'network';
    setShowDuelModal(false);
    setShowMissions(false);
    setShowNotifications(false);
    setShowGiftModal(false);
    setShowSettings(false);
    setDismissRotatePrompt(false);
    if (mobileEnv.isTouchDevice || mobileEnv.isCompactViewport) {
      void requestLandscapeFullscreen();
    }
    engineRef.current?.startDuel1v1(localHero, remoteHero, localTeam, remoteMode);
    engineRef.current?.setInputFrozen(true);

    let remain = 3;
    setDuelCountdown(remain);
    duelCountdownTimerRef.current = window.setInterval(() => {
      remain -= 1;
      if (remain > 0) {
        setDuelCountdown(remain);
      } else if (remain === 0) {
        setDuelCountdown(0);
        engineRef.current?.setInputFrozen(false);
        engineRef.current?.playUiSwitch();
      } else {
        clearDuelCountdown();
      }
    }, 900);
  };

  const handleReturnToLobby = () => {
    clearDuelCountdown();
    duelActiveNetworkRef.current = false;
    duelClientRef.current?.close(true);
    setDuelRoom(null);
    engineRef.current?.returnToTitle();
  };

  const showToast = (text: string) => {
    const id = performance.now();
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2000);
  };

  const updateRoster = (next: FraggoProgress) => {
    setRoster(next);
    saveFraggoProgress(next);
  };

  const updateLobby = (next: LobbyState) => {
    setLobby(next);
    saveLobbyState(next);
  };

  const applyChestReward = (roll: ChestRewardRoll, baseLobby: LobbyState, baseProfile: PlayerProfile) => {
    const nextCards = { ...baseLobby.heroCards };
    for (const c of roll.cards) {
      nextCards[c.heroId] = (nextCards[c.heroId] ?? 0) + c.amount;
    }
    engineRef.current?.setProfile({
      ...baseProfile,
      coins: baseProfile.coins + roll.coins,
      gems: baseProfile.gems + roll.gems,
    });
    updateLobby({
      ...baseLobby,
      gifts: baseLobby.gifts + roll.gifts,
      heroCards: nextCards,
    });
    setChestReveal(roll);
    engineRef.current?.playUiSwitch();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new FragEngine(container, {
      onHudUpdate: (snap) => setHud(snap),
      onMarkersUpdate: (m) => setMarkers(m),
      onDamagePopup: (popup) => {
        setPopups((prev) => [...prev.slice(-14), popup]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => p.id !== popup.id));
        }, 720);
      },
      onHitMarker: (crit, elim) => setHitState({ id: performance.now(), crit, elim }),
      onHeroSwitched: (heroId, slot) => {
        const id = performance.now();
        setSwitchToast({ id, slot, name: HERO_SPECS[heroId].name });
        window.setTimeout(() => {
          setSwitchToast((prev) => (prev && prev.id === id ? null : prev));
        }, 1200);
      },
      onPlayerHurt: () => setHurtFlash(performance.now()),
      onProfileUpdate: (next) => setProfile(next),
      onContextLost: () => setContextLost(true),
      onDuelLocalShot: (shot) => {
        if (duelActiveNetworkRef.current) duelClientRef.current?.sendShot(shot);
      },
      onDuelHitRemote: (damage, crit) => {
        if (duelActiveNetworkRef.current) duelClientRef.current?.sendHit(damage, crit);
      },
      onDuelLocalDied: () => {
        if (duelActiveNetworkRef.current) duelClientRef.current?.sendDied();
      },
    });
    engineRef.current = engine;

    const duelClient = new DuelRoomClient({
      onSnapshot: (snap) => {
        setDuelRoom(snap);
        if (snap) setDuelError('');
      },
      onError: (msg) => setDuelError(msg),
      onCountdown: (ev: DuelCountdownEvent) => {
        const snap = duelRoomRef.current;
        const localTeam = snap?.team ?? 'blue';
        const localHero = localTeam === 'blue' ? ev.hostHero : ev.guestHero;
        const remoteHero = localTeam === 'blue' ? ev.guestHero : ev.hostHero;
        launchDuelCountdown(localHero, remoteHero, localTeam, 'network');
      },
      onRemoteState: (state) => {
        engineRef.current?.applyRemoteDuelState(state);
      },
      onRemoteShot: (shot) => {
        engineRef.current?.applyRemoteDuelShot(shot);
      },
      onRemoteHit: (damage, crit) => {
        engineRef.current?.applyRemoteDuelDamage(damage, crit);
      },
      onRemoteDied: () => {
        // Remote KO is already tracked via damage; local state sync handles respawn.
      },
      onClosed: (reason) => {
        clearDuelCountdown();
        duelActiveNetworkRef.current = false;
        setDuelRoom(null);
        setDuelError(reason);
        showToast(reason);
      },
    });
    duelClientRef.current = duelClient;

    return () => {
      clearDuelCountdown();
      duelClient.close(false);
      duelClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Fast sleek FRAGGO 3D engine boot intro
  useEffect(() => {
    if (!showBoot) return;
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(100, p + 12);
      setBootProgress(p);
      if (p >= 100) {
        window.clearInterval(id);
        window.setTimeout(() => setShowBoot(false), 180);
      }
    }, 95);
    return () => window.clearInterval(id);
  }, [showBoot]);

  const phase = hud?.phase ?? 'title';
  const activeHero = getHeroById(roster.selectedHeroId);
  const activeLevel = roster.heroLevels[activeHero.id] ?? 1;
  const activeUnlocked = roster.unlockedHeroIds.includes(activeHero.id);
  const rarityInfo = RARITY_COLORS[activeHero.rarity];

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyAvailable = profile.dailyClaimedDate !== todayKey;
  const playerLevel = 1 + Math.floor(profile.trophies / 55) + Math.floor(profile.wins / 2);
  const xpValue = (profile.totalElims * 180 + profile.trophies * 15 + profile.matches * 90) % 1000;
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

  const blueBunkers = hud?.structures.filter((s) => s.team === 'blue' && s.kind === 'bunker') ?? [];
  const redBunkers = hud?.structures.filter((s) => s.team === 'red' && s.kind === 'bunker') ?? [];
  const blueCore = hud?.structures.find((s) => s.team === 'blue' && s.kind === 'core');
  const redCore = hud?.structures.find((s) => s.team === 'red' && s.kind === 'core');

  const filteredHeroes =
    roleFilter === 'All' ? FRAGGO_HEROES : FRAGGO_HEROES.filter((h) => h.heroClass === roleFilter);

  const readyMissionsCount = DAILY_MISSIONS.filter(
    (m) => m.getCurrent(profile) >= m.goal && !roster.claimedMissions.includes(m.id)
  ).length;

  // Pause background match arena engine while in the 3D lobby so GPU runs exclusively for FraggoLobby3D
  useEffect(() => {
    engineRef.current?.setBackgroundPaused(phase === 'title');
  }, [phase]);

  // 20Hz live state sync for active network 1v1 duels
  useEffect(() => {
    if (phase !== 'playing' || !duelActiveNetworkRef.current) return;
    const id = window.setInterval(() => {
      if (!duelActiveNetworkRef.current) return;
      const st = engineRef.current?.getLocalDuelState();
      if (st) duelClientRef.current?.sendState(st);
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, duelRoom?.started]);

  // Award Gifts Hunt tokens, Season Pass XP, Club Chest progress & a Chest drop whenever a match finishes
  useEffect(() => {
    if ((phase !== 'victory' && phase !== 'defeat') || !hud) return;
    if (profile.matches <= lobby.lastRewardedMatchCount) return;
    const isWin = phase === 'victory';
    const giftsEarned = hud.playerKills * 2 + (isWin ? 10 : 3);
    const xpEarned = Math.max(50, hud.matchRewardXp || (isWin ? 120 : 60));
    const chestTier: ChestTier = isWin ? (hud.playerKills >= 5 ? 'gold' : 'silver') : 'wood';
    const nextSlots = createChestInEmptySlot(lobby.chestSlots, chestTier);
    const gotChest = nextSlots !== lobby.chestSlots;
    updateLobby({
      ...lobby,
      gifts: lobby.gifts + giftsEarned,
      seasonXp: lobby.seasonXp + xpEarned,
      clubChestProgress: Math.min(lobby.clubChestMax, lobby.clubChestProgress + Math.max(1, hud.playerKills)),
      chestSlots: nextSlots,
      lastRewardedMatchCount: profile.matches,
    });
    showToast(
      `+${giftsEarned} Gifts · +${xpEarned} XP${gotChest ? ` · ${CHEST_META[chestTier].name}!` : ''}`
    );
  }, [phase, profile.matches, hud]);

  // Reset scoreboard overlay when leaving active match
  useEffect(() => {
    if (phase !== 'playing' && showScoreboard) {
      setShowScoreboard(false);
    }
  }, [phase, showScoreboard]);

  // Match Tab scoreboard toggle
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard((v) => !v);
      } else if (e.code === 'Escape' && showScoreboard) {
        setShowScoreboard(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, showScoreboard]);

  // Lobby keyboard shortcuts
  useEffect(() => {
    if (phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.code === 'Escape') setShowGiftModal(false);
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyB') {
        if (showDuelModal) setShowDuelModal(false);
        else if (showSettings) setShowSettings(false);
        else if (showGiftModal) setShowGiftModal(false);
        else if (showMissions) setShowMissions(false);
        else if (showNotifications) setShowNotifications(false);
        else if (navTab !== 'home') setNavTab('home');
      } else if (e.code === 'KeyM') {
        engineRef.current?.toggleMute();
      } else if (
        e.code === 'Enter' &&
        navTab === 'home' &&
        !showDuelModal &&
        !showGiftModal &&
        !showMissions &&
        !showNotifications &&
        !showSettings
      ) {
        if (activeUnlocked) {
          engineRef.current?.startMatch(activeHero.engineClass, selectedMode, lobby.battleDeck);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, navTab, showDuelModal, showGiftModal, showMissions, showNotifications, showSettings, activeHero, activeUnlocked, selectedMode, lobby.battleDeck]);

  const handleSelectHero = (id: FraggoHeroId) => {
    setPoseMode('idle');
    setCameraPreset('hero');
    updateRoster({ ...roster, selectedHeroId: id });
    engineRef.current?.playUiSwitch();
  };

  const handleUnlockHero = (id: FraggoHeroId) => {
    const h = getHeroById(id);
    if (roster.unlockedHeroIds.includes(id)) return;
    let nextCoins = profile.coins;
    let nextGems = profile.gems;
    if (h.unlockCoins) {
      if (profile.coins < h.unlockCoins) {
        showToast(`Need ${h.unlockCoins} Coins!`);
        return;
      }
      nextCoins -= h.unlockCoins;
    } else if (h.unlockGems) {
      if (profile.gems < h.unlockGems) {
        showToast(`Need ${h.unlockGems} Gems!`);
        return;
      }
      nextGems -= h.unlockGems;
    }
    engineRef.current?.setProfile({ ...profile, coins: nextCoins, gems: nextGems });
    updateRoster({ ...roster, unlockedHeroIds: [...roster.unlockedHeroIds, id] });
    setPoseMode('victory');
    engineRef.current?.playUiSwitch();
    showToast(`${h.name} Unlocked!`);
  };

  const handleUpgradeHero = (id: FraggoHeroId) => {
    const cur = roster.heroLevels[id] ?? 1;
    const cost = getUpgradeCost(cur);
    if (profile.coins < cost) {
      showToast(`Need ${cost} Coins to upgrade`);
      return;
    }
    engineRef.current?.setProfile({ ...profile, coins: profile.coins - cost });
    updateRoster({ ...roster, heroLevels: { ...roster.heroLevels, [id]: cur + 1 } });
    setPoseMode('victory');
    engineRef.current?.playUiSwitch();
    showToast(`${getHeroById(id).name} upgraded to LV ${cur + 1}!`);
  };

  const handleStartBattle = (modeOverride?: MatchMode) => {
    if (deployingMode) return;
    const mode = modeOverride ?? selectedMode;
    if (mode === 'duel1v1') {
      setDuelError('');
      setShowDuelModal(true);
      return;
    }
    duelActiveNetworkRef.current = false;
    setSelectedMode(mode);
    const playHero = activeUnlocked ? activeHero : FRAGGO_HEROES[0];
    setShowMissions(false);
    setShowNotifications(false);
    setShowGiftModal(false);
    setShowSettings(false);
    setShowDuelModal(false);
    setDeployingMode(mode);
    setDismissRotatePrompt(false);
    if (mobileEnv.isTouchDevice || mobileEnv.isCompactViewport) {
      void requestLandscapeFullscreen();
    }
    engineRef.current?.playUiSwitch();
    window.setTimeout(() => {
      setDeployingMode(null);
      engineRef.current?.startMatch(playHero.engineClass, mode, lobby.battleDeck);
    }, 780);
  };

  const handleHostDuel = (
    transport: RoomTransportMode,
    roomId: string,
    password: string,
    heroId: FraggoHeroId
  ) => {
    setDuelError('');
    duelClientRef.current?.hostRoom(transport, roomId, password, lobby.playerName || 'HOST', heroId);
  };

  const handleJoinDuel = (
    transport: RoomTransportMode,
    roomId: string,
    password: string,
    heroId: FraggoHeroId
  ) => {
    setDuelError('');
    duelClientRef.current?.joinRoom(transport, roomId, password, lobby.playerName || 'CHALLENGER', heroId);
  };

  const handleStartOfflineBotDuel = (heroId: FraggoHeroId) => {
    const rivals = FRAGGO_HEROES.filter((h) => h.id !== heroId);
    const rival = rivals[Math.floor(Math.random() * rivals.length)]?.id ?? 'titan';
    duelClientRef.current?.close(true);
    setDuelRoom(null);
    launchDuelCountdown(heroId, rival, 'blue', 'bot');
  };

  const handleClaimDaily = () => {
    if (!dailyAvailable) return;
    engineRef.current?.setProfile({
      ...profile,
      coins: profile.coins + 150,
      gems: profile.gems + 10,
      dailyClaimedDate: todayKey,
    });
    updateLobby({ ...lobby, gifts: lobby.gifts + 10 });
    engineRef.current?.playUiSwitch();
    showToast('Daily Crate: +150 Coins · +10 Gems · +10 Gifts!');
  };

  const handleClaimFreeChest = () => {
    if (lobby.freeChestClaimedDate === todayKey) return;
    const roll = rollChestReward('wood');
    applyChestReward(roll, { ...lobby, freeChestClaimedDate: todayKey }, profile);
  };

  const handleStartChestUnlock = (slotIndex: number) => {
    const slot = lobby.chestSlots[slotIndex];
    if (!slot || slot.unlockEndsAt !== null) return;
    const nextSlots = [...lobby.chestSlots];
    nextSlots[slotIndex] = {
      ...slot,
      unlockEndsAt: Date.now() + slot.unlockDurationSec * 1000,
    };
    updateLobby({ ...lobby, chestSlots: nextSlots });
    engineRef.current?.playUiSwitch();
    showToast(`Unlocking ${CHEST_META[slot.tier].name}...`);
  };

  const handleGemOpenChest = (slotIndex: number) => {
    const slot = lobby.chestSlots[slotIndex];
    if (!slot) return;
    const cost = CHEST_META[slot.tier].gemSkipCost;
    if (profile.gems < cost) {
      showToast(`Need ${cost} Gems to instant-open!`);
      return;
    }
    const nextSlots = [...lobby.chestSlots];
    nextSlots[slotIndex] = null;
    const roll = rollChestReward(slot.tier);
    applyChestReward(
      roll,
      { ...lobby, chestSlots: nextSlots },
      { ...profile, gems: profile.gems - cost }
    );
  };

  const handleOpenReadyChest = (slotIndex: number) => {
    const slot = lobby.chestSlots[slotIndex];
    if (!slot) return;
    const nextSlots = [...lobby.chestSlots];
    nextSlots[slotIndex] = null;
    const roll = rollChestReward(slot.tier);
    applyChestReward(roll, { ...lobby, chestSlots: nextSlots }, profile);
  };

  const handleBuyShopChest = (tier: ChestTier, costCoins?: number, costGems?: number) => {
    if (costCoins && profile.coins < costCoins) {
      showToast(`Need ${costCoins} Coins!`);
      return;
    }
    if (costGems && profile.gems < costGems) {
      showToast(`Need ${costGems} Gems!`);
      return;
    }
    const roll = rollChestReward(tier);
    applyChestReward(roll, lobby, {
      ...profile,
      coins: profile.coins - (costCoins ?? 0),
      gems: profile.gems - (costGems ?? 0),
    });
  };

  const handleBuyCardDeal = (dealId: string, heroId: FraggoHeroId, amount: number, costCoins: number) => {
    if (lobby.claimedDealIds.includes(dealId)) return;
    if (profile.coins < costCoins) {
      showToast(`Need ${costCoins} Coins!`);
      return;
    }
    engineRef.current?.setProfile({ ...profile, coins: profile.coins - costCoins });
    updateLobby({
      ...lobby,
      heroCards: { ...lobby.heroCards, [heroId]: (lobby.heroCards[heroId] ?? 0) + amount },
      claimedDealIds: [...lobby.claimedDealIds, dealId],
    });
    engineRef.current?.playUiSwitch();
    showToast(`Bought ${getHeroById(heroId).name} ×${amount} Cards!`);
  };

  const handleExchangeGemsForCoins = (gems: number, coins: number) => {
    if (profile.gems < gems) {
      showToast(`Need ${gems} Gems!`);
      return;
    }
    engineRef.current?.setProfile({
      ...profile,
      gems: profile.gems - gems,
      coins: profile.coins + coins,
    });
    engineRef.current?.playUiSwitch();
    showToast(`Exchanged ${gems} Gems for +${coins} Coins!`);
  };

  const handleSwapDeckSlot = (slotIndex: number, heroId: FraggoHeroId) => {
    const nextDeck = [...lobby.battleDeck];
    const existingIdx = nextDeck.indexOf(heroId);
    if (existingIdx !== -1 && existingIdx !== slotIndex) {
      const prev = nextDeck[slotIndex];
      nextDeck[slotIndex] = heroId;
      nextDeck[existingIdx] = prev;
    } else {
      nextDeck[slotIndex] = heroId;
    }
    updateLobby({ ...lobby, battleDeck: nextDeck });
    engineRef.current?.playUiSwitch();
    showToast(`${getHeroById(heroId).name} placed in Slot #${slotIndex + 1}!`);
  };

  const handleClaimMission = (m: LobbyMissionDef) => {
    if (roster.claimedMissions.includes(m.id) || m.getCurrent(profile) < m.goal) return;
    engineRef.current?.setProfile({
      ...profile,
      coins: profile.coins + m.coins,
      gems: profile.gems + m.gems,
    });
    updateRoster({ ...roster, claimedMissions: [...roster.claimedMissions, m.id] });
    updateLobby({ ...lobby, gifts: lobby.gifts + m.gifts, seasonXp: lobby.seasonXp + m.xp });
    engineRef.current?.playUiSwitch();
    showToast(`+${m.coins} Coins · +${m.gems} Gems · +${m.gifts} Gifts!`);
  };

  const handleClaimGiftsTier = (t: GiftsHuntTier) => {
    if (lobby.claimedGiftsTiers.includes(t.id) || lobby.gifts < t.giftsRequired) return;
    const nextLobby: LobbyState = {
      ...lobby,
      claimedGiftsTiers: [...lobby.claimedGiftsTiers, t.id],
    };
    if (t.cardHero && t.cardAmount) {
      nextLobby.heroCards = {
        ...nextLobby.heroCards,
        [t.cardHero]: (nextLobby.heroCards[t.cardHero] ?? 0) + t.cardAmount,
      };
    }
    const nextProfile: PlayerProfile = {
      ...profile,
      coins: profile.coins + (t.coins ?? 0),
      gems: profile.gems + (t.gems ?? 0),
    };
    if (t.chest) {
      applyChestReward(rollChestReward(t.chest), nextLobby, nextProfile);
      return;
    }
    engineRef.current?.setProfile(nextProfile);
    updateLobby(nextLobby);
    engineRef.current?.playUiSwitch();
    showToast(`Claimed ${t.label}!`);
  };

  const handleClaimTrophyTier = (t: TrophyMilestone) => {
    if (lobby.claimedTrophyTiers.includes(t.id) || profile.trophies < t.trophies) return;
    const nextLobby: LobbyState = {
      ...lobby,
      gifts: lobby.gifts + (t.gifts ?? 0),
      claimedTrophyTiers: [...lobby.claimedTrophyTiers, t.id],
    };
    const nextProfile: PlayerProfile = {
      ...profile,
      coins: profile.coins + (t.coins ?? 0),
      gems: profile.gems + (t.gems ?? 0),
    };
    if (t.chest) {
      applyChestReward(rollChestReward(t.chest), nextLobby, nextProfile);
      return;
    }
    engineRef.current?.setProfile(nextProfile);
    updateLobby(nextLobby);
    engineRef.current?.playUiSwitch();
    showToast(`Trophy Road: ${t.label}!`);
  };

  const handleClaimSeasonTier = (t: SeasonPassTier) => {
    if (lobby.claimedSeasonTiers.includes(t.id) || lobby.seasonXp < t.xpRequired) return;
    const nextLobby: LobbyState = {
      ...lobby,
      gifts: lobby.gifts + (t.gifts ?? 0),
      claimedSeasonTiers: [...lobby.claimedSeasonTiers, t.id],
    };
    const nextProfile: PlayerProfile = {
      ...profile,
      coins: profile.coins + (t.coins ?? 0),
      gems: profile.gems + (t.gems ?? 0),
    };
    if (t.chest) {
      applyChestReward(rollChestReward(t.chest), nextLobby, nextProfile);
      return;
    }
    engineRef.current?.setProfile(nextProfile);
    updateLobby(nextLobby);
    engineRef.current?.playUiSwitch();
    showToast(`Season Pass: ${t.label}!`);
  };

  const handleClaimClubChest = () => {
    if (lobby.clubChestClaimed || lobby.clubChestProgress < lobby.clubChestMax) return;
    applyChestReward(rollChestReward('gold'), { ...lobby, clubChestClaimed: true }, profile);
  };

  const handleRedeemCode = (raw: string) => {
    const code = raw.trim().toUpperCase();
    const def = GIFT_CODES.find((g) => g.code === code);
    if (!def) {
      setCodeError('Invalid code. Try FRAGGO, FREESKIN, or SOLARIS.');
      return;
    }
    if (profile.redeemedCodes.includes(code)) {
      setCodeError('Code already redeemed!');
      return;
    }
    engineRef.current?.setProfile({
      ...profile,
      coins: profile.coins + (def.coins ?? 0),
      gems: profile.gems + (def.gems ?? 0),
      redeemedCodes: [...profile.redeemedCodes, code],
    });
    updateLobby({ ...lobby, gifts: lobby.gifts + 12 });
    setCodeInput('');
    setCodeError('');
    setShowGiftModal(false);
    engineRef.current?.playUiSwitch();
    showToast(`Redeemed ${code}! +${def.coins ?? 0} Coins · +${def.gems ?? 0} Gems · +12 Gifts`);
  };

  const lvlBonus = 1 + (activeLevel - 1) * 0.08;
  const lobbyViewMode = navTab === 'home' ? 'home' : navTab === 'heroes' ? 'heroes' : 'dim';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#071533] text-white select-none">
      {/* Live Playable Arena Match Canvas (hidden/paused during 3D lobby) */}
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full ${phase === 'title' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      />

      {/* Full-Screen 3D Futuristic Hangar Lobby (mounted ONLY in title phase so 1 WebGL context runs at a time) */}
      {phase === 'title' && (
        <FraggoLobby3D
          heroId={activeHero.id}
          heroLevels={roster.heroLevels}
          viewMode={lobbyViewMode}
          cameraPreset={cameraPreset}
          poseMode={poseMode}
          isLocked={!activeUnlocked && navTab === 'heroes'}
          onHeroTap={() => {
            setPoseMode((p) => (p === 'inspect' ? 'idle' : 'inspect'));
            engineRef.current?.playUiSwitch();
          }}
          onSelectHeroFromStage={handleSelectHero}
        />
      )}

      {/* ==================== PREMIUM FRAGGO LOADING INTRO ==================== */}
      {showBoot && (
        <div
          onClick={() => setShowBoot(false)}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#040c20] cursor-pointer"
        >
          <div className="flex flex-col items-center gap-5 px-6 text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 border-[4px] border-slate-950 shadow-[0_8px_0_#020617,0_0_48px_rgba(250,204,21,0.5)] flex items-center justify-center rotate-3">
              <Crosshair className="w-11 h-11 text-slate-950" />
            </div>
            <div>
              <div className="font-display text-6xl md:text-7xl font-extrabold italic uppercase tracking-wider text-white frag-text-stroke leading-none">
                FRAG<span className="text-amber-400">GO</span>
              </div>
              <div className="text-xs font-display font-bold uppercase tracking-[0.28em] text-sky-300 mt-2">
                Initializing 3D Battle Station
              </div>
            </div>
            <div className="w-64 sm:w-80 h-3 rounded-full bg-slate-900 border-2 border-slate-700 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-400 transition-all duration-100"
                style={{ width: `${bootProgress}%` }}
              />
            </div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 tabular-nums">
              Loading Shaders &amp; 3D Hero Rigs · {bootProgress}%
            </div>
          </div>
        </div>
      )}

      {/* ==================== BATTLE PREP DEPLOYMENT TRANSITION ==================== */}
      {deployingMode && (
        <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center">
          <HeroEmblem hero={activeUnlocked ? activeHero : FRAGGO_HEROES[0]} size="lg" />
          <div className="mt-4 font-display text-5xl font-extrabold italic uppercase text-amber-400 frag-text-stroke">
            Deploying Squad
          </div>
          <div className="mt-1 font-display text-lg font-bold uppercase tracking-wider text-sky-300">
            {deployingMode === 'classic'
              ? 'Classic Arena'
              : deployingMode === 'suddendeath'
              ? '2x Mayhem'
              : deployingMode === 'duel1v1'
              ? '1v1 Duel'
              : 'Practice Range'}{' '}
            · Solaris Stadium
          </div>
          <div className="mt-5 w-56 h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-600">
            <div className="h-full w-full bg-gradient-to-r from-sky-400 to-amber-400" />
          </div>
        </div>
      )}

      {/* ==================== 1V1 DUEL 3-2-1-FIGHT COUNTDOWN ==================== */}
      {duelCountdown !== null && phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-[85] flex flex-col items-center justify-center bg-slate-950/45">
          <div className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.28em] text-fuchsia-300 mb-2">
            1v1 Duel · First to 5 KOs
          </div>
          <div
            key={duelCountdown}
            className={`font-display font-extrabold italic uppercase frag-text-stroke leading-none drop-shadow-[0_10px_0_#020617] ${
              duelCountdown > 0
                ? 'text-[110px] sm:text-[150px] short:text-[84px] text-amber-300'
                : 'text-[76px] sm:text-[110px] short:text-[64px] text-emerald-400'
            }`}
          >
            {duelCountdown > 0 ? duelCountdown : 'FIGHT!'}
          </div>
        </div>
      )}

      {/* ==================== ACTIVE GAMEPLAY HUD ==================== */}
      {hurtFlash > 0 && phase === 'playing' && (
        <div
          key={hurtFlash}
          className="pointer-events-none fixed inset-0 z-10 animate-vignette-flash"
          style={{ boxShadow: 'inset 0 0 115px 30px rgba(225, 29, 72, 0.58)' }}
        />
      )}

      {phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {markers.map((m) => (
            <div
              key={m.id}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center gap-0.5"
              style={{ left: m.x, top: m.y }}
            >
              {m.kind !== 'hero' ? (
                <span
                  className="text-[10px] font-display font-extrabold tracking-wider uppercase px-1.5 rounded text-white border border-slate-950/70"
                  style={{ backgroundColor: m.team === 'blue' ? '#0284c7' : '#e11d48' }}
                >
                  {m.label}
                </span>
              ) : (
                <span className="text-[10px] font-display font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {m.label}
                </span>
              )}
              <div
                className="h-1.5 rounded-full overflow-hidden border border-slate-950/80 bg-slate-950/80"
                style={{ width: m.kind === 'core' ? 72 : m.kind === 'bunker' ? 54 : 42 }}
              >
                <div
                  className="h-full origin-left transition-transform duration-75"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, m.pct))})`,
                    backgroundColor: m.team === 'blue' ? '#38bdf8' : '#fb7185',
                  }}
                />
              </div>
            </div>
          ))}
          {popups.map((p) => (
            <div
              key={p.id}
              className="absolute animate-dmg-float font-display font-extrabold tabular-nums frag-text-stroke"
              style={{ left: p.x, top: p.y, color: p.color, fontSize: p.crit ? 28 : 20 }}
            >
              {p.value}
            </div>
          ))}
        </div>
      )}

      {phase === 'playing' && hud && hud.cameraMode === 'first' && hud.weaponImg && (
        <div className="pointer-events-none fixed bottom-16 right-[14%] z-10 w-[260px] md:w-[320px]">
          <img
            src={hud.weaponImg}
            alt={hud.weaponName}
            className="w-full h-auto drop-shadow-[0_12px_18px_rgba(15,23,42,0.65)] transition-transform duration-75"
            style={{
              transform: `translate(${hud.shotKick * 12}px, ${hud.shotKick * 14}px) rotate(${-6 + hud.shotKick * 8}deg)`,
            }}
            draggable={false}
          />
        </div>
      )}

      {phase === 'playing' && hud && (
        <>
          {/* TOP-CENTER: Scoreboard (compact on mobile landscape) */}
          <div
            className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex items-center rounded-2xl bg-slate-950/90 border-[2.5px] border-slate-950 shadow-[0_4px_0_rgba(15,23,42,0.85)] ${
              useMobileHud ? 'top-1.5 gap-2 px-2.5 py-1' : 'top-2.5 gap-3 px-4 py-1.5'
            }`}
          >
            <div className="flex flex-col items-end">
              <span className={`font-display font-extrabold leading-none text-sky-400 tabular-nums italic ${useMobileHud ? 'text-xl' : 'text-3xl'}`}>
                {hud.blueScore}
              </span>
              <div className="flex items-center gap-0.5 mt-0.5">
                {blueBunkers.map((b) => (
                  <span key={b.id} className={`${useMobileHud ? 'w-2 h-1.5' : 'w-3 h-2'} rounded-xs border border-slate-950 ${b.alive ? 'bg-sky-400' : 'bg-slate-700'}`} />
                ))}
                <span className={`${useMobileHud ? 'w-2.5 h-1.5' : 'w-4 h-2'} rounded-xs border border-slate-950 ${blueCore?.alive ? 'bg-amber-400' : 'bg-slate-700'}`} />
              </div>
            </div>
            <div className={`rounded-xl bg-slate-800 border-2 border-slate-950 text-center ${useMobileHud ? 'px-2 py-0.5 min-w-[50px]' : 'px-3.5 py-0.5 min-w-[72px]'}`}>
              <div className={`font-display font-extrabold tracking-wider tabular-nums leading-none text-amber-300 ${useMobileHud ? 'text-base' : 'text-2xl'}`}>
                {formatClock(hud.timeRemaining)}
              </div>
              <div className={`${useMobileHud ? 'text-[8px]' : 'text-[10px]'} text-slate-300 font-bold tabular-nums mt-0.5`}>
                {hud.blueKills} - {hud.redKills}
              </div>
            </div>
            <div className="flex flex-col items-start">
              <span className={`font-display font-extrabold leading-none text-rose-400 tabular-nums italic ${useMobileHud ? 'text-xl' : 'text-3xl'}`}>
                {hud.redScore}
              </span>
              <div className="flex items-center gap-0.5 mt-0.5">
                <span className={`${useMobileHud ? 'w-2.5 h-1.5' : 'w-4 h-2'} rounded-xs border border-slate-950 ${redCore?.alive ? 'bg-amber-400' : 'bg-slate-700'}`} />
                {redBunkers.map((b) => (
                  <span key={b.id} className={`${useMobileHud ? 'w-2 h-1.5' : 'w-3 h-2'} rounded-xs border border-slate-950 ${b.alive ? 'bg-rose-400' : 'bg-slate-700'}`} />
                ))}
              </div>
            </div>
          </div>

          {/* TOP-RIGHT: Action Buttons (icon-only compact single row on mobile!) */}
          {useMobileHud ? (
            <div
              className="fixed z-30 flex items-center gap-1"
              style={{
                top: 'max(6px, env(safe-area-inset-top))',
                right: 'max(6px, env(safe-area-inset-right))',
              }}
            >
              <button
                onClick={() => void toggleFullscreenLandscape()}
                className="w-8 h-8 rounded-lg bg-slate-900/90 text-sky-300 border-2 border-slate-950 shadow-[0_2px_0_#0f172a] flex items-center justify-center cursor-pointer"
                aria-label="Toggle Fullscreen Landscape"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => engineRef.current?.toggleAutoFire()}
                className={`h-8 px-1.5 rounded-lg text-[9px] font-display font-extrabold uppercase border-2 border-slate-950 shadow-[0_2px_0_#0f172a] cursor-pointer ${
                  hud.autoFire ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/90 text-slate-200'
                }`}
                aria-label="Toggle Auto Fire"
              >
                AF
              </button>
              <button
                onClick={() => engineRef.current?.toggleCameraMode()}
                className="h-8 px-1.5 rounded-lg bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_2px_0_#0f172a] text-[9px] font-display font-extrabold cursor-pointer"
                aria-label="Toggle Camera"
              >
                {hud.cameraMode === 'third' ? '3P' : '1P'}
              </button>
              <button
                onClick={() => engineRef.current?.toggleMute()}
                className="w-8 h-8 rounded-lg bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_2px_0_#0f172a] flex items-center justify-center cursor-pointer"
                aria-label="Toggle Mute"
              >
                {hud.muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setShowScoreboard((v) => !v)}
                className={`w-8 h-8 rounded-lg border-2 border-slate-950 shadow-[0_2px_0_#0f172a] flex items-center justify-center cursor-pointer ${
                  showScoreboard ? 'bg-sky-400 text-slate-950' : 'bg-slate-900/90 text-white'
                }`}
                aria-label="Scoreboard"
              >
                <Trophy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => engineRef.current?.togglePause()}
                className="w-8 h-8 rounded-lg bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_2px_0_#0f172a] flex items-center justify-center cursor-pointer"
                aria-label="Pause"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleReturnToLobby}
                className="w-8 h-8 rounded-lg bg-rose-600 text-white border-2 border-slate-950 shadow-[0_2px_0_#0f172a] flex items-center justify-center cursor-pointer"
                aria-label="Exit to Lobby"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="fixed top-3 right-3 z-20 flex items-center gap-1.5 flex-wrap justify-end max-w-[360px]">
              <button
                onClick={() => engineRef.current?.toggleAutoFire()}
                className={`h-9 px-2.5 rounded-xl text-[11px] font-display font-extrabold uppercase border-2 border-slate-950 shadow-[0_3px_0_#0f172a] cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  hud.autoFire ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/90 text-slate-200'
                }`}
              >
                <KeyCap dark={!hud.autoFire}>F</KeyCap>
                <span>Auto {hud.autoFire ? 'ON' : 'OFF'}</span>
              </button>
              <button
                onClick={() => engineRef.current?.toggleCameraMode()}
                className="h-9 px-2.5 rounded-xl bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 text-[11px] font-display font-extrabold cursor-pointer"
              >
                <KeyCap dark>V</KeyCap>
                <Camera className="w-3.5 h-3.5" />
                <span>{hud.cameraMode === 'third' ? '3P' : '1P'}</span>
              </button>
              <button
                onClick={() => engineRef.current?.toggleMute()}
                className="h-9 px-2 rounded-xl bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 cursor-pointer"
              >
                <KeyCap dark>M</KeyCap>
                {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setShowScoreboard((v) => !v)}
                className={`h-9 px-2.5 rounded-xl border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 text-[11px] font-display font-extrabold uppercase cursor-pointer ${
                  showScoreboard ? 'bg-sky-400 text-slate-950' : 'bg-slate-900/90 text-white'
                }`}
                title="Toggle Scoreboard (Tab)"
              >
                <KeyCap dark={!showScoreboard}>TAB</KeyCap>
                <Trophy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => engineRef.current?.togglePause()}
                className="h-9 px-2 rounded-xl bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 cursor-pointer"
              >
                <KeyCap dark>P</KeyCap>
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleReturnToLobby}
                className="h-9 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 text-[11px] font-display font-extrabold uppercase cursor-pointer"
              >
                <KeyCap dark>B</KeyCap>
                <LogOut className="w-3.5 h-3.5" />
                <span>Lobby</span>
              </button>
            </div>
          )}

          {/* TOP-LEFT: Compact Tactical Radar + Killfeed (never crowds joystick on mobile) */}
          <div
            className="pointer-events-none fixed z-20 flex items-start gap-1.5"
            style={{
              top: 'max(6px, env(safe-area-inset-top))',
              left: 'max(6px, env(safe-area-inset-left))',
            }}
          >
            <div className="flex flex-col gap-2">
              {/* Tactical Minimap / Radar */}
              <div
                className={`relative rounded-xl bg-slate-950/88 border-[2px] border-sky-400/60 shadow-[0_3px_0_rgba(2,6,23,0.85)] overflow-hidden ${
                  useMobileHud ? 'w-[54px] h-[78px]' : 'w-[94px] h-[142px]'
                }`}
              >
                <div className="absolute inset-x-0 top-1/2 h-[1px] bg-white/15" />
                <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/10" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border border-white/15" />
                {hud.radarUnits.map((u) => {
                  const lx = ((u.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
                  const ly = ((u.z + ARENA_HALF_L) / (ARENA_HALF_L * 2)) * 100;
                  if (u.kind === 'core') {
                    return (
                      <span
                        key={u.id}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 border border-slate-950"
                        style={{ left: `${lx}%`, top: `${ly}%`, backgroundColor: u.team === 'blue' ? '#38bdf8' : '#fb7185' }}
                      />
                    );
                  }
                  if (u.kind === 'bunker') {
                    return (
                      <span
                        key={u.id}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-1.5 rounded-[1px] border border-slate-950"
                        style={{ left: `${lx}%`, top: `${ly}%`, backgroundColor: u.team === 'blue' ? '#0ea5e9' : '#f43f5e' }}
                      />
                    );
                  }
                  if (u.isPlayer) {
                    return (
                      <span
                        key={u.id}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-10 w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[8px] border-l-transparent border-r-transparent border-b-amber-300"
                        style={{
                          left: `${lx}%`,
                          top: `${ly}%`,
                          transform: `translate(-50%, -50%) rotate(${(-u.yaw * 180) / Math.PI + 180}deg)`,
                        }}
                      />
                    );
                  }
                  return (
                    <span
                      key={u.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border border-slate-950"
                      style={{ left: `${lx}%`, top: `${ly}%`, backgroundColor: u.team === 'blue' ? '#7dd3fc' : '#fda4af' }}
                    />
                  );
                })}
                {!useMobileHud && (
                  <span className="absolute bottom-0.5 right-1 text-[8px] font-display font-bold uppercase tracking-wider text-sky-300/80">
                    SOLARIS
                  </span>
                )}
              </div>

              {/* Desktop killfeed sits beneath radar */}
              {!useMobileHud && hud.killFeed.length > 0 && (
                <div className="flex flex-col gap-1 max-w-[230px]">
                  {hud.killFeed.map((k) => (
                    <div key={k.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/88 text-[11px] font-bold border-2 border-slate-950">
                      <span className={k.killerTeam === 'blue' ? 'text-sky-400' : 'text-rose-400'}>{k.killerName}</span>
                      <span className="text-slate-400">{k.kind === 'elim' ? 'KO' : 'BOOM'}</span>
                      <span className={k.victimTeam === 'blue' ? 'text-sky-300' : 'text-rose-300'}>{k.victimName}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile compact killfeed sits neatly beside radar so it never touches the joystick */}
            {useMobileHud && hud.killFeed.length > 0 && (
              <div className="flex flex-col gap-0.5 max-w-[140px]">
                {hud.killFeed.slice(0, 2).map((k) => (
                  <div key={k.id} className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/80 text-[9px] font-bold border border-slate-950 truncate">
                    <span className={k.killerTeam === 'blue' ? 'text-sky-400' : 'text-rose-400'}>{k.killerName}</span>
                    <span className="text-slate-400">▸</span>
                    <span className={k.victimTeam === 'blue' ? 'text-sky-300' : 'text-rose-300'}>{k.victimName}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Multi-Kill / Ultimate / Match Start Banner */}
          {hud.bannerText && (
            <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center text-center">
              <div
                className="font-display text-4xl md:text-5xl font-extrabold italic uppercase tracking-wider frag-text-stroke leading-none drop-shadow-[0_5px_0_rgba(2,6,23,0.9)]"
                style={{ color: hud.bannerColor || '#facc15' }}
              >
                {hud.bannerText}
              </div>
              {hud.bannerSub && (
                <div className="mt-1 px-3 py-0.5 rounded-md bg-slate-950/88 border border-white/20 font-display text-xs font-extrabold uppercase tracking-widest text-white">
                  {hud.bannerSub}
                </div>
              )}
            </div>
          )}

          <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
            <div className={`relative w-8 h-8 transition-transform duration-75 ${hud.targetLocked ? 'scale-115' : 'scale-100'}`}>
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[3px] h-2.5 rounded-full border border-slate-950/60" style={{ backgroundColor: hud.targetLocked ? '#facc15' : '#ffffff' }} />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[3px] h-2.5 rounded-full border border-slate-950/60" style={{ backgroundColor: hud.targetLocked ? '#facc15' : '#ffffff' }} />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 h-[3px] w-2.5 rounded-full border border-slate-950/60" style={{ backgroundColor: hud.targetLocked ? '#facc15' : '#ffffff' }} />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 h-[3px] w-2.5 rounded-full border border-slate-950/60" style={{ backgroundColor: hud.targetLocked ? '#facc15' : '#ffffff' }} />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: hud.targetLocked ? '#facc15' : '#ffffff' }} />
            </div>
            {hitState && (
              <div key={hitState.id} className="absolute top-1/2 left-1/2 w-7 h-7 animate-hitmarker-pop">
                <span className="absolute top-1/2 left-1/2 w-6 h-[3px] -translate-x-1/2 -translate-y-1/2 rotate-45" style={{ backgroundColor: hitState.elim ? '#ef4444' : hitState.crit ? '#facc15' : '#ffffff' }} />
                <span className="absolute top-1/2 left-1/2 w-6 h-[3px] -translate-x-1/2 -translate-y-1/2 -rotate-45" style={{ backgroundColor: hitState.elim ? '#ef4444' : hitState.crit ? '#facc15' : '#ffffff' }} />
              </div>
            )}
            {/* Directional Hit-Damage Indicator Arc */}
            {hud.hitIndicatorAlpha > 0.02 && hud.hitIndicatorAngle !== null && (
              <div
                className="pointer-events-none absolute top-1/2 left-1/2 w-28 h-28"
                style={{
                  opacity: Math.min(1, hud.hitIndicatorAlpha),
                  transform: `translate(-50%, -50%) rotate(${(hud.hitIndicatorAngle * 180) / Math.PI}deg)`,
                }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-2.5 rounded-b-full bg-gradient-to-b from-rose-500 to-rose-400/20 shadow-[0_0_14px_rgba(244,63,94,0.85)]" />
              </div>
            )}
          </div>

          {switchToast && (
            <div key={switchToast.id} className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-950/92 border-[3px] border-amber-400">
              <span className="w-6 h-6 rounded-md bg-amber-400 text-slate-950 font-display text-sm font-extrabold flex items-center justify-center">{switchToast.slot}</span>
              <span className="font-display text-xl font-extrabold italic uppercase">{switchToast.name}</span>
            </div>
          )}

          {/* Real Optical Sniper Scope / Red-Dot ADS Overlay */}
          {hud.isAiming && hud.scopeType === 'scope' && (
            <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
              <div
                className="relative w-[min(78vw,78vh)] h-[min(78vw,78vh)] rounded-full border-[4px] border-amber-400/70"
                style={{
                  boxShadow: '0 0 0 9999px rgba(2,6,23,0.92), inset 0 0 55px rgba(2,6,23,0.75)',
                }}
              >
                <div className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-emerald-400/75" />
                <div className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-emerald-400/75" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-rose-400" />
                <div className="absolute top-1/2 left-[35%] w-1.5 h-3 -translate-y-1/2 border-l border-emerald-400/80" />
                <div className="absolute top-1/2 right-[35%] w-1.5 h-3 -translate-y-1/2 border-r border-emerald-400/80" />
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/90 border border-amber-400/60 font-display text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                  {hud.controlledName === 'VEX' ? '4.0× ECLIPSE OPTIC' : 'OPTIC SCOPE'}
                </div>
              </div>
            </div>
          )}

          {hud.isAiming && hud.scopeType === 'reddot' && (
            <div
              className="pointer-events-none fixed inset-0 z-10"
              style={{ boxShadow: 'inset 0 0 110px 28px rgba(2,6,23,0.52)' }}
            />
          )}

          {!hud.pointerLocked && (
            <div className="pointer-events-none hidden lg:flex fixed top-[60%] left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-slate-950/80 text-[11px] font-semibold border border-white/15 items-center gap-1.5 whitespace-nowrap">
              <span>Click to aim ·</span>
              <KeyCap dark>RMB</KeyCap><span>Zoom</span>
              <KeyCap dark>1-4</KeyCap><span>Switch</span>
              <KeyCap dark>B</KeyCap><span>Lobby</span>
              <KeyCap dark>X</KeyCap><span>Exit</span>
            </div>
          )}

          {/* Multi-touch Mobile Controls & Compact Bottom-Center Bar (no overlap with joystick or FIRE!) */}
          {useMobileHud ? (
            <>
              <MobileControls
                abilityReady={hud.abilityCooldownPct >= 1}
                ultimatePct={hud.ultimatePct}
                ultimateActive={hud.ultimateActive}
                isAiming={hud.isAiming}
                reloading={hud.reloading}
                onMove={(x, y) => engineRef.current?.setMobileMove(x, y)}
                onLook={(dx, dy) => engineRef.current?.addLookDelta(dx, dy)}
                onFire={(down) => engineRef.current?.setMobileFire(down)}
                onAimToggle={(down) => engineRef.current?.setAiming(down)}
                onJump={() => engineRef.current?.triggerJump()}
                onReload={() => engineRef.current?.triggerReload()}
                onAbility={() => engineRef.current?.triggerAbility()}
                onUltimate={() => engineRef.current?.triggerUltimate()}
              />

              {/* Compact Bottom-Center Squad + HP + Ammo Strip (sits cleanly between joystick & FIRE) */}
              <div
                className="pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 w-[196px] sm:w-[228px]"
                style={{ bottom: 'max(8px, env(safe-area-inset-bottom))' }}
              >
                {/* Compact HP & Ammo pill */}
                <div className="w-full px-2 py-1 rounded-xl bg-slate-950/90 border-2 border-slate-950 shadow-[0_3px_0_rgba(2,6,23,0.85)]">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-display font-extrabold uppercase leading-none">
                    <span className="text-white truncate">{hud.controlledName}</span>
                    <span className="text-amber-300 tabular-nums whitespace-nowrap">
                      {hud.reloading ? 'RLD...' : `${hud.ammo}/${hud.maxAmmo}`}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-800 border border-slate-950 overflow-hidden">
                    <div
                      className="h-full origin-left transition-transform duration-100"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)))})`,
                        background:
                          hud.hp / hud.maxHp > 0.35
                            ? 'linear-gradient(90deg, #0ea5e9, #38bdf8)'
                            : 'linear-gradient(90deg, #e11d48, #fb7185)',
                      }}
                    />
                  </div>
                </div>

                {/* Tiny 4-Hero Instant Switcher */}
                <div className="pointer-events-auto flex items-center justify-center gap-1">
                  {hud.squad.map((m) => {
                    const spec = HERO_SPECS[m.heroId];
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => m.alive && engineRef.current?.switchHero(m.heroId)}
                        className={`relative w-10 h-11 rounded-lg overflow-hidden border-2 transition-transform active:scale-95 ${
                          m.isControlled
                            ? 'border-amber-300 ring-1 ring-amber-300 scale-105'
                            : 'border-slate-950 opacity-85'
                        }`}
                      >
                        <img
                          src={spec.assets.portrait}
                          alt={spec.name}
                          className={`w-full h-full object-cover object-top ${!m.alive ? 'grayscale opacity-50' : ''}`}
                          draggable={false}
                        />
                        {!m.alive && (
                          <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center font-display text-xs font-extrabold text-rose-400">
                            {m.respawnIn}s
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rotate to Landscape Overlay for Portrait Phones During Active Match */}
              {isPortraitPhone && !dismissRotatePrompt && (
                <div className="pointer-events-auto fixed inset-0 z-[75] flex flex-col items-center justify-center bg-slate-950/94 p-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center mb-4">
                    <Smartphone className="w-9 h-9 text-amber-300 rotate-90" />
                  </div>
                  <h2 className="font-display text-3xl font-extrabold italic uppercase text-amber-300 frag-text-stroke">
                    Rotate to Landscape
                  </h2>
                  <p className="text-xs text-slate-300 mt-2 max-w-xs">
                    FRAGGO plays best in landscape mode for full arena visibility and thumb controls.
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5 w-full max-w-xs">
                    <button
                      type="button"
                      onClick={() => void requestLandscapeFullscreen()}
                      className="w-full py-3 rounded-xl bg-amber-400 text-slate-950 border-[3px] border-slate-950 font-display text-lg font-extrabold italic uppercase cursor-pointer"
                    >
                      Lock Landscape &amp; Fullscreen
                    </button>
                    <button
                      type="button"
                      onClick={() => setDismissRotatePrompt(true)}
                      className="w-full py-2 rounded-xl bg-slate-800 text-slate-200 border border-white/15 font-display text-xs font-bold uppercase cursor-pointer"
                    >
                      Continue Anyway
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="fixed bottom-3.5 left-3.5 z-20 flex flex-col gap-1 px-3.5 py-2.5 rounded-2xl bg-slate-950/90 border-[3px] border-slate-950 min-w-[205px]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl font-extrabold italic uppercase leading-none">{hud.controlledName}</span>
                  <span className="text-[11px] text-amber-300 font-bold">{hud.floating ? 'FLOATING' : hud.overcharged ? 'OVERCHARGE' : hud.controlledRole}</span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-800 border border-slate-950 overflow-hidden">
                  <div
                    className="h-full origin-left transition-transform duration-100"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)))})`,
                      background: hud.hp / hud.maxHp > 0.35 ? 'linear-gradient(90deg, #0ea5e9, #38bdf8)' : 'linear-gradient(90deg, #e11d48, #fb7185)',
                    }}
                  />
                </div>
                <div className="text-[11px] font-extrabold tabular-nums">{hud.hp} / {hud.maxHp} HP</div>
              </div>

              <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-end gap-2.5">
                {hud.squad.map((m) => (
                  <div key={m.id} className="relative">
                    <FragCard
                      spec={HERO_SPECS[m.heroId]}
                      level={m.level}
                      selected={m.isControlled}
                      size="sm"
                      skinFilter={getEquippedSkin(profile, m.heroId).cssFilter}
                      onClick={() => m.alive && engineRef.current?.switchHero(m.heroId)}
                    />
                    {!m.alive && (
                      <div className="pointer-events-none absolute inset-0 rounded-xl bg-slate-950/75 flex items-center justify-center font-display text-2xl font-extrabold text-rose-400">
                        {m.respawnIn}s
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="fixed bottom-3.5 right-3.5 z-20 flex items-stretch gap-2">
                {/* Ultimate Ability HUD Button (U) */}
                <button
                  onClick={() => engineRef.current?.triggerUltimate()}
                  disabled={hud.ultimatePct < 1}
                  className={`relative flex flex-col items-center justify-center px-3 py-2 rounded-2xl border-[3px] border-slate-950 min-w-[92px] overflow-hidden cursor-pointer ${
                    hud.ultimateActive
                      ? 'bg-gradient-to-b from-fuchsia-400 to-amber-400 text-slate-950 shadow-[0_0_22px_rgba(250,204,21,0.75)]'
                      : hud.ultimatePct >= 1
                      ? 'bg-gradient-to-b from-amber-300 via-yellow-400 to-orange-500 text-slate-950 shadow-[0_0_18px_rgba(250,204,21,0.65)]'
                      : 'bg-slate-900/90 text-slate-300'
                  }`}
                >
                  {hud.ultimatePct < 1 && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-amber-400/25 origin-bottom transition-all duration-150"
                      style={{ height: `${Math.round(Math.max(0, Math.min(1, hud.ultimatePct)) * 100)}%` }}
                    />
                  )}
                  <Sparkles className="relative z-10 w-5 h-5" />
                  <span className="relative z-10 font-display text-[11px] font-extrabold uppercase whitespace-nowrap">
                    {hud.ultimateActive ? 'ACTIVE' : hud.ultimatePct >= 1 ? 'ULT READY' : `${Math.round(hud.ultimatePct * 100)}%`}
                  </span>
                  <span className="relative z-10 text-[9px] font-bold flex items-center gap-1 mt-0.5 truncate max-w-[82px]">
                    <KeyCap dark={hud.ultimatePct < 1}>U</KeyCap>
                  </span>
                </button>

                <button
                  onClick={() => engineRef.current?.triggerAbility()}
                  disabled={hud.abilityCooldownPct < 1}
                  className={`relative flex flex-col items-center justify-center px-3.5 py-2 rounded-2xl border-[3px] border-slate-950 min-w-[96px] overflow-hidden cursor-pointer ${
                    hud.abilityCooldownPct >= 1 ? 'bg-gradient-to-b from-sky-300 to-cyan-500 text-slate-950' : 'bg-slate-900/90 text-slate-300'
                  }`}
                >
                  <Zap className="w-5 h-5" />
                  <span className="font-display text-xs font-extrabold uppercase whitespace-nowrap">{hud.abilityName}</span>
                  <span className="text-[10px] font-bold flex items-center gap-1 mt-0.5"><KeyCap dark={hud.abilityCooldownPct < 1}>E</KeyCap> / RMB</span>
                </button>
                <div className="flex flex-col justify-center px-4 py-2 rounded-2xl bg-slate-950/90 border-[3px] border-slate-950 min-w-[116px]">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase text-amber-300">
                    <span>{hud.weaponName}</span>
                    <KeyCap dark>R</KeyCap>
                  </div>
                  <div className="font-display text-3xl font-extrabold leading-none tabular-nums mt-0.5">
                    {hud.reloading ? <span className="text-amber-400 text-lg">Reload...</span> : <>{hud.ammo}<span className="text-base text-slate-400"> / {hud.maxAmmo}</span></>}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Live 8-Hero Match Scoreboard Modal (Tab) */}
          {showScoreboard && (
            <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(2,6,23,0.78)' }}>
              <div className="relative w-full max-w-2xl rounded-3xl bg-slate-950 border-[4px] border-sky-400/70 shadow-[0_12px_0_#020617] p-5">
                <button
                  onClick={() => setShowScoreboard(false)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-900 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center justify-between pr-10 mb-4">
                  <h2 className="font-display text-3xl font-extrabold italic uppercase frag-text-stroke">Live Scoreboard</h2>
                  <div className="font-display text-2xl font-extrabold italic tabular-nums">
                    <span className="text-sky-400">{hud.blueScore}</span>
                    <span className="text-slate-500 mx-2">–</span>
                    <span className="text-rose-400">{hud.redScore}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(['blue', 'red'] as const).map((team) => {
                    const rows = hud.scoreboard.filter((r) => r.team === team);
                    return (
                      <div key={team} className={`rounded-2xl border-2 p-3 ${team === 'blue' ? 'border-sky-500/50 bg-sky-950/35' : 'border-rose-500/50 bg-rose-950/35'}`}>
                        <div className={`font-display text-sm font-extrabold uppercase tracking-wider mb-2 ${team === 'blue' ? 'text-sky-300' : 'text-rose-300'}`}>
                          {team === 'blue' ? 'Blue Squad (You)' : 'Red Squad'}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {rows.map((r) => (
                            <div
                              key={r.id}
                              className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border ${
                                r.isControlled
                                  ? 'bg-amber-400/20 border-amber-400/80'
                                  : 'bg-slate-950/75 border-white/10'
                              } ${!r.alive ? 'opacity-60' : ''}`}
                            >
                              <img src={r.portrait} alt={r.name} className="w-8 h-8 rounded-lg object-cover object-top border border-white/20" />
                              <div className="flex-1 min-w-0">
                                <div className="font-display text-sm font-extrabold uppercase truncate leading-none">
                                  {r.name} {r.isControlled && <span className="text-amber-300 text-[10px]">(YOU)</span>}
                                </div>
                                <div className="text-[10px] text-slate-400 font-bold tabular-nums mt-0.5">
                                  {r.damage} DMG {!r.alive && '· KO'}
                                </div>
                              </div>
                              <div className="text-right font-display text-sm font-extrabold tabular-nums">
                                <span className="text-emerald-300">{r.kills}</span>
                                <span className="text-slate-500">/</span>
                                <span className="text-rose-300">{r.deaths}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 text-center text-[11px] font-bold uppercase text-slate-400">
                  Press <KeyCap dark>TAB</KeyCap> to close
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== COMPLETE FRAGGO 3D LOBBY & UI ==================== */}
      {phase === 'title' && (
        <FraggoLobbyOverlay
          profile={profile}
          roster={roster}
          lobby={lobby}
          navTab={navTab}
          setNavTab={setNavTab}
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          cameraPreset={cameraPreset}
          setCameraPreset={setCameraPreset}
          poseMode={poseMode}
          setPoseMode={setPoseMode}
          selectedMode={selectedMode}
          setSelectedMode={setSelectedMode}
          muted={Boolean(hud?.muted)}
          autoFire={Boolean(hud?.autoFire)}
          cameraMode={hud?.cameraMode ?? 'third'}
          sensitivity={sensitivity}
          setSensitivity={(v) => {
            setSensitivity(v);
            engineRef.current?.setSensitivity(v);
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleAutoFire={() => engineRef.current?.toggleAutoFire()}
          onToggleCameraMode={() => engineRef.current?.toggleCameraMode()}
          onPlayUiSound={() => engineRef.current?.playUiSwitch()}
          onSelectHero={handleSelectHero}
          onUnlockHero={handleUnlockHero}
          onUpgradeHero={handleUpgradeHero}
          onStartBattle={handleStartBattle}
          onOpenDuelModal={() => {
            setDuelError('');
            setShowDuelModal(true);
          }}
          onClaimDaily={handleClaimDaily}
          onClaimFreeChest={handleClaimFreeChest}
          onClaimMission={handleClaimMission}
          onRedeemCode={handleRedeemCode}
          onStartChestUnlock={handleStartChestUnlock}
          onGemOpenChest={handleGemOpenChest}
          onOpenReadyChest={handleOpenReadyChest}
          onBuyShopChest={handleBuyShopChest}
          onBuyCardDeal={handleBuyCardDeal}
          onExchangeGemsForCoins={handleExchangeGemsForCoins}
          onSwapDeckSlot={handleSwapDeckSlot}
          onSetLeadHero={handleSelectHero}
          onClaimGiftsTier={handleClaimGiftsTier}
          onClaimTrophyTier={handleClaimTrophyTier}
          onClaimSeasonTier={handleClaimSeasonTier}
          onClaimClubChest={handleClaimClubChest}
          onUpdatePlayerName={(name) => {
            updateLobby({ ...lobby, playerName: name });
            showToast(`Name updated to ${name}!`);
          }}
          onLotteryReward={(coins, gems, label) => {
            engineRef.current?.setProfile({
              ...profile,
              coins: Math.max(0, profile.coins + coins),
              gems: Math.max(0, profile.gems + gems),
            });
            showToast(`Lottery: ${label}!`);
          }}
          onClaimPiggyGems={(gems) => {
            engineRef.current?.setProfile({
              ...profile,
              gems: profile.gems + gems,
            });
            showToast(`Piggy Bank: +${gems} Gems!`);
          }}
          chestReveal={chestReveal}
          onCloseChestReveal={() => setChestReveal(null)}
          toast={toast}
          showMissions={showMissions}
          setShowMissions={setShowMissions}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          showGiftModal={showGiftModal}
          setShowGiftModal={setShowGiftModal}
          showSettings={showSettings}
          setShowSettings={setShowSettings}
          codeInput={codeInput}
          setCodeInput={setCodeInput}
          codeError={codeError}
          setCodeError={setCodeError}
        />
      )}

      {/* ==================== 1V1 CUSTOM ROOM MODAL ==================== */}
      {phase === 'title' && showDuelModal && (
        <DuelRoomModal
          playerName={lobby.playerName || 'FRAGGER'}
          selectedHero={activeUnlocked ? activeHero.id : FRAGGO_HEROES[0].id}
          room={duelRoom}
          error={duelError}
          onClearError={() => setDuelError('')}
          onClose={() => setShowDuelModal(false)}
          onHost={handleHostDuel}
          onJoin={handleJoinDuel}
          onChangeHero={(heroId) => {
            updateRoster({ ...roster, selectedHeroId: heroId });
            duelClientRef.current?.updateHero(heroId);
          }}
          onStartNetworkMatch={() => duelClientRef.current?.startMatch()}
          onStartOfflineBotDuel={handleStartOfflineBotDuel}
          onLeaveRoom={() => {
            duelClientRef.current?.close(true);
            setDuelRoom(null);
            setDuelError('');
          }}
        />
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-3">
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl bg-slate-900 border-[4px] border-slate-950 shadow-[0_10px_0_#0f172a] p-5 sm:p-6 short:p-4 text-center">
            <h2 className="font-display text-4xl font-extrabold italic uppercase frag-text-stroke">Paused</h2>
            <p className="text-sm text-sky-300 font-semibold mt-2 tabular-nums">
              {hud ? `Score ${hud.blueScore} - ${hud.redScore} · ${formatClock(hud.timeRemaining)} left` : ''}
            </p>
            <div className="flex flex-col gap-2.5 mt-6">
              <button onClick={() => engineRef.current?.resumeMatch()} className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-2xl font-extrabold italic uppercase cursor-pointer flex items-center justify-center gap-2">
                <KeyCap>Enter</KeyCap><span>Resume</span>
              </button>
              <button onClick={() => handleStartBattle()} className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-950 font-display text-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-2">
                <KeyCap dark>G</KeyCap><span>Restart</span>
              </button>
              <button onClick={handleReturnToLobby} className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 border-2 border-slate-950 font-display text-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-2">
                <KeyCap dark>B</KeyCap><span>Back to Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / DEFEAT MODAL ==================== */}
      {(phase === 'victory' || phase === 'defeat') && hud && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/72 p-3">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-slate-900 border-[4px] border-slate-950 shadow-[0_10px_0_#0f172a] p-5 sm:p-7 text-center">
            <h2 className={`font-display text-6xl font-extrabold italic uppercase frag-text-stroke ${phase === 'victory' ? 'text-amber-400' : 'text-rose-400'}`}>
              {phase === 'victory' ? 'Victory!' : 'Defeat'}
            </h2>
            <div className="flex items-center justify-center gap-6 mt-4 font-display text-5xl font-extrabold italic tabular-nums">
              <span className="text-sky-400">{hud.blueScore}</span>
              <span className="text-slate-500 text-2xl">VS</span>
              <span className="text-rose-400">{hud.redScore}</span>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-5 py-4 border-y border-white/10 tabular-nums">
              <div><div className="font-display text-3xl font-extrabold">{hud.playerKills}</div><div className="text-xs font-bold uppercase text-slate-400">Elims</div></div>
              <div><div className="font-display text-3xl font-extrabold">{hud.bunkersDestroyed}</div><div className="text-xs font-bold uppercase text-slate-400">Bunkers</div></div>
              <div><div className="font-display text-3xl font-extrabold">{hud.playerDamage}</div><div className="text-xs font-bold uppercase text-slate-400">Damage</div></div>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-center tabular-nums">
              <div className="p-2 rounded-xl bg-slate-950/90 border border-amber-400/40">
                <Coins className="w-4 h-4 text-amber-400 mx-auto" />
                <div className="font-display text-lg font-extrabold text-amber-300">+{hud.matchRewardCoins}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Coins</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/90 border border-fuchsia-400/40">
                <Gem className="w-4 h-4 text-fuchsia-400 mx-auto" />
                <div className="font-display text-lg font-extrabold text-fuchsia-300">+{hud.matchRewardGems}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Gems</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/90 border border-sky-400/40">
                <Sparkles className="w-4 h-4 text-sky-400 mx-auto" />
                <div className="font-display text-lg font-extrabold text-sky-300">+{hud.matchRewardXp}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">XP</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/90 border border-emerald-400/40">
                <Trophy className="w-4 h-4 text-emerald-400 mx-auto" />
                <div className={`font-display text-lg font-extrabold ${hud.matchRewardTrophies >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  {hud.matchRewardTrophies >= 0 ? `+${hud.matchRewardTrophies}` : hud.matchRewardTrophies}
                </div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Trophies</div>
              </div>
            </div>
            {/* Compact Top Performers Preview */}
            {hud.scoreboard.length > 0 && (
              <div className="mt-4 pt-3 border-t border-white/10 text-left">
                <div className="text-[10px] font-display font-extrabold uppercase tracking-wider text-amber-300 mb-2">
                  Match MVP &amp; Top Squad
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[...hud.scoreboard]
                    .sort((a, b) => b.kills * 1000 + b.damage - (a.kills * 1000 + a.damage))
                    .slice(0, 4)
                    .map((r, idx) => (
                      <div
                        key={r.id}
                        className={`flex items-center gap-2 p-1.5 rounded-lg border ${
                          r.team === 'blue' ? 'bg-sky-950/50 border-sky-500/40' : 'bg-rose-950/50 border-rose-500/40'
                        }`}
                      >
                        <img src={r.portrait} alt={r.name} className="w-7 h-7 rounded-md object-cover object-top border border-white/20" />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-[11px] font-extrabold uppercase truncate leading-none">
                            {idx === 0 ? '★ ' : ''}{r.name}
                          </div>
                          <div className="text-[9px] text-slate-300 tabular-nums mt-0.5">
                            {r.kills} KO · {r.damage} DMG
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
            <div className="flex gap-2.5 mt-5">
              <button onClick={() => handleStartBattle()} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-2xl font-extrabold italic uppercase cursor-pointer">
                <KeyCap>Enter</KeyCap><RotateCcw className="w-5 h-5" /><span>Play Again</span>
              </button>
              <button onClick={handleReturnToLobby} className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border-[3px] border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer flex items-center gap-1.5">
                <KeyCap dark>B</KeyCap><span>Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="max-w-sm">
            <h2 className="font-display text-3xl font-bold">Graphics context lost</h2>
            <p className="text-sm text-slate-300 mt-2">Reload the page to restore the 3D renderer.</p>
          </div>
        </div>
      )}
    </div>
  );
}
