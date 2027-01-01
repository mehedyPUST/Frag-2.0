import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Camera,
  Check,
  ChevronLeft,
  Coins,
  Gem,
  Gift,
  Layers,
  Lock,
  LogOut,
  Pause,
  PiggyBank,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  ThumbsUp,
  Ticket,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { FragEngine } from './game/engine';
import {
  GIFT_CODES,
  HERO_ORDER,
  HERO_SPECS,
  NON_GUN_GALLERY,
  getEquippedSkin,
  getHeroSkinDef,
  getLevelBonus,
  getUpgradeCost,
  loadProfile,
  type DamagePopup,
  type GalleryHeroId,
  type HeroClassId,
  type HeroSkinDef,
  type HeroSpec,
  type HudSnapshot,
  type MatchMode,
  type PlayerProfile,
  type WorldMarker,
} from './game/types';
import { FragCard } from './components/FragCard';
import { HeroModelViewer } from './components/HeroModelViewer';
import { HeroInspectorModal } from './components/HeroInspectorModal';
import { SkinUnlockModal } from './components/SkinUnlockModal';

type MenuTab = 'shop' | 'deck' | 'battle' | 'events' | 'club' | 'stats';

const ALL_GALLERY_SPECS: HeroSpec[] = [
  ...HERO_ORDER.map((id) => HERO_SPECS[id]),
  ...NON_GUN_GALLERY,
];

const HEX_BG_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='56' viewBox='0 0 64 56'%3E%3Cpath d='M16 0h32l16 28-16 28H16L0 28z' fill='none' stroke='%23ffffff' stroke-opacity='0.06' stroke-width='1.5'/%3E%3C/svg%3E";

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

interface PedestalProps {
  spec: HeroSpec;
  slotLabel: string;
  level: number;
  ringColor: 'gold' | 'orange' | 'green';
  scaleClass: string;
  imgHeightClass: string;
  active?: boolean;
  locked?: boolean;
  skinFilter?: string;
  onClick: () => void;
  onDoubleClick?: () => void;
}

function SquadPedestal({
  spec,
  slotLabel,
  level,
  ringColor,
  scaleClass,
  imgHeightClass,
  active = false,
  locked = false,
  skinFilter = 'none',
  onClick,
  onDoubleClick,
}: PedestalProps) {
  const rimGrad =
    ringColor === 'gold'
      ? 'from-[#fef08a] via-[#facc15] to-[#ca8a04]'
      : ringColor === 'orange'
      ? 'from-[#fdba74] via-[#f97316] to-[#ea580c]'
      : 'from-[#86efac] via-[#22c55e] to-[#15803d]';

  const glowColor =
    ringColor === 'gold'
      ? 'rgba(250, 204, 21, 0.45)'
      : ringColor === 'orange'
      ? 'rgba(249, 115, 22, 0.42)'
      : 'rgba(34, 197, 94, 0.4)';

  const badgeBg =
    ringColor === 'gold'
      ? 'bg-amber-400 border-slate-950 text-slate-950'
      : ringColor === 'orange'
      ? 'bg-amber-400 border-slate-950 text-slate-950'
      : 'bg-emerald-400 border-slate-950 text-slate-950';

  const imgSrc = spec.assets.front ?? spec.assets.art;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      onDoubleClick={onDoubleClick}
      className={`group relative flex flex-col items-center cursor-pointer focus:outline-none transition-transform duration-150 hover:-translate-y-1 ${scaleClass}`}
      aria-label={`Select ${spec.name}`}
    >
      {/* Subtle vertical pedestal aura */}
      <div
        className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[82%] h-[68%] rounded-t-full blur-md opacity-60"
        style={{ background: `linear-gradient(to top, ${glowColor}, transparent)` }}
      />

      {/* Character Cutout Image (NO geometric shapes!) */}
      <div className="relative z-10 flex items-end justify-center -mb-5">
        <img
          src={imgSrc}
          alt={spec.name}
          draggable={false}
          className={`w-auto object-contain object-bottom select-none transition-transform duration-150 group-hover:scale-[1.03] ${imgHeightClass} ${
            locked ? 'brightness-75 contrast-105' : ''
          }`}
          style={{
            filter: `${skinFilter === 'none' ? '' : skinFilter + ' '}${
              active
                ? 'drop-shadow(0 10px 14px rgba(0,0,0,0.65)) drop-shadow(0 0 12px rgba(250,204,21,0.45))'
                : 'drop-shadow(0 10px 14px rgba(0,0,0,0.62))'
            }`,
            animation: active ? 'hero-breathe 3s ease-in-out infinite' : undefined,
          }}
        />
        {locked && (
          <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-slate-950/85 border-2 border-white/40 flex items-center justify-center shadow-lg">
            <Lock className="w-4 h-4 text-amber-300" />
          </div>
        )}
        {!locked && (
          <div className="pointer-events-none absolute -top-1 right-1 px-1.5 py-0.5 rounded-md bg-slate-950/90 border border-white/30 text-[10px] font-display font-extrabold text-amber-300 leading-none shadow">
            {slotLabel}
          </div>
        )}
      </div>

      {/* Circular Glowing Pedestal Disc */}
      <div className="relative z-0 flex flex-col items-center">
        <div
          className={`relative rounded-[50%] bg-gradient-to-b ${rimGrad} border-[3px] border-slate-950 shadow-[0_7px_0_#020617,0_10px_22px_rgba(0,0,0,0.55)] flex items-center justify-center ${
            ringColor === 'gold'
              ? 'w-[146px] h-[34px] md:w-[178px] md:h-[40px]'
              : ringColor === 'orange'
              ? 'w-[122px] h-[30px] md:w-[146px] md:h-[34px]'
              : 'w-[100px] h-[25px] md:w-[120px] md:h-[28px]'
          }`}
        >
          <div
            className="w-[82%] h-[68%] rounded-[50%] border border-white/50"
            style={{
              background:
                ringColor === 'gold'
                  ? 'radial-gradient(ellipse at center, #ffffff 0%, #fef08a 45%, #3b82f6 100%)'
                  : ringColor === 'orange'
                  ? 'radial-gradient(ellipse at center, #e0f2fe 0%, #38bdf8 55%, #1d4ed8 100%)'
                  : 'radial-gradient(ellipse at center, #dcfce7 0%, #22c55e 60%, #14532d 100%)',
            }}
          />
        </div>

        {/* Bold Front Level Shield Badge matching screenshot */}
        <div
          className={`-mt-3.5 px-3 py-0.5 rounded-t-md rounded-b-lg border-[3px] font-display font-extrabold leading-none shadow-[0_3px_0_#020617] flex items-center gap-1 ${badgeBg} ${
            ringColor === 'gold' ? 'text-base md:text-lg min-w-[46px] justify-center' : 'text-sm min-w-[38px] justify-center'
          }`}
        >
          {locked ? <Lock className="w-3.5 h-3.5" /> : level}
        </div>
      </div>

      {/* Tiny hero name tag on hover or when active */}
      <div
        className={`mt-1 px-2 py-0.5 rounded bg-slate-950/80 border border-white/15 font-display text-[10px] font-extrabold uppercase tracking-wider text-white transition-opacity ${
          active ? 'opacity-100 text-amber-300 border-amber-400/50' : 'opacity-85 group-hover:opacity-100'
        }`}
      >
        {spec.name}
      </div>
    </button>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FragEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [markers, setMarkers] = useState<WorldMarker[]>([]);
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [hitState, setHitState] = useState<{ id: number; crit: boolean; elim: boolean } | null>(null);
  const [switchToast, setSwitchToast] = useState<{ id: number; slot: number; name: string } | null>(null);
  const [lobbyToast, setLobbyToast] = useState<{ id: number; text: string } | null>(null);
  const [hurtFlash, setHurtFlash] = useState(0);
  const [starterHero, setStarterHero] = useState<HeroClassId>('dan');
  const [selectedMode, setSelectedMode] = useState<MatchMode>('classic');
  const [menuTab, setMenuTab] = useState<MenuTab>('battle');
  const [inspectedHeroId, setInspectedHeroId] = useState<GalleryHeroId | null>(null);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [contextLost, setContextLost] = useState(false);
  const [chestClaimed, setChestClaimed] = useState(false);
  const [wheelSpun, setWheelSpun] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [unlockReveal, setUnlockReveal] = useState<{
    heroId: HeroClassId;
    skin: HeroSkinDef;
    bonusText?: string;
  } | null>(null);

  const showLobbyToast = (text: string) => {
    const id = performance.now();
    setLobbyToast({ id, text });
    window.setTimeout(() => {
      setLobbyToast((prev) => (prev && prev.id === id ? null : prev));
    }, 1800);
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
        }, 1250);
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

  const phase = hud?.phase ?? 'title';
  const blueBunkers = hud?.structures.filter((s) => s.team === 'blue' && s.kind === 'bunker') ?? [];
  const redBunkers = hud?.structures.filter((s) => s.team === 'red' && s.kind === 'bunker') ?? [];
  const blueCore = hud?.structures.find((s) => s.team === 'blue' && s.kind === 'core');
  const redCore = hud?.structures.find((s) => s.team === 'red' && s.kind === 'core');

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyAvailable = profile.dailyClaimedDate !== todayKey;
  const inspectedSpec = inspectedHeroId
    ? ALL_GALLERY_SPECS.find((s) => s.id === inspectedHeroId) ?? null
    : null;

  // Pause background 3D arena whenever lobby covers the full screen
  useEffect(() => {
    engineRef.current?.setBackgroundPaused(phase === 'title');
  }, [phase]);

  // Lobby keyboard shortcuts: 1-4 select lead hero, Enter = PLAY, Esc = back to main lobby
  useEffect(() => {
    if (phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (isTyping) {
        if (e.code === 'Escape') {
          setShowGiftModal(false);
          setCodeError('');
        }
        return;
      }
      const idx =
        e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1'
          ? 0
          : e.code === 'Digit2' || e.code === 'Numpad2' || e.key === '2'
          ? 1
          : e.code === 'Digit3' || e.code === 'Numpad3' || e.key === '3'
          ? 2
          : e.code === 'Digit4' || e.code === 'Numpad4' || e.key === '4'
          ? 3
          : -1;
      if (idx >= 0) {
        const heroId = HERO_ORDER[idx];
        setStarterHero(heroId);
        if (inspectedHeroId !== null) setInspectedHeroId(heroId);
        engineRef.current?.playUiSwitch();
      } else if (e.code === 'Escape' || e.code === 'KeyB') {
        if (unlockReveal) setUnlockReveal(null);
        else if (showGiftModal) setShowGiftModal(false);
        else if (inspectedHeroId !== null) setInspectedHeroId(null);
        else if (menuTab !== 'battle') setMenuTab('battle');
      } else if (e.code === 'Enter' && menuTab === 'battle' && inspectedHeroId === null && !showGiftModal && !unlockReveal) {
        engineRef.current?.startMatch(starterHero, selectedMode);
      } else if (e.code === 'KeyM') {
        engineRef.current?.toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, inspectedHeroId, menuTab, starterHero, selectedMode, showGiftModal, unlockReveal]);

  const handleEquipSkin = (heroId: HeroClassId, skinId: string) => {
    const next: PlayerProfile = {
      ...profile,
      equippedSkins: { ...profile.equippedSkins, [heroId]: skinId },
    };
    engineRef.current?.setProfile(next);
    engineRef.current?.playUiSwitch();
    showLobbyToast(`${HERO_SPECS[heroId].name} skin equipped!`);
  };

  const handleUnlockSkin = (heroId: HeroClassId, skin: HeroSkinDef) => {
    if (profile.unlockedSkins[heroId]?.includes(skin.id)) return;
    let nextCoins = profile.coins;
    let nextGems = profile.gems;
    if (skin.unlockType === 'coins') {
      const cost = skin.cost ?? 0;
      if (profile.coins < cost) return;
      nextCoins -= cost;
    } else if (skin.unlockType === 'gems') {
      const cost = skin.cost ?? 0;
      if (profile.gems < cost) return;
      nextGems -= cost;
    } else if (skin.unlockType === 'event') {
      if (profile.wins < (skin.eventWinsReq ?? 1)) return;
    } else if (skin.unlockType !== 'free') {
      return;
    }

    const next: PlayerProfile = {
      ...profile,
      coins: nextCoins,
      gems: nextGems,
      unlockedSkins: {
        ...profile.unlockedSkins,
        [heroId]: [...(profile.unlockedSkins[heroId] ?? ['default']), skin.id],
      },
    };
    engineRef.current?.setProfile(next);
    engineRef.current?.playUiSwitch();
    setUnlockReveal({ heroId, skin });
  };

  const handleRedeemCode = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setCodeError('Enter a gift code first.');
      return;
    }
    const def = GIFT_CODES.find((g) => g.code === code);
    if (!def) {
      setCodeError('Invalid code. Try FREESKIN, SOLARIS, or FRAGGO.');
      return;
    }
    if (profile.redeemedCodes.includes(code)) {
      setCodeError('Code already redeemed!');
      return;
    }
    const nextCoins = profile.coins + (def.coins ?? 0);
    const nextGems = profile.gems + (def.gems ?? 0);
    const nextUnlocked = { ...profile.unlockedSkins };
    if (def.skinUnlock) {
      const list = nextUnlocked[def.skinUnlock.heroId] ?? ['default'];
      nextUnlocked[def.skinUnlock.heroId] = Array.from(new Set([...list, def.skinUnlock.skinId]));
    }
    const next: PlayerProfile = {
      ...profile,
      coins: nextCoins,
      gems: nextGems,
      unlockedSkins: nextUnlocked,
      redeemedCodes: [...profile.redeemedCodes, code],
    };
    engineRef.current?.setProfile(next);
    engineRef.current?.playUiSwitch();
    setCodeInput('');
    setCodeError('');
    setShowGiftModal(false);

    if (def.skinUnlock) {
      const skin = getHeroSkinDef(def.skinUnlock.heroId, def.skinUnlock.skinId);
      const bonusParts: string[] = [];
      if (def.coins) bonusParts.push(`+${def.coins} Coins`);
      if (def.gems) bonusParts.push(`+${def.gems} Gems`);
      setUnlockReveal({
        heroId: def.skinUnlock.heroId,
        skin,
        bonusText: bonusParts.length ? `Bonus: ${bonusParts.join(' · ')}` : undefined,
      });
    } else {
      showLobbyToast(`Redeemed ${code}! +${def.coins ?? 0} Coins · +${def.gems ?? 0} Gems`);
    }
  };

  const handleSelectStarter = (id: HeroClassId) => {
    setStarterHero(id);
    engineRef.current?.playUiSwitch();
  };

  const handleCycleInspected = (dir: -1 | 1) => {
    if (!inspectedHeroId) return;
    const idx = ALL_GALLERY_SPECS.findIndex((s) => s.id === inspectedHeroId);
    const nextIdx = (idx + dir + ALL_GALLERY_SPECS.length) % ALL_GALLERY_SPECS.length;
    setInspectedHeroId(ALL_GALLERY_SPECS[nextIdx].id);
    engineRef.current?.playUiSwitch();
  };

  const handleStart = (modeOverride?: MatchMode) => {
    setInspectedHeroId(null);
    engineRef.current?.startMatch(starterHero, modeOverride ?? selectedMode);
  };

  const handleUpgradeCard = (heroId: HeroClassId) => {
    const currentLvl = profile.cardLevels[heroId];
    const cost = getUpgradeCost(currentLvl);
    if (profile.coins < cost) return;
    const next: PlayerProfile = {
      ...profile,
      coins: profile.coins - cost,
      cardLevels: { ...profile.cardLevels, [heroId]: currentLvl + 1 },
    };
    engineRef.current?.setProfile(next);
  };

  const handleClaimDaily = () => {
    if (!dailyAvailable) return;
    const next: PlayerProfile = {
      ...profile,
      coins: profile.coins + 150,
      gems: profile.gems + 10,
      dailyClaimedDate: todayKey,
    };
    engineRef.current?.setProfile(next);
    showLobbyToast('+150 Coins · +10 Gems claimed!');
  };

  const handleOpenArenaChest = () => {
    if (chestClaimed) {
      showLobbyToast('Next Arena Chest unlocks after match!');
      return;
    }
    setChestClaimed(true);
    const next: PlayerProfile = {
      ...profile,
      coins: profile.coins + 80,
      gems: profile.gems + 5,
    };
    engineRef.current?.setProfile(next);
    showLobbyToast('Arena 1 Chest: +80 Coins · +5 Gems!');
  };

  const handleSpinWheel = () => {
    if (wheelSpun) {
      showLobbyToast('Come back later for next spin!');
      return;
    }
    setWheelSpun(true);
    const next: PlayerProfile = {
      ...profile,
      coins: profile.coins + 100,
    };
    engineRef.current?.setProfile(next);
    showLobbyToast('Spin Bonus: +100 Coins!');
  };

  // Arrange V-Formation so the currently selected hero stands front-center on the gold pedestal!
  const otherHeroes = HERO_ORDER.filter((id) => id !== starterHero);
  const midLeftId = otherHeroes[0];
  const midRightId = otherHeroes[1];
  const backLeftId = otherHeroes[2];
  const baronSpec = NON_GUN_GALLERY[0];

  const playerLevel = 1 + Math.floor(profile.trophies / 60) + Math.floor(profile.wins / 2);
  const xpProgress = Math.min(1, (profile.totalElims * 240 + profile.trophies * 12) % 1000 / 1000);
  const rewardPct = Math.min(1, (profile.wins % 5) / 5 + (profile.trophies > 0 ? 0.2 : 0));

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a2a75]">
      {/* Isolated live 3D arena canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Hurt flash edge vignette */}
      {hurtFlash > 0 && phase === 'playing' && (
        <div
          key={hurtFlash}
          className="pointer-events-none fixed inset-0 z-10 animate-vignette-flash"
          style={{ boxShadow: 'inset 0 0 115px 30px rgba(225, 29, 72, 0.58)' }}
        />
      )}

      {/* World-space overhead health bars & damage popups */}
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

      {/* 1st-Person Real Weapon Image Overlay (when cameraMode === 'first') */}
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

      {/* ==================== ACTIVE GAMEPLAY HUD ==================== */}
      {phase === 'playing' && hud && (
        <>
          {/* Top-center FRAGGO Stadium Scoreboard */}
          <div className="pointer-events-none fixed top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-slate-950/90 text-white border-[3px] border-slate-950 shadow-[0_5px_0_rgba(15,23,42,0.85)]">
            <div className="flex flex-col items-end">
              <span className="font-display text-3xl font-extrabold leading-none text-sky-400 tabular-nums italic">
                {hud.blueScore}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                {blueBunkers.map((b) => (
                  <span
                    key={b.id}
                    className={`w-3 h-2 rounded-xs border border-slate-950 ${b.alive ? 'bg-sky-400' : 'bg-slate-700'}`}
                  />
                ))}
                <span
                  className={`w-4 h-2 rounded-xs border border-slate-950 ${blueCore?.alive ? 'bg-amber-400' : 'bg-slate-700'}`}
                />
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
                <span
                  className={`w-4 h-2 rounded-xs border border-slate-950 ${redCore?.alive ? 'bg-amber-400' : 'bg-slate-700'}`}
                />
                {redBunkers.map((b) => (
                  <span
                    key={b.id}
                    className={`w-3 h-2 rounded-xs border border-slate-950 ${b.alive ? 'bg-rose-400' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Top-right full keyboard-accessible match controls */}
          <div className="fixed top-3 right-3 z-20 flex items-center gap-1.5 flex-wrap justify-end max-w-[360px]">
            <button
              onClick={() => engineRef.current?.toggleAutoFire()}
              className={`h-9 px-2.5 rounded-xl text-[11px] font-display font-extrabold uppercase tracking-wide border-2 border-slate-950 shadow-[0_3px_0_#0f172a] cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                hud.autoFire ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/90 text-slate-200'
              }`}
              title="Toggle Auto-Fire (F)"
            >
              <KeyCap dark={!hud.autoFire}>F</KeyCap>
              <span>Auto {hud.autoFire ? 'ON' : 'OFF'}</span>
            </button>
            <button
              onClick={() => engineRef.current?.toggleCameraMode()}
              className="h-9 px-2.5 rounded-xl bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 text-[11px] font-display font-extrabold cursor-pointer whitespace-nowrap"
              title="Toggle 3rd / 1st Person (V)"
            >
              <KeyCap dark>V</KeyCap>
              <Camera className="w-3.5 h-3.5" />
              <span>{hud.cameraMode === 'third' ? '3P' : '1P'}</span>
            </button>
            <button
              onClick={() => engineRef.current?.toggleMute()}
              className="h-9 px-2 rounded-xl bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 cursor-pointer"
              title="Mute Audio (M)"
            >
              <KeyCap dark>M</KeyCap>
              {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => engineRef.current?.togglePause()}
              className="h-9 px-2 rounded-xl bg-slate-900/90 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 cursor-pointer"
              title="Pause (P / Esc)"
            >
              <KeyCap dark>P</KeyCap>
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => engineRef.current?.returnToTitle()}
              className="h-9 px-2.5 rounded-xl bg-rose-600/95 hover:bg-rose-500 text-white border-2 border-slate-950 shadow-[0_3px_0_#0f172a] flex items-center gap-1 text-[11px] font-display font-extrabold uppercase cursor-pointer whitespace-nowrap"
              title="Back to Lobby (B / X)"
            >
              <KeyCap dark>B</KeyCap>
              <LogOut className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>
          </div>

          {/* Kill feed */}
          {hud.killFeed.length > 0 && (
            <div className="pointer-events-none fixed top-3 left-3 z-20 flex flex-col gap-1 max-w-[230px]">
              {hud.killFeed.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/88 text-[11px] font-bold text-white border-2 border-slate-950"
                >
                  <span className={k.killerTeam === 'blue' ? 'text-sky-400' : 'text-rose-400'}>{k.killerName}</span>
                  <span className="text-slate-400">{k.kind === 'elim' ? 'KO' : 'BOOM'}</span>
                  <span className={k.victimTeam === 'blue' ? 'text-sky-300' : 'text-rose-300'}>{k.victimName}</span>
                </div>
              ))}
            </div>
          )}

          {/* Crosshair + Hitmarker */}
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
          </div>

          {switchToast && (
            <div
              key={switchToast.id}
              className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-950/92 border-[3px] border-amber-400 text-white shadow-[0_4px_0_rgba(15,23,42,0.85)]"
            >
              <span className="w-6 h-6 rounded-md bg-amber-400 text-slate-950 font-display text-sm font-extrabold flex items-center justify-center leading-none">
                {switchToast.slot}
              </span>
              <span className="font-display text-xl font-extrabold italic uppercase tracking-wide">
                {switchToast.name}
              </span>
            </div>
          )}

          {!hud.pointerLocked && (
            <div className="pointer-events-none fixed top-[60%] left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-slate-950/80 text-[11px] font-semibold text-white border border-white/15 flex items-center gap-1.5 whitespace-nowrap">
              <span>Click arena to lock aim ·</span>
              <KeyCap dark>1-4</KeyCap><span>Switch</span>
              <KeyCap dark>B</KeyCap><span>Lobby</span>
              <KeyCap dark>X</KeyCap><span>Exit</span>
              <KeyCap dark>P</KeyCap><span>Pause</span>
            </div>
          )}

          {hud.respawnOverlay > 0 && (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-slate-950/50">
              <div className="text-center text-white">
                <div className="font-display text-6xl font-extrabold tabular-nums frag-text-stroke">
                  {Math.ceil(hud.respawnOverlay)}
                </div>
                <div className="font-display text-lg uppercase tracking-wider mt-1">Respawning squad</div>
              </div>
            </div>
          )}

          {/* Bottom-left active hero HP badge + compact keyboard guide */}
          <div className="fixed bottom-3.5 left-3.5 z-20 flex flex-col gap-1 px-3.5 py-2.5 rounded-2xl bg-slate-950/90 text-white border-[3px] border-slate-950 shadow-[0_4px_0_rgba(15,23,42,0.85)] min-w-[215px]">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-display text-2xl font-extrabold italic uppercase leading-none">
                {hud.controlledName}
              </span>
              <span className="text-[11px] text-amber-300 font-bold">
                {hud.floating ? 'FLOATING' : hud.overcharged ? 'OVERCHARGE' : hud.controlledRole}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-800 border border-slate-950 overflow-hidden">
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
            <div className="flex items-center justify-between text-[11px] font-extrabold tabular-nums">
              <span>{hud.hp} / {hud.maxHp} HP</span>
              <span className="text-slate-300 flex items-center gap-1">
                <KeyCap dark>Q</KeyCap> Cycle
              </span>
            </div>
          </div>

          {/* Bottom-center 4-CARD SWITCHING DOCK (press 1, 2, 3, 4 on keyboard!) */}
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
                  footer={
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                      <div
                        className="h-full origin-left transition-transform duration-100"
                        style={{
                          transform: `scaleX(${m.alive ? Math.max(0, m.hp / m.maxHp) : 0})`,
                          backgroundColor: m.isControlled ? '#facc15' : '#38bdf8',
                        }}
                      />
                    </div>
                  }
                />
                {!m.alive && (
                  <div
                    className="pointer-events-none absolute inset-0 rounded-xl bg-slate-950/75 flex items-center justify-center font-display text-2xl font-extrabold text-rose-400 tabular-nums"
                    style={{ transform: 'skewX(-4deg)' }}
                  >
                    {m.respawnIn}s
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Bottom-right Ability & Weapon Ammo with key caps */}
          <div className="fixed bottom-3.5 right-3.5 z-20 flex items-stretch gap-2">
            <button
              onClick={() => engineRef.current?.triggerAbility()}
              disabled={hud.abilityCooldownPct < 1}
              className={`relative flex flex-col items-center justify-center px-3.5 py-2 rounded-2xl border-[3px] border-slate-950 shadow-[0_4px_0_#0f172a] min-w-[100px] overflow-hidden cursor-pointer disabled:cursor-default ${
                hud.abilityCooldownPct >= 1 ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950' : 'bg-slate-900/90 text-slate-300'
              }`}
            >
              {hud.abilityCooldownPct < 1 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-amber-400/30 origin-bottom"
                  style={{ height: '100%', transform: `scaleY(${hud.abilityCooldownPct})` }}
                />
              )}
              <Zap className="w-5 h-5 relative z-10" />
              <span className="font-display text-xs font-extrabold uppercase relative z-10 whitespace-nowrap">
                {hud.abilityName}
              </span>
              <span className="text-[10px] font-bold opacity-90 relative z-10 flex items-center gap-1 mt-0.5">
                <KeyCap dark={hud.abilityCooldownPct < 1}>E</KeyCap> / RMB
              </span>
            </button>

            <div className="flex flex-col justify-center px-4 py-2 rounded-2xl bg-slate-950/90 text-white border-[3px] border-slate-950 shadow-[0_4px_0_#0f172a] min-w-[122px]">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase text-amber-300 whitespace-nowrap">
                <span>{hud.weaponName}</span>
                <KeyCap dark>R</KeyCap>
              </div>
              <div className="font-display text-3xl font-extrabold leading-none tabular-nums mt-0.5">
                {hud.reloading ? (
                  <span className="text-amber-400 text-lg">Reload...</span>
                ) : (
                  <>
                    {hud.ammo}
                    <span className="text-base text-slate-400"> / {hud.maxAmmo}</span>
                  </>
                )}
              </div>
              {hud.reloading && (
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div className="h-full bg-amber-400 origin-left" style={{ transform: `scaleX(${hud.reloadPct})` }} />
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ==================== 100% SCREENSHOT-MATCHED FRAGGO LOBBY ==================== */}
      {phase === 'title' && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden select-none"
          style={{
            background:
              'radial-gradient(ellipse 68% 62% at 50% 42%, #2563eb 0%, #1039a8 52%, #071b59 100%)',
          }}
        >
          {/* Subtle Royal-Blue Hex-Grid Pattern */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: `url("${HEX_BG_SVG}")`, backgroundSize: '64px 56px' }}
          />

          {/* Overhead Stadium Spotlight Beams shining onto the V-formation stage */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[78%]"
            style={{
              background:
                'radial-gradient(ellipse 16% 65% at 50% 18%, rgba(147,197,253,0.42) 0%, transparent 72%), radial-gradient(ellipse 12% 55% at 32% 14%, rgba(96,165,250,0.28) 0%, transparent 70%), radial-gradient(ellipse 12% 55% at 68% 14%, rgba(96,165,250,0.28) 0%, transparent 70%)',
            }}
          />

          {/* Lobby Toast Notification */}
          {lobbyToast && (
            <div
              key={lobbyToast.id}
              className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2 rounded-xl bg-slate-950/95 border-[3px] border-amber-400 text-amber-300 font-display text-lg font-extrabold italic uppercase shadow-[0_5px_0_#020617]"
            >
              {lobbyToast.text}
            </div>
          )}

          {/* ---------- TOP BAR (Profile · REWARDS Trophy Track · Currencies) ---------- */}
          <header className="relative z-20 flex items-start justify-between gap-2 px-3 md:px-5 pt-2.5">
            {/* Top-Left Player Profile */}
            <button
              type="button"
              onClick={() => setMenuTab('stats')}
              className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
            >
              <div className="relative w-12 h-12 rounded-lg bg-gradient-to-br from-sky-200 to-sky-400 border-[3px] border-white shadow-[0_4px_0_#020617] overflow-hidden">
                <img
                  src={HERO_SPECS[starterHero].assets.portrait}
                  alt="Player avatar"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </div>
              <div className="leading-tight">
                <div className="font-display text-lg md:text-xl font-extrabold text-white tracking-wide leading-none drop-shadow-[0_2px_0_#020617] group-hover:text-amber-300">
                  FRAGGO
                </div>
                <div className="text-[11px] font-bold text-sky-200 leading-tight">
                  Pro Player
                </div>
                <div className="mt-0.5 flex items-center gap-1">
                  <span className="px-1.5 py-0.2 rounded bg-sky-500 border-2 border-slate-950 text-[10px] font-display font-extrabold text-white leading-tight shadow">
                    LV {playerLevel}
                  </span>
                  <div className="relative w-24 h-3.5 rounded bg-slate-950/90 border border-white/40 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 to-cyan-300"
                      style={{ width: `${Math.max(12, Math.round(xpProgress * 100))}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold text-white tabular-nums drop-shadow">
                      {profile.totalElims * 240 + profile.trophies * 12}/40000
                    </span>
                  </div>
                </div>
              </div>
            </button>

            {/* Top-Center Hex Target + Yellow REWARDS + 1-2-3 Podium Meter */}
            <button
              type="button"
              onClick={() => setMenuTab('events')}
              className="hidden sm:flex items-center -ml-2 cursor-pointer group"
            >
              <div className="relative z-10 w-12 h-12 rounded-xl bg-gradient-to-b from-sky-300 to-blue-600 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] flex items-center justify-center rotate-45">
                <div className="-rotate-45 w-7 h-7 rounded-full border-[3px] border-white bg-sky-900 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                </div>
              </div>
              <div className="-ml-3 pl-5 pr-3 py-1.5 bg-gradient-to-b from-slate-900/95 to-slate-950/95 border-[3px] border-slate-950 rounded-r-xl shadow-[0_4px_0_#020617] flex items-center gap-3">
                <span className="font-display text-2xl font-extrabold italic uppercase text-amber-300 frag-text-stroke tracking-wide">
                  REWARDS
                </span>
                <div className="flex flex-col items-end gap-0.5">
                  <div className="flex items-end gap-0.5 text-[9px] font-display font-extrabold leading-none">
                    <span className="px-1 py-0.5 rounded-t bg-sky-400 text-slate-950 border border-slate-950">2</span>
                    <span className="px-1 py-1 rounded-t bg-amber-400 text-slate-950 border border-slate-950">1</span>
                    <span className="px-1 py-0.5 rounded-t bg-orange-400 text-slate-950 border border-slate-950">3</span>
                  </div>
                  <div className="w-24 h-2 rounded-full bg-slate-800 border border-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 to-amber-300"
                      style={{ width: `${Math.max(25, Math.round(rewardPct * 100))}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>

            {/* Top-Right Currency Pills + Green Plus + Sound/Settings Gear */}
            <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMenuTab('shop')}
                className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-gradient-to-b from-lime-400 to-green-600 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] text-white font-display text-xl font-extrabold flex items-center justify-center cursor-pointer"
                title="Open Shop"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('shop')}
                className="flex items-center gap-1.5 bg-slate-950/90 border-[2.5px] border-slate-950 rounded-lg px-2.5 py-1 text-white shadow-[0_3px_0_#020617] cursor-pointer"
              >
                <span className="font-display text-sm md:text-base font-extrabold tabular-nums text-amber-300">
                  {profile.coins}
                </span>
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('shop')}
                className="flex items-center gap-1.5 bg-slate-950/90 border-[2.5px] border-slate-950 rounded-lg px-2.5 py-1 text-white shadow-[0_3px_0_#020617] cursor-pointer"
              >
                <span className="font-display text-sm md:text-base font-extrabold tabular-nums text-fuchsia-200">
                  {profile.gems}
                </span>
                <Gem className="w-4 h-4 text-fuchsia-400 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="w-8 h-8 md:w-9 md:h-9 rounded-lg bg-white/95 hover:bg-amber-200 border-[2.5px] border-slate-950 shadow-[0_3px_0_#020617] text-slate-900 flex items-center justify-center cursor-pointer"
                title={hud?.muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
              >
                {hud?.muted ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Settings className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* ---------- MAIN LOBBY BODY ---------- */}
          {menuTab === 'battle' ? (
            <div className="relative z-10 flex-1 flex items-center justify-between px-2 md:px-4 min-h-0">
              {/* LEFT SIDEBAR STACK (Event Banner · SHOP · DECK · CLUB · FAN BASE) */}
              <div className="flex flex-col gap-2 w-[124px] md:w-[148px] shrink-0 z-20">
                {/* Mini Event Banner */}
                <button
                  type="button"
                  onClick={() => setMenuTab('events')}
                  className="relative flex items-center justify-between p-1.5 rounded-xl bg-gradient-to-r from-[#0ea5e9] to-[#1d4ed8] border-[3px] border-white/90 shadow-[0_4px_0_#020617] cursor-pointer overflow-hidden"
                >
                  <span className="absolute -top-1 left-2 px-1.5 rounded bg-rose-600 border border-white text-[8px] font-display font-extrabold text-white uppercase">
                    NEW
                  </span>
                  <div className="flex items-center gap-1.5 z-10">
                    <div className="w-7 h-7 rounded-lg bg-amber-400 border-2 border-slate-950 flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4 text-slate-950" />
                    </div>
                    <div className="text-left leading-none">
                      <div className="text-[9px] font-bold text-sky-100">2d 23h left</div>
                      <div className="font-display text-xs font-extrabold text-white mt-0.5 tabular-nums">
                        {Math.min(5, profile.wins)}/5
                      </div>
                    </div>
                  </div>
                  <img
                    src={HERO_SPECS.dan.assets.portrait}
                    alt=""
                    className="w-8 h-8 rounded object-cover opacity-90 -mr-1"
                    draggable={false}
                  />
                </button>

                {/* Glossy Golden SHOP Button */}
                <button
                  type="button"
                  onClick={() => setMenuTab('shop')}
                  className="relative flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#f59e0b] hover:brightness-105 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] text-white cursor-pointer"
                >
                  <ShoppingBag className="w-5 h-5 text-slate-950 shrink-0" />
                  <span className="font-display text-lg font-extrabold italic uppercase frag-text-stroke leading-none">
                    SHOP
                  </span>
                  {dailyAvailable && (
                    <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded bg-emerald-500 border-2 border-slate-950 text-[9px] font-display font-extrabold text-white uppercase leading-none shadow">
                      FREE
                    </span>
                  )}
                </button>

                {/* Glossy Blue DECK Button */}
                <button
                  type="button"
                  onClick={() => setMenuTab('deck')}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:brightness-105 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] text-white cursor-pointer"
                >
                  <Layers className="w-5 h-5 text-white shrink-0" />
                  <span className="font-display text-lg font-extrabold italic uppercase frag-text-stroke leading-none">
                    DECK
                  </span>
                </button>

                {/* Glossy Blue CLUB Button */}
                <button
                  type="button"
                  onClick={() => setMenuTab('club')}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:brightness-105 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] text-white cursor-pointer"
                >
                  <Users className="w-5 h-5 text-white shrink-0" />
                  <span className="font-display text-lg font-extrabold italic uppercase frag-text-stroke leading-none">
                    CLUB
                  </span>
                </button>

                {/* Glossy Blue FAN BASE Button (static red notification dot, no pulsing!) */}
                <button
                  type="button"
                  onClick={() => setMenuTab('stats')}
                  className="relative flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:brightness-105 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] text-white cursor-pointer"
                >
                  <ThumbsUp className="w-5 h-5 text-white shrink-0" />
                  <span className="font-display text-base font-extrabold italic uppercase frag-text-stroke leading-none whitespace-nowrap">
                    FAN BASE
                  </span>
                  <span className="w-3 h-3 rounded-full bg-rose-500 border-2 border-white absolute -top-1.5 -right-1.5" />
                </button>
              </div>

              {/* CENTER 5-PEDESTAL V-FORMATION SQUAD STAGE (100% REAL CHARACTER CUTOUTS!) */}
              <div className="relative flex-1 flex flex-col items-center justify-center h-full min-w-0 px-1">
                <div className="relative w-full max-w-[820px] h-[300px] sm:h-[360px] md:h-[405px]">
                  {/* Back-Left Green Pedestal (4th Gun Hero) */}
                  <div className="hidden sm:block absolute left-[2%] md:left-[4%] top-[8%]">
                    <SquadPedestal
                      spec={HERO_SPECS[backLeftId]}
                      slotLabel={HERO_SPECS[backLeftId].keyHint}
                      level={profile.cardLevels[backLeftId]}
                      ringColor="green"
                      scaleClass="scale-90 md:scale-95"
                      imgHeightClass="h-[135px] md:h-[172px]"
                      skinFilter={getEquippedSkin(profile, backLeftId).cssFilter}
                      onClick={() => handleSelectStarter(backLeftId)}
                      onDoubleClick={() => setInspectedHeroId(backLeftId)}
                    />
                  </div>

                  {/* Back-Right Green Pedestal (Locked Non-Gun Gallery Preview: Baron Voodoo) */}
                  <div className="hidden sm:block absolute right-[2%] md:right-[4%] top-[8%]">
                    <SquadPedestal
                      spec={baronSpec}
                      slotLabel="-"
                      level={1}
                      ringColor="green"
                      scaleClass="scale-90 md:scale-95"
                      imgHeightClass="h-[135px] md:h-[172px]"
                      locked={true}
                      onClick={() => setInspectedHeroId(baronSpec.id)}
                    />
                  </div>

                  {/* Mid-Left Orange/Gold Pedestal (2nd Gun Hero) */}
                  <div className="absolute left-[4%] sm:left-[18%] md:left-[20%] top-[16%]">
                    <SquadPedestal
                      spec={HERO_SPECS[midLeftId]}
                      slotLabel={HERO_SPECS[midLeftId].keyHint}
                      level={profile.cardLevels[midLeftId]}
                      ringColor="orange"
                      scaleClass="scale-90 sm:scale-95 md:scale-100"
                      imgHeightClass="h-[165px] sm:h-[185px] md:h-[222px]"
                      skinFilter={getEquippedSkin(profile, midLeftId).cssFilter}
                      onClick={() => handleSelectStarter(midLeftId)}
                      onDoubleClick={() => setInspectedHeroId(midLeftId)}
                    />
                  </div>

                  {/* Mid-Right Orange/Gold Pedestal (3rd Gun Hero) */}
                  <div className="absolute right-[4%] sm:right-[18%] md:right-[20%] top-[16%]">
                    <SquadPedestal
                      spec={HERO_SPECS[midRightId]}
                      slotLabel={HERO_SPECS[midRightId].keyHint}
                      level={profile.cardLevels[midRightId]}
                      ringColor="orange"
                      scaleClass="scale-90 sm:scale-95 md:scale-100"
                      imgHeightClass="h-[165px] sm:h-[185px] md:h-[222px]"
                      skinFilter={getEquippedSkin(profile, midRightId).cssFilter}
                      onClick={() => handleSelectStarter(midRightId)}
                      onDoubleClick={() => setInspectedHeroId(midRightId)}
                    />
                  </div>

                  {/* CENTER FRONT GOLD PEDESTAL (Active Lead Hero!) */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-[2%] z-20">
                    <SquadPedestal
                      spec={HERO_SPECS[starterHero]}
                      slotLabel={HERO_SPECS[starterHero].keyHint}
                      level={profile.cardLevels[starterHero]}
                      ringColor="gold"
                      scaleClass="scale-100"
                      imgHeightClass="h-[210px] sm:h-[238px] md:h-[275px]"
                      active={true}
                      skinFilter={getEquippedSkin(profile, starterHero).cssFilter}
                      onClick={() => setInspectedHeroId(starterHero)}
                    />
                  </div>
                </div>

                {/* Quick inspect & keyboard switch bar right under V-formation */}
                <div className="flex items-center gap-2 -mt-2 z-20">
                  <button
                    type="button"
                    onClick={() => setInspectedHeroId(starterHero)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950/88 hover:bg-amber-400 hover:text-slate-950 border-2 border-slate-950 text-amber-300 font-display text-xs font-extrabold uppercase shadow-[0_3px_0_#020617] cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Skins & 360° ({HERO_SPECS[starterHero].name})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeError('');
                      setShowGiftModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-105 border-2 border-slate-950 text-slate-950 font-display text-xs font-extrabold uppercase shadow-[0_3px_0_#020617] cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Free Skin Code</span>
                  </button>
                  <div className="hidden lg:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/70 border border-white/20 text-[10px] font-bold text-sky-100">
                    <KeyCap dark>1-4</KeyCap>
                    <span>Swap Lead</span>
                  </div>
                </div>
              </div>

              {/* RIGHT SIDEBAR STACK (Event · Star Tournament · Spin Wheel · Piggy Bank) */}
              <div className="flex flex-col items-center gap-3 w-[82px] md:w-[96px] shrink-0 z-20">
                <button
                  type="button"
                  onClick={() => setMenuTab('events')}
                  className="flex flex-col items-center cursor-pointer group"
                >
                  <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-emerald-400 via-amber-400 to-rose-500 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Zap className="w-6 h-6 text-slate-950 fill-slate-950" />
                  </div>
                  <span className="mt-0.5 text-[10px] font-display font-extrabold text-white drop-shadow-[0_1px_2px_#000] whitespace-nowrap">
                    2d 16h left
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMenuTab('events')}
                  className="flex flex-col items-center cursor-pointer group"
                >
                  <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Star className="w-6 h-6 text-white fill-white drop-shadow" />
                  </div>
                  <span className="mt-0.5 text-[10px] font-display font-extrabold text-white drop-shadow-[0_1px_2px_#000] whitespace-nowrap tabular-nums">
                    16h 40m 39s
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSpinWheel}
                  className="flex flex-col items-center cursor-pointer group"
                  title="Daily Spin Bonus"
                >
                  <div
                    className="w-11 h-11 md:w-12 md:h-12 rounded-full border-[3px] border-amber-300 shadow-[0_4px_0_#020617] flex items-center justify-center group-hover:rotate-45 transition-transform"
                    style={{
                      background:
                        'conic-gradient(#ef4444 0 60deg, #facc15 60deg 120deg, #22c55e 120deg 180deg, #3b82f6 180deg 240deg, #a855f7 240deg 300deg, #f97316 300deg 360deg)',
                    }}
                  >
                    <div className="w-4 h-4 rounded-full bg-white border-2 border-slate-950" />
                  </div>
                  {wheelSpun && (
                    <span className="mt-0.5 text-[9px] font-bold text-emerald-300">SPUN</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMenuTab('shop')}
                  className="flex flex-col items-center cursor-pointer group"
                  title="Gem Bank"
                >
                  <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-gradient-to-b from-pink-400 to-rose-500 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <PiggyBank className="w-6 h-6 text-white" />
                  </div>
                </button>
              </div>
            </div>
          ) : (
            /* ---------- SUB-PANEL CONTENT (SHOP / DECK / EVENTS / CLUB / STATS) ---------- */
            <div className="relative z-20 flex-1 flex flex-col items-center justify-start px-4 md:px-8 py-3 overflow-y-auto">
              <div className="w-full max-w-5xl flex items-center justify-between gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setMenuTab('battle')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-800 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] text-white font-display text-sm font-extrabold uppercase cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back to Lobby</span>
                  <KeyCap dark>Esc</KeyCap>
                </button>
                <h2 className="font-display text-3xl font-extrabold italic uppercase text-white frag-text-stroke">
                  {menuTab === 'deck'
                    ? 'Active Gun Deck'
                    : menuTab === 'shop'
                    ? 'FRAGGO Shop'
                    : menuTab === 'events'
                    ? 'Game Modes'
                    : menuTab === 'club'
                    ? 'FRAGGO Club'
                    : 'Fan Base & Record'}
                </h2>
                <div className="w-24 hidden sm:block" />
              </div>

              {menuTab === 'deck' && (
                <div className="w-full max-w-5xl flex flex-col gap-5 pb-4">
                  <div className="flex flex-wrap justify-center md:justify-start gap-4">
                    {HERO_ORDER.map((id) => {
                      const spec = HERO_SPECS[id];
                      const lvl = profile.cardLevels[id];
                      const cost = getUpgradeCost(lvl);
                      const canBuy = profile.coins >= cost;
                      return (
                        <div key={id} className="flex flex-col items-center gap-2">
                          <FragCard
                            spec={spec}
                            level={lvl}
                            selected={starterHero === id}
                            size="md"
                            show3DBadge={true}
                            skinFilter={getEquippedSkin(profile, id).cssFilter}
                            onClick={() => {
                              handleSelectStarter(id);
                              setInspectedHeroId(id);
                            }}
                            footer={
                              <div className="text-[10px] font-bold text-amber-300 mt-0.5 tabular-nums">
                                HP {Math.round(spec.maxHp * getLevelBonus(lvl))} · DMG {Math.round(spec.damage * getLevelBonus(lvl))}
                              </div>
                            }
                          />
                          <button
                            onClick={() => handleUpgradeCard(id)}
                            disabled={!canBuy}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-slate-950 font-display text-sm font-extrabold uppercase shadow-[0_3px_0_#0f172a] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              canBuy ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            <ArrowUpCircle className="w-4 h-4" />
                            <span>{cost} Coins</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-white/20">
                    <div className="text-xs font-display font-bold uppercase tracking-wider text-sky-200 mb-3">
                      Non-Gun Heroes · Gallery Only (Tap to inspect)
                    </div>
                    <div className="flex flex-wrap gap-4">
                      {NON_GUN_GALLERY.map((spec) => (
                        <FragCard
                          key={spec.id}
                          spec={spec}
                          size="md"
                          show3DBadge={true}
                          onClick={() => setInspectedHeroId(spec.id)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {menuTab === 'events' && (
                <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      id: 'classic' as MatchMode,
                      title: 'Classic 4v4',
                      desc: 'Destroy 2 enemy bunkers and shatter the Base Core. +30 Trophies on win.',
                      grad: 'from-sky-500 to-blue-700',
                    },
                    {
                      id: 'suddendeath' as MatchMode,
                      title: 'Sudden Death',
                      desc: '2x weapon & ability damage! High-speed eliminations & core rushes.',
                      grad: 'from-rose-500 to-orange-600',
                    },
                    {
                      id: 'practice' as MatchMode,
                      title: 'Practice Pitch',
                      desc: 'Test gun physics, bouncing slime bombs, and card switching freely.',
                      grad: 'from-emerald-500 to-teal-700',
                    },
                  ].map((ev) => (
                    <div
                      key={ev.id}
                      className={`flex flex-col justify-between p-5 rounded-2xl border-[3px] border-slate-950 shadow-[0_6px_0_#0f172a] bg-gradient-to-br ${ev.grad} text-white`}
                    >
                      <div>
                        <h3 className="font-display text-3xl font-extrabold italic uppercase frag-text-stroke">
                          {ev.title}
                        </h3>
                        <p className="text-sm text-white/90 mt-2">{ev.desc}</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedMode(ev.id);
                          handleStart(ev.id);
                        }}
                        className="mt-6 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold uppercase italic shadow-[0_4px_0_#0f172a] cursor-pointer"
                      >
                        Play Mode
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {menuTab === 'shop' && (
                <div className="w-full max-w-2xl flex flex-col items-center gap-4">
                  <div className="w-full p-6 rounded-2xl bg-slate-950/88 border-[3px] border-amber-400 shadow-[0_6px_0_#0f172a] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 border-[3px] border-slate-950 flex items-center justify-center shrink-0">
                        <Gift className="w-9 h-9 text-slate-950" />
                      </div>
                      <div>
                        <div className="font-display text-2xl font-extrabold italic uppercase">
                          Free Daily Crate
                        </div>
                        <div className="text-sm text-slate-300">+150 Coins · +10 Gems to upgrade your gun deck</div>
                      </div>
                    </div>
                    <button
                      onClick={handleClaimDaily}
                      disabled={!dailyAvailable}
                      className={`px-6 py-3 rounded-xl border-[3px] border-slate-950 font-display text-xl font-extrabold uppercase shadow-[0_4px_0_#0f172a] whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        dailyAvailable ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {dailyAvailable ? 'Claim Free' : 'Claimed'}
                    </button>
                  </div>
                  <div className="w-full p-6 rounded-2xl bg-slate-950/88 border-[3px] border-emerald-400 shadow-[0_6px_0_#0f172a] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-300 to-cyan-500 border-[3px] border-slate-950 flex items-center justify-center shrink-0">
                        <Ticket className="w-9 h-9 text-slate-950" />
                      </div>
                      <div>
                        <div className="font-display text-2xl font-extrabold italic uppercase">
                          Free Skin Gift Codes
                        </div>
                        <div className="text-sm text-slate-300">Redeem FREESKIN, SOLARIS, or FRAGGO for instant skins & rewards</div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setCodeError('');
                        setShowGiftModal(true);
                      }}
                      className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-xl font-extrabold uppercase shadow-[0_4px_0_#0f172a] whitespace-nowrap cursor-pointer"
                    >
                      Redeem Code
                    </button>
                  </div>
                </div>
              )}

              {menuTab === 'club' && (
                <div className="w-full max-w-2xl p-6 rounded-2xl bg-slate-950/88 border-[3px] border-sky-400 shadow-[0_6px_0_#020617] text-white flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-500 border-2 border-slate-950 flex items-center justify-center">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="font-display text-2xl font-extrabold italic uppercase">Solaris Champions</div>
                      <div className="text-xs text-sky-300 font-bold">FRAGGO Squad Roster · 4/4 Gun Heroes Active</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                    {HERO_ORDER.map((id) => (
                      <div key={id} className="p-2 rounded-xl bg-slate-900 border border-white/10 flex flex-col items-center">
                        <img
                          src={HERO_SPECS[id].assets.portrait}
                          alt={HERO_SPECS[id].name}
                          className="w-12 h-12 rounded-lg object-cover border border-white/30"
                        />
                        <div className="font-display text-sm font-extrabold uppercase mt-1">{HERO_SPECS[id].name}</div>
                        <div className="text-[10px] text-amber-300 font-bold">LV {profile.cardLevels[id]}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {menuTab === 'stats' && (
                <div className="w-full max-w-2xl flex flex-col items-center gap-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
                    {[
                      { label: 'Trophies', val: profile.trophies, color: 'text-amber-400' },
                      { label: 'Wins', val: profile.wins, color: 'text-emerald-400' },
                      { label: 'Best Score', val: profile.bestScore, color: 'text-sky-400' },
                      { label: 'Total KOs', val: profile.totalElims, color: 'text-rose-400' },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="p-4 rounded-2xl bg-slate-950/88 border-[3px] border-slate-950 shadow-[0_5px_0_#0f172a] text-center"
                      >
                        <div className={`font-display text-4xl font-extrabold tabular-nums ${s.color}`}>
                          {s.val}
                        </div>
                        <div className="text-xs font-bold uppercase text-slate-300 mt-1">{s.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs font-semibold text-sky-100 tabular-nums">
                    Matches Played: {profile.matches}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------- BOTTOM BAR (FRAGGO PASS · 4 Arena Chest Slots · GAME MODES · PLAY) ---------- */}
          <footer className="relative z-20 flex items-end justify-between gap-2 px-3 md:px-5 pb-2.5">
            {/* Bottom-Left FRAGGO PASS Banner */}
            <button
              type="button"
              onClick={() => setMenuTab('events')}
              className="relative flex flex-col justify-between w-[142px] md:w-[176px] h-[74px] md:h-[86px] rounded-xl bg-gradient-to-br from-[#fef08a] via-[#facc15] to-[#ca8a04] border-[3px] border-slate-950 shadow-[0_5px_0_#020617] p-2 cursor-pointer overflow-hidden shrink-0"
            >
              <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-rose-600 border border-white text-[9px] font-display font-extrabold text-white uppercase leading-none">
                NEW
              </span>
              <div className="text-left leading-none z-10">
                <div className="font-display text-xs md:text-sm font-extrabold italic uppercase text-slate-950">
                  FRAGGO PASS
                </div>
              </div>
              <div className="w-full py-0.5 rounded bg-slate-950/85 text-amber-300 font-display text-[10px] md:text-xs font-extrabold italic uppercase tracking-wide text-center z-10">
                NEW SEASON!
              </div>
              <img
                src={HERO_SPECS.vlad.assets.front}
                alt=""
                className="pointer-events-none absolute -right-2 -bottom-2 h-[72px] w-auto object-contain opacity-95"
                draggable={false}
              />
            </button>

            {/* Bottom-Center 4 Arena Chest Slots */}
            <div className="hidden sm:flex items-end justify-center gap-2 md:gap-3">
              {/* Arena 1 Chest (clickable reward!) */}
              <button
                type="button"
                onClick={handleOpenArenaChest}
                className="flex flex-col items-center cursor-pointer group"
              >
                <span className="text-[10px] font-display font-extrabold text-white drop-shadow mb-0.5">
                  {chestClaimed ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : '45m'}
                </span>
                <div
                  className={`w-14 h-12 md:w-16 md:h-14 rounded-lg border-[3px] border-slate-950 shadow-[0_4px_0_#020617] flex items-center justify-center group-hover:-translate-y-0.5 transition-transform ${
                    chestClaimed
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-700'
                      : 'bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600'
                  }`}
                >
                  <Gift className="w-6 h-6 text-slate-950" />
                </div>
                <span className="mt-0.5 text-[10px] font-display font-extrabold uppercase text-white drop-shadow-[0_1px_2px_#000]">
                  ARENA 1
                </span>
              </button>

              {/* Arena 13 Chest */}
              <div className="flex flex-col items-center opacity-95">
                <span className="text-[10px] font-display font-extrabold text-white drop-shadow mb-0.5">3h</span>
                <div className="w-14 h-12 md:w-16 md:h-14 rounded-lg bg-gradient-to-b from-slate-300 via-slate-500 to-slate-700 border-[3px] border-slate-950 shadow-[0_4px_0_#020617] flex items-center justify-center">
                  <Lock className="w-5 h-5 text-slate-950" />
                </div>
                <span className="mt-0.5 text-[10px] font-display font-extrabold uppercase text-white drop-shadow-[0_1px_2px_#000]">
                  ARENA 13
                </span>
              </div>

              {/* 2 Locked Empty Chest Slots */}
              {[1, 2].map((slot) => (
                <div key={slot} className="hidden md:flex flex-col items-center">
                  <span className="text-[10px] opacity-0 mb-0.5">.</span>
                  <div className="w-16 h-14 rounded-lg bg-slate-950/55 border-[3px] border-slate-950/80 shadow-inner" />
                  <span className="mt-0.5 text-[10px] opacity-0">.</span>
                </div>
              ))}
            </div>

            {/* Bottom-Right GAME MODES + HUGE GLOSSY YELLOW PLAY BUTTON */}
            <div className="flex items-stretch gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMenuTab('events')}
                className="relative flex flex-col items-center justify-center px-3 md:px-4 h-[68px] md:h-[78px] rounded-xl bg-gradient-to-b from-[#1e40af] to-[#1e3a8a] hover:brightness-110 border-[3px] border-slate-950 shadow-[0_5px_0_#020617] text-white cursor-pointer"
              >
                <span className="absolute -top-2 -left-1 px-1.5 py-0.5 rounded bg-rose-600 border border-white text-[8px] font-display font-extrabold text-white uppercase leading-none">
                  NEW
                </span>
                <Swords className="w-6 h-6 text-amber-300" />
                <span className="font-display text-[10px] md:text-xs font-extrabold italic uppercase leading-tight mt-0.5 whitespace-nowrap">
                  {selectedMode === 'classic' ? '1v1 / 4v4' : selectedMode === 'suddendeath' ? '2x DMG' : 'Practice'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleStart()}
                className="flex items-center justify-center gap-2 px-7 md:px-11 h-[68px] md:h-[78px] rounded-xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#f59e0b] hover:brightness-105 border-[4px] border-slate-950 shadow-[0_6px_0_#020617] active:translate-y-1 transition-transform cursor-pointer whitespace-nowrap"
              >
                <Play className="w-6 h-6 text-white fill-white hidden sm:block drop-shadow-[0_2px_0_#020617]" />
                <span className="font-display text-4xl md:text-5xl font-extrabold italic uppercase text-white frag-text-stroke tracking-wide leading-none">
                  PLAY
                </span>
              </button>
            </div>
          </footer>
        </div>
      )}

      {/* ==================== FRAGGO REAL CUTOUT 360° INSPECTOR & SKINS WARDROBE ==================== */}
      {phase === 'title' && inspectedSpec && (
        <HeroInspectorModal
          spec={inspectedSpec}
          level={inspectedSpec.hasGun ? profile.cardLevels[inspectedSpec.id as HeroClassId] : 1}
          coins={profile.coins}
          gems={profile.gems}
          wins={profile.wins}
          isEquipped={inspectedSpec.id === starterHero}
          unlockedSkinIds={
            inspectedSpec.hasGun ? profile.unlockedSkins[inspectedSpec.id as HeroClassId] ?? ['default'] : ['default']
          }
          equippedSkinId={
            inspectedSpec.hasGun ? profile.equippedSkins[inspectedSpec.id as HeroClassId] ?? 'default' : 'default'
          }
          onClose={() => setInspectedHeroId(null)}
          onPrev={() => handleCycleInspected(-1)}
          onNext={() => handleCycleInspected(1)}
          onEquip={(id) => {
            handleSelectStarter(id);
            setInspectedHeroId(null);
            setMenuTab('battle');
          }}
          onUpgrade={(id) => handleUpgradeCard(id)}
          onEquipSkin={(heroId, skinId) => handleEquipSkin(heroId, skinId)}
          onUnlockSkin={(heroId, skin) => handleUnlockSkin(heroId, skin)}
          onOpenGiftCodes={() => {
            setCodeError('');
            setShowGiftModal(true);
          }}
        />
      )}

      {/* ==================== GIFT CODE REDEEM MODAL ==================== */}
      {phase === 'title' && showGiftModal && (
        <div
          className="fixed inset-0 z-[55] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.86)' }}
        >
          <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border-[4px] border-slate-950 p-6 text-white shadow-[0_12px_0_#020617]">
            <button
              type="button"
              onClick={() => setShowGiftModal(false)}
              className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950 hover:bg-slate-800 border-2 border-slate-700 flex items-center justify-center cursor-pointer"
              aria-label="Close gift code modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-emerald-300 to-emerald-600 border-2 border-slate-950 flex items-center justify-center">
                <Ticket className="w-6 h-6 text-slate-950" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-extrabold italic uppercase frag-text-stroke leading-none">
                  Redeem Gift Code
                </h2>
                <div className="text-xs text-sky-300 font-semibold mt-0.5">
                  Unlock free skins, coins & gems instantly
                </div>
              </div>
            </div>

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
                placeholder="Enter code (e.g. FREESKIN)"
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none font-display text-base font-bold uppercase tracking-wider text-white"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 font-display text-lg font-extrabold uppercase shadow-[0_3px_0_#020617] cursor-pointer"
              >
                Claim
              </button>
            </form>
            {codeError && (
              <div className="mt-2 text-xs font-bold text-rose-400">{codeError}</div>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-slate-400">
                Available Demo Codes (Click to Redeem)
              </div>
              {GIFT_CODES.map((g) => {
                const used = profile.redeemedCodes.includes(g.code);
                return (
                  <button
                    key={g.code}
                    type="button"
                    disabled={used}
                    onClick={() => handleRedeemCode(g.code)}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border-2 text-left transition-colors ${
                      used
                        ? 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-default'
                        : 'bg-slate-950 border-slate-700 hover:border-amber-400 text-white cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="font-display text-base font-extrabold uppercase tracking-wider text-amber-300">
                        {g.code}
                      </div>
                      <div className="text-[11px] text-slate-300">{g.label}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-display font-extrabold uppercase border ${
                        used
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-emerald-400 text-slate-950 border-slate-950'
                      }`}
                    >
                      {used ? 'Claimed' : 'Redeem'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CELEBRATORY SKIN UNLOCK REVEAL MODAL ==================== */}
      {phase === 'title' && unlockReveal && (
        <SkinUnlockModal
          heroSpec={HERO_SPECS[unlockReveal.heroId]}
          skin={unlockReveal.skin}
          bonusText={unlockReveal.bonusText}
          onEquip={(heroId, skinId) => {
            handleEquipSkin(heroId, skinId);
            setUnlockReveal(null);
          }}
          onClose={() => setUnlockReveal(null)}
        />
      )}

      {/* ==================== PAUSE MODAL (full keyboard controls) ==================== */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-[4px] border-slate-950 shadow-[0_10px_0_#0f172a] p-6 text-white text-center">
            <h2 className="font-display text-4xl font-extrabold italic uppercase frag-text-stroke">Paused</h2>
            <p className="text-sm text-sky-300 font-semibold mt-2 tabular-nums">
              {hud ? `Score ${hud.blueScore} - ${hud.redScore} · ${formatClock(hud.timeRemaining)} left` : ''}
            </p>
            <div className="flex flex-col gap-2.5 mt-6">
              <button
                onClick={() => engineRef.current?.resumeMatch()}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-2xl font-extrabold italic uppercase shadow-[0_4px_0_#0f172a] cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyCap>Enter</KeyCap>
                <span>Resume</span>
              </button>
              <button
                onClick={() => handleStart()}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border-2 border-slate-950 font-display text-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyCap dark>G</KeyCap>
                <span>Restart Match</span>
              </button>
              <button
                onClick={() => engineRef.current?.returnToTitle()}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-slate-950 font-display text-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyCap dark>B</KeyCap>
                <span>Back to Lobby</span>
              </button>
            </div>
            <div className="mt-4 text-[11px] text-slate-300 flex items-center justify-center gap-2 flex-wrap">
              <span><KeyCap dark>1-4</KeyCap> Switch</span>
              <span><KeyCap dark>X</KeyCap> Exit</span>
              <span><KeyCap dark>M</KeyCap> Mute</span>
              <span><KeyCap dark>V</KeyCap> Cam</span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / DEFEAT MODAL ==================== */}
      {(phase === 'victory' || phase === 'defeat') && hud && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/72 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border-[4px] border-slate-950 shadow-[0_10px_0_#0f172a] p-7 text-white text-center">
            <h2
              className={`font-display text-6xl font-extrabold italic uppercase frag-text-stroke ${
                phase === 'victory' ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {phase === 'victory' ? 'Victory!' : 'Defeat'}
            </h2>
            <div className="flex items-center justify-center gap-6 mt-4 font-display text-5xl font-extrabold italic tabular-nums">
              <span className="text-sky-400">{hud.blueScore}</span>
              <span className="text-slate-500 text-2xl">VS</span>
              <span className="text-rose-400">{hud.redScore}</span>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-5 py-4 border-y border-white/10 tabular-nums">
              <div>
                <div className="font-display text-3xl font-extrabold">{hud.playerKills}</div>
                <div className="text-xs font-bold uppercase text-slate-400">Elims</div>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold">{hud.bunkersDestroyed}</div>
                <div className="text-xs font-bold uppercase text-slate-400">Bunkers</div>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold">{hud.playerDamage}</div>
                <div className="text-xs font-bold uppercase text-slate-400">Damage</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-xs font-bold mt-3 text-amber-300 tabular-nums">
              <span>+{phase === 'victory' ? 160 : 50} Coins</span>
              {hud.mode !== 'practice' && (
                <span className={phase === 'victory' ? 'text-emerald-400' : 'text-rose-400'}>
                  {phase === 'victory' ? '+30' : '-10'} Trophies
                </span>
              )}
              {phase === 'victory' && <span className="text-fuchsia-300">+5 Gems</span>}
            </div>

            <div className="flex gap-2.5 mt-6">
              <button
                onClick={() => handleStart()}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-[3px] border-slate-950 font-display text-2xl font-extrabold italic uppercase shadow-[0_4px_0_#0f172a] cursor-pointer"
              >
                <KeyCap>Enter</KeyCap>
                <RotateCcw className="w-5 h-5" />
                <span>Play Again</span>
              </button>
              <button
                onClick={() => engineRef.current?.returnToTitle()}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border-[3px] border-slate-950 font-display text-lg font-extrabold uppercase cursor-pointer flex items-center gap-1.5"
              >
                <KeyCap dark>B</KeyCap>
                <span>Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-white text-center">
          <div className="max-w-sm">
            <h2 className="font-display text-3xl font-bold">Graphics context lost</h2>
            <p className="text-sm text-slate-300 mt-2">Reload the page to restore the 3D arena renderer.</p>
          </div>
        </div>
      )}
    </div>
  );
}
