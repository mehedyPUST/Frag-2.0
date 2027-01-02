import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Crown,
  Gift,
  Home,
  Layers,
  ListChecks,
  Settings,
  ShoppingBag,
  Sparkles,
  Swords,
  Tag,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  CARD_RARITY_META,
  CHEST_TIER_META,
  DAILY_MISSIONS,
  HEROES,
  HERO_ROLE_META,
  LobbyNavTab,
  LobbyState,
  MATCH_MODE_META,
  MatchMode,
  PlayerProfile,
  TROPHY_ROAD,
  getArenaForTrophies,
  getRankTier,
  heroById,
  todayKey,
} from '../data/fraggoModels';
import { OnlineDuelSession } from '../net/duelClient';
import { LobbyModalKind } from '../state/useFraggoStore';
import { LobbyStage3D } from '../three/LobbyStage3D';
import {
  ChestSvg,
  FragButton,
  HeroImg,
  OutlinedText,
  PiggyBankSvg,
  TargetBadgeSvg,
  abilityIcon,
} from './FragComponents';

interface FraggoLobbyScreenProps {
  profile: PlayerProfile;
  lobby: LobbyState;
  activeTab: LobbyNavTab;
  selectedMode: MatchMode;
  nowMs: number;
  piggyTotal: number;
  onlineSession: OnlineDuelSession | null;
  onSetTab: (t: LobbyNavTab) => void;
  onOpenModal: (m: LobbyModalKind) => void;
  onSelectHero: (heroId: string) => void;
  onCycleHero: (delta: number) => void;
  onOpenInspector: (heroId: string) => void;
  onTapChestSlot: (slotIndex: number) => void;
  onPlay: () => void;
}

export const FraggoLobbyScreen: React.FC<FraggoLobbyScreenProps> = ({
  profile,
  lobby,
  activeTab,
  selectedMode,
  nowMs,
  piggyTotal,
  onlineSession,
  onSetTab,
  onOpenModal,
  onSelectHero,
  onCycleHero,
  onOpenInspector,
  onTapChestSlot,
  onPlay,
}) => {
  const [inspectTrigger, setInspectTrigger] = useState(0);
  const [resetFocusTrigger, setResetFocusTrigger] = useState(0);
  const [focusedHeroId, setFocusedHeroId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const leadHero = heroById(lobby.selectedHeroId);
  const leadLevel = profile.heroLevels[leadHero.id] ?? 1;
  const roleMeta = HERO_ROLE_META[leadHero.role];
  const rarityMeta = CARD_RARITY_META[leadHero.rarity];
  const arenaInfo = getArenaForTrophies(profile.trophies);
  const modeMeta = MATCH_MODE_META[selectedMode];
  const playerLevel = 1 + Math.floor(lobby.seasonXp / 120);

  // Real actionable notifications computed directly from local player state
  const notifications = useMemo(() => {
    const list: { id: string; label: string; action: () => void }[] = [];
    const readyChests = lobby.chestSlots.filter(
      (s) => s && s.unlockEndsAtMs !== null && s.unlockEndsAtMs <= nowMs,
    ).length;
    if (readyChests > 0) {
      list.push({
        id: 'chests',
        label: `${readyChests} chest${readyChests > 1 ? 's' : ''} ready to open`,
        action: () => setNotifOpen(false),
      });
    }
    const freeChestAvail = lobby.freeChestClaimedDate !== todayKey();
    if (freeChestAvail) {
      list.push({
        id: 'daily_chest',
        label: 'Daily free chest available in Shop',
        action: () => {
          setNotifOpen(false);
          onSetTab(LobbyNavTab.SHOP);
        },
      });
    }
    const freeSpinAvail = lobby.lotteryFreeUsedDate !== todayKey();
    if (freeSpinAvail) {
      list.push({
        id: 'free_spin',
        label: 'Free daily spin ready',
        action: () => {
          setNotifOpen(false);
          onOpenModal('LOTTERY');
        },
      });
    }
    const claimableMissions = DAILY_MISSIONS.filter(
      (m) => !lobby.claimedMissions.includes(m.id) && m.currentValue(profile) >= m.goal,
    ).length;
    if (claimableMissions > 0) {
      list.push({
        id: 'missions',
        label: `${claimableMissions} mission reward${claimableMissions > 1 ? 's' : ''} ready`,
        action: () => {
          setNotifOpen(false);
          onOpenModal('MISSIONS');
        },
      });
    }
    const claimableTrophy = TROPHY_ROAD.filter(
      (t) => !lobby.claimedTrophyTiers.includes(t.id) && profile.trophies >= t.trophies,
    ).length;
    if (claimableTrophy > 0) {
      list.push({
        id: 'trophy',
        label: `${claimableTrophy} Trophy Road reward${claimableTrophy > 1 ? 's' : ''} unlocked`,
        action: () => {
          setNotifOpen(false);
          onOpenModal('TROPHY_ROAD');
        },
      });
    }
    if (piggyTotal > 0) {
      list.push({
        id: 'piggy',
        label: `${piggyTotal} gems ready in Piggy Bank`,
        action: () => {
          setNotifOpen(false);
          onOpenModal('PIGGY');
        },
      });
    }
    return list;
  }, [lobby, profile, nowMs, piggyTotal, onOpenModal, onSetTab]);

  const trophyProgress = Math.min(100, Math.round((profile.trophies / Math.max(1, arenaInfo.next)) * 100));

  const fmtTimer = (msLeft: number) => {
    const s = Math.max(0, Math.ceil(msLeft / 1000));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  const leftNavItems = [
    {
      label: 'Home',
      icon: Home,
      active: activeTab === LobbyNavTab.HOME,
      color: '#38BDF8',
      action: () => onSetTab(LobbyNavTab.HOME),
    },
    {
      label: 'Characters',
      icon: Sparkles,
      active: activeTab === LobbyNavTab.HEROES,
      color: '#C084FC',
      action: () => onSetTab(LobbyNavTab.HEROES),
    },
    {
      label: 'Collection',
      icon: Layers,
      active: activeTab === LobbyNavTab.DECK,
      color: '#38BDF8',
      action: () => onSetTab(LobbyNavTab.DECK),
    },
    {
      label: 'Missions',
      icon: ListChecks,
      active: false,
      color: '#2EE8A5',
      action: () => onOpenModal('MISSIONS'),
    },
    {
      label: 'Events',
      icon: Gift,
      active: activeTab === LobbyNavTab.EVENTS,
      color: '#FF7A1A',
      action: () => onSetTab(LobbyNavTab.EVENTS),
    },
    {
      label: 'Shop',
      icon: ShoppingBag,
      active: activeTab === LobbyNavTab.SHOP,
      color: '#FFD426',
      action: () => onSetTab(LobbyNavTab.SHOP),
    },
  ];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#061028]">
      {/* Fullscreen Live 3D Solaris Hangar Stage */}
      <div className="absolute inset-0">
        <LobbyStage3D
          selectedHeroId={lobby.selectedHeroId}
          squadIds={lobby.battleDeck}
          profile={profile}
          inspectTrigger={inspectTrigger}
          resetFocusTrigger={resetFocusTrigger}
          graphicsQuality={lobby.graphicsQuality}
          lightingPreset={lobby.lightingPreset}
          onFocusChange={setFocusedHeroId}
        />
      </div>

      {/* Measured edge scrims for HUD contrast (zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#061028]/78 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#061028]/88 via-[#061028]/42 to-transparent" />

      {/* Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        {/* Profile, Username, Level, Trophies/Rank */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onSetTab(LobbyNavTab.PROFILE)}
            className="flex items-center gap-2 rounded-xl border border-white/20 bg-[#0B1E44]/92 pr-3 pl-1.5 py-1 hover:border-[#FFD426]/70 active:scale-[0.98] transition-transform cursor-pointer touch-manipulation shrink-0"
          >
            <div className="relative w-9 h-9 rounded-lg overflow-hidden border border-[#FFD426]">
              <HeroImg src={leadHero.portraitSrc} alt={lobby.playerName} className="w-full h-full" />
              <span className="absolute bottom-0 right-0 px-1 bg-[#061028]/90 text-[9px] font-black text-[#FFD426] leading-tight tabular-nums">
                {playerLevel}
              </span>
            </div>
            <div className="text-left leading-tight">
              <div className="font-display font-black text-sm sm:text-base text-white truncate max-w-[96px] sm:max-w-[140px]">
                {lobby.playerName}
              </div>
              <div className="text-[10px] font-bold text-[#FFD426] flex items-center gap-1 tabular-nums">
                <Trophy className="w-3 h-3 shrink-0" />
                <span>{profile.trophies}</span>
                <span className="text-white/40">·</span>
                <span className="text-sky-200">{getRankTier(profile.trophies)}</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('TROPHY_ROAD')}
            className="hidden md:flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B1E44]/88 px-3 py-1.5 hover:border-[#38BDF8]/70 cursor-pointer touch-manipulation"
          >
            <Crown className="w-4 h-4 text-[#FFD426]" />
            <div className="text-left">
              <div className="text-[10px] font-bold text-sky-300 leading-none">
                Arena {arenaInfo.num} · {arenaInfo.name}
              </div>
              <div className="mt-1 w-24 h-1.5 rounded-full bg-[#061028] overflow-hidden">
                <div className="h-full bg-[#FFD426]" style={{ width: `${trophyProgress}%` }} />
              </div>
            </div>
          </button>
        </div>

        {/* Gold, Premium Gems, Notifications, Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSetTab(LobbyNavTab.SHOP)}
            className="rounded-xl border border-[#FFD426]/55 bg-[#0B1E44]/92 px-2.5 sm:px-3 py-1 font-display font-black text-sm sm:text-lg text-[#FFD426] tabular-nums hover:bg-[#132c5e] cursor-pointer touch-manipulation whitespace-nowrap"
            aria-label="Gold Coins — Open Shop"
          >
            🪙 {profile.coins}
          </button>
          <button
            type="button"
            onClick={() => onSetTab(LobbyNavTab.SHOP)}
            className="rounded-xl border border-[#2EE8A5]/55 bg-[#0B1E44]/92 px-2.5 sm:px-3 py-1 font-display font-black text-sm sm:text-lg text-[#2EE8A5] tabular-nums hover:bg-[#132c5e] cursor-pointer touch-manipulation whitespace-nowrap"
            aria-label="Gems — Open Shop"
          >
            💎 {profile.gems}
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative w-9 h-9 rounded-xl border border-white/20 bg-[#0B1E44]/92 flex items-center justify-center hover:border-[#38BDF8] cursor-pointer touch-manipulation"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-sky-200" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF334B] border border-[#061028] text-[9px] font-black text-white flex items-center justify-center tabular-nums">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#38BDF8]/50 bg-[#0B1E44] p-2.5 shadow-2xl z-40">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-white/10">
                  <span className="font-display font-black text-sm text-[#FFD426]">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="w-6 h-6 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    aria-label="Close notifications"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <div className="text-xs text-sky-200/70 py-2 text-center">All caught up!</div>
                ) : (
                  <div className="space-y-1">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={n.action}
                        className="w-full text-left rounded-lg bg-[#061028]/80 hover:bg-[#142d61] px-2.5 py-2 text-xs font-bold text-white cursor-pointer touch-manipulation"
                      >
                        {n.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenModal('SETTINGS')}
            className="w-9 h-9 rounded-xl border border-white/20 bg-[#0B1E44]/92 flex items-center justify-center hover:border-[#38BDF8] cursor-pointer touch-manipulation"
            aria-label="Settings and Graphics"
          >
            <Settings className="w-4 h-4 text-sky-200" />
          </button>
        </div>
      </header>

      {/* Left Vertical Navigation Rail */}
      {activeTab === LobbyNavTab.HOME && (
        <nav
          aria-label="Main lobby navigation"
          className="absolute left-2.5 sm:left-3 top-[66px] z-10 flex flex-col gap-1.5"
        >
          {leftNavItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`w-[58px] sm:w-[76px] rounded-xl border py-1.5 flex flex-col items-center gap-0.5 transition-transform active:scale-95 cursor-pointer touch-manipulation ${
                item.active
                  ? 'border-[#FFD426] bg-[#163063]/95'
                  : 'border-white/15 bg-[#0B1E44]/88 hover:border-[#38BDF8]/70 hover:bg-[#122b5e]'
              }`}
            >
              <item.icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" style={{ color: item.color }} />
              <span className="font-display font-black text-[9px] sm:text-[10px] tracking-wide text-white whitespace-nowrap">
                {item.label}
              </span>
            </button>
          ))}
        </nav>
      )}

      {/* Right Side Rail: 1v1 Duel, Daily Rewards, Battle Progress, Offers, Club */}
      {activeTab === LobbyNavTab.HOME && (
        <aside className="absolute right-2.5 sm:right-3 top-[66px] z-10 flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={() => onOpenModal('DUEL_ROOM')}
            className="flex items-center gap-1.5 rounded-xl border-2 border-[#FF4DA6] bg-[#0B1E44]/94 px-2.5 sm:px-3 py-1.5 sm:py-2 hover:bg-[#1f295e] active:scale-95 transition-transform cursor-pointer touch-manipulation"
          >
            <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF4DA6]" />
            <span className="font-display font-black text-xs sm:text-sm text-white whitespace-nowrap">1v1 DUEL</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('TROPHY_ROAD')}
            className="flex flex-col items-end rounded-xl border border-white/15 bg-[#0B1E44]/88 px-2.5 py-1.5 hover:border-[#FFD426]/70 cursor-pointer touch-manipulation w-[112px] sm:w-[132px]"
          >
            <div className="w-full flex items-center justify-between text-[9px] font-black text-[#FFD426]">
              <span>Arena {arenaInfo.num}</span>
              <span className="tabular-nums">{profile.trophies}/{arenaInfo.next}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#061028] mt-1 overflow-hidden">
              <div className="h-full bg-[#FFD426]" style={{ width: `${trophyProgress}%` }} />
            </div>
          </button>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onOpenModal('LOTTERY')}
              className="flex flex-col items-center rounded-xl border border-[#FFD426]/45 bg-[#0B1E44]/90 p-1.5 hover:bg-[#132b5e] cursor-pointer touch-manipulation w-12 sm:w-14"
              aria-label="Daily Rewards Spin"
            >
              <TargetBadgeSvg className="w-7 h-7 sm:w-8 sm:h-8" />
              <span className="font-display font-black text-[9px] text-[#FFD426] whitespace-nowrap">Spin</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('PIGGY')}
              className="flex flex-col items-center rounded-xl border border-[#FF5C8A]/45 bg-[#0B1E44]/90 p-1.5 hover:bg-[#132b5e] cursor-pointer touch-manipulation w-12 sm:w-14"
              aria-label="Piggy Gem Bank"
            >
              <PiggyBankSvg className="w-7 h-7 sm:w-8 sm:h-8" />
              <span className="font-display font-black text-[9px] text-[#2EE8A5] tabular-nums whitespace-nowrap">
                {piggyTotal}G
              </span>
            </button>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onSetTab(LobbyNavTab.CLUB)}
              aria-label="Club"
              className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0B1E44]/88 w-12 sm:w-auto sm:px-2.5 py-1.5 text-[10px] font-black text-[#2EE8A5] hover:border-[#2EE8A5]/70 cursor-pointer touch-manipulation whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Club</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('FRIENDS')}
              aria-label="Social"
              className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0B1E44]/88 w-12 sm:w-auto sm:px-2.5 py-1.5 text-[10px] font-black text-[#38BDF8] hover:border-[#38BDF8]/70 cursor-pointer touch-manipulation whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Social</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal('GIFT_CODE')}
            className="flex items-center gap-1.5 rounded-xl border border-[#FF7A1A]/50 bg-[#0B1E44]/90 px-2.5 py-1.5 text-[10px] font-black text-[#FFD426] hover:bg-[#142d61] cursor-pointer touch-manipulation whitespace-nowrap"
          >
            <Tag className="w-3.5 h-3.5 text-[#FF7A1A]" /> Offers / Codes
          </button>
        </aside>
      )}

      {/* Subtle Hero Cycle Arrows flanking center showcase (hidden on narrow mobile to avoid rail overlap) */}
      {activeTab === LobbyNavTab.HOME && (
        <>
          <button
            type="button"
            onClick={() => onCycleHero(-1)}
            className="hidden sm:flex absolute left-[100px] top-[44%] -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-white/25 bg-[#0B1E44]/82 items-center justify-center hover:border-[#FFD426] active:scale-95 transition-transform cursor-pointer touch-manipulation"
            aria-label="Previous Hero"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onCycleHero(1)}
            className="hidden sm:flex absolute right-[156px] top-[44%] -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-white/25 bg-[#0B1E44]/82 items-center justify-center hover:border-[#FFD426] active:scale-95 transition-transform cursor-pointer touch-manipulation"
            aria-label="Next Hero"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Bottom Showcase Dock: Hero Readout + Horizontal Hero Strip + Chests/Mode/PLAY */}
      {activeTab === LobbyNavTab.HOME && (
        <footer className="absolute inset-x-0 bottom-0 z-10 px-2.5 sm:px-3 pb-2.5 flex flex-col gap-1.5">
          {/* Compact Active Hero Identity + Ability + Weapon Inspect */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0B1E44]/90 px-3 py-1.5 max-w-[68%] sm:max-w-md min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <OutlinedText className="text-lg sm:text-xl text-white leading-none">{leadHero.name}</OutlinedText>
                  <span className="text-[10px] font-bold text-[#FFD426] tabular-nums">LV {leadLevel}</span>
                  <span className="text-white/30 text-[10px]">·</span>
                  <span className="text-[10px] font-bold whitespace-nowrap" style={{ color: roleMeta.hex }}>
                    {roleMeta.label}
                  </span>
                  <span className="hidden sm:inline text-white/30 text-[10px]">·</span>
                  <span className="hidden sm:inline text-[10px] font-bold whitespace-nowrap" style={{ color: rarityMeta.hex }}>
                    {rarityMeta.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-sky-200/85 truncate mt-0.5">
                  <span className="text-[#FFD426] shrink-0">{abilityIcon(leadHero.abilityIcon, 'w-3 h-3')}</span>
                  <span className="truncate">{leadHero.abilityName} · {leadHero.weaponName}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {focusedHeroId && (
                <button
                  type="button"
                  onClick={() => setResetFocusTrigger((n) => n + 1)}
                  className="rounded-xl border border-[#FFD426]/65 bg-[#0B1E44]/92 px-2.5 py-2 text-[11px] font-black text-[#FFD426] hover:bg-[#142d61] active:scale-95 transition-transform cursor-pointer touch-manipulation whitespace-nowrap"
                >
                  Wide View
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectTrigger((n) => n + 1)}
                className="flex items-center gap-1 rounded-xl border border-[#38BDF8]/50 bg-[#0B1E44]/90 px-2.5 py-2 text-[11px] font-black text-[#38BDF8] hover:bg-[#142d61] active:scale-95 transition-transform cursor-pointer touch-manipulation whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5" /> Inspect
              </button>
              <button
                type="button"
                onClick={() => onOpenInspector(focusedHeroId ?? leadHero.id)}
                className="rounded-xl border border-white/25 bg-[#0B1E44]/90 px-2.5 py-2 text-[11px] font-black text-white hover:border-[#FFD426] active:scale-95 transition-transform cursor-pointer touch-manipulation whitespace-nowrap"
              >
                Loadout
              </button>
            </div>
          </div>

          {/* Horizontal Character Selection Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 frag-scroll">
            {HEROES.map((h) => {
              const selected = h.id === lobby.selectedHeroId;
              const inDeck = lobby.battleDeck.includes(h.id);
              const lv = profile.heroLevels[h.id] ?? 1;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onSelectHero(h.id)}
                  style={{
                    borderColor: selected ? '#FFD426' : inDeck ? '#38BDF8' : 'rgba(255,255,255,0.16)',
                  }}
                  className={`relative shrink-0 w-[56px] sm:w-[68px] h-[54px] sm:h-[62px] rounded-xl border-2 overflow-hidden transition-transform active:scale-95 cursor-pointer touch-manipulation ${
                    selected ? '-translate-y-0.5 shadow-lg' : 'opacity-82 hover:opacity-100'
                  }`}
                >
                  <HeroImg src={h.portraitSrc} alt={h.name} className="w-full h-full" />
                  <div className="absolute inset-x-0 bottom-0 bg-[#061028]/88 px-0.5 py-0.5 flex items-center justify-between text-[8px] font-black leading-none">
                    <span className="text-white truncate">{h.name}</span>
                    <span className="text-[#FFD426] tabular-nums ml-0.5">{lv}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Action Row: Chests + Mode Selector + Matchmaking Status + Giant PLAY */}
          <div className="flex items-end justify-between gap-2">
            {/* 4 Chest Slots */}
            <div className="flex items-center gap-1.5 flex-1 max-w-md">
              {lobby.chestSlots.map((slot, idx) => {
                if (!slot) {
                  return (
                    <div
                      key={idx}
                      className="flex-1 h-14 sm:h-[60px] rounded-xl border border-dashed border-[#38BDF8]/30 bg-[#0B1E44]/68 flex flex-col items-center justify-center"
                    >
                      <ChestSvg locked className="w-7 h-7" />
                      <span className="text-[8px] font-bold text-sky-300/60">Empty</span>
                    </div>
                  );
                }
                const unlocking = slot.unlockEndsAtMs !== null && slot.unlockEndsAtMs > nowMs;
                const ready = slot.unlockEndsAtMs !== null && slot.unlockEndsAtMs <= nowMs;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onTapChestSlot(idx)}
                    className={`flex-1 h-14 sm:h-[60px] rounded-xl border-2 bg-[#0B1E44]/94 flex flex-col items-center justify-center cursor-pointer touch-manipulation transition-transform active:scale-95 ${
                      ready ? 'border-[#9AF21D]' : unlocking ? 'border-[#38BDF8]' : 'border-white/20'
                    }`}
                  >
                    <ChestSvg tier={slot.tier} className="w-8 h-8" />
                    <span
                      className={`text-[8px] font-black tabular-nums leading-none mt-0.5 ${
                        ready ? 'text-[#9AF21D]' : unlocking ? 'text-[#38BDF8]' : 'text-[#FFD426]'
                      }`}
                    >
                      {ready
                        ? 'Open'
                        : unlocking
                          ? fmtTimer(slot.unlockEndsAtMs! - nowMs)
                          : `${CHEST_TIER_META[slot.tier].unlockSec}s`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Game Mode + Status + Giant Golden PLAY */}
            <div className="flex items-end gap-1.5 sm:gap-2 shrink-0">
              {onlineSession && (
                <button
                  type="button"
                  onClick={() => onOpenModal('DUEL_ROOM')}
                  className="hidden md:flex flex-col items-start justify-center rounded-xl border border-[#2EE8A5]/65 bg-[#0B1E44]/94 px-3 h-14 cursor-pointer touch-manipulation"
                >
                  <span className="text-[9px] font-black uppercase text-[#2EE8A5]">Room {onlineSession.roomId}</span>
                  <span className="text-[11px] font-bold text-white whitespace-nowrap">
                    {onlineSession.room.guest?.ready
                      ? 'Guest Ready'
                      : onlineSession.room.guest
                        ? 'Waiting Ready'
                        : 'Waiting Guest'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenModal('GAME_MODES')}
                className="flex flex-col items-center justify-center rounded-2xl border-2 px-2.5 sm:px-3.5 h-14 sm:h-[60px] bg-[#0B1E44]/94 hover:bg-[#142d61] active:scale-95 transition-transform cursor-pointer touch-manipulation"
                style={{ borderColor: modeMeta.accent }}
                aria-label="Select Game Mode"
              >
                <span className="text-[8px] sm:text-[9px] font-bold text-sky-300 whitespace-nowrap">Mode</span>
                <span
                  className="font-display font-black text-xs sm:text-base leading-none whitespace-nowrap"
                  style={{ color: modeMeta.accent }}
                >
                  {modeMeta.label}
                </span>
              </button>

              <FragButton
                variant="gold"
                onClick={onPlay}
                className="frag-sheen-layer h-14 sm:h-[60px] px-6 sm:px-10 text-2xl sm:text-3xl tracking-wider rounded-2xl whitespace-nowrap"
              >
                <OutlinedText large>PLAY</OutlinedText>
              </FragButton>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
