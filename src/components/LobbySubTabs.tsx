import React, { useState } from 'react';
import { Award, Check, Gift, Settings, Shield, Sparkles, Trophy, Users, X } from 'lucide-react';
import {
  CLUB_MEMBERS,
  ChestTier,
  DAILY_DEALS,
  HEROES,
  HeroRoleClass,
  HERO_ROLE_META,
  LobbyState,
  PlayerProfile,
  getCardsNeededForLevel,
  getRankTier,
  heroById,
  todayKey,
} from '../data/fraggoModels';
import { ChestSvg, FragButton, FragHeroCard, HeroImg, OutlinedText } from './FragComponents';

interface SubTabProps {
  profile: PlayerProfile;
  lobby: LobbyState;
  onClose: () => void;
  onSelectHero: (id: string) => void;
  onOpenInspector: (id: string) => void;
  onSetDeckSlot: (slot: number, heroId: string) => void;
  onClaimFreeChest: () => void;
  onBuyChest: (tier: ChestTier, gems: number) => void;
  onBuyDeal: (dealId: string) => void;
  onExchangeCoins: (gems: number, coins: number) => void;
  onClaimClubChest: () => void;
  onRenamePlayer: (name: string) => void;
  onOpenModal: (m: 'MISSIONS' | 'TROPHY_ROAD' | 'GIFTS_HUNT' | 'LOTTERY' | 'PIGGY' | 'FRIENDS' | 'GIFT_CODE' | 'SETTINGS' | 'DUEL_ROOM') => void;
}

const TabShell: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="absolute inset-0 z-30 flex flex-col bg-[#061028]/92 p-3 sm:p-5">
    <div className="flex items-center justify-between border-b-2 border-[#38BDF8]/30 pb-2.5 mb-3">
      <OutlinedText className="text-2xl sm:text-3xl text-[#FFD426]">{title}</OutlinedText>
      <button
        type="button"
        onClick={onClose}
        className="w-10 h-10 rounded-xl border-2 border-[#38BDF8]/40 bg-[#10244E] flex items-center justify-center hover:bg-[#1a346d] cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
    <div className="flex-1 overflow-y-auto frag-scroll pr-1">{children}</div>
  </div>
);

export const ShopPanel: React.FC<SubTabProps> = (p) => {
  const freeClaimed = p.lobby.freeChestClaimedDate === todayKey();
  return (
    <TabShell title="Shop & Crates" onClose={p.onClose}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="rounded-2xl border-2 border-[#9AF21D]/60 bg-[#0B1E44] p-3 flex flex-col items-center gap-2">
          <ChestSvg tier={ChestTier.WOOD} className="w-16 h-16" />
          <div className="font-display font-black text-lg text-[#9AF21D]">Daily Free Chest</div>
          <FragButton variant={freeClaimed ? 'dark' : 'emerald'} disabled={freeClaimed} onClick={p.onClaimFreeChest} className="w-full py-2 text-sm">
            {freeClaimed ? 'Claimed Today' : 'Claim Free'}
          </FragButton>
        </div>
        {[
          { tier: ChestTier.SILVER, name: 'Silver Crate', gems: 18 },
          { tier: ChestTier.GOLD, name: 'Gold Crate', gems: 35 },
          { tier: ChestTier.INFERNO, name: 'Inferno Vault', gems: 65 },
        ].map((c) => (
          <div key={c.tier} className="rounded-2xl border-2 border-[#38BDF8]/40 bg-[#0B1E44] p-3 flex flex-col items-center gap-2">
            <ChestSvg tier={c.tier} className="w-16 h-16" />
            <div className="font-display font-black text-lg text-white">{c.name}</div>
            <FragButton variant="gold" onClick={() => p.onBuyChest(c.tier, c.gems)} className="w-full py-2 text-sm">
              {c.gems} Gems
            </FragButton>
          </div>
        ))}
      </div>

      <div className="font-display font-black text-xl text-sky-300 uppercase mb-2">Daily Card Deals</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {DAILY_DEALS.map((d) => {
          const hero = heroById(d.heroId);
          const bought = p.lobby.claimedDealIds.includes(d.id);
          return (
            <div key={d.id} className="rounded-2xl border-2 border-white/15 bg-[#0B1E44] p-2.5 flex flex-col items-center gap-2">
              <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/20">
                <HeroImg src={hero.portraitSrc} alt={hero.name} className="w-full h-full" />
              </div>
              <div className="font-display font-black text-base text-white">{hero.name} x{d.amount}</div>
              <FragButton variant={bought ? 'dark' : 'orange'} disabled={bought} onClick={() => p.onBuyDeal(d.id)} className="w-full py-1.5 text-xs">
                {bought ? 'Sold Out' : `${d.costCoins} Coins`}
              </FragButton>
            </div>
          );
        })}
      </div>

      <div className="font-display font-black text-xl text-[#FFD426] uppercase mb-2">Gem to Coin Exchange</div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { gems: 15, coins: 220 },
          { gems: 40, coins: 650 },
          { gems: 90, coins: 1650 },
        ].map((ex) => (
          <div key={ex.gems} className="rounded-2xl border-2 border-[#FFD426]/40 bg-[#0B1E44] p-3 text-center">
            <div className="font-display font-black text-2xl text-[#FFD426]">{ex.coins} Coins</div>
            <FragButton variant="blue" onClick={() => p.onExchangeCoins(ex.gems, ex.coins)} className="w-full mt-2 py-2 text-xs">
              {ex.gems} Gems
            </FragButton>
          </div>
        ))}
      </div>
    </TabShell>
  );
};

export const DeckPanel: React.FC<SubTabProps> = (p) => {
  const [activeSlot, setActiveSlot] = useState(0);
  return (
    <TabShell title="Battle Deck (4-Hero Squad)" onClose={p.onClose}>
      <div className="text-xs text-sky-200/80 mb-3">
        Select a slot below, then tap any hero from the roster to swap them into your live combat squad.
      </div>
      <div className="grid grid-cols-4 gap-3 mb-4">
        {p.lobby.battleDeck.map((hid, idx) => {
          const hero = heroById(hid);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlot(idx)}
              className={`rounded-2xl border-2 overflow-hidden bg-[#0B1E44] transition-transform cursor-pointer ${
                activeSlot === idx ? 'border-[#FFD426] scale-[1.03]' : 'border-[#38BDF8]/40'
              }`}
            >
              <div className="h-28 sm:h-36 relative">
                <HeroImg src={hero.portraitSrc} alt={hero.name} className="w-full h-full" />
                <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#061028]/85 text-[10px] font-black text-[#FFD426]">
                  SLOT {idx + 1}
                </div>
              </div>
              <div className="py-1.5 font-display font-black text-sm text-center">{hero.name}</div>
            </button>
          );
        })}
      </div>

      <div className="font-display font-black text-lg text-sky-300 uppercase mb-2">
        Tap Hero to Equip in Slot {activeSlot + 1}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {HEROES.map((h) => {
          const lv = p.profile.heroLevels[h.id] ?? 1;
          return (
            <FragHeroCard
              key={h.id}
              hero={h}
              level={lv}
              cards={p.lobby.heroCards[h.id] ?? 0}
              cardsNeeded={getCardsNeededForLevel(lv)}
              inDeck={p.lobby.battleDeck.includes(h.id)}
              onClick={() => p.onSetDeckSlot(activeSlot, h.id)}
              compact
            />
          );
        })}
      </div>
    </TabShell>
  );
};

export const HeroesPanel: React.FC<SubTabProps> = (p) => {
  const [roleFilter, setRoleFilter] = useState<'ALL' | HeroRoleClass>('ALL');
  const filtered = roleFilter === 'ALL' ? HEROES : HEROES.filter((h) => h.role === roleFilter);
  return (
    <TabShell title="Hero Roster (10 Fighters)" onClose={p.onClose}>
      <div className="flex flex-wrap gap-1.5 mb-3">
        <button
          type="button"
          onClick={() => setRoleFilter('ALL')}
          className={`px-3 py-1 rounded-lg border text-xs font-black uppercase cursor-pointer ${
            roleFilter === 'ALL' ? 'bg-[#FFD426] text-[#061028] border-[#FFD426]' : 'bg-[#10244E] text-white border-white/20'
          }`}
        >
          All
        </button>
        {Object.values(HeroRoleClass).map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => setRoleFilter(role)}
            className={`px-3 py-1 rounded-lg border text-xs font-black uppercase cursor-pointer ${
              roleFilter === role ? 'bg-[#38BDF8] text-[#061028] border-[#38BDF8]' : 'bg-[#10244E] text-white border-white/20'
            }`}
          >
            {HERO_ROLE_META[role].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
        {filtered.map((h) => {
          const lv = p.profile.heroLevels[h.id] ?? 1;
          return (
            <FragHeroCard
              key={h.id}
              hero={h}
              level={lv}
              cards={p.lobby.heroCards[h.id] ?? 0}
              cardsNeeded={getCardsNeededForLevel(lv)}
              selected={h.id === p.lobby.selectedHeroId}
              inDeck={p.lobby.battleDeck.includes(h.id)}
              onClick={() => {
                p.onSelectHero(h.id);
                p.onOpenInspector(h.id);
              }}
            />
          );
        })}
      </div>
    </TabShell>
  );
};

export const EventsPanel: React.FC<SubTabProps> = (p) => (
  <TabShell title="Events & Arena Activities" onClose={p.onClose}>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {[
        { title: '1v1 Custom Duel', desc: 'Room ID & password · First to 5 KOs', icon: Shield, color: '#FF4DA6', action: () => p.onOpenModal('DUEL_ROOM') },
        { title: 'Lucky Lottery Wheel', desc: 'Daily free spin · Win Coins & Gems', icon: Sparkles, color: '#FFD426', action: () => p.onOpenModal('LOTTERY') },
        { title: 'Gifts Hunt', desc: `${p.lobby.gifts} Gifts collected · Unlock Inferno`, icon: Gift, color: '#C084FC', action: () => p.onOpenModal('GIFTS_HUNT') },
        { title: 'Trophy Road', desc: `${p.profile.trophies} Trophies · ${getRankTier(p.profile.trophies)} Tier`, icon: Trophy, color: '#38BDF8', action: () => p.onOpenModal('TROPHY_ROAD') },
        { title: 'Daily Missions', desc: 'Earn XP, Coins, Gems & Gifts', icon: Award, color: '#2EE8A5', action: () => p.onOpenModal('MISSIONS') },
        { title: 'Redeem Gift Codes', desc: 'Try FRAGGO, FREESKIN, SOLARIS', icon: Check, color: '#FF7A1A', action: () => p.onOpenModal('GIFT_CODE') },
      ].map((ev) => (
        <button
          key={ev.title}
          type="button"
          onClick={ev.action}
          className="rounded-2xl border-2 bg-[#0B1E44] p-4 text-left flex items-center gap-3 hover:bg-[#10295a] transition-colors cursor-pointer"
          style={{ borderColor: `${ev.color}88` }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${ev.color}26` }}>
            <ev.icon className="w-6 h-6" style={{ color: ev.color }} />
          </div>
          <div>
            <div className="font-display font-black text-xl text-white">{ev.title}</div>
            <div className="text-xs text-sky-200/80">{ev.desc}</div>
          </div>
        </button>
      ))}
    </div>
  </TabShell>
);

export const ClubPanel: React.FC<SubTabProps> = (p) => {
  const ready = p.lobby.clubChestProgress >= p.lobby.clubChestMax && !p.lobby.clubChestClaimed;
  return (
    <TabShell title="Solaris Vanguard Club" onClose={p.onClose}>
      <div className="rounded-2xl border-2 border-[#FFD426]/50 bg-[#0B1E44] p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ChestSvg tier={ChestTier.GOLD} className="w-16 h-16" />
          <div>
            <div className="font-display font-black text-2xl text-[#FFD426]">Club Gold Chest</div>
            <div className="text-xs text-sky-200/80">
              {p.lobby.clubChestProgress} / {p.lobby.clubChestMax} Wins Contributed
            </div>
            <div className="mt-1.5 w-48 h-2.5 rounded-full bg-[#061028] overflow-hidden border border-white/15">
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] to-[#FFD426]"
                style={{ width: `${Math.min(100, (p.lobby.clubChestProgress / p.lobby.clubChestMax) * 100)}%` }}
              />
            </div>
          </div>
        </div>
        <FragButton
          variant={ready ? 'gold' : 'dark'}
          disabled={!ready}
          onClick={p.onClaimClubChest}
          className="px-5 py-2.5 text-base"
        >
          {p.lobby.clubChestClaimed ? 'Claimed' : ready ? 'Open Gold Chest' : 'In Progress'}
        </FragButton>
      </div>

      <div className="space-y-2">
        {CLUB_MEMBERS.map((m, idx) => {
          const hero = heroById(m.heroId);
          return (
            <div key={m.name} className="rounded-xl border border-white/15 bg-[#0B1E44] px-3 py-2 flex items-center gap-3">
              <div className="font-display font-black text-xl text-[#FFD426] w-6">#{idx + 1}</div>
              <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/20">
                <HeroImg src={hero.portraitSrc} alt={hero.name} className="w-full h-full" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm text-white">{m.name}</div>
                <div className="text-[11px] text-sky-300">{m.role} · +{m.contributed} wins</div>
              </div>
              <div className="font-display font-black text-lg text-[#FFD426] tabular-nums">🏆 {m.trophies}</div>
            </div>
          );
        })}
      </div>
    </TabShell>
  );
};

export const ProfilePanel: React.FC<SubTabProps> = (p) => {
  const [nameInput, setNameInput] = useState(p.lobby.playerName);
  return (
    <TabShell title="Pilot Profile & Stats" onClose={p.onClose}>
      <div className="rounded-2xl border-2 border-[#38BDF8]/40 bg-[#0B1E44] p-4 mb-4 flex flex-wrap items-center gap-4">
        <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#FFD426]">
          <HeroImg src={heroById(p.lobby.selectedHeroId).portraitSrc} alt="Pilot" className="w-full h-full" />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="text-[10px] font-black uppercase text-sky-300">Pilot Callsign</label>
          <div className="flex gap-2 mt-1">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value.slice(0, 16))}
              className="flex-1 rounded-xl border-2 border-white/20 bg-[#061028] px-3 py-1.5 font-bold text-white outline-none focus:border-[#38BDF8]"
            />
            <FragButton variant="blue" onClick={() => p.onRenamePlayer(nameInput)} className="px-4 py-1.5 text-sm">
              Save
            </FragButton>
          </div>
          <div className="text-xs text-[#FFD426] font-bold mt-1">{getRankTier(p.profile.trophies)} Rank · {p.profile.trophies} Trophies</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Matches', val: p.profile.matches },
          { label: 'Victories', val: p.profile.wins },
          { label: 'Total KOs', val: p.profile.totalElims },
          { label: 'Best Score', val: p.profile.bestScore },
        ].map((st) => (
          <div key={st.label} className="rounded-xl border border-white/15 bg-[#0B1E44] p-3 text-center">
            <div className="text-[10px] font-black uppercase text-sky-300">{st.label}</div>
            <div className="font-display font-black text-3xl text-white tabular-nums">{st.val}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <FragButton variant="orange" onClick={() => p.onOpenModal('GIFT_CODE')} className="px-4 py-2 text-sm flex items-center gap-2">
          <Gift className="w-4 h-4" /> Gift Codes
        </FragButton>
        <FragButton variant="purple" onClick={() => p.onOpenModal('FRIENDS')} className="px-4 py-2 text-sm flex items-center gap-2">
          <Users className="w-4 h-4" /> Friends
        </FragButton>
        <FragButton variant="dark" onClick={() => p.onOpenModal('SETTINGS')} className="px-4 py-2 text-sm flex items-center gap-2">
          <Settings className="w-4 h-4" /> Settings & Graphics
        </FragButton>
      </div>
    </TabShell>
  );
};
