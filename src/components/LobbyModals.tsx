import React, { useRef, useState } from 'react';
import { Gift, Monitor, RotateCcw, Save, Sun, Trash2, Upload, UserPlus, Volume2, VolumeX, X } from 'lucide-react';
import {
  CARD_RARITY_META,
  ChestRewardRoll,
  DAILY_MISSIONS,
  GIFT_CODES,
  GIFTS_HUNT_TIERS,
  GraphicsQuality,
  HERO_ROLE_META,
  HERO_SKINS,
  LOTTERY_SLICES,
  LightingPreset,
  LobbyState,
  MATCH_MODE_META,
  MatchHistoryRecord,
  MatchMode,
  PlayerProfile,
  SEASON_PASS_TIERS,
  TROPHY_ROAD,
  getCardsNeededForLevel,
  getLevelBonus,
  getUpgradeCost,
  heroById,
  heroPowerScore,
  todayKey,
} from '../data/fraggoModels';
import { LobbyModalKind } from '../state/useFraggoStore';
import { LobbyStage3D } from '../three/LobbyStage3D';
import { clearCustomModel, getCustomModelMeta, importCustomHeroGltf } from '../three/gltfCharacterLoader';
import { ChestSvg, FragButton, HeroImg, OutlinedText, PiggyBankSvg, abilityIcon } from './FragComponents';

interface LobbyModalsProps {
  activeModal: LobbyModalKind;
  onClose: () => void;
  profile: PlayerProfile;
  lobby: LobbyState;
  matchHistory: MatchHistoryRecord[];
  lastSavedAtMs: number;
  chestReward: ChestRewardRoll | null;
  inspectorHeroId: string;
  selectedMode: MatchMode;
  piggyTotal: number;
  onSelectMode: (m: MatchMode) => void;
  onClaimMission: (id: string) => void;
  onClaimTrophy: (id: string) => void;
  onClaimGifts: (id: string) => void;
  onClaimSeason: (id: string) => void;
  onSpinLottery: (isFree: boolean) => number | null;
  onClaimPiggy: () => void;
  onAddFriend: (name: string) => void;
  onChallengeFriend: (heroId: string) => void;
  onRedeemCode: (code: string) => boolean;
  onUpgradeHero: (heroId: string) => void;
  onEquipSkin: (heroId: string, skinId: string) => void;
  onSetSetting: <K extends keyof LobbyState>(k: K, v: LobbyState[K]) => void;
  onSaveNow: () => void;
  onResetSave: () => void;
  onStartDuelOpen: () => void;
  onToast: (msg: string) => void;
}

const ModalBox: React.FC<{ title: string; border?: string; maxW?: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  border = '#38BDF8',
  maxW = 'max-w-xl',
  onClose,
  children,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061028]/82 p-3">
    <div
      className={`w-full ${maxW} max-h-[90vh] flex flex-col rounded-2xl border-2 bg-[#0B1E44] shadow-2xl overflow-hidden`}
      style={{ borderColor: border }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/15 bg-[#081634]">
        <OutlinedText className="text-2xl text-[#FFD426]">{title}</OutlinedText>
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-lg bg-[#10244E] border border-white/20 flex items-center justify-center hover:bg-[#1a346d] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-4 overflow-y-auto frag-scroll flex-1">{children}</div>
    </div>
  </div>
);

export const LobbyModalsHost: React.FC<LobbyModalsProps> = (p) => {
  const [friendName, setFriendName] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [wheelDeg, setWheelDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [modelRefresh, setModelRefresh] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!p.activeModal || p.activeModal === 'DUEL_ROOM') return null;

  if (p.activeModal === 'CHEST_REVEAL' && p.chestReward) {
    const r = p.chestReward;
    return (
      <ModalBox title={r.chestName} border="#FFD426" onClose={p.onClose}>
        <div className="flex flex-col items-center text-center gap-3 py-2">
          <ChestSvg tier={r.tier} className="w-24 h-24 animate-frag-breath" />
          <div className="flex flex-wrap justify-center gap-3">
            <div className="rounded-xl border border-[#FFD426]/60 bg-[#061028] px-4 py-2">
              <div className="text-[10px] font-black text-sky-300 uppercase">Coins</div>
              <div className="font-display font-black text-2xl text-[#FFD426]">+{r.coins}</div>
            </div>
            <div className="rounded-xl border border-[#2EE8A5]/60 bg-[#061028] px-4 py-2">
              <div className="text-[10px] font-black text-sky-300 uppercase">Gems</div>
              <div className="font-display font-black text-2xl text-[#2EE8A5]">+{r.gems}</div>
            </div>
            <div className="rounded-xl border border-[#C084FC]/60 bg-[#061028] px-4 py-2">
              <div className="text-[10px] font-black text-sky-300 uppercase">Gifts</div>
              <div className="font-display font-black text-2xl text-[#C084FC]">+{r.gifts}</div>
            </div>
          </div>
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
            {Object.entries(r.cards).map(([hid, amt]) => {
              const h = heroById(hid);
              return (
                <div key={hid} className="rounded-xl border border-white/20 bg-[#10244E] p-2 flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                    <HeroImg src={h.portraitSrc} alt={h.name} className="w-full h-full" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="font-display font-black text-sm truncate">{h.name}</div>
                    <div className="text-xs font-black text-[#9AF21D]">+{amt} Cards</div>
                  </div>
                </div>
              );
            })}
          </div>
          <FragButton variant="gold" onClick={p.onClose} className="w-full py-2.5 text-lg mt-2">
            Collect!
          </FragButton>
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'MISSIONS') {
    return (
      <ModalBox title="Missions & FRAG Pass" border="#2EE8A5" maxW="max-w-2xl" onClose={p.onClose}>
        <div className="text-xs font-black uppercase text-[#FFD426] mb-2">Daily Missions</div>
        <div className="space-y-2 mb-5">
          {DAILY_MISSIONS.map((m) => {
            const cur = Math.min(m.goal, m.currentValue(p.profile));
            const done = cur >= m.goal;
            const claimed = p.lobby.claimedMissions.includes(m.id);
            return (
              <div key={m.id} className="rounded-xl border border-white/15 bg-[#061028]/70 p-3 flex items-center gap-3">
                <div className="flex-1">
                  <div className="font-bold text-sm">{m.title}</div>
                  <div className="text-[11px] text-sky-300">+{m.coins}c · +{m.gems}g · +{m.xp} XP</div>
                  <div className="mt-1.5 h-2 rounded-full bg-[#10244E] overflow-hidden">
                    <div className="h-full bg-[#2EE8A5]" style={{ width: `${(cur / m.goal) * 100}%` }} />
                  </div>
                </div>
                <FragButton
                  variant={claimed ? 'dark' : done ? 'emerald' : 'dark'}
                  disabled={!done || claimed}
                  onClick={() => p.onClaimMission(m.id)}
                  className="px-3 py-1.5 text-xs shrink-0"
                >
                  {claimed ? 'Done' : done ? 'Claim' : `${cur}/${m.goal}`}
                </FragButton>
              </div>
            );
          })}
        </div>

        <div className="text-xs font-black uppercase text-[#C084FC] mb-2">
          FRAG Pass · {p.lobby.seasonXp} XP
        </div>
        <div className="space-y-2">
          {SEASON_PASS_TIERS.map((t) => {
            const unlocked = p.lobby.seasonXp >= t.xpRequired;
            const claimed = p.lobby.claimedSeasonTiers.includes(t.id);
            return (
              <div key={t.id} className="rounded-xl border border-white/15 bg-[#061028]/70 px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-display font-black text-base text-white">{t.label}</div>
                  <div className="text-[11px] text-sky-300">{t.xpRequired} XP Required</div>
                </div>
                <FragButton
                  variant={claimed ? 'dark' : unlocked ? 'gold' : 'dark'}
                  disabled={!unlocked || claimed}
                  onClick={() => p.onClaimSeason(t.id)}
                  className="px-3 py-1.5 text-xs"
                >
                  {claimed ? 'Claimed' : unlocked ? 'Claim' : 'Locked'}
                </FragButton>
              </div>
            );
          })}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'TROPHY_ROAD') {
    return (
      <ModalBox title={`Trophy Road · 🏆 ${p.profile.trophies}`} border="#38BDF8" onClose={p.onClose}>
        <div className="space-y-2">
          {TROPHY_ROAD.map((m) => {
            const reached = p.profile.trophies >= m.trophies;
            const claimed = p.lobby.claimedTrophyTiers.includes(m.id);
            return (
              <div key={m.id} className="rounded-xl border border-white/15 bg-[#061028]/70 px-3 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display font-black text-lg text-[#FFD426]">🏆 {m.trophies} · {m.arena}</div>
                  <div className="text-xs text-sky-200">{m.label}</div>
                </div>
                <FragButton
                  variant={claimed ? 'dark' : reached ? 'gold' : 'dark'}
                  disabled={!reached || claimed}
                  onClick={() => p.onClaimTrophy(m.id)}
                  className="px-3 py-1.5 text-xs"
                >
                  {claimed ? 'Claimed' : reached ? 'Claim' : 'Locked'}
                </FragButton>
              </div>
            );
          })}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'GIFTS_HUNT') {
    return (
      <ModalBox title={`Gifts Hunt · 🎁 ${p.lobby.gifts}`} border="#C084FC" onClose={p.onClose}>
        <div className="space-y-2">
          {GIFTS_HUNT_TIERS.map((t) => {
            const reached = p.lobby.gifts >= t.giftsRequired;
            const claimed = p.lobby.claimedGiftsTiers.includes(t.id);
            return (
              <div key={t.id} className="rounded-xl border border-white/15 bg-[#061028]/70 px-3 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display font-black text-lg text-[#C084FC]">{t.giftsRequired} Gifts</div>
                  <div className="text-xs text-white">{t.label}</div>
                </div>
                <FragButton
                  variant={claimed ? 'dark' : reached ? 'purple' : 'dark'}
                  disabled={!reached || claimed}
                  onClick={() => p.onClaimGifts(t.id)}
                  className="px-3 py-1.5 text-xs"
                >
                  {claimed ? 'Claimed' : reached ? 'Claim' : 'Locked'}
                </FragButton>
              </div>
            );
          })}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'LOTTERY') {
    const freeAvail = p.lobby.lotteryFreeUsedDate !== todayKey();
    const doSpin = (isFree: boolean) => {
      if (spinning) return;
      const idx = p.onSpinLottery(isFree);
      if (idx === null) return;
      setSpinning(true);
      const sliceDeg = 360 / LOTTERY_SLICES.length;
      const target = wheelDeg + 360 * 5 + (360 - idx * sliceDeg - sliceDeg / 2);
      setWheelDeg(target);
      window.setTimeout(() => setSpinning(false), 3250);
    };
    const conicStops = LOTTERY_SLICES.map((s, i) => {
      const a = (i / LOTTERY_SLICES.length) * 100;
      const b = ((i + 1) / LOTTERY_SLICES.length) * 100;
      return `${s.colorHex} ${a}% ${b}%`;
    }).join(', ');
    return (
      <ModalBox title="Lucky Lottery Wheel" border="#FFD426" onClose={p.onClose}>
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="relative w-60 h-60 flex items-center justify-center">
            <div className="absolute -top-2 z-10 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-[#FFD426]" />
            <div
              className="w-56 h-56 rounded-full border-4 border-[#FFD426] shadow-2xl relative"
              style={{
                background: `conic-gradient(${conicStops})`,
                transform: `rotate(${wheelDeg}deg)`,
                transition: spinning ? 'transform 3.1s cubic-bezier(0.16, 0.85, 0.25, 1)' : 'none',
              }}
            >
              {LOTTERY_SLICES.map((s, i) => {
                const ang = i * (360 / LOTTERY_SLICES.length) + 30;
                return (
                  <div
                    key={s.label}
                    className="absolute inset-0 flex justify-center pt-5 pointer-events-none"
                    style={{ transform: `rotate(${ang}deg)` }}
                  >
                    <span className="font-display font-black text-[11px] text-white frag-stroke whitespace-nowrap">
                      {s.label}
                    </span>
                  </div>
                );
              })}
              <div className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-[#0B1E44] border-4 border-[#FFD426]" />
            </div>
          </div>
          <div className="flex gap-2 w-full">
            <FragButton variant={freeAvail ? 'emerald' : 'dark'} disabled={!freeAvail || spinning} onClick={() => doSpin(true)} className="flex-1 py-2.5 text-sm">
              {freeAvail ? 'Free Daily Spin' : 'Free Used'}
            </FragButton>
            <FragButton variant="gold" disabled={spinning} onClick={() => doSpin(false)} className="flex-1 py-2.5 text-sm">
              Spin (25 Gems)
            </FragButton>
          </div>
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'PIGGY') {
    return (
      <ModalBox title="Piggy Gem Bank" border="#FF5C8A" onClose={p.onClose}>
        <div className="flex flex-col items-center text-center gap-3 py-3">
          <PiggyBankSvg className="w-24 h-24" />
          <div className="font-display font-black text-4xl text-[#2EE8A5]">{p.piggyTotal} / 60 Gems</div>
          <p className="text-xs text-sky-200/80 max-w-sm">
            Every arena match and victory banks bonus gems inside your Piggy Bank. Smash it anytime!
          </p>
          <FragButton variant={p.piggyTotal > 0 ? 'gold' : 'dark'} disabled={p.piggyTotal <= 0} onClick={p.onClaimPiggy} className="w-full py-3 text-lg">
            Collect {p.piggyTotal} Gems
          </FragButton>
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'FRIENDS') {
    return (
      <ModalBox title="Friends & Social" border="#38BDF8" onClose={p.onClose}>
        <div className="flex gap-2 mb-3">
          <input
            value={friendName}
            onChange={(e) => setFriendName(e.target.value.slice(0, 16))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (!friendName.trim()) { p.onToast('Enter a pilot callsign'); return; }
                p.onAddFriend(friendName);
                setFriendName('');
              }
            }}
            placeholder="Enter pilot callsign..."
            className="flex-1 rounded-xl border-2 border-white/20 bg-[#061028] px-3 py-2 text-sm text-white outline-none focus:border-[#38BDF8]"
          />
          <FragButton
            variant="blue"
            onClick={() => {
              if (!friendName.trim()) { p.onToast('Enter a pilot callsign'); return; }
              p.onAddFriend(friendName);
              setFriendName('');
            }}
            className="px-4 py-2 text-xs flex items-center gap-1"
          >
            <UserPlus className="w-4 h-4" /> Add
          </FragButton>
        </div>
        <div className="space-y-2">
          {p.lobby.friends.map((f) => {
            const h = heroById(f.heroId);
            return (
              <div key={f.name} className="rounded-xl border border-white/15 bg-[#061028]/70 px-3 py-2 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/20 shrink-0">
                  <HeroImg src={h.portraitSrc} alt={h.name} className="w-full h-full" />
                </div>
                <div className="flex-1">
                  <div className="font-bold text-sm flex items-center gap-2">
                    {f.name}
                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${f.online ? 'bg-[#16A34A]/30 text-[#2EE8A5]' : 'bg-white/10 text-slate-400'}`}>
                      {f.online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <div className="text-[11px] text-sky-300">🏆 {f.trophies}</div>
                </div>
                <FragButton variant="purple" onClick={() => p.onChallengeFriend(f.heroId)} className="px-3 py-1.5 text-xs">
                  1v1
                </FragButton>
              </div>
            );
          })}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'GAME_MODES') {
    const modeDetails: Record<MatchMode, { title: string; players: string; desc: string; tag: string }> = {
      [MatchMode.DUEL_1V1]: {
        title: '1v1 Private Room',
        players: '2 Players · Online',
        desc: 'Host creates a 4-digit password with an auto-generated 8-digit Room ID. First to 5 KOs.',
        tag: 'Host / Join',
      },
      [MatchMode.CLASSIC]: {
        title: 'Classic Arena',
        players: '4v4 Squad · AI',
        desc: 'Switch between 4 heroes mid-battle to destroy enemy bunkers and the opposing Core.',
        tag: 'Standard',
      },
      [MatchMode.SUDDEN_DEATH]: {
        title: '2x Mayhem',
        players: '4v4 Squad · AI',
        desc: 'Double weapon damage and boosted movement speed for high-tempo arena clashes.',
        tag: 'Fast Pace',
      },
      [MatchMode.PRACTICE]: {
        title: 'Practice Range',
        players: 'Solo · Offline',
        desc: 'Test movement, weapons, scopes, and abilities freely against roaming targets.',
        tag: 'Training',
      },
    };
    return (
      <ModalBox title="Select Game Mode" border="#FFD426" maxW="max-w-2xl" onClose={p.onClose}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[MatchMode.DUEL_1V1, MatchMode.CLASSIC, MatchMode.SUDDEN_DEATH, MatchMode.PRACTICE].map((m) => {
            const meta = MATCH_MODE_META[m];
            const info = modeDetails[m];
            const active = p.selectedMode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  if (m === MatchMode.DUEL_1V1) {
                    p.onSelectMode(m);
                    p.onStartDuelOpen();
                  } else {
                    p.onSelectMode(m);
                    p.onClose();
                  }
                }}
                className="rounded-2xl border-2 p-4 text-left transition-transform active:scale-95 cursor-pointer touch-manipulation bg-[#061028]/85 hover:bg-[#10244E] flex flex-col gap-1.5"
                style={{ borderColor: active ? '#FFD426' : `${meta.accent}75` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-black text-2xl leading-none" style={{ color: meta.accent }}>
                    {info.title}
                  </span>
                  <span className="text-[10px] font-bold text-sky-200/80 whitespace-nowrap">{info.tag}</span>
                </div>
                <div className="text-[11px] font-bold text-[#FFD426]">{info.players}</div>
                <div className="text-xs text-sky-200/80 leading-snug">{info.desc}</div>
              </button>
            );
          })}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'GIFT_CODE') {
    return (
      <ModalBox title="Redeem Gift Codes" border="#FF7A1A" onClose={p.onClose}>
        <div className="flex gap-2 mb-3">
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (!codeInput.trim()) { p.onToast('Enter a gift code'); return; }
                if (p.onRedeemCode(codeInput)) setCodeInput('');
              }
            }}
            placeholder="FRAGGO, FREESKIN, SOLARIS"
            className="flex-1 rounded-xl border-2 border-white/20 bg-[#061028] px-3 py-2 font-bold uppercase tracking-wider text-white outline-none focus:border-[#FFD426]"
          />
          <FragButton
            variant="gold"
            onClick={() => {
              if (!codeInput.trim()) { p.onToast('Enter a gift code'); return; }
              if (p.onRedeemCode(codeInput)) setCodeInput('');
            }}
            className="px-4 py-2 text-sm flex items-center gap-1"
          >
            <Gift className="w-4 h-4" /> Redeem
          </FragButton>
        </div>
        <div className="space-y-2">
          {GIFT_CODES.map((c) => {
            const used = p.profile.redeemedCodes.includes(c.code);
            return (
              <div key={c.code} className="rounded-xl border border-white/15 bg-[#061028]/60 px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-display font-black text-lg text-[#FFD426] tracking-wider">{c.code}</div>
                  <div className="text-[11px] text-sky-200/80">{c.label}</div>
                </div>
                <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${used ? 'bg-[#16A34A]/30 text-[#2EE8A5]' : 'bg-white/10 text-sky-200'}`}>
                  {used ? 'Used' : 'Available'}
                </span>
              </div>
            );
          })}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'SETTINGS') {
    const selectedHero = heroById(p.lobby.selectedHeroId);
    const customMeta = getCustomModelMeta(selectedHero.id);
    void modelRefresh;
    return (
      <ModalBox title="Settings, Graphics & Save" border="#38BDF8" maxW="max-w-2xl" onClose={p.onClose}>
        <div className="space-y-4">
          {/* Graphics Quality */}
          <div className="rounded-xl border border-[#38BDF8]/35 bg-[#061028]/70 p-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-[#38BDF8] mb-2">
              <Monitor className="w-4 h-4" /> Graphics Quality (Scalable 3D)
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {Object.values(GraphicsQuality).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => p.onSetSetting('graphicsQuality', q)}
                  className={`py-1.5 rounded-lg border text-xs font-black uppercase cursor-pointer ${
                    p.lobby.graphicsQuality === q ? 'bg-[#FFD426] text-[#061028] border-[#FFD426]' : 'bg-[#10244E] text-white border-white/15'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Lighting Time of Day */}
          <div className="rounded-xl border border-[#FFD426]/35 bg-[#061028]/70 p-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-[#FFD426] mb-2">
              <Sun className="w-4 h-4" /> Arena Lighting & Atmosphere
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: LightingPreset.GOLDEN_HOUR, label: 'Golden Hour' },
                { id: LightingPreset.DAYLIGHT, label: 'High Noon' },
                { id: LightingPreset.NIGHT_OPS, label: 'Night Ops' },
              ].map((lt) => (
                <button
                  key={lt.id}
                  type="button"
                  onClick={() => p.onSetSetting('lightingPreset', lt.id)}
                  className={`py-2 rounded-lg border text-xs font-black uppercase cursor-pointer ${
                    p.lobby.lightingPreset === lt.id ? 'bg-[#38BDF8] text-[#061028] border-[#38BDF8]' : 'bg-[#10244E] text-white border-white/15'
                  }`}
                >
                  {lt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Audio & Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <FragButton variant={p.lobby.muted ? 'crimson' : 'emerald'} onClick={() => p.onSetSetting('muted', !p.lobby.muted)} className="py-2 text-xs flex items-center justify-center gap-1.5">
              {p.lobby.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              SFX {p.lobby.muted ? 'OFF' : 'ON'}
            </FragButton>
            <FragButton variant={p.lobby.musicEnabled ? 'purple' : 'dark'} onClick={() => p.onSetSetting('musicEnabled', !p.lobby.musicEnabled)} className="py-2 text-xs">
              Music {p.lobby.musicEnabled ? 'ON' : 'OFF'}
            </FragButton>
            <FragButton variant={p.lobby.autoFire ? 'orange' : 'dark'} onClick={() => p.onSetSetting('autoFire', !p.lobby.autoFire)} className="py-2 text-xs">
              Auto-Fire {p.lobby.autoFire ? 'ON' : 'OFF'}
            </FragButton>
            <FragButton variant={p.lobby.showFps ? 'blue' : 'dark'} onClick={() => p.onSetSetting('showFps', !p.lobby.showFps)} className="py-2 text-xs">
              FPS {p.lobby.showFps ? 'ON' : 'OFF'}
            </FragButton>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/15 bg-[#061028]/60 p-3">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Look Sensitivity</span>
                <span className="text-[#FFD426] tabular-nums">{p.lobby.sensitivity.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.0}
                step={0.05}
                value={p.lobby.sensitivity}
                onChange={(e) => p.onSetSetting('sensitivity', Number(e.target.value))}
                className="w-full accent-[#38BDF8]"
              />
            </div>
            <div className="rounded-xl border border-white/15 bg-[#061028]/60 p-3">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>3P Camera Distance</span>
                <span className="text-[#38BDF8] tabular-nums">{p.lobby.cameraDistance.toFixed(1)}m</span>
              </div>
              <input
                type="range"
                min={4.2}
                max={9.0}
                step={0.2}
                value={p.lobby.cameraDistance}
                onChange={(e) => p.onSetSetting('cameraDistance', Number(e.target.value))}
                className="w-full accent-[#FFD426]"
              />
            </div>
          </div>

          {/* Custom GLB / GLTF Character Pipeline */}
          <div className="rounded-xl border border-[#C084FC]/45 bg-[#061028]/70 p-3">
            <div className="text-xs font-black uppercase text-[#C084FC] mb-1">
              Custom GLB / GLTF Character Import ({selectedHero.name})
            </div>
            <p className="text-[11px] text-sky-200/80 mb-2">
              Load any properly licensed rigged humanoid <code>.glb/.gltf</code> model to replace {selectedHero.name}&apos;s rig with auto-grounding and AnimationMixer binding.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const res = await importCustomHeroGltf(selectedHero.id, f);
                  setModelRefresh((x) => x + 1);
                  p.onToast(`Loaded ${res.fileName} (${res.clipCount} clips)`);
                } catch {
                  p.onToast('Failed to parse GLB/GLTF file');
                }
                e.target.value = '';
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <FragButton variant="purple" onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 text-xs flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> Import .GLB / .GLTF
              </FragButton>
              {customMeta && (
                <>
                  <span className="text-[11px] text-[#2EE8A5] font-bold">{customMeta.fileName} ({customMeta.clipCount} clips)</span>
                  <FragButton
                    variant="dark"
                    onClick={() => { clearCustomModel(selectedHero.id); setModelRefresh((x) => x + 1); p.onToast('Reverted to procedural rig'); }}
                    className="px-2.5 py-1.5 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </FragButton>
                </>
              )}
            </div>
          </div>

          {/* Save / Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <FragButton variant="blue" onClick={p.onSaveNow} className="px-4 py-2 text-xs flex items-center gap-1.5">
              <Save className="w-4 h-4" /> Save Now
            </FragButton>
            {!confirmReset ? (
              <FragButton variant="dark" onClick={() => setConfirmReset(true)} className="px-4 py-2 text-xs flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" /> Reset Save
              </FragButton>
            ) : (
              <FragButton variant="crimson" onClick={() => { setConfirmReset(false); p.onResetSave(); }} className="px-4 py-2 text-xs">
                Confirm Reset All?
              </FragButton>
            )}
            <span className="text-[11px] text-sky-300/75 ml-auto">
              Last saved: {p.lastSavedAtMs > 0 ? new Date(p.lastSavedAtMs).toLocaleTimeString() : 'Never'}
            </span>
          </div>

          {/* Recent Match History */}
          {p.matchHistory.length > 0 && (
            <div>
              <div className="text-xs font-black uppercase text-sky-300 mb-1.5">Recent Match History</div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto frag-scroll pr-1">
                {p.matchHistory.slice(0, 8).map((rec) => (
                  <div key={rec.id} className="rounded-lg bg-[#061028]/70 border border-white/10 px-3 py-1.5 flex items-center justify-between text-xs">
                    <span className={rec.victory ? 'text-[#2EE8A5] font-black' : 'text-[#FF334B] font-black'}>
                      {rec.victory ? 'WIN' : 'LOSS'}
                    </span>
                    <span className="text-white font-bold">{heroById(rec.heroId).name}</span>
                    <span className="text-sky-300 tabular-nums">{rec.kills}K/{rec.deaths}D · {rec.damage} DMG</span>
                    <span className="text-[#FFD426] font-bold tabular-nums">+{rec.coinsEarned}c</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ModalBox>
    );
  }

  if (p.activeModal === 'HERO_INSPECTOR') {
    const hero = heroById(p.inspectorHeroId);
    const lv = p.profile.heroLevels[hero.id] ?? 1;
    const bonus = getLevelBonus(lv);
    const cards = p.lobby.heroCards[hero.id] ?? 0;
    const cardsNeed = getCardsNeededForLevel(lv);
    const coinCost = getUpgradeCost(lv);
    const roleMeta = HERO_ROLE_META[hero.role];
    const rarityMeta = CARD_RARITY_META[hero.rarity];
    const skins = HERO_SKINS[hero.id] ?? [];
    const unlockedSkins = p.profile.unlockedSkins[hero.id] ?? ['default'];
    const equipped = p.profile.equippedSkins[hero.id] ?? 'default';

    return (
      <ModalBox title={hero.name} border={rarityMeta.hex} maxW="max-w-3xl" onClose={p.onClose}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Interactive 3D Character Viewer */}
          <div className="h-72 md:h-96 rounded-2xl border-2 border-white/15 overflow-hidden relative bg-[#061028]">
            <LobbyStage3D
              selectedHeroId={hero.id}
              squadIds={p.lobby.battleDeck}
              profile={p.profile}
              inspectorMode
              graphicsQuality={p.lobby.graphicsQuality}
              lightingPreset={p.lobby.lightingPreset}
            />
            <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#061028]/85 border border-white/20 text-[10px] font-black uppercase" style={{ color: roleMeta.hex }}>
              {roleMeta.label} · {rarityMeta.label}
            </div>
            <div className="absolute bottom-2 inset-x-2 text-center text-[10px] text-sky-200/80 pointer-events-none">
              Drag to inspect 3D character 360°
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="font-display font-black text-2xl text-[#FFD426]">LV {lv}</div>
                <div className="text-xs font-black text-sky-300">PWR {heroPowerScore(hero, lv)}</div>
              </div>
              <p className="text-xs text-sky-100/85 mt-1">{hero.bio}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#061028] border border-white/15 p-2">
                <div className="text-[10px] text-sky-300 font-bold">HP</div>
                <div className="font-display font-black text-xl text-[#2EE8A5] tabular-nums">{Math.round(hero.maxHp * bonus)}</div>
              </div>
              <div className="rounded-xl bg-[#061028] border border-white/15 p-2">
                <div className="text-[10px] text-sky-300 font-bold">DMG</div>
                <div className="font-display font-black text-xl text-[#FF7A1A] tabular-nums">{Math.round(hero.damage * bonus)}</div>
              </div>
              <div className="rounded-xl bg-[#061028] border border-white/15 p-2">
                <div className="text-[10px] text-sky-300 font-bold">SPD</div>
                <div className="font-display font-black text-xl text-[#38BDF8] tabular-nums">{hero.speed.toFixed(1)}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#061028]/80 border border-white/15 p-2.5 flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#10244E] flex items-center justify-center shrink-0 text-[#FFD426]">
                {abilityIcon(hero.abilityIcon, 'w-4 h-4')}
              </div>
              <div className="text-xs">
                <div className="font-black text-white">{hero.abilityName} · <span className="text-[#FFD426]">{hero.weaponName}</span></div>
                <div className="text-sky-200/80">{hero.abilityDesc}</div>
              </div>
            </div>

            <FragButton
              variant={cards >= cardsNeed && p.profile.coins >= coinCost ? 'emerald' : 'dark'}
              onClick={() => p.onUpgradeHero(hero.id)}
              className="w-full py-2.5 text-sm"
            >
              Upgrade · {coinCost} Coins ({cards}/{cardsNeed} Cards)
            </FragButton>

            {/* Skins */}
            <div>
              <div className="text-[10px] font-black uppercase text-sky-300 mb-1.5">Skins</div>
              <div className="grid grid-cols-2 gap-2">
                {skins.map((s) => {
                  const isUnlocked = unlockedSkins.includes(s.id);
                  const isEq = equipped === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => p.onEquipSkin(hero.id, s.id)}
                      className={`rounded-xl border-2 p-2 text-left cursor-pointer transition-colors ${
                        isEq ? 'border-[#FFD426] bg-[#162d5d]' : 'border-white/15 bg-[#061028] hover:border-[#38BDF8]'
                      }`}
                    >
                      <div className="font-bold text-xs text-white truncate">{s.name}</div>
                      <div className="text-[10px] font-black uppercase" style={{ color: isEq ? '#FFD426' : isUnlocked ? '#2EE8A5' : s.auraHex }}>
                        {isEq ? 'Equipped' : isUnlocked ? 'Equip' : s.unlockType === 'code' ? `Code: ${s.codeName}` : `${s.cost} ${s.unlockType}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </ModalBox>
    );
  }

  return null;
};
