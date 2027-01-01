import type { CardRarity, HeroClassId } from './types';

export type HeroRoleClass = 'Assault' | 'Tank' | 'Sniper' | 'Support' | 'Engineer' | 'Specialist';

export type FraggoHeroId =
  | 'vex'
  | 'bastion'
  | 'kestrel'
  | 'lyra'
  | 'torque'
  | 'pyrox'
  | 'nyx'
  | 'orion';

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
  defaultUnlocked: boolean;
  unlockCoins?: number;
  unlockGems?: number;
  /** Maps cleanly to existing playable combat kit in FragEngine */
  engineClass: HeroClassId;
  heightScale: number;
}

export const FRAGGO_HEROES: FraggoHeroSpec[] = [
  {
    id: 'vex',
    name: 'Vex',
    tagline: 'Jet-Striker Vanguard',
    heroClass: 'Assault',
    rarity: 'rare',
    personality: 'Bold, relentless, always first into the breach.',
    weaponName: 'Twin Pulse SMGs',
    weaponType: 'Rapid Dual Energy',
    abilityName: 'Overdrive Dash',
    abilityDesc: 'Surges forward with turbo jets and restores hull shields.',
    hp: 160,
    damage: 34,
    speed: 11.8,
    fireRate: 7.8,
    range: 64,
    primaryHex: '#ef4444',
    secondaryHex: '#1e293b',
    accentHex: '#f8fafc',
    emissiveHex: '#fb923c',
    primaryNum: 0xef4444,
    secondaryNum: 0x1e293b,
    accentNum: 0xf8fafc,
    emissiveNum: 0xfb923c,
    defaultUnlocked: true,
    engineClass: 'dan',
    heightScale: 1.0,
  },
  {
    id: 'bastion',
    name: 'Bastion-9',
    tagline: 'Titanium Siege Warden',
    heroClass: 'Tank',
    rarity: 'epic',
    personality: 'Unshakeable protector forged for frontline holds.',
    weaponName: 'Flak Cannon',
    weaponType: 'Heavy Area Blast',
    abilityName: 'Aegis Barrier',
    abilityDesc: 'Absorbs incoming fire and detonates shockwave rounds.',
    hp: 265,
    damage: 42,
    speed: 9.2,
    fireRate: 2.1,
    range: 56,
    primaryHex: '#2563eb',
    secondaryHex: '#0f172a',
    accentHex: '#f59e0b',
    emissiveHex: '#38bdf8',
    primaryNum: 0x2563eb,
    secondaryNum: 0x0f172a,
    accentNum: 0xf59e0b,
    emissiveNum: 0x38bdf8,
    defaultUnlocked: true,
    engineClass: 'slimer',
    heightScale: 1.12,
  },
  {
    id: 'kestrel',
    name: 'Kestrel',
    tagline: 'Zero-Drift Marksman',
    heroClass: 'Sniper',
    rarity: 'legendary',
    personality: 'Cool, calculating precision from across the skyline.',
    weaponName: 'Twin-Rail Rifle',
    weaponType: 'Long-Range Railgun',
    abilityName: 'Rail Piercer',
    abilityDesc: 'Fires an overcharged beam that pierces cover and shields.',
    hp: 125,
    damage: 64,
    speed: 10.6,
    fireRate: 1.4,
    range: 115,
    primaryHex: '#f1f5f9',
    secondaryHex: '#111827',
    accentHex: '#facc15',
    emissiveHex: '#38bdf8',
    primaryNum: 0xf1f5f9,
    secondaryNum: 0x111827,
    accentNum: 0xfacc15,
    emissiveNum: 0x38bdf8,
    defaultUnlocked: true,
    engineClass: 'longshot',
    heightScale: 1.05,
  },
  {
    id: 'lyra',
    name: 'Lyra',
    tagline: 'Aero-Medic Beacon',
    heroClass: 'Support',
    rarity: 'rare',
    personality: 'Calm tactician keeping every squadmate airborne.',
    weaponName: 'Bio-Emitter Carbine',
    weaponType: 'Pulse Heal Beam',
    abilityName: 'Pulse Mend',
    abilityDesc: 'Levitates above chaos while draining foes and healing allies.',
    hp: 150,
    damage: 30,
    speed: 10.9,
    fireRate: 3.4,
    range: 76,
    primaryHex: '#10b981',
    secondaryHex: '#f8fafc',
    accentHex: '#fb7185',
    emissiveHex: '#34d399',
    primaryNum: 0x10b981,
    secondaryNum: 0xf8fafc,
    accentNum: 0xfb7185,
    emissiveNum: 0x34d399,
    defaultUnlocked: true,
    engineClass: 'vlad',
    heightScale: 0.97,
  },
  {
    id: 'torque',
    name: 'Torque',
    tagline: 'Arc-Turret Architect',
    heroClass: 'Engineer',
    rarity: 'epic',
    personality: 'Sharp-witted builder who fortifies lanes with plasma hardware.',
    weaponName: 'Arc-Rivet Carbine',
    weaponType: 'Charged Bolt Gun',
    abilityName: 'Sentry Surge',
    abilityDesc: 'Deploys shock-charged ordnance and repairs nearby armor plates.',
    hp: 210,
    damage: 38,
    speed: 10.1,
    fireRate: 2.6,
    range: 70,
    primaryHex: '#f59e0b',
    secondaryHex: '#0f172a',
    accentHex: '#2dd4bf',
    emissiveHex: '#22d3ee',
    primaryNum: 0xf59e0b,
    secondaryNum: 0x0f172a,
    accentNum: 0x2dd4bf,
    emissiveNum: 0x22d3ee,
    defaultUnlocked: true,
    engineClass: 'slimer',
    heightScale: 1.01,
  },
  {
    id: 'pyrox',
    name: 'Pyrox',
    tagline: 'Reactor Demolitionist',
    heroClass: 'Specialist',
    rarity: 'epic',
    personality: 'High-energy inventor who turns cover into lava zones.',
    weaponName: 'Magma Launcher',
    weaponType: 'Bouncing Plasma',
    abilityName: 'Thermite Arc',
    abilityDesc: 'Launches 3 bouncing molten cores with wide splash impact.',
    hp: 195,
    damage: 46,
    speed: 9.8,
    fireRate: 1.85,
    range: 62,
    primaryHex: '#f97316',
    secondaryHex: '#1f2937',
    accentHex: '#facc15',
    emissiveHex: '#fb923c',
    primaryNum: 0xf97316,
    secondaryNum: 0x1f2937,
    accentNum: 0xfacc15,
    emissiveNum: 0xfb923c,
    defaultUnlocked: true,
    engineClass: 'slimer',
    heightScale: 1.03,
  },
  {
    id: 'nyx',
    name: 'Nyx',
    tagline: 'Phantom Wing Assassin',
    heroClass: 'Specialist',
    rarity: 'legendary',
    personality: 'Silent duelist gliding through shadows with neon blades.',
    weaponName: 'Dual Void Pistols',
    weaponType: 'High-Mobility Burst',
    abilityName: 'Shadow Drift',
    abilityDesc: 'Rises on holo-wings, turning damage directly into health.',
    hp: 142,
    damage: 48,
    speed: 11.4,
    fireRate: 2.3,
    range: 88,
    primaryHex: '#7c3aed',
    secondaryHex: '#0f172a',
    accentHex: '#f43f5e',
    emissiveHex: '#e879f9',
    primaryNum: 0x7c3aed,
    secondaryNum: 0x0f172a,
    accentNum: 0xf43f5e,
    emissiveNum: 0xe879f9,
    defaultUnlocked: false,
    unlockCoins: 350,
    engineClass: 'vlad',
    heightScale: 1.0,
  },
  {
    id: 'orion',
    name: 'Orion',
    tagline: 'Celestial Rail Captain',
    heroClass: 'Sniper',
    rarity: 'legendary',
    personality: 'Championship veteran wielding prism-focused star beams.',
    weaponName: 'Prism Lance',
    weaponType: 'Charged Beam Rifle',
    abilityName: 'Starfall Beam',
    abilityDesc: 'Unleashes a piercing solar ray straight through barriers.',
    hp: 138,
    damage: 68,
    speed: 10.4,
    fireRate: 1.5,
    range: 118,
    primaryHex: '#0ea5e9',
    secondaryHex: '#0c1631',
    accentHex: '#fde047',
    emissiveHex: '#facc15',
    primaryNum: 0x0ea5e9,
    secondaryNum: 0x0c1631,
    accentNum: 0xfde047,
    emissiveNum: 0xfacc15,
    defaultUnlocked: false,
    unlockGems: 30,
    engineClass: 'longshot',
    heightScale: 1.08,
  },
];

export const HERO_CLASS_COLOR: Record<HeroRoleClass, string> = {
  Assault: '#ef4444',
  Tank: '#3b82f6',
  Sniper: '#facc15',
  Support: '#10b981',
  Engineer: '#06b6d4',
  Specialist: '#c084fc',
};

export const RARITY_COLORS: Record<CardRarity, { hex: string; label: string; glow: string }> = {
  common: { hex: '#38bdf8', label: 'COMMON', glow: 'rgba(56,189,248,0.45)' },
  rare: { hex: '#fb923c', label: 'RARE', glow: 'rgba(251,146,60,0.45)' },
  epic: { hex: '#c084fc', label: 'EPIC', glow: 'rgba(192,132,252,0.5)' },
  legendary: { hex: '#facc15', label: 'LEGENDARY', glow: 'rgba(250,204,21,0.55)' },
};

export interface FraggoProgress {
  unlockedHeroIds: FraggoHeroId[];
  heroLevels: Record<FraggoHeroId, number>;
  selectedHeroId: FraggoHeroId;
  claimedMissions: string[];
}

const PROGRESS_KEY = 'fraggo_roster_v1';

export function defaultFraggoProgress(): FraggoProgress {
  return {
    unlockedHeroIds: FRAGGO_HEROES.filter((h) => h.defaultUnlocked).map((h) => h.id),
    heroLevels: {
      vex: 3,
      bastion: 2,
      kestrel: 2,
      lyra: 1,
      torque: 2,
      pyrox: 1,
      nyx: 1,
      orion: 1,
    },
    selectedHeroId: 'vex',
    claimedMissions: [],
  };
}

export function loadFraggoProgress(): FraggoProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaultFraggoProgress();
    const parsed = JSON.parse(raw) as Partial<FraggoProgress>;
    const def = defaultFraggoProgress();
    const unlocked = Array.isArray(parsed.unlockedHeroIds)
      ? Array.from(new Set([...def.unlockedHeroIds, ...parsed.unlockedHeroIds]))
      : def.unlockedHeroIds;
    return {
      unlockedHeroIds: unlocked as FraggoHeroId[],
      heroLevels: { ...def.heroLevels, ...(parsed.heroLevels ?? {}) },
      selectedHeroId:
        parsed.selectedHeroId && FRAGGO_HEROES.some((h) => h.id === parsed.selectedHeroId)
          ? parsed.selectedHeroId
          : def.selectedHeroId,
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

export function mapEngineHeroToFraggo(heroId: string, preferSelected?: FraggoHeroId): FraggoHeroId {
  if (preferSelected) {
    const sel = getHeroById(preferSelected);
    if (sel.engineClass === heroId) return sel.id;
  }
  switch (heroId) {
    case 'dan':
      return 'vex';
    case 'vlad':
      return 'nyx';
    case 'longshot':
      return 'kestrel';
    case 'slimer':
      return 'bastion';
    case 'baron':
      return 'lyra';
    case 'brute':
      return 'torque';
    default:
      return 'vex';
  }
}
