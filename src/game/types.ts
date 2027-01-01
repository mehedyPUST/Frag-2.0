export type Team = 'blue' | 'red';

export type HeroClassId =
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

export type GalleryHeroId = HeroClassId;

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type CameraMode = 'third' | 'first';

export type MatchMode = 'classic' | 'suddendeath' | 'practice' | 'duel1v1';

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface HeroAssetsPaths {
  portrait: string;
  art: string;
  front?: string;
  back?: string;
  side?: string;
  gun?: string;
}

export interface HeroSpec {
  id: GalleryHeroId;
  name: string;
  title: string;
  role: string;
  bio: string;
  rarity: CardRarity;
  hasGun: boolean;
  weaponName: string;
  abilityName: string;
  abilityDesc: string;
  ultimateName: string;
  ultimateDesc: string;
  recoil: number;
  maxHp: number;
  speed: number;
  fireRate: number;
  damage: number;
  pellets: number;
  spread: number;
  range: number;
  magSize: number;
  reloadTime: number;
  abilityCooldown: number;
  projectileSpeed: number; // 0 = hitscan
  splashRadius: number;
  bounces?: number;
  lifesteal?: number;
  accentHex: string;
  accentNum: number;
  cardGradFrom: string;
  cardGradTo: string;
  keyHint: string;
  assets: HeroAssetsPaths;
}

export const HERO_SPECS: Record<HeroClassId, HeroSpec> = {
  longshot: {
    id: 'longshot',
    name: 'LONGSHOT',
    title: 'Skyline Rail Sniper',
    role: 'Sniper',
    bio: 'Bold blue-and-gold futuristic sharpshooter with cyan visor optics and a long-range rail sniper rifle.',
    rarity: 'legendary',
    hasGun: true,
    weaponName: 'Apex Rail Sniper',
    abilityName: 'Piercing Lock',
    abilityDesc: 'Fires a high-velocity cyan rail bolt straight through enemy armor.',
    ultimateName: 'Deadeye Barrage',
    ultimateDesc: 'Unleashes a precision triple-beam rail volley across the arena.',
    recoil: 0.036,
    maxHp: 370,
    speed: 10.9,
    fireRate: 1.55,
    damage: 68,
    pellets: 1,
    spread: 0.002,
    range: 128,
    magSize: 6,
    reloadTime: 1.4,
    abilityCooldown: 5.8,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#38bdf8',
    accentNum: 0x38bdf8,
    cardGradFrom: '#2563eb',
    cardGradTo: '#0c4a6e',
    keyHint: '1',
    assets: {
      portrait: '/assets/aistudio/image_0e1c6926.png',
      art: '/assets/aistudio/image_0e1c6926.png',
    },
  },
  drcrow: {
    id: 'drcrow',
    name: 'DR. CROW',
    title: 'Venom Combat Scientist',
    role: 'Specialist',
    bio: 'Mysterious masked alchemist in a violet-lined trench coat wielding toxic potion vapor and a sidearm launcher.',
    rarity: 'epic',
    hasGun: true,
    weaponName: 'Plague Vaporizer',
    abilityName: 'Toxic Flask',
    abilityDesc: 'Shatters a volatile purple vial that blasts and knocks back nearby foes.',
    ultimateName: 'Violet Miasma',
    ultimateDesc: 'Triggers a massive violet alchemy nova damaging enemies and restoring HP.',
    recoil: 0.016,
    maxHp: 420,
    speed: 10.8,
    fireRate: 3.6,
    damage: 34,
    pellets: 1,
    spread: 0.018,
    range: 74,
    magSize: 18,
    reloadTime: 1.3,
    abilityCooldown: 6.2,
    projectileSpeed: 42,
    splashRadius: 3.2,
    accentHex: '#c084fc',
    accentNum: 0xc084fc,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#1e1b4b',
    keyHint: '2',
    assets: {
      portrait: '/assets/aistudio/image_53b8daca.png',
      art: '/assets/aistudio/image_53b8daca.png',
    },
  },
  andrometa: {
    id: 'andrometa',
    name: 'ANDROMETA',
    title: 'Starlight Cyber Warrior',
    role: 'Assault',
    bio: 'Agile pearl-and-pink sci-fi fighter powered by a glowing cyan core and rapid plasma blaster.',
    rarity: 'rare',
    hasGun: true,
    weaponName: 'Nova Plasma Pistol',
    abilityName: 'Phase Surge',
    abilityDesc: 'Dashes forward in a sleek cyan-pink surge while recovering health.',
    ultimateName: 'Supernova Drive',
    ultimateDesc: 'Overcharges fire rate, speed, and armor with a radiant starlight burst.',
    recoil: 0.011,
    maxHp: 405,
    speed: 11.8,
    fireRate: 6.2,
    damage: 25,
    pellets: 1,
    spread: 0.014,
    range: 76,
    magSize: 26,
    reloadTime: 1.15,
    abilityCooldown: 5.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#f43f8e',
    accentNum: 0xf43f8e,
    cardGradFrom: '#ec4899',
    cardGradTo: '#0f172a',
    keyHint: '3',
    assets: {
      portrait: '/assets/aistudio/image_53b8daca.png',
      art: '/assets/aistudio/image_53b8daca.png',
    },
  },
  ronin: {
    id: 'ronin',
    name: 'RONIN',
    title: 'Cyber Blade Warrior',
    role: 'Tank',
    bio: 'Armored samurai sentinel wearing a woven kasa hat and gold oni mask, armed with a razor steel katana.',
    rarity: 'legendary',
    hasGun: true,
    weaponName: 'Crimson Katana',
    abilityName: 'Blade Gale',
    abilityDesc: 'Cleaves forward with a fierce crimson shockwave launching enemies back.',
    ultimateName: 'Dragon Tempest',
    ultimateDesc: 'Gains heavy samurai armor, heals HP, and unleashes a massive crimson slash wave.',
    recoil: 0.02,
    maxHp: 640,
    speed: 11.5,
    fireRate: 2.8,
    damage: 46,
    pellets: 1,
    spread: 0.024,
    range: 42,
    magSize: 12,
    reloadTime: 1.0,
    abilityCooldown: 5.5,
    projectileSpeed: 48,
    splashRadius: 3.8,
    accentHex: '#ef4444',
    accentNum: 0xef4444,
    cardGradFrom: '#dc2626',
    cardGradTo: '#450a0a',
    keyHint: '4',
    assets: {
      portrait: '/assets/aistudio/image_53b8daca.png',
      art: '/assets/aistudio/image_53b8daca.png',
    },
  },
  ranger: {
    id: 'ranger',
    name: 'RANGER',
    title: 'Tactical Flame Striker',
    role: 'Assault',
    bio: 'Athletic frontliner in a yellow-and-black tactical outfit wielding a rapid assault rifle and Flame Dash.',
    rarity: 'common',
    hasGun: true,
    weaponName: 'Viper Assault Rifle',
    abilityName: 'Flame Dash',
    abilityDesc: 'Ignites forward in a fiery burst, dodging shots and restoring 90 HP.',
    ultimateName: 'Blazing Salvo',
    ultimateDesc: 'Overheats rifle for 5s with faster fire rate, speed boost, and fiery aura.',
    recoil: 0.011,
    maxHp: 413,
    speed: 11.4,
    fireRate: 7.5,
    damage: 20,
    pellets: 1,
    spread: 0.018,
    range: 70,
    magSize: 30,
    reloadTime: 1.25,
    abilityCooldown: 5.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#facc15',
    accentNum: 0xfacc15,
    cardGradFrom: '#facc15',
    cardGradTo: '#b45309',
    keyHint: '1',
    assets: {
      portrait: '/assets/aistudio/image_f86994f0.png',
      art: '/assets/aistudio/image_f86994f0.png',
    },
  },
  titan: {
    id: 'titan',
    name: 'TITAN',
    title: 'Armored Juggernaut',
    role: 'Tank',
    bio: 'Massive muscular tank clad in heavy crimson-and-steel armor powered by Shield Smash.',
    rarity: 'epic',
    hasGun: true,
    weaponName: 'Siege Riot Cannon',
    abilityName: 'Shield Smash',
    abilityDesc: 'Raises heavy armor and slams forward with a shockwave knocking enemies back.',
    ultimateName: 'Juggernaut Rampage',
    ultimateDesc: 'Gains massive iron armor, heals 200 HP, and unleashes a seismic slam.',
    recoil: 0.028,
    maxHp: 775,
    speed: 9.2,
    fireRate: 2.1,
    damage: 44,
    pellets: 1,
    spread: 0.032,
    range: 34,
    magSize: 10,
    reloadTime: 1.35,
    abilityCooldown: 6.0,
    projectileSpeed: 36,
    splashRadius: 4.2,
    accentHex: '#ef4444',
    accentNum: 0xef4444,
    cardGradFrom: '#dc2626',
    cardGradTo: '#450a0a',
    keyHint: '2',
    assets: {
      portrait: '/assets/aistudio/image_4f05eba0.png',
      art: '/assets/aistudio/image_4f05eba0.png',
    },
  },
  vex: {
    id: 'vex',
    name: 'VEX',
    title: 'Phantom Marksman',
    role: 'Sniper',
    bio: 'White-haired cybernetic sniper in a purple-and-black stealth suit wielding an Eclipse precision rifle.',
    rarity: 'legendary',
    hasGun: true,
    weaponName: 'Eclipse Sniper Rifle',
    abilityName: 'Tactical Scope',
    abilityDesc: 'Locks on with a piercing rail shot that slices through enemies (stopped by walls).',
    ultimateName: 'Phantom Rail',
    ultimateDesc: 'Fires a sweeping 3-beam precision rail volley across the arena.',
    recoil: 0.04,
    maxHp: 325,
    speed: 10.6,
    fireRate: 1.35,
    damage: 64,
    pellets: 1,
    spread: 0.002,
    range: 120,
    magSize: 6,
    reloadTime: 1.45,
    abilityCooldown: 6.2,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#c084fc',
    accentNum: 0xc084fc,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#0f172a',
    keyHint: '3',
    assets: {
      portrait: '/assets/aistudio/image_0d3686ad.png',
      art: '/assets/aistudio/image_0d3686ad.png',
    },
  },
  luna: {
    id: 'luna',
    name: 'LUNA',
    title: 'Orbital Field Medic',
    role: 'Support',
    bio: 'White-and-cyan futuristic combat medic paired with a Healing Drone and Team Recovery.',
    rarity: 'rare',
    hasGun: true,
    weaponName: 'Pulse Med-Blaster',
    abilityName: 'Healing Drone',
    abilityDesc: 'Commands her drone to emit a healing cyan wave restoring nearby allies.',
    ultimateName: 'Team Recovery',
    ultimateDesc: 'Triggers a full-squad radiant recovery pulse healing all allies & boosting speed.',
    recoil: 0.012,
    maxHp: 413,
    speed: 10.9,
    fireRate: 4.5,
    damage: 24,
    pellets: 1,
    spread: 0.016,
    range: 68,
    magSize: 20,
    reloadTime: 1.2,
    abilityCooldown: 6.5,
    projectileSpeed: 42,
    splashRadius: 2.2,
    accentHex: '#22d3ee',
    accentNum: 0x22d3ee,
    cardGradFrom: '#06b6d4',
    cardGradTo: '#164e63',
    keyHint: '4',
    assets: {
      portrait: '/assets/aistudio/image_c1c8bdcf.png',
      art: '/assets/aistudio/image_c1c8bdcf.png',
    },
  },
  bolt: {
    id: 'bolt',
    name: 'BOLT',
    title: 'High-Voltage Specialist',
    role: 'Specialist',
    bio: 'Blue-haired electric specialist armed with a plasma energy weapon and EMP Blast.',
    rarity: 'epic',
    hasGun: true,
    weaponName: 'Volt Energy Cannon',
    abilityName: 'EMP Blast',
    abilityDesc: 'Releases an electric shockwave damaging, knocking back, and disrupting foes.',
    ultimateName: 'Overvolt Storm',
    ultimateDesc: 'Charges into electric overdrive firing rapid plasma bolts with a huge EMP nova.',
    recoil: 0.015,
    maxHp: 388,
    speed: 11.2,
    fireRate: 5.4,
    damage: 28,
    pellets: 1,
    spread: 0.02,
    range: 72,
    magSize: 24,
    reloadTime: 1.3,
    abilityCooldown: 6.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#38bdf8',
    accentNum: 0x38bdf8,
    cardGradFrom: '#2563eb',
    cardGradTo: '#0c4a6e',
    keyHint: '5',
    assets: {
      portrait: '/assets/aistudio/image_4f31cb20.png',
      art: '/assets/aistudio/image_4f31cb20.png',
    },
  },
  drake: {
    id: 'drake',
    name: 'DRAKE',
    title: 'Shadow Tech Engineer',
    role: 'Engineer',
    bio: 'Mysterious hooded engineer in purple-and-black tech armor deploying turrets and combat traps.',
    rarity: 'legendary',
    hasGun: true,
    weaponName: 'Void Tech Carbine',
    abilityName: 'Deployable Turret',
    abilityDesc: 'Drops a live 3D auto-turret and a combat shock trap that ambush enemies.',
    ultimateName: 'Apex Arsenal',
    ultimateDesc: 'Deploys twin overcharged sentry turrets surrounded by combat shock traps.',
    recoil: 0.017,
    maxHp: 438,
    speed: 10.4,
    fireRate: 4.0,
    damage: 30,
    pellets: 1,
    spread: 0.015,
    range: 76,
    magSize: 22,
    reloadTime: 1.35,
    abilityCooldown: 7.5,
    projectileSpeed: 40,
    splashRadius: 2.5,
    accentHex: '#a855f7',
    accentNum: 0xa855f7,
    cardGradFrom: '#9333ea',
    cardGradTo: '#18181b',
    keyHint: '6',
    assets: {
      portrait: '/assets/aistudio/image_2c6ec1b4.png',
      art: '/assets/aistudio/image_2c6ec1b4.png',
    },
  },
};

export const NON_GUN_GALLERY: HeroSpec[] = [];

export const HERO_ORDER: HeroClassId[] = [
  'longshot',
  'drcrow',
  'andrometa',
  'ronin',
  'ranger',
  'titan',
  'vex',
  'luna',
  'bolt',
  'drake',
];

export const ARENA_HALF_W = 30;
export const ARENA_HALF_L = 48;
export const MATCH_DURATION = 180;

export const SCORE_ELIM = 150;
export const SCORE_BUNKER = 400;
export const SCORE_CORE = 1000;

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  walkableTop?: boolean;
  style?: 'wall' | 'cover' | 'pillar' | 'platform' | 'house';
}

export interface RampDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  dirZ: -1 | 1;
  targetPlatformId?: string;
}

export interface JumpPadDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  boostY: number;
}

export const ARENA_PLATFORM: AABB = {
  id: 'mid-bridge',
  minX: -11,
  maxX: 11,
  minY: 0,
  maxY: 2.4,
  minZ: -6.5,
  maxZ: 6.5,
  walkableTop: true,
  style: 'platform',
};

export const ARENA_RAMPS: RampDef[] = [
  { id: 'ramp-blue-mid', x: 0, z: 10.75, width: 8.4, length: 8.5, height: 2.4, dirZ: -1, targetPlatformId: 'mid-bridge' },
  { id: 'ramp-red-mid', x: 0, z: -10.75, width: 8.4, length: 8.5, height: 2.4, dirZ: 1, targetPlatformId: 'mid-bridge' },
  { id: 'ramp-west-b', x: -24.5, z: 16.5, width: 5.6, length: 9.0, height: 2.8, dirZ: -1, targetPlatformId: 'west-deck' },
  { id: 'ramp-west-r', x: -24.5, z: -16.5, width: 5.6, length: 9.0, height: 2.8, dirZ: 1, targetPlatformId: 'west-deck' },
  { id: 'ramp-east-b', x: 24.5, z: 16.5, width: 5.6, length: 9.0, height: 2.8, dirZ: -1, targetPlatformId: 'east-deck' },
  { id: 'ramp-east-r', x: 24.5, z: -16.5, width: 5.6, length: 9.0, height: 2.8, dirZ: 1, targetPlatformId: 'east-deck' },
];

export const ARENA_JUMP_PADS: JumpPadDef[] = [
  { id: 'jpad-mid-w', x: -15.5, z: 0, radius: 2.0, boostY: 18.0 },
  { id: 'jpad-mid-e', x: 15.5, z: 0, radius: 2.0, boostY: 18.0 },
  { id: 'jpad-b-w', x: -18, z: 27, radius: 1.9, boostY: 16.5 },
  { id: 'jpad-b-e', x: 18, z: 27, radius: 1.9, boostY: 16.5 },
  { id: 'jpad-r-w', x: -18, z: -27, radius: 1.9, boostY: 16.5 },
  { id: 'jpad-r-e', x: 18, z: -27, radius: 1.9, boostY: 16.5 },
];

export const ARENA_OBSTACLES: AABB[] = [
  ARENA_PLATFORM,
  { id: 'west-deck', minX: -28.0, maxX: -21.0, minY: 0, maxY: 2.8, minZ: -12.0, maxZ: 12.0, walkableTop: true, style: 'platform' },
  { id: 'east-deck', minX: 21.0, maxX: 28.0, minY: 0, maxY: 2.8, minZ: -12.0, maxZ: 12.0, walkableTop: true, style: 'platform' },
  { id: 'mid-parapet-w', minX: -10.6, maxX: -9.6, minY: 2.4, maxY: 3.7, minZ: -4.2, maxZ: 4.2, style: 'cover' },
  { id: 'mid-parapet-e', minX: 9.6, maxX: 10.6, minY: 2.4, maxY: 3.7, minZ: -4.2, maxZ: 4.2, style: 'cover' },
  { id: 'mid-col-nw', minX: -13.2, maxX: -11.4, minY: 0, maxY: 5.2, minZ: -12.5, maxZ: -10.5, style: 'pillar' },
  { id: 'mid-col-ne', minX: 11.4, maxX: 13.2, minY: 0, maxY: 5.2, minZ: -12.5, maxZ: -10.5, style: 'pillar' },
  { id: 'mid-col-sw', minX: -13.2, maxX: -11.4, minY: 0, maxY: 5.2, minZ: 10.5, maxZ: 12.5, style: 'pillar' },
  { id: 'mid-col-se', minX: 11.4, maxX: 13.2, minY: 0, maxY: 5.2, minZ: 10.5, maxZ: 12.5, style: 'pillar' },
  { id: 'b-wall-mid-w', minX: -12.5, maxX: -6.5, minY: 0, maxY: 2.5, minZ: 19.0, maxZ: 20.8, style: 'wall' },
  { id: 'b-wall-mid-e', minX: 6.5, maxX: 12.5, minY: 0, maxY: 2.5, minZ: 19.0, maxZ: 20.8, style: 'wall' },
  { id: 'b-cov-wing-w', minX: -20.5, maxX: -15.5, minY: 0, maxY: 2.1, minZ: 23.0, maxZ: 24.6, style: 'cover' },
  { id: 'b-cov-wing-e', minX: 15.5, maxX: 20.5, minY: 0, maxY: 2.1, minZ: 23.0, maxZ: 24.6, style: 'cover' },
  { id: 'b-spawn-l', minX: -11.5, maxX: -5.2, minY: 0, maxY: 2.6, minZ: 33.0, maxZ: 34.8, style: 'wall' },
  { id: 'b-spawn-r', minX: 5.2, maxX: 11.5, minY: 0, maxY: 2.6, minZ: 33.0, maxZ: 34.8, style: 'wall' },
  { id: 'b-spawn-gate-w', minX: -24.0, maxX: -18.5, minY: 0, maxY: 3.8, minZ: 34.0, maxZ: 35.8, style: 'pillar' },
  { id: 'b-spawn-gate-e', minX: 18.5, maxX: 24.0, minY: 0, maxY: 3.8, minZ: 34.0, maxZ: 35.8, style: 'pillar' },
  { id: 'r-wall-mid-w', minX: -12.5, maxX: -6.5, minY: 0, maxY: 2.5, minZ: -20.8, maxZ: -19.0, style: 'wall' },
  { id: 'r-wall-mid-e', minX: 6.5, maxX: 12.5, minY: 0, maxY: 2.5, minZ: -20.8, maxZ: -19.0, style: 'wall' },
  { id: 'r-cov-wing-w', minX: -20.5, maxX: -15.5, minY: 0, maxY: 2.1, minZ: -24.6, maxZ: -23.0, style: 'cover' },
  { id: 'r-cov-wing-e', minX: 15.5, maxX: 20.5, minY: 0, maxY: 2.1, minZ: -24.6, maxZ: -23.0, style: 'cover' },
  { id: 'r-spawn-l', minX: -11.5, maxX: -5.2, minY: 0, maxY: 2.6, minZ: -34.8, maxZ: -33.0, style: 'wall' },
  { id: 'r-spawn-r', minX: 5.2, maxX: 11.5, minY: 0, maxY: 2.6, minZ: -34.8, maxZ: -33.0, style: 'wall' },
  { id: 'r-spawn-gate-w', minX: -24.0, maxX: -18.5, minY: 0, maxY: 3.8, minZ: -35.8, maxZ: -34.0, style: 'pillar' },
  { id: 'r-spawn-gate-e', minX: 18.5, maxX: 24.0, minY: 0, maxY: 3.8, minZ: -35.8, maxZ: -34.0, style: 'pillar' },
  // 4 Stylized Tactical Houses (solid walls — zero bullet penetration)
  { id: 'house-b-w', minX: -19.2, maxX: -12.6, minY: 0, maxY: 5.0, minZ: 12.2, maxZ: 17.8, style: 'house' },
  { id: 'house-b-e', minX: 12.6, maxX: 19.2, minY: 0, maxY: 5.0, minZ: 12.2, maxZ: 17.8, style: 'house' },
  { id: 'house-r-w', minX: -19.2, maxX: -12.6, minY: 0, maxY: 5.0, minZ: -17.8, maxZ: -12.2, style: 'house' },
  { id: 'house-r-e', minX: 12.6, maxX: 19.2, minY: 0, maxY: 5.0, minZ: -17.8, maxZ: -12.2, style: 'house' },
  // 2 Compact Watchtower Cabins near midfield flanks
  { id: 'house-mid-w', minX: -20.5, maxX: -16.5, minY: 0, maxY: 4.4, minZ: -6.8, maxZ: -3.0, style: 'house' },
  { id: 'house-mid-e', minX: 16.5, maxX: 20.5, minY: 0, maxY: 4.4, minZ: 3.0, maxZ: 6.8, style: 'house' },
];

export interface SquadMemberHud {
  id: string;
  heroId: HeroClassId;
  name: string;
  role: string;
  rarity: CardRarity;
  level: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnIn: number;
  isControlled: boolean;
  kills: number;
  abilityReadyPct: number;
  accentHex: string;
  cardGradFrom: string;
  cardGradTo: string;
  portrait: string;
  keyHint: string;
}

export interface StructureHud {
  id: string;
  team: Team;
  kind: 'bunker' | 'core';
  hp: number;
  maxHp: number;
  alive: boolean;
}

export interface KillFeedItem {
  id: number;
  killerName: string;
  killerTeam: Team;
  victimName: string;
  victimTeam: Team;
  kind: 'elim' | 'bunker' | 'core';
  timestamp: number;
}

export interface DamagePopup {
  id: number;
  x: number;
  y: number;
  value: number;
  crit: boolean;
  color: string;
}

export interface WorldMarker {
  id: string;
  x: number;
  y: number;
  pct: number;
  team: Team;
  label: string;
  kind: 'hero' | 'bunker' | 'core';
}

export interface RadarUnit {
  id: string;
  x: number;
  z: number;
  team: Team;
  kind: 'hero' | 'bunker' | 'core';
  isPlayer: boolean;
  yaw: number;
}

export interface ScoreboardRow {
  id: string;
  name: string;
  heroId: HeroClassId;
  portrait: string;
  team: Team;
  kills: number;
  deaths: number;
  damage: number;
  alive: boolean;
  isControlled: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: MatchMode;
  timeRemaining: number;
  blueScore: number;
  redScore: number;
  blueKills: number;
  redKills: number;
  playerKills: number;
  playerDeaths: number;
  playerDamage: number;
  bunkersDestroyed: number;
  controlledHero: HeroClassId;
  controlledName: string;
  controlledRole: string;
  weaponName: string;
  weaponImg: string;
  abilityName: string;
  ultimateName: string;
  ultimatePct: number;
  ultimateActive: boolean;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadPct: number;
  abilityCooldownPct: number;
  overcharged: boolean;
  floating: boolean;
  shotKick: number;
  pointerLocked: boolean;
  autoFire: boolean;
  cameraMode: CameraMode;
  muted: boolean;
  targetLocked: boolean;
  squad: SquadMemberHud[];
  structures: StructureHud[];
  killFeed: KillFeedItem[];
  respawnOverlay: number;
  isAiming: boolean;
  aimBlend: number;
  scopeType: 'none' | 'reddot' | 'scope';
  hitIndicatorAngle: number | null;
  hitIndicatorAlpha: number;
  bannerText: string;
  bannerSub: string;
  bannerColor: string;
  radarUnits: RadarUnit[];
  scoreboard: ScoreboardRow[];
  sensitivity: number;
  matchRewardCoins: number;
  matchRewardGems: number;
  matchRewardXp: number;
  matchRewardTrophies: number;
}

export interface HeroSkinDef {
  id: string;
  name: string;
  rarity: CardRarity;
  cssFilter: string;
  auraHex: string;
  unlockType: 'free' | 'coins' | 'gems' | 'event' | 'code';
  cost?: number;
  eventWinsReq?: number;
  codeName?: string;
}

export const HERO_SKINS: Record<HeroClassId, HeroSkinDef[]> = {
  longshot: [
    { id: 'default', name: 'Cobalt Gold', rarity: 'legendary', cssFilter: 'none', auraHex: '#38bdf8', unlockType: 'free' },
    { id: 'arctic_aim', name: 'Arctic Scope', rarity: 'epic', cssFilter: 'hue-rotate(180deg) saturate(1.2)', auraHex: '#e2e8f0', unlockType: 'coins', cost: 240 },
  ],
  drcrow: [
    { id: 'default', name: 'Plague Violet', rarity: 'epic', cssFilter: 'none', auraHex: '#c084fc', unlockType: 'free' },
    { id: 'toxin_green', name: 'Blight Chemist', rarity: 'epic', cssFilter: 'hue-rotate(-140deg) saturate(1.3)', auraHex: '#4ade80', unlockType: 'coins', cost: 240 },
  ],
  andrometa: [
    { id: 'default', name: 'Starlight Pink', rarity: 'rare', cssFilter: 'none', auraHex: '#f43f8e', unlockType: 'free' },
    { id: 'nova_cyan', name: 'Cyber Cyan', rarity: 'epic', cssFilter: 'hue-rotate(140deg) saturate(1.25)', auraHex: '#22d3ee', unlockType: 'coins', cost: 220 },
  ],
  ronin: [
    { id: 'default', name: 'Crimson Gold', rarity: 'legendary', cssFilter: 'none', auraHex: '#ef4444', unlockType: 'free' },
    { id: 'jade_blade', name: 'Jade Shogun', rarity: 'legendary', cssFilter: 'hue-rotate(120deg) saturate(1.25)', auraHex: '#10b981', unlockType: 'gems', cost: 30 },
  ],
  ranger: [
    { id: 'default', name: 'Tactical Yellow', rarity: 'common', cssFilter: 'none', auraHex: '#facc15', unlockType: 'free' },
    { id: 'cyber_volt', name: 'Neon Striker', rarity: 'rare', cssFilter: 'hue-rotate(155deg) saturate(1.35)', auraHex: '#38bdf8', unlockType: 'code', codeName: 'FREESKIN' },
    { id: 'solar_ops', name: 'Solar Ops', rarity: 'epic', cssFilter: 'hue-rotate(-22deg) saturate(1.4)', auraHex: '#fb923c', unlockType: 'coins', cost: 220 },
  ],
  titan: [
    { id: 'default', name: 'Crimson Siege', rarity: 'epic', cssFilter: 'none', auraHex: '#ef4444', unlockType: 'free' },
    { id: 'iron_guard', name: 'Iron Bastion', rarity: 'epic', cssFilter: 'saturate(0.35) brightness(1.08)', auraHex: '#94a3b8', unlockType: 'coins', cost: 260 },
    { id: 'magma_core', name: 'Magma Core', rarity: 'legendary', cssFilter: 'hue-rotate(24deg) saturate(1.45)', auraHex: '#f97316', unlockType: 'gems', cost: 30 },
  ],
  vex: [
    { id: 'default', name: 'Eclipse Stealth', rarity: 'legendary', cssFilter: 'none', auraHex: '#c084fc', unlockType: 'free' },
    { id: 'solar_baron', name: 'Solar Ghost', rarity: 'legendary', cssFilter: 'hue-rotate(180deg) saturate(1.35)', auraHex: '#38bdf8', unlockType: 'code', codeName: 'SOLARIS' },
    { id: 'crimson_eye', name: 'Crimson Optic', rarity: 'epic', cssFilter: 'hue-rotate(70deg) saturate(1.35)', auraHex: '#f43f5e', unlockType: 'gems', cost: 35 },
  ],
  luna: [
    { id: 'default', name: 'Cryo Medic', rarity: 'rare', cssFilter: 'none', auraHex: '#22d3ee', unlockType: 'free' },
    { id: 'emerald_aid', name: 'Emerald Aid', rarity: 'rare', cssFilter: 'hue-rotate(-40deg) saturate(1.25)', auraHex: '#34d399', unlockType: 'coins', cost: 200 },
    { id: 'aurora_wing', name: 'Aurora Pulse', rarity: 'epic', cssFilter: 'hue-rotate(85deg) saturate(1.35)', auraHex: '#a855f7', unlockType: 'gems', cost: 25 },
  ],
  bolt: [
    { id: 'default', name: 'Arc Storm', rarity: 'epic', cssFilter: 'none', auraHex: '#38bdf8', unlockType: 'free' },
    { id: 'hyper_volt', name: 'Hyper Volt', rarity: 'epic', cssFilter: 'hue-rotate(55deg) saturate(1.4)', auraHex: '#a855f7', unlockType: 'coins', cost: 240 },
    { id: 'gold_spark', name: 'Plasma Gold', rarity: 'legendary', cssFilter: 'hue-rotate(180deg) saturate(1.35)', auraHex: '#facc15', unlockType: 'gems', cost: 30 },
  ],
  drake: [
    { id: 'default', name: 'Void Engineer', rarity: 'legendary', cssFilter: 'none', auraHex: '#a855f7', unlockType: 'free' },
    { id: 'neon_wraith', name: 'Neon Wraith', rarity: 'epic', cssFilter: 'hue-rotate(-90deg) saturate(1.35)', auraHex: '#22d3ee', unlockType: 'coins', cost: 280 },
    { id: 'blood_synth', name: 'Crimson Synth', rarity: 'legendary', cssFilter: 'hue-rotate(65deg) saturate(1.45)', auraHex: '#f43f5e', unlockType: 'gems', cost: 35 },
  ],
};

export interface GiftCodeDef {
  code: string;
  label: string;
  coins?: number;
  gems?: number;
  skinUnlock?: { heroId: HeroClassId; skinId: string };
}

export const GIFT_CODES: GiftCodeDef[] = [
  {
    code: 'FREESKIN',
    label: 'Unlocks RANGER · Neon Striker skin FREE',
    coins: 100,
    skinUnlock: { heroId: 'ranger', skinId: 'cyber_volt' },
  },
  {
    code: 'SOLARIS',
    label: 'Unlocks VEX · Solar Ghost skin FREE',
    gems: 15,
    skinUnlock: { heroId: 'vex', skinId: 'solar_baron' },
  },
  {
    code: 'FRAGGO',
    label: 'Starter Bundle: +250 Coins & +20 Gems',
    coins: 250,
    gems: 20,
  },
];

export interface PlayerProfile {
  trophies: number;
  coins: number;
  gems: number;
  bestScore: number;
  wins: number;
  matches: number;
  totalElims: number;
  dailyClaimedDate: string;
  cardLevels: Record<HeroClassId, number>;
  unlockedSkins: Record<HeroClassId, string[]>;
  equippedSkins: Record<HeroClassId, string>;
  redeemedCodes: string[];
}

export const PROFILE_STORAGE_KEY = 'frag2_profile_v3';

export function defaultProfile(): PlayerProfile {
  return {
    trophies: 120,
    coins: 450,
    gems: 40,
    bestScore: 0,
    wins: 0,
    matches: 0,
    totalElims: 0,
    dailyClaimedDate: '',
    cardLevels: {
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
    unlockedSkins: {
      longshot: ['default'],
      drcrow: ['default'],
      andrometa: ['default'],
      ronin: ['default'],
      ranger: ['default'],
      titan: ['default'],
      vex: ['default'],
      luna: ['default'],
      bolt: ['default'],
      drake: ['default'],
    },
    equippedSkins: {
      longshot: 'default',
      drcrow: 'default',
      andrometa: 'default',
      ronin: 'default',
      ranger: 'default',
      titan: 'default',
      vex: 'default',
      luna: 'default',
      bolt: 'default',
      drake: 'default',
    },
    redeemedCodes: [],
  };
}

export function getHeroSkinDef(heroId: HeroClassId, skinId: string): HeroSkinDef {
  const list = HERO_SKINS[heroId] ?? HERO_SKINS.ranger;
  return list.find((s) => s.id === skinId) ?? list[0];
}

export function getEquippedSkin(profile: PlayerProfile, heroId: HeroClassId): HeroSkinDef {
  return getHeroSkinDef(heroId, profile.equippedSkins?.[heroId] ?? 'default');
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return defaultProfile();
    const p = JSON.parse(raw) as Partial<PlayerProfile>;
    const def = defaultProfile();
    return {
      trophies: typeof p.trophies === 'number' ? p.trophies : def.trophies,
      coins: typeof p.coins === 'number' ? p.coins : def.coins,
      gems: typeof p.gems === 'number' ? p.gems : def.gems,
      bestScore: typeof p.bestScore === 'number' ? p.bestScore : 0,
      wins: typeof p.wins === 'number' ? p.wins : 0,
      matches: typeof p.matches === 'number' ? p.matches : 0,
      totalElims: typeof p.totalElims === 'number' ? p.totalElims : 0,
      dailyClaimedDate: typeof p.dailyClaimedDate === 'string' ? p.dailyClaimedDate : '',
      cardLevels: {
        longshot: p.cardLevels?.longshot ?? 1,
        drcrow: p.cardLevels?.drcrow ?? 1,
        andrometa: p.cardLevels?.andrometa ?? 1,
        ronin: p.cardLevels?.ronin ?? 1,
        ranger: p.cardLevels?.ranger ?? 1,
        titan: p.cardLevels?.titan ?? 1,
        vex: p.cardLevels?.vex ?? 1,
        luna: p.cardLevels?.luna ?? 1,
        bolt: p.cardLevels?.bolt ?? 1,
        drake: p.cardLevels?.drake ?? 1,
      },
      unlockedSkins: {
        longshot: Array.isArray(p.unlockedSkins?.longshot) ? Array.from(new Set(['default', ...p.unlockedSkins!.longshot])) : ['default'],
        drcrow: Array.isArray(p.unlockedSkins?.drcrow) ? Array.from(new Set(['default', ...p.unlockedSkins!.drcrow])) : ['default'],
        andrometa: Array.isArray(p.unlockedSkins?.andrometa) ? Array.from(new Set(['default', ...p.unlockedSkins!.andrometa])) : ['default'],
        ronin: Array.isArray(p.unlockedSkins?.ronin) ? Array.from(new Set(['default', ...p.unlockedSkins!.ronin])) : ['default'],
        ranger: Array.isArray(p.unlockedSkins?.ranger) ? Array.from(new Set(['default', ...p.unlockedSkins!.ranger])) : ['default'],
        titan: Array.isArray(p.unlockedSkins?.titan) ? Array.from(new Set(['default', ...p.unlockedSkins!.titan])) : ['default'],
        vex: Array.isArray(p.unlockedSkins?.vex) ? Array.from(new Set(['default', ...p.unlockedSkins!.vex])) : ['default'],
        luna: Array.isArray(p.unlockedSkins?.luna) ? Array.from(new Set(['default', ...p.unlockedSkins!.luna])) : ['default'],
        bolt: Array.isArray(p.unlockedSkins?.bolt) ? Array.from(new Set(['default', ...p.unlockedSkins!.bolt])) : ['default'],
        drake: Array.isArray(p.unlockedSkins?.drake) ? Array.from(new Set(['default', ...p.unlockedSkins!.drake])) : ['default'],
      },
      equippedSkins: {
        longshot: typeof p.equippedSkins?.longshot === 'string' ? p.equippedSkins.longshot : 'default',
        drcrow: typeof p.equippedSkins?.drcrow === 'string' ? p.equippedSkins.drcrow : 'default',
        andrometa: typeof p.equippedSkins?.andrometa === 'string' ? p.equippedSkins.andrometa : 'default',
        ronin: typeof p.equippedSkins?.ronin === 'string' ? p.equippedSkins.ronin : 'default',
        ranger: typeof p.equippedSkins?.ranger === 'string' ? p.equippedSkins.ranger : 'default',
        titan: typeof p.equippedSkins?.titan === 'string' ? p.equippedSkins.titan : 'default',
        vex: typeof p.equippedSkins?.vex === 'string' ? p.equippedSkins.vex : 'default',
        luna: typeof p.equippedSkins?.luna === 'string' ? p.equippedSkins.luna : 'default',
        bolt: typeof p.equippedSkins?.bolt === 'string' ? p.equippedSkins.bolt : 'default',
        drake: typeof p.equippedSkins?.drake === 'string' ? p.equippedSkins.drake : 'default',
      },
      redeemedCodes: Array.isArray(p.redeemedCodes) ? p.redeemedCodes : [],
    };
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function getLevelBonus(level: number): number {
  return 1 + (Math.max(1, level) - 1) * 0.1;
}

export function getUpgradeCost(level: number): number {
  return 150 * Math.max(1, level);
}
