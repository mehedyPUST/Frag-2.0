export type Team = 'BLUE' | 'RED';

export type CardRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export type HeroRoleClass =
  | 'ASSAULT'
  | 'TANK'
  | 'SNIPER'
  | 'SUPPORT'
  | 'SPECIALIST'
  | 'ENGINEER';

export type AbilityIconType = 'FLAME' | 'SHIELD' | 'CROSSHAIR' | 'HEART' | 'ZAP' | 'WRENCH';

export type MatchMode = 'CLASSIC' | 'SUDDEN_DEATH' | 'DUEL_1V1' | 'PRACTICE';

export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export type CameraMode = 'THIRD' | 'FIRST';

export type LobbyNavTab = 'HOME' | 'SHOP' | 'DECK' | 'HEROES' | 'EVENTS' | 'CLUB' | 'PROFILE';

/**
 * 3-tier Win-Streak Reward Box System:
 * - COMMON Box:    1 match win      | 3h open time  | 50-100 Coins   + Common Cards
 * - RARE Box:      2 wins in a row  | 6h open time  | 100-200 Coins  + Rare Cards
 * - LEGENDARY Box: 3 wins in a row  | 12h open time | 200-1000 Coins + Legendary Cards
 */
export type ChestTier = 'COMMON' | 'RARE' | 'LEGENDARY';

export interface ChestTierConfig {
  id: ChestTier;
  title: string;
  shortTitle: string;
  rarityLabel: string;
  winStreakRequired: number;
  unlockSec: number;
  unlockLabel: string;
  gemSkipCost: number;
  coinsMin: number;
  coinsMax: number;
  gemsMin: number;
  gemsMax: number;
  cardStacks: number;
  cardsMin: number;
  cardsMax: number;
  giftsBonus: number;
  primaryHex: string;
  secondaryHex: string;
  bandHex: string;
  glowHex: string;
  cardPoolRarities: CardRarity[];
  dropSummary: string;
}

export const CHEST_TIERS: Record<ChestTier, ChestTierConfig> = {
  COMMON: {
    id: 'COMMON',
    title: 'Common Box',
    shortTitle: 'COMMON',
    rarityLabel: 'COMMON',
    winStreakRequired: 1,
    unlockSec: 3 * 3600, // 3 hours
    unlockLabel: '3H',
    gemSkipCost: 15,
    coinsMin: 50,
    coinsMax: 100,
    gemsMin: 2,
    gemsMax: 6,
    cardStacks: 2,
    cardsMin: 3,
    cardsMax: 6,
    giftsBonus: 5,
    primaryHex: '#0284C7',
    secondaryHex: '#38BDF8',
    bandHex: '#0C4A6E',
    glowHex: '#38BDF8',
    cardPoolRarities: ['COMMON'],
    dropSummary: '50–100 Coins · Common Cards',
  },
  RARE: {
    id: 'RARE',
    title: 'Rare Box',
    shortTitle: 'RARE',
    rarityLabel: 'RARE',
    winStreakRequired: 2,
    unlockSec: 6 * 3600, // 6 hours
    unlockLabel: '6H',
    gemSkipCost: 30,
    coinsMin: 100,
    coinsMax: 200,
    gemsMin: 8,
    gemsMax: 16,
    cardStacks: 2,
    cardsMin: 5,
    cardsMax: 9,
    giftsBonus: 12,
    primaryHex: '#7C3AED',
    secondaryHex: '#22D3EE',
    bandHex: '#3B0764',
    glowHex: '#22D3EE',
    cardPoolRarities: ['RARE', 'EPIC'],
    dropSummary: '100–200 Coins · Rare Cards',
  },
  LEGENDARY: {
    id: 'LEGENDARY',
    title: 'Legendary Box',
    shortTitle: 'LEGENDARY',
    rarityLabel: 'LEGENDARY',
    winStreakRequired: 3,
    unlockSec: 12 * 3600, // 12 hours
    unlockLabel: '12H',
    gemSkipCost: 55,
    coinsMin: 200,
    coinsMax: 1000,
    gemsMin: 20,
    gemsMax: 45,
    cardStacks: 3,
    cardsMin: 8,
    cardsMax: 14,
    giftsBonus: 25,
    primaryHex: '#EA580C',
    secondaryHex: '#FACC15',
    bandHex: '#78350F',
    glowHex: '#FFD426',
    cardPoolRarities: ['LEGENDARY'],
    dropSummary: '200–1000 Coins · Legendary Cards',
  },
};

export const RARITY_COLOR: Record<CardRarity, string> = {
  COMMON: '#38BDF8',
  RARE: '#22D3EE',
  EPIC: '#C084FC',
  LEGENDARY: '#FACC15',
};

export const ROLE_META: Record<HeroRoleClass, { label: string; hex: string }> = {
  ASSAULT: { label: 'Assault', hex: '#FACC15' },
  TANK: { label: 'Tank', hex: '#EF4444' },
  SNIPER: { label: 'Sniper', hex: '#C084FC' },
  SUPPORT: { label: 'Support', hex: '#22D3EE' },
  SPECIALIST: { label: 'Specialist', hex: '#3B82F6' },
  ENGINEER: { label: 'Engineer', hex: '#A855F7' },
};

export const MATCH_MODE_META: Record<MatchMode, { label: string; subtitle: string; accent: string }> = {
  CLASSIC: { label: 'Classic', subtitle: '4v4 Arena · Bunkers & Core', accent: '#38BDF8' },
  SUDDEN_DEATH: { label: '2x Mayhem', subtitle: 'Double Damage & Speed', accent: '#FFD426' },
  DUEL_1V1: { label: '1v1 Duel', subtitle: 'Room Code · First to 5 KOs', accent: '#FF4DA6' },
  PRACTICE: { label: 'Practice', subtitle: 'Solo Target Range', accent: '#2EE8A5' },
};

export type HeroBodyBuild = 'ATHLETIC_MALE' | 'ATHLETIC_FEMALE' | 'SLIM_FEMALE' | 'HEAVY_CYBORG';

export type HeroHeadgear =
  | 'LONGSHOT_GOGGLES'
  | 'PLAGUE_HAT'
  | 'SHORT_BOB_PINK'
  | 'KASA_HAT_ONI'
  | 'DREADS_SHADES'
  | 'CYBORG_MOHAWK'
  | 'ELF_HIGH_BUN'
  | 'MEDIC_HEADSET'
  | 'SPIKY_WING_ANIME'
  | 'SHADOW_HOOD';

export type HeroWeaponStyle =
  | 'RAIL_SNIPER'
  | 'PLAGUE_LAUNCHER'
  | 'PLASMA_PISTOL'
  | 'KATANA'
  | 'ASSAULT_RIFLE'
  | 'ROTARY_CANNON'
  | 'STEALTH_SNIPER'
  | 'MED_BLASTER'
  | 'VOLT_CANNON'
  | 'TECH_CARBINE';

export interface HeroVisualConfig {
  bodyBuild: HeroBodyBuild;
  headgear: HeroHeadgear;
  weaponStyle: HeroWeaponStyle;
  skinColor: number;
  hairColor: number;
  hairHighlightColor: number;
  irisColor: number;
  pantsColor: number;
  bootColor: number;
  trimColor: number;
  glowColor: number;
  hasMask?: boolean;
}

export interface HeroSpec {
  id: string;
  name: string;
  tagline: string;
  role: HeroRoleClass;
  rarity: CardRarity;
  bio: string;
  weaponName: string;
  weaponType: string;
  abilityName: string;
  abilityDesc: string;
  abilityIcon: AbilityIconType;
  ultimateName: string;
  ultimateDesc: string;
  maxHp: number;
  speed: number;
  fireRate: number;
  damage: number;
  spread: number;
  range: number;
  magSize: number;
  reloadTime: number;
  abilityCooldown: number;
  projectileSpeed: number; // 0 = hitscan
  splashRadius: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  gradFrom: string;
  gradTo: string;
  portraitUrl: string;
  artUrl: string;
  scopeType: 'none' | 'reddot' | 'scope';
  visual: HeroVisualConfig;
}

export interface HeroSkinDef {
  id: string;
  name: string;
  rarity: CardRarity;
  auraHex: string;
  tintHex: string | null;
  unlockType: 'free' | 'coins' | 'gems' | 'code';
  cost?: number;
  codeName?: string;
}

export interface GiftCodeDef {
  code: string;
  label: string;
  coins: number;
  gems: number;
  skinHeroId?: string;
  skinId?: string;
}

export interface ObstacleRect {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  style: 'platform' | 'cover' | 'pillar' | 'wall' | 'house';
}

export interface JumpPadDef {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface MissionDef {
  id: string;
  title: string;
  goal: number;
  coins: number;
  gems: number;
  gifts: number;
  xp: number;
  currentValue: (p: PlayerProfile) => number;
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

export interface GiftsHuntTier {
  id: string;
  giftsRequired: number;
  label: string;
  coins?: number;
  gems?: number;
  chest?: ChestTier;
  cardHero?: string;
  cardAmount?: number;
}

export interface SeasonPassTier {
  id: string;
  xpRequired: number;
  label: string;
  coins?: number;
  gems?: number;
  chest?: ChestTier;
  gifts?: number;
}

export interface DailyDealDef {
  id: string;
  heroId: string;
  amount: number;
  costCoins: number;
}

export interface ClubMember {
  name: string;
  role: string;
  trophies: number;
  heroId: string;
  contributed: number;
}

export interface LotterySlice {
  label: string;
  coins: number;
  gems: number;
  colorHex: string;
}

export interface FriendEntry {
  name: string;
  heroId: string;
  trophies: number;
  online: boolean;
}

export interface ChestSlot {
  slotIndex: number;
  id: string;
  tier: ChestTier;
  unlockDurationSec: number;
  unlockEndsAtMs: number | null;
}

export interface ChestRewardRoll {
  tier: ChestTier;
  chestName: string;
  coins: number;
  gems: number;
  gifts: number;
  cards: Array<{ heroId: string; amount: number; rarity: CardRarity }>;
}

export interface PlayerProfile {
  trophies: number;
  coins: number;
  gems: number;
  bestScore: number;
  wins: number;
  winStreak: number; // 0 -> next win gives Common, 1 -> next win gives Rare, 2 -> next win gives Legendary
  matches: number;
  totalElims: number;
  dailyClaimedDate: string;
  heroLevels: Record<string, number>;
  unlockedSkins: Record<string, string[]>;
  equippedSkins: Record<string, string>;
  redeemedCodes: string[];
}

export interface LobbyState {
  battleDeck: string[];
  selectedHeroId: string;
  chestSlots: Array<ChestSlot | null>;
  heroCards: Record<string, number>;
  gifts: number;
  claimedGiftsTiers: string[];
  claimedTrophyTiers: string[];
  seasonXp: number;
  claimedSeasonTiers: string[];
  claimedMissions: string[];
  freeChestClaimedDate: string;
  claimedDealIds: string[];
  clubChestProgress: number;
  clubChestMax: number;
  clubChestClaimed: boolean;
  playerName: string;
  lotteryFreeUsedDate: string;
  piggyClaimedCount: number;
  friends: FriendEntry[];
  muted: boolean;
  autoFire: boolean;
  cameraMode: CameraMode;
  sensitivity: number;
}

export interface StoredDuelRoom {
  roomId: string;
  password: string;
  hostName: string;
  hostHeroId: string;
  guestName?: string;
  guestHeroId?: string;
  started?: boolean;
  roleIsHost: boolean;
}

export interface MatchHistoryRecord {
  id: number;
  mode: string;
  heroId: string;
  victory: boolean;
  blueScore: number;
  redScore: number;
  kills: number;
  deaths: number;
  damage: number;
  coinsEarned: number;
  gemsEarned: number;
  trophiesDelta: number;
  chestEarned: ChestTier | null;
  playedAtMs: number;
}

export interface ActiveMatchConfig {
  mode: MatchMode;
  playerHeroId: string;
  squadHeroIds: string[];
  duelRivalHeroId?: string;
}

export interface ArenaMatchResult {
  victory: boolean;
  blueScore: number;
  redScore: number;
  blueKills: number;
  redKills: number;
  playerKills: number;
  playerDeaths: number;
  playerDamage: number;
  bunkersDestroyed: number;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  rewardTrophies: number;
  giftsEarned: number;
  chestEarned: ChestTier | null;
  newWinStreak?: number;
}

export const ARENA_HALF_W = 30;
export const ARENA_HALF_L = 48;
export const MATCH_DURATION_SEC = 180;
export const SCORE_ELIM = 150;
export const SCORE_BUNKER = 400;
export const SCORE_CORE = 1000;

export const HEROES: HeroSpec[] = [
  {
    id: 'longshot',
    name: 'LONGSHOT',
    tagline: 'Skyline Rail Sniper',
    role: 'SNIPER',
    rarity: 'LEGENDARY',
    bio: 'Sharp-eyed marksman with slicked silver hair, glowing cyan tactical goggles, a gold-trimmed cobalt trench coat, and an Apex scoped rail sniper rifle.',
    weaponName: 'Apex Rail Sniper',
    weaponType: 'Precision Rail Rifle',
    abilityName: 'Piercing Lock',
    abilityDesc: 'Fires a high-velocity cyan rail bolt straight through enemy armor.',
    abilityIcon: 'CROSSHAIR',
    ultimateName: 'Deadeye Barrage',
    ultimateDesc: 'Unleashes a precision triple-beam rail volley across the arena.',
    maxHp: 370, speed: 10.9, fireRate: 1.55, damage: 68, spread: 0.004,
    range: 128, magSize: 6, reloadTime: 1.4, abilityCooldown: 5.8,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: '#0B74FF', secondaryColor: '#1F2737', accentColor: '#FACC15',
    gradFrom: '#2563EB', gradTo: '#082F6B',
    portraitUrl: '/assets/fraggo/hero_longshot.png',
    artUrl: '/assets/fraggo/hero_longshot_art.png',
    scopeType: 'scope',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'LONGSHOT_GOGGLES', weaponStyle: 'RAIL_SNIPER',
      skinColor: 0xe3a47d, hairColor: 0xe2e8f0, hairHighlightColor: 0xffffff, irisColor: 0x0ea5e9,
      pantsColor: 0x1e2433, bootColor: 0x0b74ff, trimColor: 0xfacc15, glowColor: 0x00b4ff,
    },
  },
  {
    id: 'drcrow',
    name: 'DR. CROW',
    tagline: 'Plague Alchemy Specialist',
    role: 'SPECIALIST',
    rarity: 'EPIC',
    bio: 'Masked alchemist wearing a wide-brimmed plague hat, bone-white beak mask, glowing violet optics, and a purple-trimmed coat carrying volatile toxic vials.',
    weaponName: 'Plague Vaporizer',
    weaponType: 'Alchemical Blaster',
    abilityName: 'Toxic Flask',
    abilityDesc: 'Shatters a volatile purple vial that blasts and knocks back nearby foes.',
    abilityIcon: 'ZAP',
    ultimateName: 'Violet Miasma',
    ultimateDesc: 'Triggers a massive violet alchemy nova damaging enemies and restoring HP.',
    maxHp: 420, speed: 10.8, fireRate: 3.6, damage: 34, spread: 0.03,
    range: 74, magSize: 18, reloadTime: 1.3, abilityCooldown: 6.2,
    projectileSpeed: 42, splashRadius: 3.8,
    primaryColor: '#211932', secondaryColor: '#7E22CE', accentColor: '#D946EF',
    gradFrom: '#7E22CE', gradTo: '#1A1038',
    portraitUrl: '/assets/fraggo/hero_drcrow.png',
    artUrl: '/assets/fraggo/hero_drcrow_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'PLAGUE_HAT', weaponStyle: 'PLAGUE_LAUNCHER',
      skinColor: 0x1b1626, hairColor: 0x1b1626, hairHighlightColor: 0x6b21a8, irisColor: 0xe879f9,
      pantsColor: 0x171324, bootColor: 0x3e2723, trimColor: 0xa855f7, glowColor: 0xd946ef, hasMask: true,
    },
  },
  {
    id: 'andrometa',
    name: 'ANDROMETA',
    tagline: 'Starlight Cyber Striker',
    role: 'ASSAULT',
    rarity: 'RARE',
    bio: 'Agile pearl-white and hot-pink cyber fighter sporting a short white-silver bob with a neon pink streak, glowing blue eyes, and a rapid plasma blaster.',
    weaponName: 'Nova Plasma Pistol',
    weaponType: 'Rapid Energy Sidearm',
    abilityName: 'Phase Surge',
    abilityDesc: 'Dashes forward in a sleek cyan-pink surge while recovering health.',
    abilityIcon: 'FLAME',
    ultimateName: 'Supernova Drive',
    ultimateDesc: 'Overcharges fire rate, speed, and armor with a radiant starlight burst.',
    maxHp: 405, speed: 11.8, fireRate: 6.2, damage: 25, spread: 0.025,
    range: 76, magSize: 26, reloadTime: 1.15, abilityCooldown: 5.0,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: '#F8FAFC', secondaryColor: '#1E1B2E', accentColor: '#F43F8E',
    gradFrom: '#EC4899', gradTo: '#1E1B4B',
    portraitUrl: '/assets/fraggo/hero_andrometa.png',
    artUrl: '/assets/fraggo/hero_andrometa_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'SLIM_FEMALE', headgear: 'SHORT_BOB_PINK', weaponStyle: 'PLASMA_PISTOL',
      skinColor: 0xe6ac8a, hairColor: 0xf1f5f9, hairHighlightColor: 0xf43f8e, irisColor: 0x38bdf8,
      pantsColor: 0x1d1a2d, bootColor: 0xf8fafc, trimColor: 0xf43f8e, glowColor: 0x22d3ee,
    },
  },
  {
    id: 'ronin',
    name: 'RONIN',
    tagline: 'Crimson Blade Sentinel',
    role: 'TANK',
    rarity: 'LEGENDARY',
    bio: 'Armored cyber-samurai crowned with a wide gold-rimmed kasa hat and flowing crimson ribbon, gold oni mask, red neck scarf, and razor shockwave katana.',
    weaponName: 'Crimson Katana',
    weaponType: 'Shockwave Blade',
    abilityName: 'Blade Gale',
    abilityDesc: 'Cleaves forward with a fierce crimson shockwave launching enemies back.',
    abilityIcon: 'SHIELD',
    ultimateName: 'Dragon Tempest',
    ultimateDesc: 'Gains heavy samurai armor, heals HP, and unleashes a massive crimson slash wave.',
    maxHp: 640, speed: 11.5, fireRate: 2.8, damage: 46, spread: 0.04,
    range: 42, magSize: 12, reloadTime: 1.0, abilityCooldown: 5.5,
    projectileSpeed: 48, splashRadius: 4.2,
    primaryColor: '#DC2626', secondaryColor: '#181822', accentColor: '#FACC15',
    gradFrom: '#DC2626', gradTo: '#450A0A',
    portraitUrl: '/assets/fraggo/hero_ronin.png',
    artUrl: '/assets/fraggo/hero_ronin_art.png',
    scopeType: 'none',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'KASA_HAT_ONI', weaponStyle: 'KATANA',
      skinColor: 0xc78e6b, hairColor: 0x1e1b24, hairHighlightColor: 0xdc2626, irisColor: 0xf5d0fe,
      pantsColor: 0x171721, bootColor: 0xb91c1c, trimColor: 0xfacc15, glowColor: 0xef4444, hasMask: true,
    },
  },
  {
    id: 'ranger',
    name: 'RANGER',
    tagline: 'Tactical Street Striker',
    role: 'ASSAULT',
    rarity: 'COMMON',
    bio: 'Stylish street-tactical frontliner with swept dreadlocks, amber sunglasses, a bright yellow jacket over a black turtleneck, cyan pendant, and Flame Dash.',
    weaponName: 'Viper Assault Rifle',
    weaponType: 'Rapid Tactical Rifle',
    abilityName: 'Flame Dash',
    abilityDesc: 'Ignites forward in a fiery burst, dodging shots and restoring 90 HP.',
    abilityIcon: 'FLAME',
    ultimateName: 'Blazing Salvo',
    ultimateDesc: 'Overheats rifle for 5s with faster fire rate, speed boost, and fiery aura.',
    maxHp: 413, speed: 11.4, fireRate: 7.5, damage: 20, spread: 0.03,
    range: 70, magSize: 30, reloadTime: 1.25, abilityCooldown: 5.0,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: '#FACC15', secondaryColor: '#18181B', accentColor: '#22D3EE',
    gradFrom: '#FACC15', gradTo: '#92400E',
    portraitUrl: '/assets/fraggo/hero_ranger.png',
    artUrl: '/assets/fraggo/hero_ranger_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'DREADS_SHADES', weaponStyle: 'ASSAULT_RIFLE',
      skinColor: 0xa9714e, hairColor: 0x3e2f28, hairHighlightColor: 0x5d463b, irisColor: 0xd97706,
      pantsColor: 0x18181b, bootColor: 0x27272a, trimColor: 0x22d3ee, glowColor: 0x00e5ff,
    },
  },
  {
    id: 'titan',
    name: 'TITAN',
    tagline: 'Crimson Cyber Juggernaut',
    role: 'TANK',
    rarity: 'EPIC',
    bio: 'Towering cyborg heavy featuring a cybernetic mohawk ridge, glowing amber eyes, bare muscular arms, and ribbed crimson-and-gunmetal siege armor.',
    weaponName: 'Siege Riot Cannon',
    weaponType: 'Heavy Rotary Cannon',
    abilityName: 'Shield Smash',
    abilityDesc: 'Raises heavy armor and slams forward with a shockwave knocking enemies back.',
    abilityIcon: 'SHIELD',
    ultimateName: 'Juggernaut Rampage',
    ultimateDesc: 'Gains massive iron armor, heals 200 HP, and unleashes a seismic slam.',
    maxHp: 775, speed: 9.2, fireRate: 2.1, damage: 44, spread: 0.05,
    range: 36, magSize: 10, reloadTime: 1.35, abilityCooldown: 6.0,
    projectileSpeed: 36, splashRadius: 4.6,
    primaryColor: '#991B1B', secondaryColor: '#1F242D', accentColor: '#FB923C',
    gradFrom: '#B91C1C', gradTo: '#2E0B0B',
    portraitUrl: '/assets/fraggo/hero_titan.png',
    artUrl: '/assets/fraggo/hero_titan_art.png',
    scopeType: 'none',
    visual: {
      bodyBuild: 'HEAVY_CYBORG', headgear: 'CYBORG_MOHAWK', weaponStyle: 'ROTARY_CANNON',
      skinColor: 0xd0a396, hairColor: 0x241e20, hairHighlightColor: 0x991b1b, irisColor: 0xfb923c,
      pantsColor: 0x1f242d, bootColor: 0x2b1111, trimColor: 0x94a3b8, glowColor: 0xfb923c,
    },
  },
  {
    id: 'vex',
    name: 'VEX',
    tagline: 'Phantom Cyber-Elf Sniper',
    role: 'SNIPER',
    rarity: 'LEGENDARY',
    bio: 'Pointed-ear cyber-elf marksman with ice-silver hair in a high bun, glowing orange and cyan facial circuits, matte-black stealth armor, and an Eclipse sniper rifle.',
    weaponName: 'Eclipse Sniper Rifle',
    weaponType: 'Precision Optic Rail',
    abilityName: 'Tactical Scope',
    abilityDesc: 'Locks on with a piercing rail shot that slices through enemies.',
    abilityIcon: 'CROSSHAIR',
    ultimateName: 'Phantom Rail',
    ultimateDesc: 'Fires a sweeping 3-beam precision rail volley across the arena.',
    maxHp: 325, speed: 10.6, fireRate: 1.35, damage: 64, spread: 0.004,
    range: 120, magSize: 6, reloadTime: 1.45, abilityCooldown: 6.2,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: '#1A1E2B', secondaryColor: '#333B52', accentColor: '#C084FC',
    gradFrom: '#581C87', gradTo: '#0F172A',
    portraitUrl: '/assets/fraggo/hero_vex.png',
    artUrl: '/assets/fraggo/hero_vex_art.png',
    scopeType: 'scope',
    visual: {
      bodyBuild: 'SLIM_FEMALE', headgear: 'ELF_HIGH_BUN', weaponStyle: 'STEALTH_SNIPER',
      skinColor: 0x9daac2, hairColor: 0xdce6f5, hairHighlightColor: 0xffffff, irisColor: 0x38bdf8,
      pantsColor: 0x141720, bootColor: 0x1f2533, trimColor: 0xfb923c, glowColor: 0xc084fc,
    },
  },
  {
    id: 'luna',
    name: 'LUNA',
    tagline: 'Orbital Cryo-Medic',
    role: 'SUPPORT',
    rarity: 'RARE',
    bio: 'White-haired field medic wearing white-framed optics and a cyan comms headset, dressed in a sleek white-and-teal suit with a glowing collar core.',
    weaponName: 'Pulse Med-Blaster',
    weaponType: 'Rapid Cryo-Pulse',
    abilityName: 'Healing Drone',
    abilityDesc: 'Commands her drone to emit a healing cyan wave restoring nearby allies.',
    abilityIcon: 'HEART',
    ultimateName: 'Team Recovery',
    ultimateDesc: 'Triggers a full-squad radiant recovery pulse healing all allies & boosting speed.',
    maxHp: 413, speed: 10.9, fireRate: 4.5, damage: 24, spread: 0.025,
    range: 68, magSize: 20, reloadTime: 1.2, abilityCooldown: 6.5,
    projectileSpeed: 42, splashRadius: 2.8,
    primaryColor: '#F1F5F9', secondaryColor: '#0E7490', accentColor: '#22D3EE',
    gradFrom: '#0891B2', gradTo: '#164E63',
    portraitUrl: '/assets/fraggo/hero_luna.png',
    artUrl: '/assets/fraggo/hero_luna_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_FEMALE', headgear: 'MEDIC_HEADSET', weaponStyle: 'MED_BLASTER',
      skinColor: 0xedc2aa, hairColor: 0xebf0f6, hairHighlightColor: 0xffffff, irisColor: 0xdb2777,
      pantsColor: 0x0e7490, bootColor: 0xf1f5f9, trimColor: 0x334155, glowColor: 0x22d3ee,
    },
  },
  {
    id: 'bolt',
    name: 'BOLT',
    tagline: 'Winged Arc Specialist',
    role: 'SPECIALIST',
    rarity: 'EPIC',
    bio: 'Electric-blue haired aerial specialist in a white-and-blue winged coat with gold lining, wielding a massive Volt Energy Cannon with a glowing cyan core.',
    weaponName: 'Volt Energy Cannon',
    weaponType: 'Heavy Plasma Cannon',
    abilityName: 'EMP Blast',
    abilityDesc: 'Releases an electric shockwave damaging, knocking back, and disrupting foes.',
    abilityIcon: 'ZAP',
    ultimateName: 'Overvolt Storm',
    ultimateDesc: 'Charges into electric overdrive firing rapid plasma bolts with a huge EMP nova.',
    maxHp: 388, speed: 11.2, fireRate: 5.4, damage: 28, spread: 0.03,
    range: 72, magSize: 24, reloadTime: 1.3, abilityCooldown: 6.0,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: '#F1F5F9', secondaryColor: '#1D4ED8', accentColor: '#38BDF8',
    gradFrom: '#2563EB', gradTo: '#0C4A6E',
    portraitUrl: '/assets/fraggo/hero_bolt.png',
    artUrl: '/assets/fraggo/hero_bolt_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'SPIKY_WING_ANIME', weaponStyle: 'VOLT_CANNON',
      skinColor: 0xf2ccb3, hairColor: 0x1e90ff, hairHighlightColor: 0x67e8f9, irisColor: 0x2563eb,
      pantsColor: 0xe2e8f0, bootColor: 0x1d4ed8, trimColor: 0xf59e0b, glowColor: 0x00e5ff,
    },
  },
  {
    id: 'drake',
    name: 'DRAKE',
    tagline: 'Shadow Tech Engineer',
    role: 'ENGINEER',
    rarity: 'LEGENDARY',
    bio: 'Hooded shadow-tech operative concealed behind a dark respirator mask with glowing purple slit eyes, neon-purple hood lining, triangle chest core, and sentry turrets.',
    weaponName: 'Void Tech Carbine',
    weaponType: 'Precision Tech Rifle',
    abilityName: 'Deployable Turret',
    abilityDesc: 'Drops an auto-turret that tracks and fires on nearby enemies.',
    abilityIcon: 'WRENCH',
    ultimateName: 'Apex Arsenal',
    ultimateDesc: 'Deploys twin overcharged sentry turrets pulsing electric shockwaves.',
    maxHp: 438, speed: 10.4, fireRate: 4.0, damage: 30, spread: 0.025,
    range: 76, magSize: 22, reloadTime: 1.35, abilityCooldown: 7.5,
    projectileSpeed: 40, splashRadius: 2.8,
    primaryColor: '#161522', secondaryColor: '#6B21A8', accentColor: '#D946EF',
    gradFrom: '#7E22CE', gradTo: '#0F1020',
    portraitUrl: '/assets/fraggo/hero_drake.png',
    artUrl: '/assets/fraggo/hero_drake_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'SHADOW_HOOD', weaponStyle: 'TECH_CARBINE',
      skinColor: 0x3e355c, hairColor: 0x14131e, hairHighlightColor: 0xa855f7, irisColor: 0xe879f9,
      pantsColor: 0x12111c, bootColor: 0x27223b, trimColor: 0xa855f7, glowColor: 0xd946ef, hasMask: true,
    },
  },
];

export const HERO_MAP: Record<string, HeroSpec> = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export function heroById(id: string): HeroSpec {
  return HERO_MAP[id] ?? HEROES[0];
}

export function powerScore(hero: HeroSpec, level: number): number {
  return Math.round(hero.maxHp * 0.42 + hero.damage * 4.5 + hero.speed * 8 + level * 38);
}

export const HERO_SKINS: Record<string, HeroSkinDef[]> = {
  longshot: [
    { id: 'default', name: 'Cobalt Gold', rarity: 'LEGENDARY', auraHex: '#38BDF8', tintHex: null, unlockType: 'free' },
    { id: 'arctic_aim', name: 'Arctic Scope', rarity: 'EPIC', auraHex: '#E2E8F0', tintHex: 'rgba(226,232,240,0.3)', unlockType: 'coins', cost: 240 },
  ],
  drcrow: [
    { id: 'default', name: 'Plague Violet', rarity: 'EPIC', auraHex: '#C084FC', tintHex: null, unlockType: 'free' },
    { id: 'toxin_green', name: 'Blight Chemist', rarity: 'EPIC', auraHex: '#4ADE80', tintHex: 'rgba(74,222,128,0.3)', unlockType: 'coins', cost: 240 },
  ],
  andrometa: [
    { id: 'default', name: 'Starlight Pink', rarity: 'RARE', auraHex: '#F43F8E', tintHex: null, unlockType: 'free' },
    { id: 'nova_cyan', name: 'Cyber Cyan', rarity: 'EPIC', auraHex: '#22D3EE', tintHex: 'rgba(34,211,238,0.3)', unlockType: 'coins', cost: 220 },
  ],
  ronin: [
    { id: 'default', name: 'Crimson Gold', rarity: 'LEGENDARY', auraHex: '#EF4444', tintHex: null, unlockType: 'free' },
    { id: 'jade_blade', name: 'Jade Shogun', rarity: 'LEGENDARY', auraHex: '#10B981', tintHex: 'rgba(16,185,129,0.3)', unlockType: 'gems', cost: 30 },
  ],
  ranger: [
    { id: 'default', name: 'Tactical Yellow', rarity: 'COMMON', auraHex: '#FACC15', tintHex: null, unlockType: 'free' },
    { id: 'cyber_volt', name: 'Neon Striker', rarity: 'RARE', auraHex: '#38BDF8', tintHex: 'rgba(56,189,248,0.3)', unlockType: 'code', codeName: 'FREESKIN' },
    { id: 'solar_ops', name: 'Solar Ops', rarity: 'EPIC', auraHex: '#FB923C', tintHex: 'rgba(251,146,60,0.3)', unlockType: 'coins', cost: 220 },
  ],
  titan: [
    { id: 'default', name: 'Crimson Siege', rarity: 'EPIC', auraHex: '#EF4444', tintHex: null, unlockType: 'free' },
    { id: 'iron_guard', name: 'Iron Bastion', rarity: 'EPIC', auraHex: '#94A3B8', tintHex: 'rgba(148,163,184,0.3)', unlockType: 'coins', cost: 260 },
    { id: 'magma_core', name: 'Magma Core', rarity: 'LEGENDARY', auraHex: '#F97316', tintHex: 'rgba(249,115,22,0.3)', unlockType: 'gems', cost: 30 },
  ],
  vex: [
    { id: 'default', name: 'Eclipse Stealth', rarity: 'LEGENDARY', auraHex: '#C084FC', tintHex: null, unlockType: 'free' },
    { id: 'solar_baron', name: 'Solar Ghost', rarity: 'LEGENDARY', auraHex: '#38BDF8', tintHex: 'rgba(56,189,248,0.3)', unlockType: 'code', codeName: 'SOLARIS' },
    { id: 'crimson_eye', name: 'Crimson Optic', rarity: 'EPIC', auraHex: '#F43F5E', tintHex: 'rgba(244,63,94,0.3)', unlockType: 'gems', cost: 35 },
  ],
  luna: [
    { id: 'default', name: 'Cryo Medic', rarity: 'RARE', auraHex: '#22D3EE', tintHex: null, unlockType: 'free' },
    { id: 'emerald_aid', name: 'Emerald Aid', rarity: 'RARE', auraHex: '#34D399', tintHex: 'rgba(52,211,153,0.3)', unlockType: 'coins', cost: 200 },
    { id: 'aurora_wing', name: 'Aurora Pulse', rarity: 'EPIC', auraHex: '#A855F7', tintHex: 'rgba(168,85,247,0.3)', unlockType: 'gems', cost: 25 },
  ],
  bolt: [
    { id: 'default', name: 'Arc Storm', rarity: 'EPIC', auraHex: '#38BDF8', tintHex: null, unlockType: 'free' },
    { id: 'hyper_volt', name: 'Hyper Volt', rarity: 'EPIC', auraHex: '#A855F7', tintHex: 'rgba(168,85,247,0.3)', unlockType: 'coins', cost: 240 },
    { id: 'gold_spark', name: 'Plasma Gold', rarity: 'LEGENDARY', auraHex: '#FACC15', tintHex: 'rgba(250,204,21,0.3)', unlockType: 'gems', cost: 30 },
  ],
  drake: [
    { id: 'default', name: 'Void Engineer', rarity: 'LEGENDARY', auraHex: '#A855F7', tintHex: null, unlockType: 'free' },
    { id: 'neon_wraith', name: 'Neon Wraith', rarity: 'EPIC', auraHex: '#22D3EE', tintHex: 'rgba(34,211,238,0.3)', unlockType: 'coins', cost: 280 },
    { id: 'blood_synth', name: 'Crimson Synth', rarity: 'LEGENDARY', auraHex: '#F43F5E', tintHex: 'rgba(244,63,94,0.3)', unlockType: 'gems', cost: 35 },
  ],
};

export const GIFT_CODES: GiftCodeDef[] = [
  { code: 'FREESKIN', label: 'Unlocks RANGER · Neon Striker skin +100 Coins', coins: 100, gems: 0, skinHeroId: 'ranger', skinId: 'cyber_volt' },
  { code: 'SOLARIS', label: 'Unlocks VEX · Solar Ghost skin +15 Gems', coins: 0, gems: 15, skinHeroId: 'vex', skinId: 'solar_baron' },
  { code: 'FRAGGO', label: 'Starter Bundle: +250 Coins & +20 Gems', coins: 250, gems: 20 },
];

export const ARENA_OBSTACLES: ObstacleRect[] = [
  { id: 'mid-bridge', minX: -11, maxX: 11, minZ: -6.5, maxZ: 6.5, height: 2.4, style: 'platform' },
  { id: 'west-deck', minX: -28, maxX: -21, minZ: -12, maxZ: 12, height: 2.8, style: 'platform' },
  { id: 'east-deck', minX: 21, maxX: 28, minZ: -12, maxZ: 12, height: 2.8, style: 'platform' },
  { id: 'mid-col-nw', minX: -13.2, maxX: -11.4, minZ: -12.5, maxZ: -10.5, height: 5.2, style: 'pillar' },
  { id: 'mid-col-ne', minX: 11.4, maxX: 13.2, minZ: -12.5, maxZ: -10.5, height: 5.2, style: 'pillar' },
  { id: 'mid-col-sw', minX: -13.2, maxX: -11.4, minZ: 10.5, maxZ: 12.5, height: 5.2, style: 'pillar' },
  { id: 'mid-col-se', minX: 11.4, maxX: 13.2, minZ: 10.5, maxZ: 12.5, height: 5.2, style: 'pillar' },
  { id: 'b-wall-mid-w', minX: -12.5, maxX: -6.5, minZ: 19.0, maxZ: 20.8, height: 2.5, style: 'wall' },
  { id: 'b-wall-mid-e', minX: 6.5, maxX: 12.5, minZ: 19.0, maxZ: 20.8, height: 2.5, style: 'wall' },
  { id: 'b-cov-wing-w', minX: -20.5, maxX: -15.5, minZ: 23.0, maxZ: 24.6, height: 2.1, style: 'cover' },
  { id: 'b-cov-wing-e', minX: 15.5, maxX: 20.5, minZ: 23.0, maxZ: 24.6, height: 2.1, style: 'cover' },
  { id: 'b-spawn-l', minX: -11.5, maxX: -5.2, minZ: 33.0, maxZ: 34.8, height: 2.6, style: 'wall' },
  { id: 'b-spawn-r', minX: 5.2, maxX: 11.5, minZ: 33.0, maxZ: 34.8, height: 2.6, style: 'wall' },
  { id: 'r-wall-mid-w', minX: -12.5, maxX: -6.5, minZ: -20.8, maxZ: -19.0, height: 2.5, style: 'wall' },
  { id: 'r-wall-mid-e', minX: 6.5, maxX: 12.5, minZ: -20.8, maxZ: -19.0, height: 2.5, style: 'wall' },
  { id: 'r-cov-wing-w', minX: -20.5, maxX: -15.5, minZ: -24.6, maxZ: -23.0, height: 2.1, style: 'cover' },
  { id: 'r-cov-wing-e', minX: 15.5, maxX: 20.5, minZ: -24.6, maxZ: -23.0, height: 2.1, style: 'cover' },
  { id: 'r-spawn-l', minX: -11.5, maxX: -5.2, minZ: -34.8, maxZ: -33.0, height: 2.6, style: 'wall' },
  { id: 'r-spawn-r', minX: 5.2, maxX: 11.5, minZ: -34.8, maxZ: -33.0, height: 2.6, style: 'wall' },
  { id: 'house-b-w', minX: -19.2, maxX: -12.6, minZ: 12.2, maxZ: 17.8, height: 5.0, style: 'house' },
  { id: 'house-b-e', minX: 12.6, maxX: 19.2, minZ: 12.2, maxZ: 17.8, height: 5.0, style: 'house' },
  { id: 'house-r-w', minX: -19.2, maxX: -12.6, minZ: -17.8, maxZ: -12.2, height: 5.0, style: 'house' },
  { id: 'house-r-e', minX: 12.6, maxX: 19.2, minZ: -17.8, maxZ: -12.2, height: 5.0, style: 'house' },
  { id: 'house-mid-w', minX: -20.5, maxX: -16.5, minZ: -6.8, maxZ: -3.0, height: 4.4, style: 'house' },
  { id: 'house-mid-e', minX: 16.5, maxX: 20.5, minZ: 3.0, maxZ: 6.8, height: 4.4, style: 'house' },
];

export const SOLID_WALLS: ObstacleRect[] = ARENA_OBSTACLES.filter((o) => o.style !== 'platform');

export const JUMP_PADS: JumpPadDef[] = [
  { id: 'jpad-mid-w', x: -15.5, z: 0, radius: 2.2 },
  { id: 'jpad-mid-e', x: 15.5, z: 0, radius: 2.2 },
  { id: 'jpad-b-w', x: -18, z: 27, radius: 2.0 },
  { id: 'jpad-b-e', x: 18, z: 27, radius: 2.0 },
  { id: 'jpad-r-w', x: -18, z: -27, radius: 2.0 },
  { id: 'jpad-r-e', x: 18, z: -27, radius: 2.0 },
];

export const DAILY_MISSIONS: MissionDef[] = [
  { id: 'play_1', title: 'Play 1 Arena Match', goal: 1, coins: 120, gems: 5, gifts: 6, xp: 60, currentValue: (p) => p.matches },
  { id: 'elim_3', title: 'Score 3 Eliminations', goal: 3, coins: 150, gems: 8, gifts: 10, xp: 90, currentValue: (p) => p.totalElims },
  { id: 'elim_10', title: 'Score 10 Eliminations', goal: 10, coins: 260, gems: 15, gifts: 20, xp: 140, currentValue: (p) => p.totalElims },
  { id: 'win_1', title: 'Win 1 Team Battle', goal: 1, coins: 220, gems: 12, gifts: 14, xp: 120, currentValue: (p) => p.wins },
];

export const TROPHY_ROAD: TrophyMilestone[] = [
  { id: 'tr_0', trophies: 0, arena: 'Arena 1', label: 'Common Box Pack', coins: 100, gems: 10, chest: 'COMMON' },
  { id: 'tr_40', trophies: 40, arena: 'Arena 1', label: 'Rookie Vault', coins: 180, gems: 15, gifts: 10 },
  { id: 'tr_90', trophies: 90, arena: 'Arena 2', label: 'Rare Cache', chest: 'RARE', coins: 150 },
  { id: 'tr_150', trophies: 150, arena: 'Arena 2', label: 'Striker Bonus', coins: 260, gems: 25, gifts: 18 },
  { id: 'tr_220', trophies: 220, arena: 'Arena 3', label: 'Rare Crate', chest: 'RARE', gems: 20 },
  { id: 'tr_320', trophies: 320, arena: 'Arena 4', label: 'Elite Bounty', coins: 400, gems: 35, gifts: 28 },
  { id: 'tr_450', trophies: 450, arena: 'Arena 5', label: 'Legendary Vault', chest: 'LEGENDARY', gems: 40 },
  { id: 'tr_600', trophies: 600, arena: 'Champion', label: 'Champion Crown', coins: 800, gems: 75, chest: 'LEGENDARY' },
];

export const GIFTS_HUNT_TIERS: GiftsHuntTier[] = [
  { id: 'gh_1', giftsRequired: 10, label: '150 Coins', coins: 150 },
  { id: 'gh_2', giftsRequired: 25, label: 'Common Box', chest: 'COMMON' },
  { id: 'gh_3', giftsRequired: 45, label: 'RANGER x6 Cards', cardHero: 'ranger', cardAmount: 6 },
  { id: 'gh_4', giftsRequired: 70, label: 'Rare Box', chest: 'RARE' },
  { id: 'gh_5', giftsRequired: 100, label: '25 Gems', gems: 25 },
  { id: 'gh_6', giftsRequired: 140, label: 'Rare Box + Bonus', chest: 'RARE', gems: 15 },
  { id: 'gh_7', giftsRequired: 185, label: 'VEX x8 Cards', cardHero: 'vex', cardAmount: 8 },
  { id: 'gh_8', giftsRequired: 240, label: 'Legendary Box', chest: 'LEGENDARY', gems: 35 },
];

export const SEASON_PASS_TIERS: SeasonPassTier[] = [
  { id: 'sp_1', xpRequired: 100, label: '120 Coins', coins: 120, gifts: 6 },
  { id: 'sp_2', xpRequired: 250, label: 'Common Box', chest: 'COMMON' },
  { id: 'sp_3', xpRequired: 450, label: '20 Gems', gems: 20, gifts: 10 },
  { id: 'sp_4', xpRequired: 700, label: 'Rare Box', chest: 'RARE' },
  { id: 'sp_5', xpRequired: 1000, label: '350 Coins + 18 Gifts', coins: 350, gifts: 18 },
  { id: 'sp_6', xpRequired: 1400, label: 'Legendary Box', chest: 'LEGENDARY', gems: 30 },
];

export const DAILY_DEALS: DailyDealDef[] = [
  { id: 'deal_ranger', heroId: 'ranger', amount: 4, costCoins: 140 },
  { id: 'deal_luna', heroId: 'luna', amount: 3, costCoins: 160 },
  { id: 'deal_bolt', heroId: 'bolt', amount: 3, costCoins: 240 },
  { id: 'deal_drake', heroId: 'drake', amount: 2, costCoins: 320 },
];

export const CLUB_MEMBERS: ClubMember[] = [
  { name: 'NovaStrike', role: 'Leader', trophies: 780, heroId: 'vex', contributed: 12 },
  { name: 'IronFist', role: 'Co-Lead', trophies: 620, heroId: 'titan', contributed: 7 },
  { name: 'VoltRunner', role: 'Member', trophies: 495, heroId: 'bolt', contributed: 5 },
  { name: 'ShadeCraft', role: 'Member', trophies: 410, heroId: 'drake', contributed: 4 },
];

export const LOTTERY_SLICES: LotterySlice[] = [
  { label: '120 Coins', coins: 120, gems: 0, colorHex: '#EF4444' },
  { label: '15 Gems', coins: 0, gems: 15, colorHex: '#FACC15' },
  { label: '250 Coins', coins: 250, gems: 0, colorHex: '#22C55E' },
  { label: '8 Gems', coins: 0, gems: 8, colorHex: '#06B6D4' },
  { label: '500 Coins', coins: 500, gems: 0, colorHex: '#3B82F6' },
  { label: '30 Gems', coins: 0, gems: 30, colorHex: '#A855F7' },
];

export function defaultHeroLevels(): Record<string, number> {
  return Object.fromEntries(HEROES.map((h) => [h.id, 1]));
}

export function defaultUnlockedSkins(): Record<string, string[]> {
  return Object.fromEntries(HEROES.map((h) => [h.id, ['default']]));
}

export function defaultEquippedSkins(): Record<string, string> {
  return Object.fromEntries(HEROES.map((h) => [h.id, 'default']));
}

export function defaultHeroCards(): Record<string, number> {
  return {
    longshot: 5, drcrow: 5, andrometa: 6, ronin: 4,
    ranger: 6, titan: 4, vex: 3, luna: 5, bolt: 3, drake: 2,
  };
}

export function defaultFriends(): FriendEntry[] {
  return [
    { name: 'NovaStrike', heroId: 'vex', trophies: 780, online: true },
    { name: 'IronFist', heroId: 'titan', trophies: 620, online: true },
    { name: 'VoltRunner', heroId: 'bolt', trophies: 495, online: false },
    { name: 'ShadeCraft', heroId: 'drake', trophies: 410, online: true },
  ];
}

export function defaultChestSlots(nowMs: number = Date.now()): Array<ChestSlot | null> {
  return [
    {
      slotIndex: 0,
      id: `box_init_common_${nowMs}`,
      tier: 'COMMON',
      unlockDurationSec: CHEST_TIERS.COMMON.unlockSec,
      unlockEndsAtMs: nowMs - 1000, // Ready to open right away so the player can experience the box opening!
    },
    {
      slotIndex: 1,
      id: `box_init_rare_${nowMs}`,
      tier: 'RARE',
      unlockDurationSec: CHEST_TIERS.RARE.unlockSec,
      unlockEndsAtMs: null,
    },
    {
      slotIndex: 2,
      id: `box_init_legendary_${nowMs}`,
      tier: 'LEGENDARY',
      unlockDurationSec: CHEST_TIERS.LEGENDARY.unlockSec,
      unlockEndsAtMs: null,
    },
    null,
  ];
}

export function defaultProfile(): PlayerProfile {
  return {
    trophies: 120,
    coins: 450,
    gems: 40,
    bestScore: 0,
    wins: 0,
    winStreak: 0,
    matches: 0,
    totalElims: 0,
    dailyClaimedDate: '',
    heroLevels: defaultHeroLevels(),
    unlockedSkins: defaultUnlockedSkins(),
    equippedSkins: defaultEquippedSkins(),
    redeemedCodes: [],
  };
}

export function defaultLobby(nowMs: number = Date.now()): LobbyState {
  return {
    battleDeck: ['longshot', 'drcrow', 'andrometa', 'ronin'],
    selectedHeroId: 'longshot',
    chestSlots: defaultChestSlots(nowMs),
    heroCards: defaultHeroCards(),
    gifts: 14,
    claimedGiftsTiers: [],
    claimedTrophyTiers: [],
    seasonXp: 140,
    claimedSeasonTiers: [],
    claimedMissions: [],
    freeChestClaimedDate: '',
    claimedDealIds: [],
    clubChestProgress: 24,
    clubChestMax: 50,
    clubChestClaimed: false,
    playerName: 'Pilot',
    lotteryFreeUsedDate: '',
    piggyClaimedCount: 0,
    friends: defaultFriends(),
    muted: false,
    autoFire: false,
    cameraMode: 'THIRD',
    sensitivity: 1.0,
  };
}

export function getUpgradeCost(level: number): number {
  return 150 * Math.max(1, level);
}

export function getCardsNeededForLevel(level: number): number {
  return 4 + (Math.max(1, level) - 1) * 4;
}

export function getLevelBonus(level: number): number {
  return 1 + (Math.max(1, level) - 1) * 0.1;
}

export function getArenaForTrophies(trophies: number): { name: string; num: number; next: number } {
  if (trophies >= 600) return { name: 'Champion League', num: 6, next: 1000 };
  if (trophies >= 450) return { name: 'Inferno Arena', num: 5, next: 600 };
  if (trophies >= 320) return { name: 'Cyber Dome', num: 4, next: 450 };
  if (trophies >= 220) return { name: 'Sky Citadel', num: 3, next: 320 };
  if (trophies >= 90) return { name: 'Solaris Ring', num: 2, next: 220 };
  return { name: 'Training Yard', num: 1, next: 90 };
}

export function getRankTier(trophies: number): string {
  if (trophies >= 500) return 'Champion';
  if (trophies >= 300) return 'Diamond';
  if (trophies >= 180) return 'Gold';
  if (trophies >= 100) return 'Silver';
  return 'Bronze';
}

/**
 * Determine which box tier is earned on a win based on consecutive win streak:
 * - 1st win in a row -> COMMON Box (3h)
 * - 2nd win in a row -> RARE Box (6h)
 * - 3rd win in a row -> LEGENDARY Box (12h)
 */
export function getChestForWinStreak(newStreak: number): ChestTier {
  if (newStreak >= 3) return 'LEGENDARY';
  if (newStreak === 2) return 'RARE';
  return 'COMMON';
}

export function formatBoxTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${m}:${String(r).padStart(2, '0')}`;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * Math.max(1, max - min + 1));
}

/**
 * Roll box rewards according to exact user rules:
 * - COMMON Box:    50-100 Coins + Common hero cards
 * - RARE Box:      100-200 Coins + Rare hero cards
 * - LEGENDARY Box: 200-1000 Coins + Legendary hero cards
 */
export function rollChestReward(tier: ChestTier): ChestRewardRoll {
  const cfg = CHEST_TIERS[tier];
  const coins = randInt(cfg.coinsMin, cfg.coinsMax);
  const gems = randInt(cfg.gemsMin, cfg.gemsMax);
  const totalCards = randInt(cfg.cardsMin, cfg.cardsMax);

  // Filter heroes matching the box's rarity pool
  const primaryPool = HEROES.filter((h) => h.rarity === tier);
  const fallbackPool = HEROES.filter((h) => cfg.cardPoolRarities.includes(h.rarity));
  const pool = primaryPool.length > 0 ? primaryPool : fallbackPool.length > 0 ? fallbackPool : HEROES;

  const cardsMap = new Map<string, { heroId: string; amount: number; rarity: CardRarity }>();
  let remaining = totalCards;
  const numStacks = Math.min(cfg.cardStacks, Math.max(1, remaining));

  for (let i = 0; i < numStacks; i++) {
    if (remaining <= 0) break;
    let pickHero: HeroSpec;
    if (i === 0) {
      // First stack ALWAYS guarantees the box's exact rarity (Common / Rare / Legendary)
      pickHero = pool[Math.floor(Math.random() * pool.length)];
    } else if (tier === 'COMMON') {
      // Common box gives Common cards (with Ranger as primary common hero; if only 1 common hero exists, add extra Ranger or Rare bonus stack)
      pickHero = pool[Math.floor(Math.random() * pool.length)];
    } else if (tier === 'RARE') {
      pickHero = pool[Math.floor(Math.random() * pool.length)];
    } else {
      // Legendary box: strictly Legendary heroes (Longshot, Ronin, Vex, Drake)!
      pickHero = pool[Math.floor(Math.random() * pool.length)];
    }
    const amt = i === numStacks - 1 ? remaining : Math.max(1, Math.floor(remaining / (numStacks - i)));
    const existing = cardsMap.get(pickHero.id);
    if (existing) {
      existing.amount += amt;
    } else {
      cardsMap.set(pickHero.id, { heroId: pickHero.id, amount: amt, rarity: pickHero.rarity });
    }
    remaining -= amt;
  }

  return {
    tier,
    chestName: cfg.title,
    coins,
    gems,
    gifts: cfg.giftsBonus,
    cards: Array.from(cardsMap.values()),
  };
}

export function getEquippedSkin(profile: PlayerProfile, heroId: string): HeroSkinDef {
  const skins = HERO_SKINS[heroId] ?? HERO_SKINS.ranger;
  const equipped = profile.equippedSkins[heroId] ?? 'default';
  return skins.find((s) => s.id === equipped) ?? skins[0];
}

export function generate8DigitRoomId(): string {
  return String(10000000 + Math.floor(Math.random() * 90000000));
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
