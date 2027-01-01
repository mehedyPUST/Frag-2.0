import type { CardRarity, HeroClassId } from './types';

export type HeroRoleClass =
  | 'Assault'
  | 'Tank'
  | 'Sniper'
  | 'Support'
  | 'Specialist'
  | 'Engineer';

/**
 * Single source of truth for the official 6-hero FRAGGO roster.
 */
export type FraggoHeroId =
  | 'longshot'
  | 'drcrow'
  | 'andrometa'
  | 'ronin'
  | 'ranger'
  | 'titan'
  | 'vex'
  | 'luna'
  | 'bolt'
  | 'drake';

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
  abilityIcon: 'flame' | 'shield' | 'crosshair' | 'heart' | 'zap' | 'wrench';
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
  portraitUrl: string;
  artUrl: string;
  portraitCrop?: { x: string; y: string; size: string };
  hasGun: boolean;
  defaultUnlocked: boolean;
  unlockCoins?: number;
  unlockGems?: number;
  engineClass: HeroClassId;
  heightScale: number;
}

export const FRAGGO_HEROES: FraggoHeroSpec[] = [
  {
    id: 'longshot',
    name: 'LONGSHOT',
    tagline: 'Skyline Rail Sniper',
    heroClass: 'Sniper',
    rarity: 'legendary',
    personality: 'Bold blue-and-gold futuristic sharpshooter with silver hair, cyan visor optics, and a long-range rail sniper rifle.',
    weaponName: 'Apex Rail Sniper',
    weaponType: 'Precision Rail Rifle',
    abilityName: 'Piercing Lock',
    abilityDesc: 'Fires a high-velocity cyan rail bolt straight through enemy armor.',
    abilityIcon: 'crosshair',
    ultimateName: 'Deadeye Barrage',
    ultimateDesc: 'Unleashes a precision triple-beam rail volley across the arena.',
    hp: 370,
    damage: 68,
    speed: 10.9,
    fireRate: 1.55,
    range: 128,
    primaryHex: '#136bf0',
    secondaryHex: '#0f172a',
    accentHex: '#facc15',
    emissiveHex: '#38bdf8',
    primaryNum: 0x136bf0,
    secondaryNum: 0x0f172a,
    accentNum: 0xfacc15,
    emissiveNum: 0x38bdf8,
    cardGradFrom: '#2563eb',
    cardGradTo: '#0c4a6e',
    portraitUrl: '/assets/aistudio/image_53b8daca.png',
    artUrl: '/assets/aistudio/image_53b8daca.png',
    portraitCrop: { x: '17%', y: '18%', size: '780%' },
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'longshot',
    heightScale: 1.04,
  },
  {
    id: 'drcrow',
    name: 'DR. CROW',
    tagline: 'Venom Combat Scientist',
    heroClass: 'Specialist',
    rarity: 'epic',
    personality: 'Dark plague-masked scientist in a violet-lined trench coat wielding bubbling purple venom and a sleek sidearm.',
    weaponName: 'Plague Vaporizer',
    weaponType: 'Alchemical Blaster',
    abilityName: 'Toxic Flask',
    abilityDesc: 'Shatters a volatile purple vial that blasts and knocks back nearby foes.',
    abilityIcon: 'zap',
    ultimateName: 'Violet Miasma',
    ultimateDesc: 'Triggers a massive violet alchemy nova damaging enemies and restoring HP.',
    hp: 420,
    damage: 34,
    speed: 10.8,
    fireRate: 3.6,
    range: 74,
    primaryHex: '#1f192d',
    secondaryHex: '#9333ea',
    accentHex: '#c084fc',
    emissiveHex: '#e879f9',
    primaryNum: 0x1f192d,
    secondaryNum: 0x9333ea,
    accentNum: 0xc084fc,
    emissiveNum: 0xe879f9,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#1e1b4b',
    portraitUrl: '/assets/aistudio/image_53b8daca.png',
    artUrl: '/assets/aistudio/image_53b8daca.png',
    portraitCrop: { x: '41%', y: '19%', size: '760%' },
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'drcrow',
    heightScale: 1.05,
  },
  {
    id: 'andrometa',
    name: 'ANDROMETA',
    tagline: 'Starlight Cyber Warrior',
    heroClass: 'Assault',
    rarity: 'rare',
    personality: 'Sleek pearl-and-pink sci-fi fighter with asymmetrical silver hair, cyan visor, and a glowing plasma pistol.',
    weaponName: 'Nova Plasma Pistol',
    weaponType: 'Rapid Energy Sidearm',
    abilityName: 'Phase Surge',
    abilityDesc: 'Dashes forward in a sleek cyan-pink surge while recovering health.',
    abilityIcon: 'flame',
    ultimateName: 'Supernova Drive',
    ultimateDesc: 'Overcharges fire rate, speed, and armor with a radiant starlight burst.',
    hp: 405,
    damage: 25,
    speed: 11.8,
    fireRate: 6.2,
    range: 76,
    primaryHex: '#f8fafc',
    secondaryHex: '#1a1a28',
    accentHex: '#f43f8e',
    emissiveHex: '#38bdf8',
    primaryNum: 0xf8fafc,
    secondaryNum: 0x1a1a28,
    accentNum: 0xf43f8e,
    emissiveNum: 0x38bdf8,
    cardGradFrom: '#ec4899',
    cardGradTo: '#0f172a',
    portraitUrl: '/assets/aistudio/image_53b8daca.png',
    artUrl: '/assets/aistudio/image_53b8daca.png',
    portraitCrop: { x: '65%', y: '23%', size: '820%' },
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'andrometa',
    heightScale: 1.01,
  },
  {
    id: 'ronin',
    name: 'RONIN',
    tagline: 'Cyber Blade Warrior',
    heroClass: 'Tank',
    rarity: 'legendary',
    personality: 'Armored samurai warrior in a woven bamboo kasa hat and golden oni mask wielding a razor steel katana.',
    weaponName: 'Crimson Katana',
    weaponType: 'Shockwave Blade',
    abilityName: 'Blade Gale',
    abilityDesc: 'Cleaves forward with a fierce crimson shockwave launching enemies back.',
    abilityIcon: 'shield',
    ultimateName: 'Dragon Tempest',
    ultimateDesc: 'Gains heavy samurai armor, heals HP, and unleashes a massive crimson slash wave.',
    hp: 640,
    damage: 46,
    speed: 11.5,
    fireRate: 2.8,
    range: 42,
    primaryHex: '#dc2626',
    secondaryHex: '#16171d',
    accentHex: '#eab308',
    emissiveHex: '#ef4444',
    primaryNum: 0xdc2626,
    secondaryNum: 0x16171d,
    accentNum: 0xeab308,
    emissiveNum: 0xef4444,
    cardGradFrom: '#dc2626',
    cardGradTo: '#450a0a',
    portraitUrl: '/assets/aistudio/image_53b8daca.png',
    artUrl: '/assets/aistudio/image_53b8daca.png',
    portraitCrop: { x: '87.5%', y: '20%', size: '780%' },
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'ronin',
    heightScale: 1.04,
  },
  {
    id: 'ranger',
    name: 'RANGER',
    tagline: 'Tactical Flame Striker',
    heroClass: 'Assault',
    rarity: 'common',
    personality: 'Athletic frontliner in a yellow-and-black tactical jacket with amber shades and a high-tempo assault rifle.',
    weaponName: 'Viper Assault Rifle',
    weaponType: 'Rapid Tactical Rifle',
    abilityName: 'Flame Dash',
    abilityDesc: 'Ignites forward in a fiery burst, dodging shots and restoring 90 HP.',
    abilityIcon: 'flame',
    ultimateName: 'Blazing Salvo',
    ultimateDesc: 'Overheats rifle for 5s with faster fire rate, speed boost, and fiery aura.',
    hp: 413,
    damage: 20,
    speed: 11.4,
    fireRate: 7.5,
    range: 70,
    primaryHex: '#facc15',
    secondaryHex: '#18181b',
    accentHex: '#22d3ee',
    emissiveHex: '#f97316',
    primaryNum: 0xfacc15,
    secondaryNum: 0x18181b,
    accentNum: 0x22d3ee,
    emissiveNum: 0xf97316,
    cardGradFrom: '#facc15',
    cardGradTo: '#b45309',
    portraitUrl: '/assets/aistudio/image_f86994f0.png',
    artUrl: '/assets/aistudio/image_f86994f0.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'ranger',
    heightScale: 1.02,
  },
  {
    id: 'titan',
    name: 'TITAN',
    tagline: 'Armored Juggernaut',
    heroClass: 'Tank',
    rarity: 'epic',
    personality: 'Colossal warrior clad in heavy crimson-and-steel armor built to absorb fire and shatter enemy lines.',
    weaponName: 'Siege Riot Cannon',
    weaponType: 'Heavy Kinetic Blaster',
    abilityName: 'Shield Smash',
    abilityDesc: 'Raises heavy armor and slams forward with a shockwave knocking enemies back.',
    abilityIcon: 'shield',
    ultimateName: 'Juggernaut Rampage',
    ultimateDesc: 'Gains massive iron armor, heals 200 HP, and unleashes a seismic slam.',
    hp: 775,
    damage: 44,
    speed: 9.2,
    fireRate: 2.1,
    range: 34,
    primaryHex: '#b91c1c',
    secondaryHex: '#1f2937',
    accentHex: '#ef4444',
    emissiveHex: '#fb923c',
    primaryNum: 0xb91c1c,
    secondaryNum: 0x1f2937,
    accentNum: 0xef4444,
    emissiveNum: 0xfb923c,
    cardGradFrom: '#dc2626',
    cardGradTo: '#450a0a',
    portraitUrl: '/assets/aistudio/image_4f05eba0.png',
    artUrl: '/assets/aistudio/image_4f05eba0.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'titan',
    heightScale: 1.16,
  },
  {
    id: 'vex',
    name: 'VEX',
    tagline: 'Phantom Marksman',
    heroClass: 'Sniper',
    rarity: 'legendary',
    personality: 'White-haired cybernetic sniper in a purple-and-black stealth suit wielding an ultra-precise rail rifle.',
    weaponName: 'Eclipse Sniper Rifle',
    weaponType: 'Precision Optic Rail',
    abilityName: 'Tactical Scope',
    abilityDesc: 'Locks on with a piercing rail shot that slices through multiple enemies (blocked by walls).',
    abilityIcon: 'crosshair',
    ultimateName: 'Phantom Rail',
    ultimateDesc: 'Fires a sweeping 3-beam precision rail volley across the arena.',
    hp: 325,
    damage: 64,
    speed: 10.6,
    fireRate: 1.35,
    range: 120,
    primaryHex: '#1e1b2e',
    secondaryHex: '#581c87',
    accentHex: '#c084fc',
    emissiveHex: '#38bdf8',
    primaryNum: 0x1e1b2e,
    secondaryNum: 0x581c87,
    accentNum: 0xc084fc,
    emissiveNum: 0x38bdf8,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#0f172a',
    portraitUrl: '/assets/aistudio/image_0d3686ad.png',
    artUrl: '/assets/aistudio/image_0d3686ad.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'vex',
    heightScale: 1.0,
  },
  {
    id: 'luna',
    name: 'LUNA',
    tagline: 'Orbital Field Medic',
    heroClass: 'Support',
    rarity: 'rare',
    personality: 'White-and-cyan futuristic combat medic paired with an autonomous healing drone to sustain her squad.',
    weaponName: 'Pulse Med-Blaster',
    weaponType: 'Rapid Cryo-Pulse',
    abilityName: 'Healing Drone',
    abilityDesc: 'Commands her drone to emit a healing cyan wave restoring nearby allies.',
    abilityIcon: 'heart',
    ultimateName: 'Team Recovery',
    ultimateDesc: 'Triggers a full-squad radiant recovery pulse healing all allies & boosting speed.',
    hp: 413,
    damage: 24,
    speed: 10.9,
    fireRate: 4.5,
    range: 68,
    primaryHex: '#f1f5f9',
    secondaryHex: '#0891b2',
    accentHex: '#22d3ee',
    emissiveHex: '#67e8f9',
    primaryNum: 0xf1f5f9,
    secondaryNum: 0x0891b2,
    accentNum: 0x22d3ee,
    emissiveNum: 0x67e8f9,
    cardGradFrom: '#06b6d4',
    cardGradTo: '#164e63',
    portraitUrl: '/assets/aistudio/image_c1c8bdcf.png',
    artUrl: '/assets/aistudio/image_c1c8bdcf.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'luna',
    heightScale: 0.99,
  },
  {
    id: 'bolt',
    name: 'BOLT',
    tagline: 'High-Voltage Specialist',
    heroClass: 'Specialist',
    rarity: 'epic',
    personality: 'Electric-blue haired innovator sporting energized wing fins and a futuristic plasma rifle.',
    weaponName: 'Volt Energy Cannon',
    weaponType: 'Rapid Plasma Rifle',
    abilityName: 'EMP Blast',
    abilityDesc: 'Releases an electric shockwave damaging, knocking back, and disrupting foes.',
    abilityIcon: 'zap',
    ultimateName: 'Overvolt Storm',
    ultimateDesc: 'Charges into electric overdrive firing rapid plasma bolts with a huge EMP nova.',
    hp: 388,
    damage: 28,
    speed: 11.2,
    fireRate: 5.4,
    range: 72,
    primaryHex: '#0f172a',
    secondaryHex: '#2563eb',
    accentHex: '#38bdf8',
    emissiveHex: '#60a5fa',
    primaryNum: 0x0f172a,
    secondaryNum: 0x2563eb,
    accentNum: 0x38bdf8,
    emissiveNum: 0x60a5fa,
    cardGradFrom: '#2563eb',
    cardGradTo: '#0c4a6e',
    portraitUrl: '/assets/aistudio/image_4f31cb20.png',
    artUrl: '/assets/aistudio/image_4f31cb20.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'bolt',
    heightScale: 1.03,
  },
  {
    id: 'drake',
    name: 'DRAKE',
    tagline: 'Shadow Tech Engineer',
    heroClass: 'Engineer',
    rarity: 'legendary',
    personality: 'Mysterious hooded engineer in violet-lined armor deploying autonomous turrets and proximity traps.',
    weaponName: 'Void Tech Carbine',
    weaponType: 'Precision Tech Rifle',
    abilityName: 'Deployable Turret',
    abilityDesc: 'Drops a live 3D auto-turret and a combat shock trap that ambush enemies.',
    abilityIcon: 'wrench',
    ultimateName: 'Apex Arsenal',
    ultimateDesc: 'Deploys twin overcharged sentry turrets surrounded by combat shock traps.',
    hp: 438,
    damage: 30,
    speed: 10.4,
    fireRate: 4.0,
    range: 76,
    primaryHex: '#18181b',
    secondaryHex: '#6b21a8',
    accentHex: '#a855f7',
    emissiveHex: '#d946ef',
    primaryNum: 0x18181b,
    secondaryNum: 0x6b21a8,
    accentNum: 0xa855f7,
    emissiveNum: 0xd946ef,
    cardGradFrom: '#9333ea',
    cardGradTo: '#18181b',
    portraitUrl: '/assets/aistudio/image_2c6ec1b4.png',
    artUrl: '/assets/aistudio/image_2c6ec1b4.png',
    hasGun: true,
    defaultUnlocked: true,
    engineClass: 'drake',
    heightScale: 1.05,
  },
];

export const HERO_CLASS_COLOR: Record<HeroRoleClass, string> = {
  Assault: '#facc15',
  Tank: '#ef4444',
  Sniper: '#c084fc',
  Support: '#22d3ee',
  Specialist: '#3b82f6',
  Engineer: '#a855f7',
};

export const RARITY_COLORS: Record<CardRarity, { hex: string; label: string; glow: string }> = {
  common: { hex: '#38bdf8', label: 'COMMON', glow: 'rgba(56,189,248,0.45)' },
  rare: { hex: '#22d3ee', label: 'RARE', glow: 'rgba(34,211,238,0.5)' },
  epic: { hex: '#c084fc', label: 'EPIC', glow: 'rgba(192,132,252,0.55)' },
  legendary: { hex: '#facc15', label: 'LEGENDARY', glow: 'rgba(250,204,21,0.62)' },
};

export interface FraggoProgress {
  unlockedHeroIds: FraggoHeroId[];
  heroLevels: Record<FraggoHeroId, number>;
  selectedHeroId: FraggoHeroId;
  claimedMissions: string[];
}

const PROGRESS_KEY = 'fraggo_roster_v3';

export function defaultFraggoProgress(): FraggoProgress {
  return {
    unlockedHeroIds: FRAGGO_HEROES.filter((h) => h.defaultUnlocked).map((h) => h.id),
    heroLevels: {
      longshot: 1,
      drcrow: 1,
      andrometa: 1,
      ronin: 1,
      ranger: 1,
      titan: 1,
      vex: 1,
      luna: 1,
      bolt: 1,
      drake: 1,
    },
    selectedHeroId: 'longshot',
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
      ? Array.from(
          new Set([
            ...def.unlockedHeroIds,
            ...parsed.unlockedHeroIds.filter((id): id is FraggoHeroId => validIds.has(id)),
          ])
        )
      : def.unlockedHeroIds;
    const selectedHeroId =
      parsed.selectedHeroId && validIds.has(parsed.selectedHeroId)
        ? parsed.selectedHeroId
        : def.selectedHeroId;
    return {
      unlockedHeroIds: unlocked,
      heroLevels: {
        longshot: parsed.heroLevels?.longshot ?? 1,
        drcrow: parsed.heroLevels?.drcrow ?? 1,
        andrometa: parsed.heroLevels?.andrometa ?? 1,
        ronin: parsed.heroLevels?.ronin ?? 1,
        ranger: parsed.heroLevels?.ranger ?? 1,
        titan: parsed.heroLevels?.titan ?? 1,
        vex: parsed.heroLevels?.vex ?? 1,
        luna: parsed.heroLevels?.luna ?? 1,
        bolt: parsed.heroLevels?.bolt ?? 1,
        drake: parsed.heroLevels?.drake ?? 1,
      },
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
    case 'longshot':
      return 'longshot';
    case 'drcrow':
      return 'drcrow';
    case 'andrometa':
      return 'andrometa';
    case 'ronin':
      return 'ronin';
    case 'ranger':
      return 'ranger';
    case 'titan':
      return 'titan';
    case 'vex':
      return 'vex';
    case 'luna':
      return 'luna';
    case 'bolt':
      return 'bolt';
    case 'drake':
      return 'drake';
    default:
      return 'longshot';
  }
}
