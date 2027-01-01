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
  Pause,
  Play,
  Rotate3D,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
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
import { FragCard } from './components/FragCard';
import { FraggoLobby3D, type LobbyCameraPreset, type LobbyPoseMode } from './components/FraggoLobby3D';
import { HeroEmblem } from './components/HeroEmblem';
import { MobileControls } from './components/MobileControls';

type NavTab = 'home' | 'heroes' | 'battle' | 'shop' | 'clan' | 'profile';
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
  const [sensitivity, setSensitivity] = useState(1.0);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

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
    });
    engineRef.current = engine;

    return () => {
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
        if (showSettings) setShowSettings(false);
        else if (showGiftModal) setShowGiftModal(false);
        else if (showMissions) setShowMissions(false);
        else if (showNotifications) setShowNotifications(false);
        else if (navTab !== 'home') setNavTab('home');
      } else if (e.code === 'KeyM') {
        engineRef.current?.toggleMute();
      } else if (e.code === 'Enter' && navTab === 'home' && !showGiftModal && !showMissions && !showNotifications && !showSettings) {
        if (activeUnlocked) {
          engineRef.current?.startMatch(activeHero.engineClass, selectedMode);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, navTab, showGiftModal, showMissions, showNotifications, showSettings, activeHero, activeUnlocked, selectedMode]);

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
    setSelectedMode(mode);
    const playHero = activeUnlocked ? activeHero : FRAGGO_HEROES[0];
    setShowMissions(false);
    setShowNotifications(false);
    setShowGiftModal(false);
    setShowSettings(false);
    setDeployingMode(mode);
    engineRef.current?.playUiSwitch();
    window.setTimeout(() => {
      setDeployingMode(null);
      engineRef.current?.startMatch(playHero.engineClass, mode);
    }, 780);
  };

  const handleClaimDaily = () => {
    if (!dailyAvailable) return;
    engineRef.current?.setProfile({
      ...profile,
      coins: profile.coins + 150,
      gems: profile.gems + 10,
      dailyClaimedDate: todayKey,
    });
    engineRef.current?.playUiSwitch();
    showToast('Daily Crate: +150 Coins · +10 Gems!');
  };

  const handleClaimMission = (m: MissionDef) => {
    if (roster.claimedMissions.includes(m.id) || m.getCurrent(profile) < m.goal) return;
    engineRef.current?.setProfile({
      ...profile,
      coins: profile.coins + m.coins,
      gems: profile.gems + m.gems,
    });
    updateRoster({ ...roster, claimedMissions: [...roster.claimedMissions, m.id] });
    engineRef.current?.playUiSwitch();
    showToast(`Mission Complete: +${m.coins} Coins · +${m.gems} Gems!`);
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
    setCodeInput('');
    setCodeError('');
    setShowGiftModal(false);
    engineRef.current?.playUiSwitch();
    showToast(`Redeemed ${code}! +${def.coins ?? 0} Coins · +${def.gems ?? 0} Gems`);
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
          viewMode={lobbyViewMode}
          cameraPreset={cameraPreset}
          poseMode={poseMode}
          isLocked={!activeUnlocked && navTab === 'heroes'}
          onHeroTap={() => {
            setPoseMode((p) => (p === 'inspect' ? 'idle' : 'inspect'));
            engineRef.current?.playUiSwitch();
          }}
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
            {deployingMode === 'classic' ? 'Classic Arena' : deployingMode === 'suddendeath' ? '2x Mayhem' : 'Practice Range'} · Solaris Stadium
          </div>
          <div className="mt-5 w-56 h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-600">
            <div className="h-full w-full bg-gradient-to-r from-sky-400 to-amber-400" />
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
          <div className="pointer-events-none fixed top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-slate-950/90 border-[3px] border-slate-950 shadow-[0_5px_0_rgba(15,23,42,0.85)]">
            <div className="flex flex-col items-end">
              <span className="font-display text-3xl font-extrabold leading-none text-sky-400 tabular-nums italic">
                {hud.blueScore}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                {blueBunkers.map((b) => (
                  <span key={b.id} className={`w-3 h-2 rounded-xs border border-slate-950 ${b.alive ? 'bg-sky-400' : 'bg-slate-700'}`} />
                ))}
                <span className={`w-4 h-2 rounded-xs border border-slate-950 ${blueCore?.alive ? 'bg-amber-400' : 'bg-slate-700'}`} />
              </div>
            </div>
            <div className="px-3.5 py-0.5 rounded-xl bg-slate-800 border-2 border-slate-950 text-center min-w-[72px]">
              <div className="font-display text-2xl font-extrabold tracking-wider tabular-nums leading-none text-amber-300">
                {formatClock(hud.timeRemaining)}
              </div>
              <div className="text-[10px] text-slate-300 font-bold tabular-nums mt-0.5">
                {hud.blueKills} - {hud.redKills}
              </div>
            </div>
            <div className="flex flex-col items-start">
              <span className="font-display text-3xl font-extrabold leading-none text-rose-400 tabular-nums italic">
                {hud.redScore}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <span className={`w-4 h-2 rounded-xs border border-slate-950 ${redCore?.alive ? 'bg-amber-400' : 'bg-slate-700'}`} />
                {redBunkers.map((b) => (
                  <span key={b.id} className={`w-3 h-2 rounded-xs border border-slate-950 ${b.alive ? 'bg-rose-400' : 'bg-slate-700'}`} />
                ))}
              </div>
            </div>
          </div>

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
              onClick={() => engineRef.current?.returnToTitle()}
              className="h-9 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 text-[11px] font-display font-extrabold uppercase cursor-pointer"
            >
              <KeyCap dark>B</KeyCap>
              <LogOut className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>
          </div>

          {/* Left Column: Compact Tactical Radar + Killfeed */}
          <div className="pointer-events-none fixed top-3 left-3 z-20 flex flex-col gap-2">
            {/* Tactical Minimap / Radar */}
            <div className="relative w-[94px] h-[142px] rounded-xl bg-slate-950/88 border-[2.5px] border-sky-400/60 shadow-[0_4px_0_rgba(2,6,23,0.85)] overflow-hidden">
              <div className="absolute inset-x-0 top-1/2 h-[1px] bg-white/15" />
              <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/10" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-white/15" />
              {hud.radarUnits.map((u) => {
                const lx = ((u.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
                const ly = ((u.z + ARENA_HALF_L) / (ARENA_HALF_L * 2)) * 100;
                if (u.kind === 'core') {
                  return (
                    <span
                      key={u.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rotate-45 border border-slate-950"
                      style={{ left: `${lx}%`, top: `${ly}%`, backgroundColor: u.team === 'blue' ? '#38bdf8' : '#fb7185' }}
                    />
                  );
                }
                if (u.kind === 'bunker') {
                  return (
                    <span
                      key={u.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2 rounded-[2px] border border-slate-950"
                      style={{ left: `${lx}%`, top: `${ly}%`, backgroundColor: u.team === 'blue' ? '#0ea5e9' : '#f43f5e' }}
                    />
                  );
                }
                if (u.isPlayer) {
                  return (
                    <span
                      key={u.id}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-10 w-0 h-0 border-l-[4px] border-r-[4px] border-b-[9px] border-l-transparent border-r-transparent border-b-amber-300"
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
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-slate-950"
                    style={{ left: `${lx}%`, top: `${ly}%`, backgroundColor: u.team === 'blue' ? '#7dd3fc' : '#fda4af' }}
                  />
                );
              })}
              <span className="absolute bottom-0.5 right-1 text-[8px] font-display font-bold uppercase tracking-wider text-sky-300/80">
                SOLARIS
              </span>
            </div>

            {hud.killFeed.length > 0 && (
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
                  {hud.controlledName === 'Long Shot' ? '4.0× OPTIC' : '2.8× VAMP SCOPE'}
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

          {/* Multi-touch Mobile Controls (shown automatically on mobile/tablet viewports) */}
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

      {/* ==================== PREMIUM FRAGGO 3D LOBBY & UI ==================== */}
      {phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
          {/* Notification Toast */}
          {toast && (
            <div
              key={toast.id}
              className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2 rounded-xl bg-slate-950 border-[3px] border-amber-400 text-amber-300 font-display text-lg font-extrabold italic uppercase shadow-[0_5px_0_#020617]"
            >
              {toast.text}
            </div>
          )}

          {/* ---------- TOP BAR (Logo · Profile/XP · Coins · Gems · Alerts · Settings) ---------- */}
          <header className="pointer-events-auto relative z-30 flex items-center justify-between gap-2 px-3 md:px-6 pt-3">
            <div className="flex items-center gap-2.5 md:gap-4 min-w-0">
              {/* FRAGGO Brand Logo */}
              <button
                type="button"
                onClick={() => setNavTab('home')}
                className="hidden sm:flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center rotate-3">
                  <Crosshair className="w-5 h-5 text-slate-950" />
                </div>
                <span className="font-display text-2xl md:text-3xl font-extrabold italic uppercase tracking-wider text-white frag-text-stroke leading-none">
                  FRAG<span className="text-amber-400">GO</span>
                </span>
              </button>

              {/* Player Profile + Level & XP */}
              <button
                type="button"
                onClick={() => setNavTab('profile')}
                className="flex items-center gap-2 pr-3 py-1 pl-1 rounded-2xl bg-slate-950/88 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_4px_0_#020617] cursor-pointer text-left"
              >
                <HeroEmblem hero={activeHero} size="sm" />
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm md:text-base font-extrabold uppercase tracking-wide">Pilot</span>
                    <span className="px-1.5 rounded bg-sky-500 text-slate-950 font-display text-[10px] font-extrabold">
                      LV {playerLevel}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="w-20 md:w-24 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-amber-300"
                        style={{ width: `${Math.max(12, Math.round((xpValue / 1000) * 100))}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-sky-300 tabular-nums">{xpValue}/1K</span>
                  </div>
                </div>
              </button>
            </div>

            {/* Right Currencies, Notifications & Settings */}
            <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setNavTab('shop')}
                className="flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] cursor-pointer"
              >
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="font-display text-sm md:text-base font-extrabold tabular-nums text-amber-300">{profile.coins}</span>
              </button>
              <button
                type="button"
                onClick={() => setNavTab('shop')}
                className="flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] cursor-pointer"
              >
                <Gem className="w-4 h-4 text-fuchsia-400" />
                <span className="font-display text-sm md:text-base font-extrabold tabular-nums text-fuchsia-200">{profile.gems}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNotifications((v) => !v)}
                className="relative w-9 h-9 rounded-xl bg-slate-950/90 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4 text-sky-300" />
                {(dailyAvailable || readyMissionsCount > 0) && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 border-2 border-slate-950" />
                )}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="w-9 h-9 rounded-xl bg-slate-950/90 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center cursor-pointer"
                title={hud?.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
                aria-label="Toggle Mute"
              >
                {hud?.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="w-9 h-9 rounded-xl bg-slate-950/90 hover:bg-slate-800 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] flex items-center justify-center cursor-pointer"
                title="Game Settings"
                aria-label="Settings"
              >
                <Settings className="w-4 h-4 text-white" />
              </button>
            </div>
          </header>

          {/* ---------- CENTER CONTENT PER TAB ---------- */}
          <main className="relative flex-1 min-h-0 flex items-center justify-center px-3 md:px-6 overflow-hidden">
            {/* ===== HOME: 3D HERO CENTERPIECE (UNOBSTRUCTED!) ===== */}
            {navTab === 'home' && (
              <div className="w-full h-full flex flex-col justify-between py-2 md:py-4">
                <div className="flex items-start justify-between">
                  {/* Compact Daily Missions Button */}
                  <button
                    type="button"
                    onClick={() => setShowMissions(true)}
                    className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-950/88 hover:bg-slate-900 border-[2.5px] border-slate-950 shadow-[0_4px_0_#020617] cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <div className="text-left leading-none">
                      <div className="font-display text-xs font-extrabold uppercase text-white">Daily Missions</div>
                      <div className="text-[10px] font-bold text-emerald-300 mt-0.5">
                        {readyMissionsCount > 0 ? `${readyMissionsCount} Ready to Claim` : `${DAILY_MISSIONS.length - roster.claimedMissions.length} Active`}
                      </div>
                    </div>
                  </button>

                  {/* Quick Gift Code / Reward Badge */}
                  <button
                    type="button"
                    onClick={() => {
                      setCodeError('');
                      setShowGiftModal(true);
                    }}
                    className="pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-950/88 hover:bg-emerald-500 hover:text-slate-950 border-[2.5px] border-emerald-400/80 shadow-[0_4px_0_#020617] text-emerald-300 font-display text-xs font-extrabold uppercase cursor-pointer transition-colors"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>Gift Code</span>
                  </button>
                </div>

                {/* Bottom overlay flanking the 3D hero feet — leaving center 100% open */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  {/* Left: Hero Identity Badge */}
                  <div className="pointer-events-auto flex items-center gap-3 p-2.5 pr-4 rounded-2xl bg-slate-950/88 border-[3px] border-slate-950 shadow-[0_5px_0_#020617] max-w-[330px]">
                    <HeroEmblem hero={activeHero} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-display font-extrabold uppercase text-slate-950"
                          style={{ backgroundColor: rarityInfo.hex }}
                        >
                          {rarityInfo.label}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-display font-extrabold uppercase text-white"
                          style={{ backgroundColor: HERO_CLASS_COLOR[activeHero.heroClass] }}
                        >
                          {activeHero.heroClass}
                        </span>
                        <span className="font-display text-xs font-extrabold text-amber-300">LV {activeLevel}</span>
                      </div>
                      <h1 className="font-display text-3xl font-extrabold italic uppercase leading-none mt-1 frag-text-stroke truncate">
                        {activeHero.name}
                      </h1>
                      <div className="text-[11px] font-semibold text-sky-200 truncate">
                        {activeHero.weaponName} · <span className="text-amber-300">{activeHero.abilityName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Mode Pill + Giant Play Button */}
                  <div className="pointer-events-auto flex items-stretch gap-2.5 self-end">
                    <button
                      type="button"
                      onClick={() => setNavTab('battle')}
                      className="flex flex-col items-center justify-center px-4 py-2 rounded-2xl bg-slate-950/90 hover:bg-slate-900 border-[3px] border-sky-400/70 shadow-[0_5px_0_#020617] cursor-pointer"
                    >
                      <span className="text-[10px] font-bold uppercase text-sky-300">Mode</span>
                      <span className="font-display text-sm md:text-base font-extrabold italic uppercase whitespace-nowrap">
                        {selectedMode === 'classic' ? '4v4 Classic' : selectedMode === 'suddendeath' ? '2x Mayhem' : 'Practice'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartBattle()}
                      className="flex items-center justify-center gap-2 px-8 md:px-12 py-3 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#f59e0b] hover:brightness-105 border-[4px] border-slate-950 shadow-[0_6px_0_#020617] active:translate-y-1 transition-transform cursor-pointer"
                    >
                      <Play className="w-6 h-6 fill-slate-950 text-slate-950" />
                      <span className="font-display text-3xl md:text-4xl font-extrabold italic uppercase text-slate-950 tracking-wide leading-none">
                        BATTLE
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ===== HEROES: IMMERSIVE 3D SHOWCASE + COLLECTION & UPGRADE ===== */}
            {navTab === 'heroes' && (
              <div className="w-full h-full flex flex-col lg:flex-row items-stretch justify-between gap-3 py-2 overflow-hidden">
                {/* Left/Top: Transparent controls over live 3D rotating hero */}
                <div className="flex-1 flex flex-col justify-between min-h-[190px] pointer-events-none">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/88 border border-white/20 text-[10px] font-display font-bold uppercase tracking-wider text-amber-300">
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
                            : 'bg-slate-950/88 text-white border-white/20 hover:border-amber-300'
                        }`}
                      >
                        <span>{pose.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Camera Angle Presets */}
                  <div className="pointer-events-auto self-start flex items-center gap-1 p-1 rounded-xl bg-slate-950/88 border-2 border-slate-950 shadow-[0_3px_0_#020617]">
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

                {/* Right: Sleek Hero Inspector & Collection Grid */}
                <aside className="pointer-events-auto w-full lg:w-[405px] max-h-[56vh] lg:max-h-full rounded-3xl bg-slate-950/92 border-[3px] border-slate-950 shadow-[0_10px_0_#020617] p-4 flex flex-col gap-3 overflow-y-auto">
                  {/* Selected Hero Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-display font-extrabold uppercase text-slate-950"
                          style={{ backgroundColor: rarityInfo.hex }}
                        >
                          {rarityInfo.label}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-display font-extrabold uppercase text-white"
                          style={{ backgroundColor: HERO_CLASS_COLOR[activeHero.heroClass] }}
                        >
                          {activeHero.heroClass}
                        </span>
                        {activeUnlocked && (
                          <span className="font-display text-xs font-extrabold text-amber-300">LV {activeLevel}</span>
                        )}
                      </div>
                      <h2 className="font-display text-3xl font-extrabold italic uppercase leading-none mt-1 frag-text-stroke">
                        {activeHero.name}
                      </h2>
                      <p className="text-[11px] text-sky-200 mt-0.5">{activeHero.personality}</p>
                    </div>
                    <HeroEmblem hero={activeHero} size="md" />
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

                  {/* Weapon, Ability & Ultimate Details */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-amber-400/25">
                      <div className="text-[9px] font-bold uppercase text-amber-300">Weapon · {activeHero.weaponType}</div>
                      <div className="font-display text-sm font-extrabold uppercase leading-tight truncate mt-0.5">{activeHero.weaponName}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-sky-400/25">
                      <div className="text-[9px] font-bold uppercase text-sky-300">Ability (E)</div>
                      <div className="font-display text-sm font-extrabold uppercase leading-tight truncate mt-0.5">{activeHero.abilityName}</div>
                      <div className="text-[9px] text-slate-400 leading-snug mt-0.5 line-clamp-2">{activeHero.abilityDesc}</div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-slate-900 border border-amber-400/45 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[9px] font-bold uppercase text-amber-300">Ultimate (U) · {activeHero.ultimateName}</div>
                      <div className="text-[10px] text-slate-200 leading-snug mt-0.5">{activeHero.ultimateDesc}</div>
                    </div>
                  </div>

                  {/* Unlock / Upgrade / Equip Action */}
                  {activeUnlocked ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpgradeHero(activeHero.id)}
                        disabled={profile.coins < getUpgradeCost(activeLevel)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 border-2 border-slate-950 font-display text-base font-extrabold uppercase cursor-pointer"
                      >
                        <ArrowUpCircle className="w-4 h-4" />
                        <span>Upgrade · {getUpgradeCost(activeLevel)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartBattle()}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 font-display text-base font-extrabold italic uppercase cursor-pointer"
                      >
                        Play
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUnlockHero(activeHero.id)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-orange-500 hover:brightness-105 text-slate-950 border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        Unlock · {activeHero.unlockCoins ? `${activeHero.unlockCoins} Coins` : `${activeHero.unlockGems} Gems`}
                      </span>
                    </button>
                  )}

                  {/* Class Filter Chips */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {(['All', 'Assault', 'Tank', 'Sniper', 'Support', 'Specialist'] as const).map((cls) => (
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

                  {/* Hero Collection Cards (1:1 Reference Portraits & Rarity Borders) */}
                  <div className="grid grid-cols-3 gap-2">
                    {filteredHeroes.map((h) => {
                      const unlocked = roster.unlockedHeroIds.includes(h.id);
                      const isSel = h.id === activeHero.id;
                      const hRarity = RARITY_COLORS[h.rarity];
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => handleSelectHero(h.id)}
                          className={`group relative h-[126px] rounded-2xl border-[2.5px] overflow-hidden cursor-pointer text-left transition-transform ${
                            isSel ? 'scale-[1.04] ring-2 ring-amber-300' : 'hover:scale-[1.02]'
                          }`}
                          style={{
                            borderColor: isSel ? '#facc15' : hRarity.hex,
                            background: `linear-gradient(155deg, ${h.cardGradFrom} 0%, ${h.cardGradTo} 100%)`,
                            boxShadow: isSel ? `0 0 18px ${hRarity.glow}` : '0 4px 0 #020617',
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
                          </div>
                          {!unlocked && (
                            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/85 border border-amber-400 flex items-center justify-center">
                              <Lock className="w-3.5 h-3.5 text-amber-300" />
                            </span>
                          )}
                          <div className="absolute inset-x-1.5 bottom-1">
                            <div className="font-display text-xs font-extrabold uppercase italic leading-none text-white truncate drop-shadow">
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

            {/* ===== BATTLE MODES ===== */}
            {navTab === 'battle' && (
              <div className="pointer-events-auto w-full max-w-4xl max-h-full overflow-y-auto p-3">
                <div className="text-center mb-4">
                  <h2 className="font-display text-4xl font-extrabold italic uppercase frag-text-stroke">Choose Arena Mode</h2>
                  <p className="text-xs text-sky-200 mt-1">
                    Active prototype runs real-time 4v4 AI arena matches on Solaris Stadium (5v5 online servers on roadmap).
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { id: 'classic' as MatchMode, title: 'Classic Arena', sub: 'Team Objective', desc: 'Destroy enemy bunkers and shatter the Base Core to earn trophies.', grad: 'from-sky-600 to-blue-900' },
                    { id: 'suddendeath' as MatchMode, title: '2x Mayhem', sub: 'High-Speed Damage', desc: 'Double weapon and ability power. Fast eliminations and nonstop action.', grad: 'from-rose-600 to-orange-800' },
                    { id: 'practice' as MatchMode, title: 'Practice Range', sub: 'Zero Risk', desc: 'Test hero weapons, jump pads, physics projectiles, and quick switching.', grad: 'from-emerald-600 to-teal-900' },
                  ].map((m) => (
                    <div key={m.id} className={`flex flex-col justify-between p-5 rounded-3xl bg-gradient-to-br ${m.grad} border-[3px] border-slate-950 shadow-[0_8px_0_#020617]`}>
                      <div>
                        <span className="text-[10px] font-display font-extrabold uppercase tracking-wider text-amber-300">{m.sub}</span>
                        <h3 className="font-display text-3xl font-extrabold italic uppercase mt-0.5 frag-text-stroke">{m.title}</h3>
                        <p className="text-xs text-white/90 mt-2">{m.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartBattle(m.id)}
                        className="mt-5 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold italic uppercase shadow-[0_4px_0_#020617] cursor-pointer"
                      >
                        Deploy
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== SHOP ===== */}
            {navTab === 'shop' && (
              <div className="pointer-events-auto w-full max-w-3xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
                <h2 className="font-display text-4xl font-extrabold italic uppercase text-center frag-text-stroke">FRAGGO Armory Shop</h2>
                <div className="p-5 rounded-3xl bg-slate-950/92 border-[3px] border-amber-400 shadow-[0_7px_0_#020617] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 border-2 border-slate-950 flex items-center justify-center shrink-0">
                      <Gift className="w-8 h-8 text-slate-950" />
                    </div>
                    <div>
                      <div className="font-display text-2xl font-extrabold italic uppercase">Free Daily Supply Crate</div>
                      <div className="text-xs text-slate-300">+150 Coins · +10 Gems for unlocking & upgrading heroes</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!dailyAvailable}
                    onClick={handleClaimDaily}
                    className={`px-6 py-2.5 rounded-xl border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer disabled:opacity-50 ${
                      dailyAvailable ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {dailyAvailable ? 'Claim Free' : 'Claimed'}
                  </button>
                </div>

                <div className="p-5 rounded-3xl bg-slate-950/92 border-[3px] border-emerald-400 shadow-[0_7px_0_#020617] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-300 to-cyan-500 border-2 border-slate-950 flex items-center justify-center shrink-0">
                      <Ticket className="w-8 h-8 text-slate-950" />
                    </div>
                    <div>
                      <div className="font-display text-2xl font-extrabold italic uppercase">Redeem Promo Codes</div>
                      <div className="text-xs text-slate-300">Demo codes: FRAGGO · FREESKIN · SOLARIS</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeError('');
                      setShowGiftModal(true);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer"
                  >
                    Enter Code
                  </button>
                </div>
              </div>
            )}

            {/* ===== CLAN ===== */}
            {navTab === 'clan' && (
              <div className="pointer-events-auto w-full max-w-3xl max-h-full overflow-y-auto p-3">
                <div className="p-6 rounded-3xl bg-slate-950/92 border-[3px] border-sky-400 shadow-[0_8px_0_#020617]">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-sky-500 border-2 border-slate-950 flex items-center justify-center">
                      <Shield className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h2 className="font-display text-3xl font-extrabold italic uppercase leading-none">Solaris Vanguard</h2>
                      <div className="text-xs text-sky-300 font-bold mt-1">Local Squad Clan · {roster.unlockedHeroIds.length}/{FRAGGO_HEROES.length} Heroes Active</div>
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {FRAGGO_HEROES.filter((h) => roster.unlockedHeroIds.includes(h.id)).map((h) => (
                      <div key={h.id} className="p-3 rounded-2xl bg-slate-900 border border-white/10 flex flex-col items-center">
                        <HeroEmblem hero={h} size="md" />
                        <span className="font-display text-sm font-extrabold uppercase mt-2">{h.name}</span>
                        <span className="text-[10px] text-amber-300 font-bold">{h.heroClass} · LV {roster.heroLevels[h.id] ?? 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ===== PROFILE ===== */}
            {navTab === 'profile' && (
              <div className="pointer-events-auto w-full max-w-3xl max-h-full overflow-y-auto p-3 flex flex-col gap-4">
                <div className="p-5 rounded-3xl bg-slate-950/92 border-[3px] border-amber-400 shadow-[0_8px_0_#020617] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <HeroEmblem hero={activeHero} size="lg" />
                    <div>
                      <div className="flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span className="font-display text-sm font-extrabold uppercase text-amber-300">{rankTier} League</span>
                      </div>
                      <h2 className="font-display text-3xl font-extrabold italic uppercase leading-none mt-1">Pilot LV {playerLevel}</h2>
                      <div className="text-xs text-sky-300 mt-1">Lead Hero: {activeHero.name} ({activeHero.heroClass})</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-4xl font-extrabold text-amber-400 tabular-nums leading-none">{profile.trophies}</div>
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
                    <div key={s.label} className="p-4 rounded-2xl bg-slate-950/92 border-[3px] border-slate-950 shadow-[0_5px_0_#020617] text-center">
                      <div className={`font-display text-4xl font-extrabold tabular-nums ${s.color}`}>{s.val}</div>
                      <div className="text-[11px] font-bold uppercase text-slate-400 mt-1">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>

          {/* ---------- BOTTOM NAVIGATION (Home · Heroes · Battle · Shop · Clan · Profile) ---------- */}
          <nav className="pointer-events-auto relative z-30 flex items-stretch justify-center bg-slate-950/95 border-t-[3px] border-slate-800 px-1 sm:px-4">
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'heroes', label: 'Heroes', icon: Sparkles },
                { id: 'battle', label: 'Battle', icon: Swords },
                { id: 'shop', label: 'Shop', icon: ShoppingBag },
                { id: 'clan', label: 'Clan', icon: Users },
                { id: 'profile', label: 'Profile', icon: User },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = navTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setNavTab(t.id);
                    engineRef.current?.playUiSwitch();
                  }}
                  className={`flex-1 max-w-[140px] flex flex-col items-center justify-center gap-0.5 py-2 px-1 transition-colors cursor-pointer border-t-[3px] ${
                    active
                      ? 'border-amber-400 bg-gradient-to-b from-amber-400/20 to-transparent text-amber-300'
                      : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-display text-[11px] sm:text-xs font-extrabold uppercase italic tracking-wide">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* ---------- POPUP: DAILY MISSIONS ---------- */}
          {showMissions && (
            <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}>
              <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-5 shadow-[0_12px_0_#020617]">
                <button onClick={() => setShowMissions(false)} className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
                <h2 className="font-display text-3xl font-extrabold italic uppercase frag-text-stroke">Daily Missions</h2>
                <div className="mt-4 flex flex-col gap-2.5">
                  {DAILY_MISSIONS.map((m) => {
                    const cur = m.getCurrent(profile);
                    const done = cur >= m.goal;
                    const claimed = roster.claimedMissions.includes(m.id);
                    return (
                      <div key={m.id} className="p-3 rounded-2xl bg-slate-950 border-2 border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-base font-extrabold uppercase">{m.title}</div>
                          <div className="text-[11px] text-amber-300 font-bold tabular-nums">
                            {Math.min(cur, m.goal)}/{m.goal} · +{m.coins} Coins · +{m.gems} Gems
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!done || claimed}
                          onClick={() => handleClaimMission(m)}
                          className={`px-3 py-1.5 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer disabled:cursor-default ${
                            claimed ? 'bg-slate-800 text-emerald-400' : done ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {claimed ? <Check className="w-4 h-4" /> : done ? 'Claim' : 'In Progress'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ---------- POPUP: NOTIFICATIONS ---------- */}
          {showNotifications && (
            <div className="pointer-events-auto fixed top-16 right-4 z-50 w-72 rounded-2xl bg-slate-950 border-[3px] border-sky-400/70 shadow-[0_8px_0_#020617] p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-lg font-extrabold uppercase text-sky-300">Alerts</span>
                <button onClick={() => setShowNotifications(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex flex-col gap-2 text-xs">
                {dailyAvailable && <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">Free Daily Supply Crate is ready in Shop!</div>}
                {readyMissionsCount > 0 && <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200">{readyMissionsCount} Daily Mission reward(s) ready!</div>}
                <div className="p-2 rounded-lg bg-slate-900 border border-white/10 text-slate-300">Season 1: Try redeeming code <strong className="text-amber-300">FRAGGO</strong> for bonus rewards.</div>
              </div>
            </div>
          )}

          {/* ---------- POPUP: GIFT CODE ---------- */}
          {showGiftModal && (
            <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}>
              <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-6 shadow-[0_12px_0_#020617]">
                <button onClick={() => setShowGiftModal(false)} className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 border-2 border-slate-700 flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
                <h2 className="font-display text-2xl font-extrabold italic uppercase frag-text-stroke">Redeem Gift Code</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRedeemCode(codeInput);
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
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer">
                    Claim
                  </button>
                </form>
                {codeError && <div className="mt-2 text-xs font-bold text-rose-400">{codeError}</div>}
              </div>
            </div>
          )}

          {/* ---------- POPUP: SETTINGS ---------- */}
          {showSettings && (
            <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(2,6,23,0.85)' }}>
              <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-6 shadow-[0_12px_0_#020617]">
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
                      onClick={() => engineRef.current?.toggleMute()}
                      className={`px-3 py-1 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer flex items-center gap-1.5 ${
                        hud?.muted ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950'
                      }`}
                    >
                      {hud?.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      {hud?.muted ? 'Muted' : 'ON'}
                    </button>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-display text-sm font-extrabold uppercase">Aim Sensitivity</span>
                      <span className="font-display text-sm font-extrabold text-amber-300 tabular-nums">{sensitivity.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.2}
                      step={0.1}
                      value={sensitivity}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setSensitivity(val);
                        engineRef.current?.setSensitivity(val);
                      }}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                    <span className="font-display text-sm font-extrabold uppercase">Auto-Fire</span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleAutoFire()}
                      className={`px-3 py-1 rounded-xl font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer ${
                        hud?.autoFire ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {hud?.autoFire ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border-2 border-slate-800">
                    <span className="font-display text-sm font-extrabold uppercase">Camera View</span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleCameraMode()}
                      className="px-3 py-1 rounded-xl bg-sky-400 text-slate-950 font-display text-xs font-extrabold uppercase border-2 border-slate-950 cursor-pointer"
                    >
                      {hud?.cameraMode === 'first' ? 'First-Person (1P)' : 'Third-Person (3P)'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-[4px] border-slate-950 shadow-[0_10px_0_#0f172a] p-6 text-center">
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
              <button onClick={() => engineRef.current?.returnToTitle()} className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 border-2 border-slate-950 font-display text-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-2">
                <KeyCap dark>B</KeyCap><span>Back to Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / DEFEAT MODAL ==================== */}
      {(phase === 'victory' || phase === 'defeat') && hud && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/72 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border-[4px] border-slate-950 shadow-[0_10px_0_#0f172a] p-7 text-center">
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
              <button onClick={() => engineRef.current?.returnToTitle()} className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border-[3px] border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer flex items-center gap-1.5">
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
