import React from 'react';
import {
  CHEST_TIERS,
  ChestSlot,
  HEROES,
  LobbyNavTab,
  LobbyState,
  MATCH_MODE_META,
  MatchMode,
  PlayerProfile,
  formatBoxTimer,
  getArenaForTrophies,
  heroById,
} from '../data/fraggoModels';
import { LobbyStage3D } from '../three/LobbyStage3D';
import {
  BoxGraphic,
  CurrencyBadge,
  FragButton,
  LockedBoxSilhouette,
  OutlinedFragText,
} from './FragPrimitives';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  PiggyBank,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
} from 'lucide-react';

interface LobbyScreenProps {
  profile: PlayerProfile;
  lobby: LobbyState;
  activeTab: LobbyNavTab;
  selectedMode: MatchMode;
  nowMs: number;
  subTabContent?: React.ReactNode;
  onChangeTab: (tab: LobbyNavTab) => void;
  onCycleHero: (dir: -1 | 1) => void;
  onInspectHero: (heroId: string) => void;
  onOpenModal: (modal: string) => void;
  onChestSlotClick: (slotIndex: number) => void;
  onPlay: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  profile,
  lobby,
  activeTab,
  selectedMode,
  nowMs,
  subTabContent,
  onChangeTab,
  onCycleHero,
  onInspectHero,
  onOpenModal,
  onChestSlotClick,
  onPlay,
}) => {
  const leadHero = heroById(lobby.selectedHeroId);
  const arena = getArenaForTrophies(profile.trophies);
  const modeMeta = MATCH_MODE_META[selectedMode];
  const streak = profile.winStreak;

  const nextBoxTier = streak >= 2 ? 'LEGENDARY' : streak === 1 ? 'RARE' : 'COMMON';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#061028] select-none">
      {/* Live 3D Sunset Rooftop Hero Stage */}
      <div className="absolute inset-0">
        <LobbyStage3D
          heroId={lobby.selectedHeroId}
          squadHeroIds={lobby.battleDeck}
          profile={profile}
          showFlankers={activeTab === 'HOME'}
          onTapHero={() => onInspectHero(lobby.selectedHeroId)}
        />
      </div>

      {/* Subtle top/bottom vignette gradients (no backdrop-blur over WebGL!) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#061028]/85 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#061028]/95 via-[#061028]/55 to-transparent" />

      {/* Sub-Tab Panel Overlay (Shop / Deck / Heroes / Events / Club / Profile) */}
      {activeTab !== 'HOME' && (
        <div className="absolute inset-x-0 top-14 bottom-0 z-20 bg-[#061028]/94 flex flex-col">
          <div className="px-4 py-2 border-b border-sky-400/20 flex items-center justify-between bg-[#0B1E44]/90">
            <OutlinedFragText className="text-lg text-[#FFD426]">{activeTab}</OutlinedFragText>
            <FragButton size="sm" variant="cyan" onClick={() => onChangeTab('HOME')}>
              Back to Lobby
            </FragButton>
          </div>
          <div className="flex-1 overflow-hidden">{subTabContent}</div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="relative z-30 flex items-center justify-between px-3 py-2 gap-2">
        {/* Left: Profile Chip */}
        <button
          type="button"
          onClick={() => onChangeTab('PROFILE')}
          className="flex items-center gap-2 bg-[#061028]/90 border-2 border-[#0A142B] rounded-xl pr-3 pl-1 py-1 hover:border-[#38BDF8] transition cursor-pointer"
        >
          <img
            src={leadHero.portraitUrl}
            alt={lobby.playerName}
            className="w-9 h-9 rounded-lg object-cover object-top border border-[#FFD426]"
          />
          <div className="text-left leading-tight">
            <div className="font-display font-black italic text-base text-white frag-stroke-sm">
              {lobby.playerName}
            </div>
            <div className="text-[10px] font-bold text-[#38BDF8]">{arena.name}</div>
          </div>
        </button>

        {/* Center: Arena / Trophies / Win-Streak Box Progress */}
        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenModal('TROPHY_ROAD')}
            className="flex items-center gap-2 bg-[#061028]/90 border-2 border-amber-400/50 rounded-xl px-3 py-1 hover:brightness-110 cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#FFD426]" />
            <span className="font-display font-black italic text-base text-white tabular-nums">
              {profile.trophies}
            </span>
          </button>

          {/* Compact Win-Streak Box Tracker */}
          <div className="flex items-center gap-2 bg-[#061028]/90 border-2 border-[#FFD426]/60 rounded-xl px-3 py-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FFD426]">
              Streak {streak}
            </span>
            <div className="flex items-center gap-1">
              {[
                { win: 1, tier: 'COMMON' as const, label: '3H' },
                { win: 2, tier: 'RARE' as const, label: '6H' },
                { win: 3, tier: 'LEGENDARY' as const, label: '12H' },
              ].map((step) => {
                const earned = streak >= step.win;
                const cfg = CHEST_TIERS[step.tier];
                return (
                  <div
                    key={step.win}
                    title={`${step.win} win(s) in a row = ${cfg.title} (${step.label})`}
                    className="px-1.5 py-0.5 rounded text-[9px] font-black border"
                    style={{
                      background: earned ? cfg.glowHex : 'rgba(255,255,255,0.06)',
                      color: earned ? '#061028' : cfg.glowHex,
                      borderColor: cfg.glowHex,
                    }}
                  >
                    {step.win}W·{step.label}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Currencies & Settings */}
        <div className="flex items-center gap-1.5">
          <PWAInstallButton compact />
          <CurrencyBadge kind="coins" value={profile.coins} onAdd={() => onChangeTab('SHOP')} />
          <CurrencyBadge kind="gems" value={profile.gems} onAdd={() => onChangeTab('SHOP')} />
          <button
            type="button"
            onClick={() => onOpenModal('SETTINGS')}
            className="w-9 h-9 rounded-lg bg-[#061028]/90 border-2 border-[#0A142B] flex items-center justify-center text-white/85 hover:text-[#FFD426] cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* HOME-ONLY HUD OVERLAYS */}
      {activeTab === 'HOME' && (
        <>
          {/* Left vertical navigation stack */}
          <div className="absolute left-3 top-20 z-20 flex flex-col gap-2">
            {[
              { id: 'SHOP', label: 'Shop', icon: <ShoppingBag className="w-4 h-4" />, color: '#FFD426' },
              { id: 'DECK', label: 'Deck', icon: <Shield className="w-4 h-4" />, color: '#22E5F6' },
              { id: 'HEROES', label: 'Heroes', icon: <Users className="w-4 h-4" />, color: '#C084FC' },
              { id: 'EVENTS', label: 'Events', icon: <Sparkles className="w-4 h-4" />, color: '#FF4DA6' },
              { id: 'CLUB', label: 'Club', icon: <Trophy className="w-4 h-4" />, color: '#2EE8A5' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id as LobbyNavTab)}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#061028]/88 border-2 border-[#0A142B] hover:border-[#FFD426] text-left cursor-pointer transition-transform active:scale-95"
              >
                <span style={{ color: item.color }}>{item.icon}</span>
                <span className="hidden sm:inline font-display font-black italic text-sm uppercase text-white tracking-wide">
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          {/* Right side quick event icons */}
          <div className="absolute right-3 top-20 z-20 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('GIFTS_HUNT')}
              className="flex flex-col items-center justify-center w-14 py-2 rounded-xl bg-[#061028]/88 border-2 border-[#FF4DA6]/70 cursor-pointer hover:brightness-110"
            >
              <Gift className="w-5 h-5 text-[#FF4DA6]" />
              <span className="text-[9px] font-black text-white mt-0.5">★ {lobby.gifts}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('LOTTERY')}
              className="flex flex-col items-center justify-center w-14 py-2 rounded-xl bg-[#061028]/88 border-2 border-[#FFD426]/70 cursor-pointer hover:brightness-110"
            >
              <Target className="w-5 h-5 text-[#FFD426]" />
              <span className="text-[9px] font-black text-white mt-0.5">SPIN</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('DUEL')}
              className="flex flex-col items-center justify-center w-14 py-2 rounded-xl bg-[#061028]/88 border-2 border-[#22E5F6]/70 cursor-pointer hover:brightness-110"
            >
              <Swords className="w-5 h-5 text-[#22E5F6]" />
              <span className="text-[9px] font-black text-white mt-0.5">1V1</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('MISSIONS')}
              className="flex flex-col items-center justify-center w-14 py-2 rounded-xl bg-[#061028]/88 border-2 border-[#9AF21D]/70 cursor-pointer hover:brightness-110"
            >
              <PiggyBank className="w-5 h-5 text-[#9AF21D]" />
              <span className="text-[9px] font-black text-white mt-0.5">PASS</span>
            </button>
          </div>

          {/* Center Hero Nameplate + Cycle Arrows */}
          <div className="pointer-events-none absolute inset-x-0 bottom-32 sm:bottom-28 z-10 flex items-center justify-center gap-6 px-4">
            <button
              type="button"
              onClick={() => onCycleHero(-1)}
              className="pointer-events-auto w-10 h-10 rounded-full bg-[#061028]/80 border-2 border-sky-400/50 flex items-center justify-center text-white hover:border-[#FFD426] cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => onInspectHero(leadHero.id)}
              className="pointer-events-auto text-center cursor-pointer group"
            >
              <OutlinedFragText md className="text-3xl sm:text-4xl text-white group-hover:text-[#FFD426] transition leading-none block">
                {leadHero.name}
              </OutlinedFragText>
              <span className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
                LV.{profile.heroLevels[leadHero.id] ?? 1} · {leadHero.role} · Tap to inspect ({HEROES.length} Heroes)
              </span>
            </button>
            <button
              type="button"
              onClick={() => onCycleHero(1)}
              className="pointer-events-auto w-10 h-10 rounded-full bg-[#061028]/80 border-2 border-sky-400/50 flex items-center justify-center text-white hover:border-[#FFD426] cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* BOTTOM BAR: 4 Chest Slots + Modes + Giant Golden PLAY CTA */}
          <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-3 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            {/* 4 Win-Streak Box Slots */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
              {[0, 1, 2, 3].map((idx) => {
                const slot = lobby.chestSlots[idx] as ChestSlot | null;
                if (!slot) {
                  return (
                    <div
                      key={idx}
                      className="w-[74px] sm:w-[84px] h-[82px] rounded-xl border-2 border-dashed border-sky-400/30 bg-[#061028]/60 flex flex-col items-center justify-center"
                    >
                      <LockedBoxSilhouette size={34} />
                      <span className="text-[8px] font-bold uppercase text-white/40 mt-0.5">
                        Win Box
                      </span>
                    </div>
                  );
                }

                const cfg = CHEST_TIERS[slot.tier];
                const isUnlocking = slot.unlockEndsAtMs !== null && slot.unlockEndsAtMs > nowMs;
                const isReady = slot.unlockEndsAtMs !== null && slot.unlockEndsAtMs <= nowMs;
                const remSec = isUnlocking && slot.unlockEndsAtMs ? Math.ceil((slot.unlockEndsAtMs - nowMs) / 1000) : slot.unlockDurationSec;

                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onChestSlotClick(idx)}
                    className={`relative w-[78px] sm:w-[88px] h-[86px] rounded-xl border-2 flex flex-col items-center justify-between py-1 px-1 cursor-pointer transition-transform active:scale-95 ${
                      isReady ? 'animate-pulse' : ''
                    }`}
                    style={{
                      borderColor: isReady ? '#9AF21D' : cfg.glowHex,
                      background: isReady
                        ? `linear-gradient(160deg, ${cfg.primaryHex}CC, #1A2E05)`
                        : `linear-gradient(160deg, ${cfg.primaryHex}55, #061028)`,
                      boxShadow: isReady ? `0 0 18px ${cfg.glowHex}` : 'none',
                    }}
                  >
                    <span
                      className="text-[8px] font-black uppercase tracking-wider px-1.5 rounded text-[#061028] leading-tight"
                      style={{ background: isReady ? '#9AF21D' : cfg.glowHex }}
                    >
                      {cfg.shortTitle}
                    </span>
                    <BoxGraphic tier={slot.tier} size={44} glowing={isReady} />
                    <span className="font-display font-black italic text-[11px] leading-none text-white tabular-nums">
                      {isReady ? 'OPEN!' : isUnlocking ? formatBoxTimer(remSec) : `TAP · ${cfg.unlockLabel}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right: Mode Selector + PLAY Button */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
              <button
                type="button"
                onClick={() => onOpenModal('MODES')}
                className="px-3.5 py-2.5 rounded-xl bg-[#061028]/92 border-2 border-[#38BDF8]/70 text-left hover:border-[#FFD426] cursor-pointer"
              >
                <div className="text-[9px] font-black uppercase tracking-wider text-sky-300">
                  Next Win: {CHEST_TIERS[nextBoxTier].shortTitle}
                </div>
                <OutlinedFragText className="text-xl text-white leading-none block">
                  {modeMeta.label}
                </OutlinedFragText>
              </button>

              <FragButton
                variant="gold"
                size="lg"
                shimmer
                onClick={onPlay}
                className="animate-frag-play-breath min-w-[148px]"
              >
                <span className="frag-play-stroke text-3xl leading-none">PLAY</span>
              </FragButton>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
