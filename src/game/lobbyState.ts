import { FRAGGO_HEROES, type FraggoHeroId } from './roster';

export type ChestTier = 'wood' | 'silver' | 'gold' | 'inferno';

export interface ChestSlot {
  slotIndex: number;
  id: string;
  tier: ChestTier;
  unlockDurationSec: number;
  unlockEndsAt: number | null; // epoch ms when unlocking completes, null if locked/idle
}

export interface ChestTierMeta {
  tier: ChestTier;
  name: string;
  unlockSec: number;
  gemSkipCost: number;
  coinsMin: number;
  coinsMax: number;
  gemsMin: number;
  gemsMax: number;
  cardsCount: number;
  giftsBonus: number;
  color: string;
  gradFrom: string;
  gradTo: string;
}

export const CHEST_META: Record<ChestTier, ChestTierMeta> = {
  wood: {
    tier: 'wood',
    name: 'Wooden Chest',
    unlockSec: 15,
    gemSkipCost: 5,
    coinsMin: 40,
    coinsMax: 90,
    gemsMin: 2,
    gemsMax: 6,
    cardsCount: 3,
    giftsBonus: 4,
    color: '#d97706',
    gradFrom: '#b45309',
    gradTo: '#451a03',
  },
  silver: {
    tier: 'silver',
    name: 'Silver Chest',
    unlockSec: 45,
    gemSkipCost: 12,
    coinsMin: 110,
    coinsMax: 190,
    gemsMin: 6,
    gemsMax: 12,
    cardsCount: 6,
    giftsBonus: 8,
    color: '#cbd5e1',
    gradFrom: '#94a3b8',
    gradTo: '#1e293b',
  },
  gold: {
    tier: 'gold',
    name: 'Gold Chest',
    unlockSec: 90,
    gemSkipCost: 22,
    coinsMin: 240,
    coinsMax: 380,
    gemsMin: 14,
    gemsMax: 24,
    cardsCount: 10,
    giftsBonus: 15,
    color: '#facc15',
    gradFrom: '#f59e0b',
    gradTo: '#713f12',
  },
  inferno: {
    tier: 'inferno',
    name: 'Inferno Chest',
    unlockSec: 120,
    gemSkipCost: 30,
    coinsMin: 420,
    coinsMax: 680,
    gemsMin: 25,
    gemsMax: 45,
    cardsCount: 16,
    giftsBonus: 30,
    color: '#f97316',
    gradFrom: '#ef4444',
    gradTo: '#450a0a',
  },
};

export interface ChestRewardRoll {
  tier: ChestTier;
  chestName: string;
  coins: number;
  gems: number;
  gifts: number;
  cards: { heroId: FraggoHeroId; amount: number }[];
}

export function rollChestReward(tier: ChestTier): ChestRewardRoll {
  const m = CHEST_META[tier];
  const coins = Math.round(m.coinsMin + Math.random() * (m.coinsMax - m.coinsMin));
  const gems = Math.round(m.gemsMin + Math.random() * (m.gemsMax - m.gemsMin));
  const pool = FRAGGO_HEROES.map((h) => h.id);
  const picks = new Map<FraggoHeroId, number>();
  const numStacks = tier === 'inferno' ? 3 : tier === 'gold' ? 3 : 2;
  let remaining = m.cardsCount;
  for (let i = 0; i < numStacks && remaining > 0; i++) {
    const heroId = pool[Math.floor(Math.random() * pool.length)];
    const amt = i === numStacks - 1 ? remaining : Math.max(1, Math.floor(remaining / (numStacks - i)));
    picks.set(heroId, (picks.get(heroId) ?? 0) + amt);
    remaining -= amt;
  }
  return {
    tier,
    chestName: m.name,
    coins,
    gems,
    gifts: m.giftsBonus,
    cards: Array.from(picks.entries()).map(([heroId, amount]) => ({ heroId, amount })),
  };
}

export interface TrophyMilestone {
  id: string;
  trophies: number;
  arena: string;
  label: string;
  coins?: number;
  gems?: number;
  chest?: ChestTier;
  gifts?: number;
}

export const TROPHY_ROAD: TrophyMilestone[] = [
  { id: 'tr_0', trophies: 0, arena: 'Arena 1', label: 'Starter Pack', coins: 100, gems: 10, chest: 'wood' },
  { id: 'tr_40', trophies: 40, arena: 'Arena 1', label: 'Rookie Vault', coins: 180, gems: 15, gifts: 10 },
  { id: 'tr_90', trophies: 90, arena: 'Arena 2', label: 'Silver Cache', chest: 'silver', coins: 150 },
  { id: 'tr_150', trophies: 150, arena: 'Arena 2', label: 'Striker Bonus', coins: 260, gems: 25, gifts: 18 },
  { id: 'tr_220', trophies: 220, arena: 'Arena 3', label: 'Gold Crate', chest: 'gold', gems: 20 },
  { id: 'tr_320', trophies: 320, arena: 'Arena 4', label: 'Elite Bounty', coins: 400, gems: 35, gifts: 28 },
  { id: 'tr_450', trophies: 450, arena: 'Arena 5', label: 'Inferno Vault', chest: 'inferno', gems: 40 },
  { id: 'tr_600', trophies: 600, arena: 'Champion', label: 'Champion Crown', coins: 800, gems: 75, chest: 'inferno' },
];

export interface GiftsHuntTier {
  id: string;
  giftsRequired: number;
  label: string;
  coins?: number;
  gems?: number;
  chest?: ChestTier;
  cardHero?: FraggoHeroId;
  cardAmount?: number;
}

export const GIFTS_HUNT_TIERS: GiftsHuntTier[] = [
  { id: 'gh_1', giftsRequired: 10, label: '150 Coins', coins: 150 },
  { id: 'gh_2', giftsRequired: 25, label: 'Wooden Chest', chest: 'wood' },
  { id: 'gh_3', giftsRequired: 45, label: 'RANGER ×6 Cards', cardHero: 'ranger', cardAmount: 6 },
  { id: 'gh_4', giftsRequired: 70, label: 'Silver Chest', chest: 'silver' },
  { id: 'gh_5', giftsRequired: 100, label: '25 Gems', gems: 25 },
  { id: 'gh_6', giftsRequired: 140, label: 'Gold Chest', chest: 'gold' },
  { id: 'gh_7', giftsRequired: 185, label: 'VEX ×8 Cards', cardHero: 'vex', cardAmount: 8 },
  { id: 'gh_8', giftsRequired: 240, label: 'Inferno Chest', chest: 'inferno', gems: 35 },
];

export interface SeasonPassTier {
  id: string;
  xpRequired: number;
  label: string;
  coins?: number;
  gems?: number;
  chest?: ChestTier;
  gifts?: number;
}

export const SEASON_PASS_TIERS: SeasonPassTier[] = [
  { id: 'sp_1', xpRequired: 100, label: '120 Coins', coins: 120, gifts: 6 },
  { id: 'sp_2', xpRequired: 250, label: 'Silver Chest', chest: 'silver' },
  { id: 'sp_3', xpRequired: 450, label: '20 Gems', gems: 20, gifts: 10 },
  { id: 'sp_4', xpRequired: 700, label: 'Gold Chest', chest: 'gold' },
  { id: 'sp_5', xpRequired: 1000, label: '350 Coins + 18 Gifts', coins: 350, gifts: 18 },
  { id: 'sp_6', xpRequired: 1400, label: 'Inferno Chest', chest: 'inferno', gems: 30 },
];

export interface LobbyState {
  battleDeck: FraggoHeroId[]; // Always 4 active heroes
  chestSlots: (ChestSlot | null)[]; // Always 4 slots
  heroCards: Record<FraggoHeroId, number>;
  gifts: number;
  claimedGiftsTiers: string[];
  claimedTrophyTiers: string[];
  seasonXp: number;
  claimedSeasonTiers: string[];
  freeChestClaimedDate: string;
  claimedDealIds: string[];
  clubChestProgress: number;
  clubChestMax: number;
  clubChestClaimed: boolean;
  lastRewardedMatchCount: number;
  playerName: string;
}

const LOBBY_STORAGE_KEY = 'fraggo_lobby_v1';

export function getCardsNeededForLevel(level: number): number {
  return 4 + (level - 1) * 4;
}

export function defaultLobbyState(): LobbyState {
  const now = Date.now();
  return {
    battleDeck: ['longshot', 'drcrow', 'andrometa', 'ronin'],
    chestSlots: [
      {
        slotIndex: 0,
        id: `chest_init_0_${now}`,
        tier: 'wood',
        unlockDurationSec: CHEST_META.wood.unlockSec,
        unlockEndsAt: now - 1000, // Ready to open immediately on first visit!
      },
      {
        slotIndex: 1,
        id: `chest_init_1_${now}`,
        tier: 'silver',
        unlockDurationSec: CHEST_META.silver.unlockSec,
        unlockEndsAt: null,
      },
      null,
      null,
    ],
    heroCards: {
      longshot: 5,
      drcrow: 5,
      andrometa: 6,
      ronin: 4,
      ranger: 6,
      titan: 4,
      vex: 3,
      luna: 5,
      bolt: 3,
      drake: 2,
    },
    gifts: 14,
    claimedGiftsTiers: [],
    claimedTrophyTiers: [],
    seasonXp: 140,
    claimedSeasonTiers: [],
    freeChestClaimedDate: '',
    claimedDealIds: [],
    clubChestProgress: 24,
    clubChestMax: 50,
    clubChestClaimed: false,
    lastRewardedMatchCount: 0,
    playerName: 'Pilot',
  };
}

export function loadLobbyState(): LobbyState {
  try {
    const raw = localStorage.getItem(LOBBY_STORAGE_KEY);
    if (!raw) return defaultLobbyState();
    const parsed = JSON.parse(raw) as Partial<LobbyState>;
    const def = defaultLobbyState();
    const validIds = new Set<FraggoHeroId>(FRAGGO_HEROES.map((h) => h.id));

    let deck = Array.isArray(parsed.battleDeck)
      ? parsed.battleDeck.filter((id): id is FraggoHeroId => validIds.has(id))
      : def.battleDeck;
    deck = Array.from(new Set(deck));
    for (const h of FRAGGO_HEROES) {
      if (deck.length >= 4) break;
      if (!deck.includes(h.id)) deck.push(h.id);
    }
    deck = deck.slice(0, 4);

    const chestSlots: (ChestSlot | null)[] = [0, 1, 2, 3].map((i) => {
      const slot = parsed.chestSlots?.[i];
      if (!slot || !CHEST_META[slot.tier]) return null;
      return {
        slotIndex: i,
        id: slot.id || `chest_${i}_${Date.now()}`,
        tier: slot.tier,
        unlockDurationSec: CHEST_META[slot.tier].unlockSec,
        unlockEndsAt: typeof slot.unlockEndsAt === 'number' ? slot.unlockEndsAt : null,
      };
    });

    return {
      battleDeck: deck,
      chestSlots,
      heroCards: {
        longshot: parsed.heroCards?.longshot ?? def.heroCards.longshot,
        drcrow: parsed.heroCards?.drcrow ?? def.heroCards.drcrow,
        andrometa: parsed.heroCards?.andrometa ?? def.heroCards.andrometa,
        ronin: parsed.heroCards?.ronin ?? def.heroCards.ronin,
        ranger: parsed.heroCards?.ranger ?? def.heroCards.ranger,
        titan: parsed.heroCards?.titan ?? def.heroCards.titan,
        vex: parsed.heroCards?.vex ?? def.heroCards.vex,
        luna: parsed.heroCards?.luna ?? def.heroCards.luna,
        bolt: parsed.heroCards?.bolt ?? def.heroCards.bolt,
        drake: parsed.heroCards?.drake ?? def.heroCards.drake,
      },
      gifts: typeof parsed.gifts === 'number' ? parsed.gifts : def.gifts,
      claimedGiftsTiers: Array.isArray(parsed.claimedGiftsTiers) ? parsed.claimedGiftsTiers : [],
      claimedTrophyTiers: Array.isArray(parsed.claimedTrophyTiers) ? parsed.claimedTrophyTiers : [],
      seasonXp: typeof parsed.seasonXp === 'number' ? parsed.seasonXp : def.seasonXp,
      claimedSeasonTiers: Array.isArray(parsed.claimedSeasonTiers) ? parsed.claimedSeasonTiers : [],
      freeChestClaimedDate: typeof parsed.freeChestClaimedDate === 'string' ? parsed.freeChestClaimedDate : '',
      claimedDealIds: Array.isArray(parsed.claimedDealIds) ? parsed.claimedDealIds : [],
      clubChestProgress: typeof parsed.clubChestProgress === 'number' ? parsed.clubChestProgress : def.clubChestProgress,
      clubChestMax: def.clubChestMax,
      clubChestClaimed: Boolean(parsed.clubChestClaimed),
      lastRewardedMatchCount: typeof parsed.lastRewardedMatchCount === 'number' ? parsed.lastRewardedMatchCount : 0,
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName.trim() : 'Pilot',
    };
  } catch {
    return defaultLobbyState();
  }
}

export function saveLobbyState(s: LobbyState): void {
  try {
    localStorage.setItem(LOBBY_STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}

export function getArenaForTrophies(trophies: number): { name: string; tierNum: number; nextAt: number } {
  if (trophies >= 600) return { name: 'Champion League', tierNum: 6, nextAt: 1000 };
  if (trophies >= 450) return { name: 'Inferno Arena', tierNum: 5, nextAt: 600 };
  if (trophies >= 320) return { name: 'Cyber Dome', tierNum: 4, nextAt: 450 };
  if (trophies >= 220) return { name: 'Sky Citadel', tierNum: 3, nextAt: 320 };
  if (trophies >= 90) return { name: 'Solaris Ring', tierNum: 2, nextAt: 220 };
  return { name: 'Training Yard', tierNum: 1, nextAt: 90 };
}

export function createChestInEmptySlot(
  slots: (ChestSlot | null)[],
  tier: ChestTier
): (ChestSlot | null)[] {
  const idx = slots.findIndex((s) => s === null);
  if (idx === -1) return slots;
  const next = [...slots];
  next[idx] = {
    slotIndex: idx,
    id: `chest_${tier}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tier,
    unlockDurationSec: CHEST_META[tier].unlockSec,
    unlockEndsAt: null,
  };
  return next;
}
