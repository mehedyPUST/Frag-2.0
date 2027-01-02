import React, { useState } from 'react';
import {
  CHEST_TIERS,
  CLUB_MEMBERS,
  ChestTier,
  DAILY_DEALS,
  HEROES,
  HeroRoleClass,
  LobbyState,
  PlayerProfile,
  ROLE_META,
  getArenaForTrophies,
  getCardsNeededForLevel,
  getRankTier,
  heroById,
  todayKey,
} from '../data/fraggoModels';
import { BoxGraphic, FragButton, FragHeroCard, OutlinedFragText } from './FragPrimitives';
import { Gift, Shield, ShoppingBag, Sparkles, Trophy, Users } from 'lucide-react';

interface CommonProps {
  profile: PlayerProfile;
  lobby: LobbyState;
  onInspectHero: (heroId: string) => void;
}

export const ShopPanel: React.FC<
  CommonProps & {
    onBuyBox: (tier: ChestTier, currency: 'coins' | 'gems', cost: number) => void;
    onClaimFreeBox: () => void;
    onClaimDailyCrate: () => void;
    onBuyDeal: (dealId: string) => void;
    onExchangeGems: (gems: number, coins: number) => void;
  }
> = ({ profile, lobby, onBuyBox, onClaimFreeBox, onClaimDailyCrate, onBuyDeal, onExchangeGems }) => {
  const today = todayKey();
  const freeBoxReady = lobby.freeChestClaimedDate !== today;
  const dailyCrateReady = profile.dailyClaimedDate !== today;

  return (
    <div className="h-full overflow-y-auto frag-scroll p-4 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <OutlinedFragText md className="text-3xl text-[#FFD426] flex items-center gap-2">
            <ShoppingBag className="w-7 h-7 text-[#FFD426]" /> Solaris Shop
          </OutlinedFragText>
          <p className="text-xs text-sky-200/75">
            Open Common, Rare &amp; Legendary Boxes instantly or collect daily card deals.
          </p>
        </div>
      </div>

      {/* Daily Freebies */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border-2 border-[#38BDF8]/60 bg-gradient-to-br from-[#0E3A6E] to-[#0B1E44] p-4 flex items-center gap-4">
          <BoxGraphic tier="COMMON" size={68} glowing={freeBoxReady} />
          <div className="flex-1 min-w-0">
            <div className="font-display font-black italic text-xl text-white">DAILY FREE BOX</div>
            <div className="text-[11px] text-sky-200/80">Common Box · 50–100 Coins + Common Cards</div>
            <FragButton
              size="sm"
              variant={freeBoxReady ? 'green' : 'navy'}
              disabled={!freeBoxReady}
              shimmer={freeBoxReady}
              onClick={onClaimFreeBox}
              className="mt-2"
            >
              {freeBoxReady ? 'Open Free' : 'Claimed Today'}
            </FragButton>
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#FFD426]/60 bg-gradient-to-br from-[#5C3206] to-[#0B1E44] p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-[#FFD426]/20 border-2 border-[#FFD426] flex items-center justify-center shrink-0">
            <Gift className="w-9 h-9 text-[#FFD426]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-black italic text-xl text-white">LOGIN BONUS</div>
            <div className="text-[11px] text-amber-100/80">+120 Coins &amp; +10 Gems every day</div>
            <FragButton
              size="sm"
              variant={dailyCrateReady ? 'gold' : 'navy'}
              disabled={!dailyCrateReady}
              shimmer={dailyCrateReady}
              onClick={onClaimDailyCrate}
              className="mt-2"
            >
              {dailyCrateReady ? 'Claim Bonus' : 'Claimed Today'}
            </FragButton>
          </div>
        </div>
      </div>

      {/* 3-Tier Loot Boxes */}
      <div>
        <OutlinedFragText className="text-xl text-white mb-2 block">
          Reward Boxes · Instant Open
        </OutlinedFragText>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['COMMON', 'RARE', 'LEGENDARY'] as ChestTier[]).map((tier) => {
            const cfg = CHEST_TIERS[tier];
            const cost = tier === 'COMMON' ? 120 : tier === 'RARE' ? 28 : 65;
            const currency: 'coins' | 'gems' = tier === 'COMMON' ? 'coins' : 'gems';
            const canAfford = currency === 'coins' ? profile.coins >= cost : profile.gems >= cost;
            return (
              <div
                key={tier}
                className="rounded-2xl border-2 p-4 flex flex-col items-center text-center shadow-lg"
                style={{
                  borderColor: cfg.glowHex,
                  background: `linear-gradient(165deg, ${cfg.primaryHex}55, #0B1E44 75%)`,
                }}
              >
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-[#061028]"
                  style={{ background: cfg.glowHex }}
                >
                  {cfg.winStreakRequired === 1
                    ? '1 Win Streak'
                    : `${cfg.winStreakRequired} Wins in a Row`}{' '}
                  · {cfg.unlockLabel}
                </span>
                <div className="my-2">
                  <BoxGraphic tier={tier} size={86} glowing={tier === 'LEGENDARY'} />
                </div>
                <OutlinedFragText className="text-2xl text-white leading-none">
                  {cfg.title}
                </OutlinedFragText>
                <div className="text-[11px] font-semibold text-white/80 mt-1">
                  {cfg.dropSummary}
                </div>
                <FragButton
                  size="sm"
                  variant={tier === 'LEGENDARY' ? 'gold' : tier === 'RARE' ? 'cyan' : 'green'}
                  disabled={!canAfford}
                  shimmer={tier === 'LEGENDARY'}
                  onClick={() => onBuyBox(tier, currency, cost)}
                  className="mt-3 w-full"
                >
                  {currency === 'coins' ? `● ${cost}` : `◆ ${cost}`} · Open
                </FragButton>
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Hero Card Deals */}
      <div>
        <OutlinedFragText className="text-xl text-white mb-2 block">Daily Hero Cards</OutlinedFragText>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {DAILY_DEALS.map((deal) => {
            const hero = heroById(deal.heroId);
            const claimed = lobby.claimedDealIds.includes(deal.id);
            return (
              <div
                key={deal.id}
                className="rounded-xl border-2 border-[#0A142B] bg-[#0B1E44] overflow-hidden flex flex-col"
              >
                <div className="h-24 relative overflow-hidden">
                  <img
                    src={hero.portraitUrl}
                    alt={hero.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#061028]/90 text-[10px] font-black text-[#FFD426]">
                    ×{deal.amount}
                  </span>
                </div>
                <div className="p-2 flex-1 flex flex-col justify-between gap-2">
                  <div className="font-display font-black italic text-sm text-white truncate">
                    {hero.name}
                  </div>
                  <FragButton
                    size="sm"
                    variant={claimed ? 'navy' : 'gold'}
                    disabled={claimed || profile.coins < deal.costCoins}
                    onClick={() => onBuyDeal(deal.id)}
                    className="w-full"
                  >
                    {claimed ? 'Owned' : `● ${deal.costCoins}`}
                  </FragButton>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gem to Coin Exchange */}
      <div>
        <OutlinedFragText className="text-xl text-white mb-2 block">Coin Vault</OutlinedFragText>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { gems: 10, coins: 200 },
            { gems: 25, coins: 580 },
            { gems: 50, coins: 1300 },
          ].map((pack) => (
            <div
              key={pack.gems}
              className="rounded-xl border-2 border-amber-400/40 bg-[#0B1E44] p-3 flex items-center justify-between"
            >
              <div>
                <div className="font-display font-black italic text-xl text-[#FFD426]">
                  ● {pack.coins}
                </div>
                <div className="text-[10px] text-white/65">Instant coins</div>
              </div>
              <FragButton
                size="sm"
                variant="cyan"
                disabled={profile.gems < pack.gems}
                onClick={() => onExchangeGems(pack.gems, pack.coins)}
              >
                ◆ {pack.gems}
              </FragButton>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DeckPanel: React.FC<
  CommonProps & { onToggleDeckHero: (heroId: string) => void }
> = ({ profile, lobby, onInspectHero, onToggleDeckHero }) => {
  const [swapTarget, setSwapTarget] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto frag-scroll p-4 pb-24 space-y-4">
      <div>
        <OutlinedFragText md className="text-3xl text-[#22E5F6]">
          4-Hero Battle Deck
        </OutlinedFragText>
        <p className="text-xs text-sky-200/75">
          Tap a squad hero below, then pick a replacement — switch between all 4 live in combat.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {lobby.battleDeck.map((hid) => {
          const hero = heroById(hid);
          const lvl = profile.heroLevels[hid] ?? 1;
          const cards = lobby.heroCards[hid] ?? 0;
          const needed = getCardsNeededForLevel(lvl);
          return (
            <FragHeroCard
              key={hid}
              hero={hero}
              level={lvl}
              cards={cards}
              needed={needed}
              inDeck
              selected={swapTarget === hid}
              onClick={() => setSwapTarget(swapTarget === hid ? null : hid)}
            />
          );
        })}
      </div>

      <OutlinedFragText className="text-xl text-white block pt-2">
        {swapTarget ? `Swap ${heroById(swapTarget).name} With:` : 'All Available Heroes'}
      </OutlinedFragText>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {HEROES.map((hero) => {
          const inDeck = lobby.battleDeck.includes(hero.id);
          const lvl = profile.heroLevels[hero.id] ?? 1;
          const cards = lobby.heroCards[hero.id] ?? 0;
          const needed = getCardsNeededForLevel(lvl);
          return (
            <FragHeroCard
              key={hero.id}
              hero={hero}
              level={lvl}
              cards={cards}
              needed={needed}
              inDeck={inDeck}
              onClick={() => {
                if (swapTarget && !inDeck) {
                  onToggleDeckHero(`${swapTarget}::${hero.id}`);
                  setSwapTarget(null);
                } else {
                  onInspectHero(hero.id);
                }
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export const HeroesPanel: React.FC<CommonProps> = ({ profile, lobby, onInspectHero }) => {
  const [roleFilter, setRoleFilter] = useState<'ALL' | HeroRoleClass>('ALL');
  const filtered = roleFilter === 'ALL' ? HEROES : HEROES.filter((h) => h.role === roleFilter);

  return (
    <div className="h-full overflow-y-auto frag-scroll p-4 pb-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <OutlinedFragText md className="text-3xl text-[#FFD426]">
          Heroes Roster ({HEROES.length})
        </OutlinedFragText>
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'ASSAULT', 'TANK', 'SNIPER', 'SUPPORT', 'SPECIALIST', 'ENGINEER'] as const).map(
            (r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border cursor-pointer ${
                  roleFilter === r
                    ? 'bg-[#FFD426] text-[#061028] border-[#0A142B]'
                    : 'bg-[#0B1E44] text-white/80 border-sky-400/25'
                }`}
              >
                {r === 'ALL' ? 'All' : ROLE_META[r].label}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {filtered.map((hero) => (
          <FragHeroCard
            key={hero.id}
            hero={hero}
            level={profile.heroLevels[hero.id] ?? 1}
            cards={lobby.heroCards[hero.id] ?? 0}
            needed={getCardsNeededForLevel(profile.heroLevels[hero.id] ?? 1)}
            inDeck={lobby.battleDeck.includes(hero.id)}
            onClick={() => onInspectHero(hero.id)}
          />
        ))}
      </div>
    </div>
  );
};

export const EventsPanel: React.FC<{
  profile: PlayerProfile;
  lobby: LobbyState;
  onOpenModal: (modal: string) => void;
}> = ({ profile, lobby, onOpenModal }) => {
  return (
    <div className="h-full overflow-y-auto frag-scroll p-4 pb-24 space-y-4">
      <OutlinedFragText md className="text-3xl text-[#FF4DA6]">
        Live Events &amp; Rewards
      </OutlinedFragText>

      {/* Win Streak Box Event Banner */}
      <div className="rounded-2xl border-2 border-[#FFD426] bg-gradient-to-r from-[#5C220A] via-[#2B124C] to-[#0B1E44] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BoxGraphic tier="COMMON" size={56} />
          <BoxGraphic tier="RARE" size={64} />
          <BoxGraphic tier="LEGENDARY" size={74} glowing />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <div className="text-xs font-black uppercase tracking-widest text-[#FFD426]">
            Active Win-Streak Challenge · Current Streak: {profile.winStreak}
          </div>
          <OutlinedFragText className="text-2xl text-white">
            Win 3 In A Row For Legendary Box!
          </OutlinedFragText>
          <p className="text-xs text-white/80 mt-1">
            1 Win: Common Box (3H, 50–100c + Common) · 2 Wins: Rare Box (6H, 100–200c + Rare) · 3 Wins: Legendary Box (12H, 200–1000c + Legendary).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          {
            id: 'GIFTS_HUNT',
            title: 'Gifts Hunt',
            desc: `${lobby.gifts} Stars collected · Unlock Legendary Box`,
            accent: '#FF4DA6',
            icon: <Gift className="w-6 h-6" />,
          },
          {
            id: 'LOTTERY',
            title: 'Lucky Wheel',
            desc: 'Spin daily for up to 500 Coins or 30 Gems',
            accent: '#FFD426',
            icon: <Sparkles className="w-6 h-6" />,
          },
          {
            id: 'TROPHY_ROAD',
            title: 'Trophy Road',
            desc: `${profile.trophies} Trophies · ${getArenaForTrophies(profile.trophies).name}`,
            accent: '#38BDF8',
            icon: <Trophy className="w-6 h-6" />,
          },
          {
            id: 'MISSIONS',
            title: 'FRAG Pass & Quests',
            desc: `${lobby.seasonXp} Season XP · Claim boxes & coins`,
            accent: '#9AF21D',
            icon: <Shield className="w-6 h-6" />,
          },
        ].map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => onOpenModal(ev.id)}
            className="text-left rounded-xl border-2 bg-[#0B1E44] p-4 flex items-center gap-4 hover:brightness-110 transition cursor-pointer"
            style={{ borderColor: ev.accent }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${ev.accent}25`, color: ev.accent }}
            >
              {ev.icon}
            </div>
            <div>
              <OutlinedFragText className="text-xl text-white">{ev.title}</OutlinedFragText>
              <div className="text-xs text-white/75">{ev.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const ClubPanel: React.FC<{
  lobby: LobbyState;
  onClaimClubChest: () => void;
}> = ({ lobby, onClaimClubChest }) => {
  const pct = Math.min(100, Math.round((lobby.clubChestProgress / lobby.clubChestMax) * 100));
  const ready = lobby.clubChestProgress >= lobby.clubChestMax && !lobby.clubChestClaimed;

  return (
    <div className="h-full overflow-y-auto frag-scroll p-4 pb-24 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <OutlinedFragText md className="text-3xl text-[#2EE8A5] flex items-center gap-2">
            <Users className="w-7 h-7" /> Solaris Vanguard
          </OutlinedFragText>
          <p className="text-xs text-sky-200/75">Club Chest Progress: {lobby.clubChestProgress}/{lobby.clubChestMax} Wins</p>
        </div>
        <FragButton
          variant={ready ? 'gold' : 'navy'}
          disabled={!ready}
          shimmer={ready}
          onClick={onClaimClubChest}
        >
          {lobby.clubChestClaimed ? 'Claimed' : ready ? 'Open Club Box' : `${pct}% Ready`}
        </FragButton>
      </div>

      <div className="h-3 rounded-full bg-[#061028] border border-sky-400/30 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#2EE8A5] to-[#FFD426] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-2">
        {CLUB_MEMBERS.map((m) => {
          const hero = heroById(m.heroId);
          return (
            <div
              key={m.name}
              className="rounded-xl border border-sky-400/20 bg-[#0B1E44] px-3 py-2 flex items-center gap-3"
            >
              <img
                src={hero.portraitUrl}
                alt={m.name}
                className="w-10 h-10 rounded-lg object-cover object-top border border-white/25"
              />
              <div className="flex-1 min-w-0">
                <div className="font-display font-black italic text-lg text-white leading-tight">
                  {m.name}
                </div>
                <div className="text-[10px] text-sky-300/80 uppercase">{m.role}</div>
              </div>
              <div className="text-right">
                <div className="font-display font-black italic text-base text-[#FFD426]">
                  🏆 {m.trophies}
                </div>
                <div className="text-[10px] text-white/60">+{m.contributed} wins</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProfilePanel: React.FC<{
  profile: PlayerProfile;
  lobby: LobbyState;
  onSaveName: (name: string) => void;
  onOpenSettings: () => void;
}> = ({ profile, lobby, onSaveName, onOpenSettings }) => {
  const [nameInput, setNameInput] = useState(lobby.playerName);
  const arena = getArenaForTrophies(profile.trophies);
  const winRate =
    profile.matches > 0 ? Math.round((profile.wins / profile.matches) * 100) : 0;

  return (
    <div className="h-full overflow-y-auto frag-scroll p-4 pb-24 space-y-4">
      <div className="rounded-2xl border-2 border-[#38BDF8]/50 bg-[#0B1E44] p-4 flex flex-wrap items-center gap-4">
        <img
          src={heroById(lobby.selectedHeroId).portraitUrl}
          alt={lobby.playerName}
          className="w-20 h-20 rounded-xl object-cover object-top border-2 border-[#FFD426]"
        />
        <div className="flex-1 min-w-[200px]">
          <div className="text-xs font-bold uppercase text-sky-300 tracking-wider">
            {getRankTier(profile.trophies)} · {arena.name}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <input
              value={nameInput}
              maxLength={16}
              onChange={(e) => setNameInput(e.target.value)}
              className="bg-[#061028] border border-sky-400/40 rounded-lg px-3 py-1.5 text-white font-bold text-sm focus:outline-none focus:border-[#FFD426]"
            />
            <FragButton size="sm" variant="cyan" onClick={() => onSaveName(nameInput)}>
              Save
            </FragButton>
          </div>
        </div>
        <FragButton size="sm" variant="navy" onClick={onOpenSettings}>
          Settings
        </FragButton>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Trophies', value: profile.trophies, color: '#FFD426' },
          { label: 'Win Streak', value: profile.winStreak, color: '#FF7A1A' },
          { label: 'Matches / Wins', value: `${profile.matches} / ${profile.wins}`, color: '#2EE8A5' },
          { label: 'Win Rate', value: `${winRate}%`, color: '#22E5F6' },
          { label: 'Total KOs', value: profile.totalElims, color: '#FF4DA6' },
          { label: 'Best Score', value: profile.bestScore, color: '#C084FC' },
          { label: 'Gifts', value: lobby.gifts, color: '#FB923C' },
          { label: 'Season XP', value: lobby.seasonXp, color: '#9AF21D' },
        ].map((st) => (
          <div key={st.label} className="rounded-xl border border-sky-400/20 bg-[#0B1E44] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
              {st.label}
            </div>
            <div
              className="font-display font-black italic text-2xl tabular-nums mt-0.5"
              style={{ color: st.color }}
            >
              {st.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
