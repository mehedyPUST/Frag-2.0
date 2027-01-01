import type { CardRarity, HeroClassId } from './types';

export type HeroRoleClass = 'Assault' | 'Tank' | 'Sniper' | 'Support' | 'Specialist';

/**
 * Single source of truth for ALL 6 FRAGGO heroes, mapped 1:1 to the user's
 * provided reference character sheets stored in /public/assets/heroes/.
 */
export type FraggoHeroId =
  | 'dan'
  | 'vlad'
  | 'longshot'
  | 'slimer'
  | 'baron'
  | 'brutus';

export interface FraggoHeroSpec {
  id: FraggoHeroId;
  name: string;
  tagline: string;
  heroClass: HeroRoleClass;
  rarity: CardRarity;
  personality: string;
  weaponName: string;
  weaponType: string;
  abilityName: string;
  abilityDesc: string;
  ultimateName: string;
  ultimateDesc: string;
  hp: number;
  damage: number;
  speed: number;
  fireRate: number;
  range: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  emissiveHex: string;
  primaryNum: number;
  secondaryNum: number;
  accentNum: number;
  emissiveNum: number;
  cardGradFrom: string;
  cardGradTo: string;
  /** Exact matching reference portrait & art from /public/assets/heroes/ */
  portraitUrl: string;
  artUrl: string;
  hasGun: boolean;
  defaultUnlocked: boolean;
  unlockCoins?: number;
  unlockGems?: number;
  /** Maps directly to the playable combat kit in FragEngine */
  engineClass: HeroClassId;
  heightScale: number;
}

export const FRAGGO_HEROES: FraggoHeroSpec[] = [
  {
    id: 'dan',
    name: 'Dan',
    tagline: 'Dual Blaster Champion',
    heroClass: 'Assault',
    rarity: 'rare',
    personality: 'Three-time championship icon rocking sunglasses, red #10 jacket, and twin rapid blasters.',
    weaponName: 'Dual Red Blasters',
    weaponType: 'Rapid Dual Pistols',
    abilityName: 'Turbo Boost',
    abilityDesc: 'Dashes forward at high speed and immediately restores 45 HP.',
    ultimateName: 'Overdrive Barrage',
    ultimateDesc: 'Unleashes 5s rapid-fire overdrive with boosted speed and golden aura.',
    hp: 155,
    damage: 32,
    speed: 11.4,
    fireRate: 7.2,
    range: 62,
    primaryHex: '#dc2626',
    secondaryHex: '#2563eb',
    accentHex: '#facc15',
    emissiveHex: '#fb923c',
    primaryNum: 0xdc2626,
    secondaryNum: 0x2563eb,
    accentNum: 0xfacc15,
    emissiveNum: 0xfb923c,
    cardGradFrom: '#f97316',
    cardGradTo: '#b91c1c',
    portraitUrl: '/assets/heroes/dan_portrait.png',
    artUrl: '/assets/heroes/dan_art.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'dan',
    heightScale: 1.0,
  },
  {
    id: 'vlad',
    name: 'Vlad',
    tagline: 'Immortal Winged Sniper',
    heroClass: 'Sniper',
    rarity: 'legendary',
    personality: 'Immortal duelist with crimson bat wings, silver hair, and a life-draining scoped sniper rifle.',
    weaponName: 'Vamp Sniper Rifle',
    weaponType: 'Scoped Lifesteal Rail',
    abilityName: 'Bat Float',
    abilityDesc: 'Levitates above the battlefield while draining enemy health on every hit.',
    ultimateName: 'Blood Nova',
    ultimateDesc: 'Detonates a crimson drain wave that damages enemies and heals you.',
    hp: 140,
    damage: 42,
    speed: 10.6,
    fireRate: 1.9,
    range: 92,
    primaryHex: '#3b0764',
    secondaryHex: '#0f172a',
    accentHex: '#facc15',
    emissiveHex: '#ec4899',
    primaryNum: 0x3b0764,
    secondaryNum: 0x0f172a,
    accentNum: 0xfacc15,
    emissiveNum: 0xec4899,
    cardGradFrom: '#facc15',
    cardGradTo: '#be185d',
    portraitUrl: '/assets/heroes/vlad_portrait.png',
    artUrl: '/assets/heroes/vlad_art.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'vlad',
    heightScale: 1.06,
  },
  {
    id: 'longshot',
    name: 'Long Shot',
    tagline: 'Cyber Pirate Marksman',
    heroClass: 'Sniper',
    rarity: 'epic',
    personality: 'Cyber pirate sniper wearing a tricorn hat, white fur cape, and gold eyepatch.',
    weaponName: 'Pirate Rail Rifle',
    weaponType: 'Long-Range Piercer',
    abilityName: 'Wall Pierce',
    abilityDesc: 'Fires an overcharged beam that punches straight through cover and shields.',
    ultimateName: 'Broadside Volley',
    ultimateDesc: 'Fires 3 piercing rail cannons simultaneously in a devastating fan.',
    hp: 125,
    damage: 58,
    speed: 10.2,
    fireRate: 1.35,
    range: 112,
    primaryHex: '#1e293b',
    secondaryHex: '#b91c1c',
    accentHex: '#f59e0b',
    emissiveHex: '#facc15',
    primaryNum: 0x1e293b,
    secondaryNum: 0xb91c1c,
    accentNum: 0xf59e0b,
    emissiveNum: 0xfacc15,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#d97706',
    portraitUrl: '/assets/heroes/longshot_portrait.png',
    artUrl: '/assets/heroes/longshot_art.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'longshot',
    heightScale: 1.05,
  },
  {
    id: 'slimer',
    name: 'Slimer',
    tagline: 'Hazmat Toxin Blaster',
    heroClass: 'Specialist',
    rarity: 'epic',
    personality: 'Half-man, half-toxin scientist blasting bouncing green slime bombs from his hazmat rig.',
    weaponName: 'Slime Cannon',
    weaponType: 'Bouncing Splash Launcher',
    abilityName: 'Toxic Barrage',
    abilityDesc: 'Launches 3 bouncing toxin bombs that burst into slowing slime puddles.',
    ultimateName: 'Biohazard Surge',
    ultimateDesc: 'Lobs a 5-bomb toxic ring around the arena and restores 60 HP.',
    hp: 195,
    damage: 38,
    speed: 9.6,
    fireRate: 1.75,
    range: 64,
    primaryHex: '#f59e0b',
    secondaryHex: '#ea580c',
    accentHex: '#374151',
    emissiveHex: '#22c55e',
    primaryNum: 0xf59e0b,
    secondaryNum: 0xea580c,
    accentNum: 0x374151,
    emissiveNum: 0x22c55e,
    cardGradFrom: '#10b981',
    cardGradTo: '#ca8a04',
    portraitUrl: '/assets/heroes/slimer_portrait.png',
    artUrl: '/assets/heroes/slimer_art.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'slimer',
    heightScale: 1.02,
  },
  {
    id: 'baron',
    name: 'Baron Voodoo',
    tagline: 'Revive Hacker',
    heroClass: 'Support',
    rarity: 'legendary',
    personality: 'Master hacker in a purple skull coat and feathered top hat who brings allies back to fight.',
    weaponName: 'Voodoo Skull Staff',
    weaponType: 'Hex Bolt Staff',
    abilityName: 'Reanimate',
    abilityDesc: 'Pulses emerald energy to heal nearby squadmates and boost speed.',
    ultimateName: 'Hex Storm',
    ultimateDesc: 'Channels a massive voodoo ring that heals allies and blasts enemies.',
    hp: 165,
    damage: 29,
    speed: 10.6,
    fireRate: 3.1,
    range: 70,
    primaryHex: '#7e22ce',
    secondaryHex: '#1e293b',
    accentHex: '#f8fafc',
    emissiveHex: '#4ade80',
    primaryNum: 0x7e22ce,
    secondaryNum: 0x1e293b,
    accentNum: 0xf8fafc,
    emissiveNum: 0x4ade80,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#16a34a',
    portraitUrl: '/assets/heroes/baron_portrait.png',
    artUrl: '/assets/heroes/baron_art.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'baron',
    heightScale: 1.04,
  },
  {
    id: 'brutus',
    name: 'Brutus',
    tagline: 'Shackled Arena Tank',
    heroClass: 'Tank',
    rarity: 'rare',
    personality: 'Colossal masked pit fighter wearing spiked iron wrist shackles and torn arena trunks.',
    weaponName: 'Iron Gauntlets',
    weaponType: 'Shockwave Chain Smash',
    abilityName: 'Ground Slam',
    abilityDesc: 'Unleashes a seismic shockwave that launches nearby enemies back.',
    ultimateName: 'Titan Rampage',
    ultimateDesc: 'Leap slams for massive AoE damage and gains 5s iron armor.',
    hp: 280,
    damage: 44,
    speed: 9.4,
    fireRate: 2.3,
    range: 24,
    primaryHex: '#e5b899',
    secondaryHex: '#dc2626',
    accentHex: '#f97316',
    emissiveHex: '#fb7185',
    primaryNum: 0xe5b899,
    secondaryNum: 0xdc2626,
    accentNum: 0xf97316,
    emissiveNum: 0xfb7185,
    cardGradFrom: '#ea580c',
    cardGradTo: '#475569',
    portraitUrl: '/assets/heroes/brute_portrait.png',
    artUrl: '/assets/heroes/brute_art.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'brutus',
    heightScale: 1.15,
  },
];

export const HERO_CLASS_COLOR: Record<HeroRoleClass, string> = {
  Assault: '#ef4444',
  Tank: '#3b82f6',
  Sniper: '#facc15',
  Support: '#10b981',
  Specialist: '#c084fc',
};

export const RARITY_COLORS: Record<CardRarity, { hex: string; label: string; glow: string }> = {
  common: { hex: '#38bdf8', label: 'COMMON', glow: 'rgba(56,189,248,0.45)' },
  rare: { hex: '#fb923c', label: 'RARE', glow: 'rgba(251,146,60,0.48)' },
  epic: { hex: '#c084fc', label: 'EPIC', glow: 'rgba(192,132,252,0.52)' },
  legendary: { hex: '#facc15', label: 'LEGENDARY', glow: 'rgba(250,204,21,0.6)' },
};

export interface FraggoProgress {
  unlockedHeroIds: FraggoHeroId[];
  heroLevels: Record<FraggoHeroId, number>;
  selectedHeroId: FraggoHeroId;
  claimedMissions: string[];
}

const PROGRESS_KEY = 'fraggo_roster_v2';

export function defaultFraggoProgress(): FraggoProgress {
  return {
    unlockedHeroIds: FRAGGO_HEROES.filter((h) => h.defaultUnlocked).map((h) => h.id),
    heroLevels: {
      dan: 3,
      vlad: 2,
      longshot: 2,
      slimer: 2,
      baron: 1,
      brutus: 1,
    },
    selectedHeroId: 'dan',
    claimedMissions: [],
  };
}

export function loadFraggoProgress(): FraggoProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaultFraggoProgress();
    const parsed = JSON.parse(raw) as Partial<FraggoProgress>;
    const def = defaultFraggoProgress();
    const validIds = new Set<FraggoHeroId>(FRAGGO_HEROES.map((h) => h.id));
    const unlocked = Array.isArray(parsed.unlockedHeroIds)
      ? Array.from(new Set([...def.unlockedHeroIds, ...parsed.unlockedHeroIds.filter((id): id is FraggoHeroId => validIds.has(id))]))
      : def.unlockedHeroIds;
    const selectedHeroId =
      parsed.selectedHeroId && validIds.has(parsed.selectedHeroId)
        ? parsed.selectedHeroId
        : def.selectedHeroId;
    return {
      unlockedHeroIds: unlocked,
      heroLevels: { ...def.heroLevels, ...(parsed.heroLevels ?? {}) },
      selectedHeroId,
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
    };
  } catch {
    return defaultFraggoProgress();
  }
}

export function saveFraggoProgress(p: FraggoProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

export function getHeroById(id: FraggoHeroId): FraggoHeroSpec {
  return FRAGGO_HEROES.find((h) => h.id === id) ?? FRAGGO_HEROES[0];
}

export function mapEngineHeroToFraggo(heroId: string): FraggoHeroId {
  switch (heroId) {
    case 'dan':
      return 'dan';
    case 'vlad':
      return 'vlad';
    case 'longshot':
      return 'longshot';
    case 'slimer':
      return 'slimer';
    case 'baron':
      return 'baron';
    case 'brute':
    case 'brutus':
      return 'brutus';
    default:
      return 'dan';
  }
}
