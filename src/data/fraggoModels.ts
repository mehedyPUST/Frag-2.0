export enum Team {
  BLUE = 'BLUE',
  RED = 'RED',
}

export enum CardRarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY',
}

export const CARD_RARITY_META: Record<CardRarity, { label: string; hex: string }> = {
  [CardRarity.COMMON]: { label: 'COMMON', hex: '#38BDF8' },
  [CardRarity.RARE]: { label: 'RARE', hex: '#22D3EE' },
  [CardRarity.EPIC]: { label: 'EPIC', hex: '#C084FC' },
  [CardRarity.LEGENDARY]: { label: 'LEGENDARY', hex: '#FACC15' },
};

export enum HeroRoleClass {
  ASSAULT = 'ASSAULT',
  TANK = 'TANK',
  SNIPER = 'SNIPER',
  SUPPORT = 'SUPPORT',
  SPECIALIST = 'SPECIALIST',
  ENGINEER = 'ENGINEER',
}

export const HERO_ROLE_META: Record<HeroRoleClass, { label: string; hex: string }> = {
  [HeroRoleClass.ASSAULT]: { label: 'Assault', hex: '#FACC15' },
  [HeroRoleClass.TANK]: { label: 'Tank', hex: '#EF4444' },
  [HeroRoleClass.SNIPER]: { label: 'Sniper', hex: '#C084FC' },
  [HeroRoleClass.SUPPORT]: { label: 'Support', hex: '#22D3EE' },
  [HeroRoleClass.SPECIALIST]: { label: 'Specialist', hex: '#3B82F6' },
  [HeroRoleClass.ENGINEER]: { label: 'Engineer', hex: '#A855F7' },
};

export enum AbilityIconType {
  FLAME = 'FLAME',
  SHIELD = 'SHIELD',
  CROSSHAIR = 'CROSSHAIR',
  HEART = 'HEART',
  ZAP = 'ZAP',
  WRENCH = 'WRENCH',
}

export enum MatchMode {
  CLASSIC = 'CLASSIC',
  SUDDEN_DEATH = 'SUDDEN_DEATH',
  DUEL_1V1 = 'DUEL_1V1',
  PRACTICE = 'PRACTICE',
}

export const MATCH_MODE_META: Record<MatchMode, { label: string; subtitle: string; accent: string }> = {
  [MatchMode.CLASSIC]: { label: 'Classic', subtitle: '4v4 Arena · Bunkers & Core', accent: '#38BDF8' },
  [MatchMode.SUDDEN_DEATH]: { label: '2x Mayhem', subtitle: 'Double Damage & Speed', accent: '#FFD426' },
  [MatchMode.DUEL_1V1]: { label: '1v1 Duel', subtitle: 'Room Code · First to 5 KOs', accent: '#FF4DA6' },
  [MatchMode.PRACTICE]: { label: 'Practice', subtitle: 'Solo Target Range', accent: '#2EE8A5' },
};

export enum GamePhase {
  TITLE = 'TITLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  VICTORY = 'VICTORY',
  DEFEAT = 'DEFEAT',
}

export enum CameraMode {
  THIRD = 'THIRD',
  FIRST = 'FIRST',
}

export enum LobbyNavTab {
  HOME = 'HOME',
  SHOP = 'SHOP',
  DECK = 'DECK',
  HEROES = 'HEROES',
  EVENTS = 'EVENTS',
  CLUB = 'CLUB',
  PROFILE = 'PROFILE',
}

export enum GraphicsQuality {
  AUTO = 'AUTO',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  ULTRA = 'ULTRA',
}

export enum LightingPreset {
  GOLDEN_HOUR = 'GOLDEN_HOUR',
  DAYLIGHT = 'DAYLIGHT',
  NIGHT_OPS = 'NIGHT_OPS',
}

export type WeaponClass = 'ASSAULT_RIFLE' | 'SMG' | 'SHOTGUN' | 'SNIPER' | 'PISTOL' | 'BLADE';

export function getWeaponClass(hero: HeroSpec): WeaponClass {
  switch (hero.visual.weaponStyle) {
    case 'RAIL_SNIPER':
    case 'STEALTH_SNIPER':
      return 'SNIPER';
    case 'ROTARY_CANNON':
    case 'VOLT_CANNON':
      return 'SHOTGUN';
    case 'PLASMA_PISTOL':
    case 'MED_BLASTER':
      return 'PISTOL';
    case 'KATANA':
      return 'BLADE';
    case 'PLAGUE_LAUNCHER':
      return 'SMG';
    case 'ASSAULT_RIFLE':
    case 'TECH_CARBINE':
    default:
      return 'ASSAULT_RIFLE';
  }
}

export enum ChestTier {
  WOOD = 'WOOD',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
  INFERNO = 'INFERNO',
}

export interface ChestTierMeta {
  tier: ChestTier;
  title: string;
  unlockSec: number;
  gemSkipCost: number;
  coinsMin: number;
  coinsMax: number;
  gemsMin: number;
  gemsMax: number;
  cardsCount: number;
  giftsBonus: number;
  colorHex: string;
  accentHex: string;
  bandHex: string;
}

export const CHEST_TIER_META: Record<ChestTier, ChestTierMeta> = {
  [ChestTier.WOOD]: {
    tier: ChestTier.WOOD, title: 'Wooden Chest', unlockSec: 15, gemSkipCost: 5,
    coinsMin: 40, coinsMax: 90, gemsMin: 2, gemsMax: 6, cardsCount: 3, giftsBonus: 4,
    colorHex: '#D97706', accentHex: '#FBBF24', bandHex: '#78350F',
  },
  [ChestTier.SILVER]: {
    tier: ChestTier.SILVER, title: 'Silver Chest', unlockSec: 45, gemSkipCost: 12,
    coinsMin: 110, coinsMax: 190, gemsMin: 6, gemsMax: 12, cardsCount: 6, giftsBonus: 8,
    colorHex: '#CBD5E1', accentHex: '#F8FAFC', bandHex: '#475569',
  },
  [ChestTier.GOLD]: {
    tier: ChestTier.GOLD, title: 'Gold Chest', unlockSec: 90, gemSkipCost: 22,
    coinsMin: 240, coinsMax: 380, gemsMin: 14, gemsMax: 24, cardsCount: 10, giftsBonus: 15,
    colorHex: '#FACC15', accentHex: '#FEF08A', bandHex: '#92400E',
  },
  [ChestTier.INFERNO]: {
    tier: ChestTier.INFERNO, title: 'Inferno Chest', unlockSec: 120, gemSkipCost: 30,
    coinsMin: 420, coinsMax: 680, gemsMin: 25, gemsMax: 45, cardsCount: 16, giftsBonus: 30,
    colorHex: '#F97316', accentHex: '#FDE047', bandHex: '#7F1D1D',
  },
};

export type HeroBodyBuild = 'ATHLETIC_MALE' | 'ATHLETIC_FEMALE' | 'SLIM_FEMALE' | 'HEAVY_CYBORG';
export type HeroHeadgear =
  | 'LONGSHOT_GOGGLES' | 'PLAGUE_HAT' | 'SHORT_BOB_PINK' | 'KASA_HAT_ONI'
  | 'DREADS_SHADES' | 'CYBORG_MOHAWK' | 'ELF_HIGH_BUN' | 'MEDIC_HEADSET'
  | 'SPIKY_WING_ANIME' | 'SHADOW_HOOD';
export type HeroWeaponStyle =
  | 'RAIL_SNIPER' | 'PLAGUE_LAUNCHER' | 'PLASMA_PISTOL' | 'KATANA'
  | 'ASSAULT_RIFLE' | 'ROTARY_CANNON' | 'STEALTH_SNIPER' | 'MED_BLASTER'
  | 'VOLT_CANNON' | 'TECH_CARBINE';

export interface HeroVisualConfig {
  bodyBuild: HeroBodyBuild;
  headgear: HeroHeadgear;
  weaponStyle: HeroWeaponStyle;
  skinColor: number;
  skinShadeColor: number;
  hairColor: number;
  hairHighlightColor: number;
  irisColor: number;
  lipColor: number;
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
  projectileSpeed: number;
  splashRadius: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  accentHex: string;
  gradFrom: string;
  gradTo: string;
  portraitSrc: string;
  artSrc: string;
  scopeType: 'none' | 'reddot' | 'scope';
  visual: HeroVisualConfig;
}

export interface HeroSkinDef {
  id: string;
  name: string;
  rarity: CardRarity;
  auraHex: string;
  tintHex: number | null;
  unlockType: 'free' | 'coins' | 'gems' | 'code';
  cost?: number;
  codeName?: string;
}

export interface GiftCodeDef {
  code: string;
  label: string;
  coins?: number;
  gems?: number;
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
  cards: Record<string, number>;
}

export interface PlayerProfile {
  trophies: number;
  coins: number;
  gems: number;
  bestScore: number;
  wins: number;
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
  chestSlots: (ChestSlot | null)[];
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
  musicEnabled: boolean;
  autoFire: boolean;
  cameraMode: CameraMode;
  sensitivity: number;
  graphicsQuality: GraphicsQuality;
  lightingPreset: LightingPreset;
  cameraDistance: number;
  showFps: boolean;
}

export interface StoredDuelRoom {
  roomId: string;
  password: string;
  hostName: string;
  hostHeroId: string;
  guestName?: string;
  guestHeroId?: string;
  started: boolean;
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
  playedAtMs: number;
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
}

export interface ActiveMatchConfig {
  mode: MatchMode;
  playerHeroId: string;
  squadHeroIds: string[];
  duelRivalHeroId?: string;
  onlineSession?: {
    roomId: string;
    role: 'host' | 'guest';
    opponentName: string;
  };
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
    role: HeroRoleClass.SNIPER,
    rarity: CardRarity.LEGENDARY,
    bio: 'Sharp-eyed marksman with slicked silver hair, glowing cyan tactical goggles, a gold-trimmed cobalt trench coat, and an Apex scoped rail sniper rifle.',
    weaponName: 'Apex Rail Sniper',
    weaponType: 'Precision Rail Rifle',
    abilityName: 'Piercing Lock',
    abilityDesc: 'Fires a high-velocity cyan rail bolt straight through enemy armor.',
    abilityIcon: AbilityIconType.CROSSHAIR,
    ultimateName: 'Deadeye Barrage',
    ultimateDesc: 'Unleashes a precision triple-beam rail volley across the arena.',
    maxHp: 370, speed: 10.9, fireRate: 1.55, damage: 68, spread: 0.004,
    range: 128, magSize: 6, reloadTime: 1.4, abilityCooldown: 5.8,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: 0x0b74ff, secondaryColor: 0x1f2737, accentColor: 0xfacc15, accentHex: '#FACC15',
    gradFrom: '#2563EB', gradTo: '#082F6B',
    portraitSrc: '/heroes/hero_longshot.png', artSrc: '/heroes/hero_longshot_art.png',
    scopeType: 'scope',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'LONGSHOT_GOGGLES', weaponStyle: 'RAIL_SNIPER',
      skinColor: 0xe3a47d, skinShadeColor: 0xc4835e, hairColor: 0xe2e8f0, hairHighlightColor: 0xffffff,
      irisColor: 0x0ea5e9, lipColor: 0xbd6f5f, pantsColor: 0x1e2433, bootColor: 0x0b74ff,
      trimColor: 0xfacc15, glowColor: 0x00b4ff,
    },
  },
  {
    id: 'drcrow',
    name: 'DR. CROW',
    tagline: 'Plague Alchemy Specialist',
    role: HeroRoleClass.SPECIALIST,
    rarity: CardRarity.EPIC,
    bio: 'Masked alchemist wearing a wide-brimmed plague hat, bone-white beak mask, glowing violet optics, and a purple-trimmed coat carrying volatile toxic vials.',
    weaponName: 'Plague Vaporizer',
    weaponType: 'Alchemical Blaster',
    abilityName: 'Toxic Flask',
    abilityDesc: 'Shatters a volatile purple vial that blasts and knocks back nearby foes.',
    abilityIcon: AbilityIconType.ZAP,
    ultimateName: 'Violet Miasma',
    ultimateDesc: 'Triggers a massive violet alchemy nova damaging enemies and restoring HP.',
    maxHp: 420, speed: 10.8, fireRate: 3.6, damage: 34, spread: 0.03,
    range: 74, magSize: 18, reloadTime: 1.3, abilityCooldown: 6.2,
    projectileSpeed: 42, splashRadius: 3.8,
    primaryColor: 0x211932, secondaryColor: 0x7e22ce, accentColor: 0xd946ef, accentHex: '#D946EF',
    gradFrom: '#7E22CE', gradTo: '#1A1038',
    portraitSrc: '/heroes/hero_drcrow.png', artSrc: '/heroes/hero_drcrow_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'PLAGUE_HAT', weaponStyle: 'PLAGUE_LAUNCHER',
      skinColor: 0x1b1626, skinShadeColor: 0x110d19, hairColor: 0x1b1626, hairHighlightColor: 0x6b21a8,
      irisColor: 0xe879f9, lipColor: 0x1b1626, pantsColor: 0x171324, bootColor: 0x3e2723,
      trimColor: 0xa855f7, glowColor: 0xd946ef, hasMask: true,
    },
  },
  {
    id: 'andrometa',
    name: 'ANDROMETA',
    tagline: 'Starlight Cyber Striker',
    role: HeroRoleClass.ASSAULT,
    rarity: CardRarity.RARE,
    bio: 'Agile pearl-white and hot-pink cyber fighter sporting a short white-silver bob with a neon pink streak, glowing blue eyes, and a rapid plasma blaster.',
    weaponName: 'Nova Plasma Pistol',
    weaponType: 'Rapid Energy Sidearm',
    abilityName: 'Phase Surge',
    abilityDesc: 'Dashes forward in a sleek cyan-pink surge while recovering health.',
    abilityIcon: AbilityIconType.FLAME,
    ultimateName: 'Supernova Drive',
    ultimateDesc: 'Overcharges fire rate, speed, and armor with a radiant starlight burst.',
    maxHp: 405, speed: 11.8, fireRate: 6.2, damage: 25, spread: 0.025,
    range: 76, magSize: 26, reloadTime: 1.15, abilityCooldown: 5.0,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: 0xf8fafc, secondaryColor: 0x1e1b2e, accentColor: 0xf43f8e, accentHex: '#F43F8E',
    gradFrom: '#EC4899', gradTo: '#1E1B4B',
    portraitSrc: '/heroes/hero_andrometa.png', artSrc: '/heroes/hero_andrometa_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'SLIM_FEMALE', headgear: 'SHORT_BOB_PINK', weaponStyle: 'PLASMA_PISTOL',
      skinColor: 0xe6ac8a, skinShadeColor: 0xc68a6a, hairColor: 0xf1f5f9, hairHighlightColor: 0xf43f8e,
      irisColor: 0x38bdf8, lipColor: 0xdf6880, pantsColor: 0x1d1a2d, bootColor: 0xf8fafc,
      trimColor: 0xf43f8e, glowColor: 0x22d3ee,
    },
  },
  {
    id: 'ronin',
    name: 'RONIN',
    tagline: 'Crimson Blade Sentinel',
    role: HeroRoleClass.TANK,
    rarity: CardRarity.LEGENDARY,
    bio: 'Armored cyber-samurai crowned with a wide gold-rimmed kasa hat and flowing crimson ribbon, gold oni mask, red neck scarf, and razor shockwave katana.',
    weaponName: 'Crimson Katana',
    weaponType: 'Shockwave Blade',
    abilityName: 'Blade Gale',
    abilityDesc: 'Cleaves forward with a fierce crimson shockwave launching enemies back.',
    abilityIcon: AbilityIconType.SHIELD,
    ultimateName: 'Dragon Tempest',
    ultimateDesc: 'Gains heavy samurai armor, heals HP, and unleashes a massive crimson slash wave.',
    maxHp: 640, speed: 11.5, fireRate: 2.8, damage: 46, spread: 0.04,
    range: 42, magSize: 12, reloadTime: 1.0, abilityCooldown: 5.5,
    projectileSpeed: 48, splashRadius: 4.2,
    primaryColor: 0xdc2626, secondaryColor: 0x181822, accentColor: 0xfacc15, accentHex: '#FACC15',
    gradFrom: '#DC2626', gradTo: '#450A0A',
    portraitSrc: '/heroes/hero_ronin.png', artSrc: '/heroes/hero_ronin_art.png',
    scopeType: 'none',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'KASA_HAT_ONI', weaponStyle: 'KATANA',
      skinColor: 0xc78e6b, skinShadeColor: 0xa26d4e, hairColor: 0x1e1b24, hairHighlightColor: 0xdc2626,
      irisColor: 0xf5d0fe, lipColor: 0xd99a26, pantsColor: 0x171721, bootColor: 0xb91c1c,
      trimColor: 0xfacc15, glowColor: 0xef4444, hasMask: true,
    },
  },
  {
    id: 'ranger',
    name: 'RANGER',
    tagline: 'Tactical Street Striker',
    role: HeroRoleClass.ASSAULT,
    rarity: CardRarity.COMMON,
    bio: 'Stylish street-tactical frontliner with swept dreadlocks, amber sunglasses, a bright yellow jacket over a black turtleneck, cyan pendant, and Flame Dash.',
    weaponName: 'Viper Assault Rifle',
    weaponType: 'Rapid Tactical Rifle',
    abilityName: 'Flame Dash',
    abilityDesc: 'Ignites forward in a fiery burst, dodging shots and restoring 90 HP.',
    abilityIcon: AbilityIconType.FLAME,
    ultimateName: 'Blazing Salvo',
    ultimateDesc: 'Overheats rifle for 5s with faster fire rate, speed boost, and fiery aura.',
    maxHp: 413, speed: 11.4, fireRate: 7.5, damage: 20, spread: 0.03,
    range: 70, magSize: 30, reloadTime: 1.25, abilityCooldown: 5.0,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: 0xfacc15, secondaryColor: 0x18181b, accentColor: 0x22d3ee, accentHex: '#22D3EE',
    gradFrom: '#FACC15', gradTo: '#92400E',
    portraitSrc: '/heroes/hero_ranger.png', artSrc: '/heroes/hero_ranger_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'DREADS_SHADES', weaponStyle: 'ASSAULT_RIFLE',
      skinColor: 0xa9714e, skinShadeColor: 0x835134, hairColor: 0x3e2f28, hairHighlightColor: 0x5d463b,
      irisColor: 0xd97706, lipColor: 0x7d4b38, pantsColor: 0x18181b, bootColor: 0x27272a,
      trimColor: 0x22d3ee, glowColor: 0x00e5ff,
    },
  },
  {
    id: 'titan',
    name: 'TITAN',
    tagline: 'Crimson Cyber Juggernaut',
    role: HeroRoleClass.TANK,
    rarity: CardRarity.EPIC,
    bio: 'Towering cyborg heavy featuring a cybernetic mohawk ridge, glowing amber eyes, bare muscular arms, and ribbed crimson-and-gunmetal siege armor.',
    weaponName: 'Siege Riot Cannon',
    weaponType: 'Heavy Rotary Cannon',
    abilityName: 'Shield Smash',
    abilityDesc: 'Raises heavy armor and slams forward with a shockwave knocking enemies back.',
    abilityIcon: AbilityIconType.SHIELD,
    ultimateName: 'Juggernaut Rampage',
    ultimateDesc: 'Gains massive iron armor, heals 200 HP, and unleashes a seismic slam.',
    maxHp: 775, speed: 9.2, fireRate: 2.1, damage: 44, spread: 0.05,
    range: 36, magSize: 10, reloadTime: 1.35, abilityCooldown: 6.0,
    projectileSpeed: 36, splashRadius: 4.6,
    primaryColor: 0x991b1b, secondaryColor: 0x1f242d, accentColor: 0xfb923c, accentHex: '#FB923C',
    gradFrom: '#B91C1C', gradTo: '#2E0B0B',
    portraitSrc: '/heroes/hero_titan.png', artSrc: '/heroes/hero_titan_art.png',
    scopeType: 'none',
    visual: {
      bodyBuild: 'HEAVY_CYBORG', headgear: 'CYBORG_MOHAWK', weaponStyle: 'ROTARY_CANNON',
      skinColor: 0xd0a396, skinShadeColor: 0xad7d72, hairColor: 0x241e20, hairHighlightColor: 0x991b1b,
      irisColor: 0xfb923c, lipColor: 0xa26860, pantsColor: 0x1f242d, bootColor: 0x2b1111,
      trimColor: 0x94a3b8, glowColor: 0xfb923c,
    },
  },
  {
    id: 'vex',
    name: 'VEX',
    tagline: 'Phantom Cyber-Elf Sniper',
    role: HeroRoleClass.SNIPER,
    rarity: CardRarity.LEGENDARY,
    bio: 'Pointed-ear cyber-elf marksman with ice-silver hair in a high bun, glowing orange and cyan facial circuits, matte-black stealth armor, and an Eclipse sniper rifle.',
    weaponName: 'Eclipse Sniper Rifle',
    weaponType: 'Precision Optic Rail',
    abilityName: 'Tactical Scope',
    abilityDesc: 'Locks on with a piercing rail shot that slices through enemies.',
    abilityIcon: AbilityIconType.CROSSHAIR,
    ultimateName: 'Phantom Rail',
    ultimateDesc: 'Fires a sweeping 3-beam precision rail volley across the arena.',
    maxHp: 325, speed: 10.6, fireRate: 1.35, damage: 64, spread: 0.004,
    range: 120, magSize: 6, reloadTime: 1.45, abilityCooldown: 6.2,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: 0x1a1e2b, secondaryColor: 0x333b52, accentColor: 0xc084fc, accentHex: '#C084FC',
    gradFrom: '#581C87', gradTo: '#0F172A',
    portraitSrc: '/heroes/hero_vex.png', artSrc: '/heroes/hero_vex_art.png',
    scopeType: 'scope',
    visual: {
      bodyBuild: 'SLIM_FEMALE', headgear: 'ELF_HIGH_BUN', weaponStyle: 'STEALTH_SNIPER',
      skinColor: 0x9daac2, skinShadeColor: 0x7b879e, hairColor: 0xdce6f5, hairHighlightColor: 0xffffff,
      irisColor: 0x38bdf8, lipColor: 0x8b627d, pantsColor: 0x141720, bootColor: 0x1f2533,
      trimColor: 0xfb923c, glowColor: 0xc084fc,
    },
  },
  {
    id: 'luna',
    name: 'LUNA',
    tagline: 'Orbital Cryo-Medic',
    role: HeroRoleClass.SUPPORT,
    rarity: CardRarity.RARE,
    bio: 'White-haired field medic wearing white-framed optics and a cyan comms headset, dressed in a sleek white-and-teal suit with a glowing collar core.',
    weaponName: 'Pulse Med-Blaster',
    weaponType: 'Rapid Cryo-Pulse',
    abilityName: 'Healing Drone',
    abilityDesc: 'Commands her drone to emit a healing cyan wave restoring nearby allies.',
    abilityIcon: AbilityIconType.HEART,
    ultimateName: 'Team Recovery',
    ultimateDesc: 'Triggers a full-squad radiant recovery pulse healing all allies & boosting speed.',
    maxHp: 413, speed: 10.9, fireRate: 4.5, damage: 24, spread: 0.025,
    range: 68, magSize: 20, reloadTime: 1.2, abilityCooldown: 6.5,
    projectileSpeed: 42, splashRadius: 2.8,
    primaryColor: 0xf1f5f9, secondaryColor: 0x0e7490, accentColor: 0x22d3ee, accentHex: '#22D3EE',
    gradFrom: '#0891B2', gradTo: '#164E63',
    portraitSrc: '/heroes/hero_luna.png', artSrc: '/heroes/hero_luna_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_FEMALE', headgear: 'MEDIC_HEADSET', weaponStyle: 'MED_BLASTER',
      skinColor: 0xedc2aa, skinShadeColor: 0xd09c82, hairColor: 0xebf0f6, hairHighlightColor: 0xffffff,
      irisColor: 0xdb2777, lipColor: 0xb85a62, pantsColor: 0x0e7490, bootColor: 0xf1f5f9,
      trimColor: 0x334155, glowColor: 0x22d3ee,
    },
  },
  {
    id: 'bolt',
    name: 'BOLT',
    tagline: 'Winged Arc Specialist',
    role: HeroRoleClass.SPECIALIST,
    rarity: CardRarity.EPIC,
    bio: 'Electric-blue haired aerial specialist in a white-and-blue winged coat with gold lining, wielding a massive Volt Energy Cannon with a glowing cyan core.',
    weaponName: 'Volt Energy Cannon',
    weaponType: 'Heavy Plasma Cannon',
    abilityName: 'EMP Blast',
    abilityDesc: 'Releases an electric shockwave damaging, knocking back, and disrupting foes.',
    abilityIcon: AbilityIconType.ZAP,
    ultimateName: 'Overvolt Storm',
    ultimateDesc: 'Charges into electric overdrive firing rapid plasma bolts with a huge EMP nova.',
    maxHp: 388, speed: 11.2, fireRate: 5.4, damage: 28, spread: 0.03,
    range: 72, magSize: 24, reloadTime: 1.3, abilityCooldown: 6.0,
    projectileSpeed: 0, splashRadius: 0,
    primaryColor: 0xf1f5f9, secondaryColor: 0x1d4ed8, accentColor: 0x38bdf8, accentHex: '#38BDF8',
    gradFrom: '#2563EB', gradTo: '#0C4A6E',
    portraitSrc: '/heroes/hero_bolt.png', artSrc: '/heroes/hero_bolt_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'SPIKY_WING_ANIME', weaponStyle: 'VOLT_CANNON',
      skinColor: 0xf2ccb3, skinShadeColor: 0xd4a78b, hairColor: 0x1e90ff, hairHighlightColor: 0x67e8f9,
      irisColor: 0x2563eb, lipColor: 0xca8a74, pantsColor: 0xe2e8f0, bootColor: 0x1d4ed8,
      trimColor: 0xf59e0b, glowColor: 0x00e5ff,
    },
  },
  {
    id: 'drake',
    name: 'DRAKE',
    tagline: 'Shadow Tech Engineer',
    role: HeroRoleClass.ENGINEER,
    rarity: CardRarity.LEGENDARY,
    bio: 'Hooded shadow-tech operative concealed behind a dark respirator mask with glowing purple slit eyes, neon-purple hood lining, triangle chest core, and sentry turrets.',
    weaponName: 'Void Tech Carbine',
    weaponType: 'Precision Tech Rifle',
    abilityName: 'Deployable Turret',
    abilityDesc: 'Drops an auto-turret that tracks and fires on nearby enemies.',
    abilityIcon: AbilityIconType.WRENCH,
    ultimateName: 'Apex Arsenal',
    ultimateDesc: 'Deploys twin overcharged sentry turrets pulsing electric shockwaves.',
    maxHp: 438, speed: 10.4, fireRate: 4.0, damage: 30, spread: 0.025,
    range: 76, magSize: 22, reloadTime: 1.35, abilityCooldown: 7.5,
    projectileSpeed: 40, splashRadius: 2.8,
    primaryColor: 0x161522, secondaryColor: 0x6b21a8, accentColor: 0xd946ef, accentHex: '#D946EF',
    gradFrom: '#7E22CE', gradTo: '#0F1020',
    portraitSrc: '/heroes/hero_drake.png', artSrc: '/heroes/hero_drake_art.png',
    scopeType: 'reddot',
    visual: {
      bodyBuild: 'ATHLETIC_MALE', headgear: 'SHADOW_HOOD', weaponStyle: 'TECH_CARBINE',
      skinColor: 0x3e355c, skinShadeColor: 0x28223e, hairColor: 0x14131e, hairHighlightColor: 0xa855f7,
      irisColor: 0xe879f9, lipColor: 0x14131e, pantsColor: 0x12111c, bootColor: 0x27223b,
      trimColor: 0xa855f7, glowColor: 0xd946ef, hasMask: true,
    },
  },
];

export const HERO_MAP: Record<string, HeroSpec> = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export function heroById(id: string): HeroSpec {
  return HERO_MAP[id] ?? HEROES[0];
}

export function heroPowerScore(h: HeroSpec, level: number): number {
  return Math.floor(h.maxHp * 0.42 + h.damage * 4.5 + h.speed * 8 + level * 38);
}

export const HERO_SKINS: Record<string, HeroSkinDef[]> = {
  longshot: [
    { id: 'default', name: 'Cobalt Gold', rarity: CardRarity.LEGENDARY, auraHex: '#38BDF8', tintHex: null, unlockType: 'free' },
    { id: 'arctic_aim', name: 'Arctic Scope', rarity: CardRarity.EPIC, auraHex: '#E2E8F0', tintHex: 0xe2e8f0, unlockType: 'coins', cost: 240 },
  ],
  drcrow: [
    { id: 'default', name: 'Plague Violet', rarity: CardRarity.EPIC, auraHex: '#C084FC', tintHex: null, unlockType: 'free' },
    { id: 'toxin_green', name: 'Blight Chemist', rarity: CardRarity.EPIC, auraHex: '#4ADE80', tintHex: 0x4ade80, unlockType: 'coins', cost: 240 },
  ],
  andrometa: [
    { id: 'default', name: 'Starlight Pink', rarity: CardRarity.RARE, auraHex: '#F43F8E', tintHex: null, unlockType: 'free' },
    { id: 'nova_cyan', name: 'Cyber Cyan', rarity: CardRarity.EPIC, auraHex: '#22D3EE', tintHex: 0x22d3ee, unlockType: 'coins', cost: 220 },
  ],
  ronin: [
    { id: 'default', name: 'Crimson Gold', rarity: CardRarity.LEGENDARY, auraHex: '#EF4444', tintHex: null, unlockType: 'free' },
    { id: 'jade_blade', name: 'Jade Shogun', rarity: CardRarity.LEGENDARY, auraHex: '#10B981', tintHex: 0x10b981, unlockType: 'gems', cost: 30 },
  ],
  ranger: [
    { id: 'default', name: 'Tactical Yellow', rarity: CardRarity.COMMON, auraHex: '#FACC15', tintHex: null, unlockType: 'free' },
    { id: 'cyber_volt', name: 'Neon Striker', rarity: CardRarity.RARE, auraHex: '#38BDF8', tintHex: 0x38bdf8, unlockType: 'code', codeName: 'FREESKIN' },
    { id: 'solar_ops', name: 'Solar Ops', rarity: CardRarity.EPIC, auraHex: '#FB923C', tintHex: 0xfb923c, unlockType: 'coins', cost: 220 },
  ],
  titan: [
    { id: 'default', name: 'Crimson Siege', rarity: CardRarity.EPIC, auraHex: '#EF4444', tintHex: null, unlockType: 'free' },
    { id: 'iron_guard', name: 'Iron Bastion', rarity: CardRarity.EPIC, auraHex: '#94A3B8', tintHex: 0x94a3b8, unlockType: 'coins', cost: 260 },
    { id: 'magma_core', name: 'Magma Core', rarity: CardRarity.LEGENDARY, auraHex: '#F97316', tintHex: 0xf97316, unlockType: 'gems', cost: 30 },
  ],
  vex: [
    { id: 'default', name: 'Eclipse Stealth', rarity: CardRarity.LEGENDARY, auraHex: '#C084FC', tintHex: null, unlockType: 'free' },
    { id: 'solar_baron', name: 'Solar Ghost', rarity: CardRarity.LEGENDARY, auraHex: '#38BDF8', tintHex: 0x38bdf8, unlockType: 'code', codeName: 'SOLARIS' },
    { id: 'crimson_eye', name: 'Crimson Optic', rarity: CardRarity.EPIC, auraHex: '#F43F5E', tintHex: 0xf43f5e, unlockType: 'gems', cost: 35 },
  ],
  luna: [
    { id: 'default', name: 'Cryo Medic', rarity: CardRarity.RARE, auraHex: '#22D3EE', tintHex: null, unlockType: 'free' },
    { id: 'emerald_aid', name: 'Emerald Aid', rarity: CardRarity.RARE, auraHex: '#34D399', tintHex: 0x34d399, unlockType: 'coins', cost: 200 },
    { id: 'aurora_wing', name: 'Aurora Pulse', rarity: CardRarity.EPIC, auraHex: '#A855F7', tintHex: 0xa855f7, unlockType: 'gems', cost: 25 },
  ],
  bolt: [
    { id: 'default', name: 'Arc Storm', rarity: CardRarity.EPIC, auraHex: '#38BDF8', tintHex: null, unlockType: 'free' },
    { id: 'hyper_volt', name: 'Hyper Volt', rarity: CardRarity.EPIC, auraHex: '#A855F7', tintHex: 0xa855f7, unlockType: 'coins', cost: 240 },
    { id: 'gold_spark', name: 'Plasma Gold', rarity: CardRarity.LEGENDARY, auraHex: '#FACC15', tintHex: 0xfacc15, unlockType: 'gems', cost: 30 },
  ],
  drake: [
    { id: 'default', name: 'Void Engineer', rarity: CardRarity.LEGENDARY, auraHex: '#A855F7', tintHex: null, unlockType: 'free' },
    { id: 'neon_wraith', name: 'Neon Wraith', rarity: CardRarity.EPIC, auraHex: '#22D3EE', tintHex: 0x22d3ee, unlockType: 'coins', cost: 280 },
    { id: 'blood_synth', name: 'Crimson Synth', rarity: CardRarity.LEGENDARY, auraHex: '#F43F5E', tintHex: 0xf43f5e, unlockType: 'gems', cost: 35 },
  ],
};

export const GIFT_CODES: GiftCodeDef[] = [
  { code: 'FREESKIN', label: 'Unlocks RANGER · Neon Striker skin +100 Coins', coins: 100, skinHeroId: 'ranger', skinId: 'cyber_volt' },
  { code: 'SOLARIS', label: 'Unlocks VEX · Solar Ghost skin +15 Gems', gems: 15, skinHeroId: 'vex', skinId: 'solar_baron' },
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
  { id: 'tr_0', trophies: 0, arena: 'Arena 1', label: 'Starter Pack', coins: 100, gems: 10, chest: ChestTier.WOOD },
  { id: 'tr_40', trophies: 40, arena: 'Arena 1', label: 'Rookie Vault', coins: 180, gems: 15, gifts: 10 },
  { id: 'tr_90', trophies: 90, arena: 'Arena 2', label: 'Silver Cache', chest: ChestTier.SILVER, coins: 150 },
  { id: 'tr_150', trophies: 150, arena: 'Arena 2', label: 'Striker Bonus', coins: 260, gems: 25, gifts: 18 },
  { id: 'tr_220', trophies: 220, arena: 'Arena 3', label: 'Gold Crate', chest: ChestTier.GOLD, gems: 20 },
  { id: 'tr_320', trophies: 320, arena: 'Arena 4', label: 'Elite Bounty', coins: 400, gems: 35, gifts: 28 },
  { id: 'tr_450', trophies: 450, arena: 'Arena 5', label: 'Inferno Vault', chest: ChestTier.INFERNO, gems: 40 },
  { id: 'tr_600', trophies: 600, arena: 'Champion', label: 'Champion Crown', coins: 800, gems: 75, chest: ChestTier.INFERNO },
];

export const GIFTS_HUNT_TIERS: GiftsHuntTier[] = [
  { id: 'gh_1', giftsRequired: 10, label: '150 Coins', coins: 150 },
  { id: 'gh_2', giftsRequired: 25, label: 'Wooden Chest', chest: ChestTier.WOOD },
  { id: 'gh_3', giftsRequired: 45, label: 'RANGER x6 Cards', cardHero: 'ranger', cardAmount: 6 },
  { id: 'gh_4', giftsRequired: 70, label: 'Silver Chest', chest: ChestTier.SILVER },
  { id: 'gh_5', giftsRequired: 100, label: '25 Gems', gems: 25 },
  { id: 'gh_6', giftsRequired: 140, label: 'Gold Chest', chest: ChestTier.GOLD },
  { id: 'gh_7', giftsRequired: 185, label: 'VEX x8 Cards', cardHero: 'vex', cardAmount: 8 },
  { id: 'gh_8', giftsRequired: 240, label: 'Inferno Chest', chest: ChestTier.INFERNO, gems: 35 },
];

export const SEASON_PASS_TIERS: SeasonPassTier[] = [
  { id: 'sp_1', xpRequired: 100, label: '120 Coins', coins: 120, gifts: 6 },
  { id: 'sp_2', xpRequired: 250, label: 'Silver Chest', chest: ChestTier.SILVER },
  { id: 'sp_3', xpRequired: 450, label: '20 Gems', gems: 20, gifts: 10 },
  { id: 'sp_4', xpRequired: 700, label: 'Gold Chest', chest: ChestTier.GOLD },
  { id: 'sp_5', xpRequired: 1000, label: '350 Coins + 18 Gifts', coins: 350, gifts: 18 },
  { id: 'sp_6', xpRequired: 1400, label: 'Inferno Chest', chest: ChestTier.INFERNO, gems: 30 },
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

export function defaultChestSlots(nowMs: number = Date.now()): (ChestSlot | null)[] {
  return [
    { slotIndex: 0, id: `chest_init_0_${nowMs}`, tier: ChestTier.WOOD, unlockDurationSec: CHEST_TIER_META[ChestTier.WOOD].unlockSec, unlockEndsAtMs: nowMs - 1000 },
    { slotIndex: 1, id: `chest_init_1_${nowMs}`, tier: ChestTier.SILVER, unlockDurationSec: CHEST_TIER_META[ChestTier.SILVER].unlockSec, unlockEndsAtMs: null },
    null,
    null,
  ];
}

export function createDefaultProfile(): PlayerProfile {
  return {
    trophies: 120,
    coins: 450,
    gems: 40,
    bestScore: 0,
    wins: 0,
    matches: 0,
    totalElims: 0,
    dailyClaimedDate: '',
    heroLevels: defaultHeroLevels(),
    unlockedSkins: defaultUnlockedSkins(),
    equippedSkins: defaultEquippedSkins(),
    redeemedCodes: [],
  };
}

export function createDefaultLobby(nowMs: number = Date.now()): LobbyState {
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
    musicEnabled: true,
    autoFire: false,
    cameraMode: CameraMode.THIRD,
    sensitivity: 1.0,
    graphicsQuality: GraphicsQuality.AUTO,
    lightingPreset: LightingPreset.GOLDEN_HOUR,
    cameraDistance: 6.2,
    showFps: false,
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

export function rollChestReward(tier: ChestTier): ChestRewardRoll {
  const m = CHEST_TIER_META[tier];
  const coins = m.coinsMin + Math.floor(Math.random() * Math.max(1, m.coinsMax - m.coinsMin + 1));
  const gems = m.gemsMin + Math.floor(Math.random() * Math.max(1, m.gemsMax - m.gemsMin + 1));
  const numStacks = tier === ChestTier.INFERNO || tier === ChestTier.GOLD ? 3 : 2;
  const picks: Record<string, number> = {};
  let remaining = m.cardsCount;
  for (let i = 0; i < numStacks; i++) {
    if (remaining <= 0) break;
    const hero = HEROES[Math.floor(Math.random() * HEROES.length)].id;
    const amt = i === numStacks - 1 ? remaining : Math.max(1, Math.floor(remaining / (numStacks - i)));
    picks[hero] = (picks[hero] ?? 0) + amt;
    remaining -= amt;
  }
  return {
    tier,
    chestName: m.title,
    coins,
    gems,
    gifts: m.giftsBonus,
    cards: picks,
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
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
