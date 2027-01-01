export type Team = 'blue' | 'red';

export type HeroClassId = 'dan' | 'vlad' | 'longshot' | 'slimer' | 'baron' | 'brutus';

export type GalleryHeroId = HeroClassId | 'brute';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type CameraMode = 'third' | 'first';

export type MatchMode = 'classic' | 'suddendeath' | 'practice';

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
  dan: {
    id: 'dan',
    name: 'Dan',
    title: 'Dual Gunner',
    role: 'Attack',
    bio: '3-time FRAG champion wielding dual rapid-fire red pistols.',
    rarity: 'rare',
    hasGun: true,
    weaponName: 'Dual Blasters',
    abilityName: 'Turbo Boost',
    abilityDesc: 'Dash forward and recover 45 HP.',
    ultimateName: 'Overdrive Barrage',
    ultimateDesc: '5s rapid-fire overdrive with boosted speed & golden aura.',
    recoil: 0.012,
    maxHp: 155,
    speed: 11.4,
    fireRate: 7.4,
    damage: 16,
    pellets: 2,
    spread: 0.024,
    range: 64,
    magSize: 32,
    reloadTime: 1.2,
    abilityCooldown: 5.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#ef4444',
    accentNum: 0xef4444,
    cardGradFrom: '#f97316',
    cardGradTo: '#dc2626',
    keyHint: '1',
    assets: {
      portrait: '/assets/heroes/dan_portrait.png',
      art: '/assets/heroes/dan_art.png',
      front: '/assets/heroes/dan_front.png',
      back: '/assets/heroes/dan_back.png',
      side: '/assets/heroes/dan_side.png',
      gun: '/assets/heroes/dan_gun.png',
    },
  },
  vlad: {
    id: 'vlad',
    name: 'Vlad',
    title: 'Immortal Sniper',
    role: 'Wildcard',
    bio: 'Drains life from enemies and floats above the arena.',
    rarity: 'legendary',
    hasGun: true,
    weaponName: 'Vamp Rifle',
    abilityName: 'Bat Float',
    abilityDesc: 'Levitate high and drain life with every shot.',
    ultimateName: 'Blood Nova',
    ultimateDesc: 'Unleash a crimson drain wave damaging enemies & healing you.',
    recoil: 0.032,
    maxHp: 140,
    speed: 10.6,
    fireRate: 1.9,
    damage: 42,
    pellets: 1,
    spread: 0.006,
    range: 94,
    magSize: 8,
    reloadTime: 1.35,
    abilityCooldown: 6.5,
    projectileSpeed: 0,
    splashRadius: 0,
    lifesteal: 0.35,
    accentHex: '#ec4899',
    accentNum: 0xec4899,
    cardGradFrom: '#facc15',
    cardGradTo: '#db2777',
    keyHint: '2',
    assets: {
      portrait: '/assets/heroes/vlad_portrait.png',
      art: '/assets/heroes/vlad_art.png',
      front: '/assets/heroes/vlad_front.png',
      back: '/assets/heroes/vlad_back.png',
      side: '/assets/heroes/vlad_side.png',
      gun: '/assets/heroes/vlad_gun.png',
    },
  },
  longshot: {
    id: 'longshot',
    name: 'Long Shot',
    title: 'Cyber Pirate',
    role: 'Camp',
    bio: 'Cyber sniper whose rail shots pierce straight through cover.',
    rarity: 'epic',
    hasGun: true,
    weaponName: 'Pirate Rail',
    abilityName: 'Wall Pierce',
    abilityDesc: 'Fire a massive beam piercing walls and shields.',
    ultimateName: 'Broadside Volley',
    ultimateDesc: 'Fire 3 piercing rail cannons simultaneously in a lethal fan.',
    recoil: 0.044,
    maxHp: 125,
    speed: 10.3,
    fireRate: 1.35,
    damage: 58,
    pellets: 1,
    spread: 0.003,
    range: 112,
    magSize: 6,
    reloadTime: 1.5,
    abilityCooldown: 6.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#f59e0b',
    accentNum: 0xf59e0b,
    cardGradFrom: '#9333ea',
    cardGradTo: '#f59e0b',
    keyHint: '3',
    assets: {
      portrait: '/assets/heroes/longshot_portrait.png',
      art: '/assets/heroes/longshot_art.png',
      front: '/assets/heroes/longshot_front.png',
      back: '/assets/heroes/longshot_back.png',
      side: '/assets/heroes/longshot_side.png',
      gun: '/assets/heroes/longshot_gun.png',
    },
  },
  slimer: {
    id: 'slimer',
    name: 'Slimer',
    title: 'Toxin Blaster',
    role: 'Defense',
    bio: 'Fires bouncing slime bombs that burst into toxic puddles.',
    rarity: 'epic',
    hasGun: true,
    weaponName: 'Slime Cannon',
    abilityName: 'Toxic Barrage',
    abilityDesc: 'Launch 3 bouncing slime bombs with big splash.',
    ultimateName: 'Biohazard Surge',
    ultimateDesc: 'Lob a 5-bomb toxic ring while restoring 60 HP.',
    recoil: 0.026,
    maxHp: 195,
    speed: 9.8,
    fireRate: 1.8,
    damage: 38,
    pellets: 1,
    spread: 0.014,
    range: 66,
    magSize: 8,
    reloadTime: 1.45,
    abilityCooldown: 6.5,
    projectileSpeed: 29,
    splashRadius: 5.4,
    bounces: 2,
    accentHex: '#22c55e',
    accentNum: 0x22c55e,
    cardGradFrom: '#10b981',
    cardGradTo: '#eab308',
    keyHint: '4',
    assets: {
      portrait: '/assets/heroes/slimer_portrait.png',
      art: '/assets/heroes/slimer_art.png',
      front: '/assets/heroes/slimer_front.png',
      back: '/assets/heroes/slimer_back.png',
      side: '/assets/heroes/slimer_side.png',
      gun: '/assets/heroes/slimer_gun.png',
    },
  },
  baron: {
    id: 'baron',
    name: 'Baron Voodoo',
    title: 'Revive Hacker',
    role: 'Center',
    bio: 'Wields an emerald skull staff that fires hex bolts and revives allies.',
    rarity: 'legendary',
    hasGun: true,
    weaponName: 'Voodoo Staff',
    abilityName: 'Reanimate',
    abilityDesc: 'Pulse emerald energy to heal nearby allies & boost speed.',
    ultimateName: 'Hex Storm',
    ultimateDesc: 'Detonate a voodoo ring that heals teammates & blasts enemies.',
    recoil: 0.018,
    maxHp: 165,
    speed: 10.6,
    fireRate: 3.1,
    damage: 29,
    pellets: 1,
    spread: 0.012,
    range: 70,
    magSize: 12,
    reloadTime: 1.25,
    abilityCooldown: 6.5,
    projectileSpeed: 42,
    splashRadius: 3.0,
    accentHex: '#a855f7',
    accentNum: 0xa855f7,
    cardGradFrom: '#7e22ce',
    cardGradTo: '#22c55e',
    keyHint: '5',
    assets: {
      portrait: '/assets/heroes/baron_portrait.png',
      art: '/assets/heroes/baron_art.png',
    },
  },
  brutus: {
    id: 'brutus',
    name: 'Brutus',
    title: 'Chain Brawler',
    role: 'Tank',
    bio: 'Colossal masked gladiator unleashing spiked chain shockwaves.',
    rarity: 'rare',
    hasGun: true,
    weaponName: 'Iron Gauntlets',
    abilityName: 'Ground Slam',
    abilityDesc: 'Shatter the ground around you, launching enemies back.',
    ultimateName: 'Titan Rampage',
    ultimateDesc: 'Leap smash for massive AoE damage & 5s iron armor.',
    recoil: 0.022,
    maxHp: 280,
    speed: 9.4,
    fireRate: 2.3,
    damage: 44,
    pellets: 1,
    spread: 0.02,
    range: 24,
    magSize: 10,
    reloadTime: 1.15,
    abilityCooldown: 5.5,
    projectileSpeed: 34,
    splashRadius: 4.0,
    accentHex: '#f97316',
    accentNum: 0xf97316,
    cardGradFrom: '#ea580c',
    cardGradTo: '#be123c',
    keyHint: '6',
    assets: {
      portrait: '/assets/heroes/brute_portrait.png',
      art: '/assets/heroes/brute_art.png',
    },
  },
};

export const NON_GUN_GALLERY: HeroSpec[] = [];

export const HERO_ORDER: HeroClassId[] = ['dan', 'vlad', 'longshot', 'slimer', 'baron', 'brutus'];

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
  style?: 'wall' | 'cover' | 'pillar' | 'platform';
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
  // Central Command Bridge ramps (wide, smooth dual-side access)
  { id: 'ramp-blue-mid', x: 0, z: 10.75, width: 8.4, length: 8.5, height: 2.4, dirZ: -1, targetPlatformId: 'mid-bridge' },
  { id: 'ramp-red-mid', x: 0, z: -10.75, width: 8.4, length: 8.5, height: 2.4, dirZ: 1, targetPlatformId: 'mid-bridge' },
  // West Elevated Flank Balcony ramps
  { id: 'ramp-west-b', x: -24.5, z: 16.5, width: 5.6, length: 9.0, height: 2.8, dirZ: -1, targetPlatformId: 'west-deck' },
  { id: 'ramp-west-r', x: -24.5, z: -16.5, width: 5.6, length: 9.0, height: 2.8, dirZ: 1, targetPlatformId: 'west-deck' },
  // East Elevated Flank Balcony ramps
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
  // Central Elevated Command Overlook
  ARENA_PLATFORM,
  // Side Sniper/Flank Elevated Balconies (connected to North & South ramps!)
  { id: 'west-deck', minX: -28.0, maxX: -21.0, minY: 0, maxY: 2.8, minZ: -12.0, maxZ: 12.0, walkableTop: true, style: 'platform' },
  { id: 'east-deck', minX: 21.0, maxX: 28.0, minY: 0, maxY: 2.8, minZ: -12.0, maxZ: 12.0, walkableTop: true, style: 'platform' },

  // Central Bridge Chest-High Tactical Parapets (great head-peek cover on high ground!)
  { id: 'mid-parapet-w', minX: -10.6, maxX: -9.6, minY: 2.4, maxY: 3.7, minZ: -4.2, maxZ: 4.2, style: 'cover' },
  { id: 'mid-parapet-e', minX: 9.6, maxX: 10.6, minY: 2.4, maxY: 3.7, minZ: -4.2, maxZ: 4.2, style: 'cover' },

  // Central Plaza Framing Pillars (create crisp cover lanes beneath sky-bridge)
  { id: 'mid-col-nw', minX: -13.2, maxX: -11.4, minY: 0, maxY: 5.2, minZ: -12.5, maxZ: -10.5, style: 'pillar' },
  { id: 'mid-col-ne', minX: 11.4, maxX: 13.2, minY: 0, maxY: 5.2, minZ: -12.5, maxZ: -10.5, style: 'pillar' },
  { id: 'mid-col-sw', minX: -13.2, maxX: -11.4, minY: 0, maxY: 5.2, minZ: 10.5, maxZ: 12.5, style: 'pillar' },
  { id: 'mid-col-se', minX: 11.4, maxX: 13.2, minY: 0, maxY: 5.2, minZ: 10.5, maxZ: 12.5, style: 'pillar' },

  // Blue Side Tactical L-Walls & Mid Lane Cover
  { id: 'b-wall-mid-w', minX: -12.5, maxX: -6.5, minY: 0, maxY: 2.5, minZ: 19.0, maxZ: 20.8, style: 'wall' },
  { id: 'b-wall-mid-e', minX: 6.5, maxX: 12.5, minY: 0, maxY: 2.5, minZ: 19.0, maxZ: 20.8, style: 'wall' },
  { id: 'b-cov-wing-w', minX: -20.5, maxX: -15.5, minY: 0, maxY: 2.1, minZ: 23.0, maxZ: 24.6, style: 'cover' },
  { id: 'b-cov-wing-e', minX: 15.5, maxX: 20.5, minY: 0, maxY: 2.1, minZ: 23.0, maxZ: 24.6, style: 'cover' },
  // Blue Spawn Compound Defensive Walls
  { id: 'b-spawn-l', minX: -11.5, maxX: -5.2, minY: 0, maxY: 2.6, minZ: 33.0, maxZ: 34.8, style: 'wall' },
  { id: 'b-spawn-r', minX: 5.2, maxX: 11.5, minY: 0, maxY: 2.6, minZ: 33.0, maxZ: 34.8, style: 'wall' },
  { id: 'b-spawn-gate-w', minX: -24.0, maxX: -18.5, minY: 0, maxY: 3.8, minZ: 34.0, maxZ: 35.8, style: 'pillar' },
  { id: 'b-spawn-gate-e', minX: 18.5, maxX: 24.0, minY: 0, maxY: 3.8, minZ: 34.0, maxZ: 35.8, style: 'pillar' },

  // Red Side Tactical L-Walls & Mid Lane Cover (perfect symmetry!)
  { id: 'r-wall-mid-w', minX: -12.5, maxX: -6.5, minY: 0, maxY: 2.5, minZ: -20.8, maxZ: -19.0, style: 'wall' },
  { id: 'r-wall-mid-e', minX: 6.5, maxX: 12.5, minY: 0, maxY: 2.5, minZ: -20.8, maxZ: -19.0, style: 'wall' },
  { id: 'r-cov-wing-w', minX: -20.5, maxX: -15.5, minY: 0, maxY: 2.1, minZ: -24.6, maxZ: -23.0, style: 'cover' },
  { id: 'r-cov-wing-e', minX: 15.5, maxX: 20.5, minY: 0, maxY: 2.1, minZ: -24.6, maxZ: -23.0, style: 'cover' },
  // Red Spawn Compound Defensive Walls
  { id: 'r-spawn-l', minX: -11.5, maxX: -5.2, minY: 0, maxY: 2.6, minZ: -34.8, maxZ: -33.0, style: 'wall' },
  { id: 'r-spawn-r', minX: 5.2, maxX: 11.5, minY: 0, maxY: 2.6, minZ: -34.8, maxZ: -33.0, style: 'wall' },
  { id: 'r-spawn-gate-w', minX: -24.0, maxX: -18.5, minY: 0, maxY: 3.8, minZ: -35.8, maxZ: -34.0, style: 'pillar' },
  { id: 'r-spawn-gate-e', minX: 18.5, maxX: 24.0, minY: 0, maxY: 3.8, minZ: -35.8, maxZ: -34.0, style: 'pillar' },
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
  dan: [
    {
      id: 'default',
      name: 'Classic Red',
      rarity: 'rare',
      cssFilter: 'none',
      auraHex: '#ef4444',
      unlockType: 'free',
    },
    {
      id: 'neon_champ',
      name: 'Neon Champion',
      rarity: 'legendary',
      cssFilter: 'hue-rotate(195deg) saturate(1.4) brightness(1.08)',
      auraHex: '#38bdf8',
      unlockType: 'code',
      codeName: 'FREESKIN',
    },
    {
      id: 'gold_mvp',
      name: 'Golden MVP',
      rarity: 'epic',
      cssFilter: 'hue-rotate(42deg) saturate(1.35) brightness(1.06)',
      auraHex: '#facc15',
      unlockType: 'coins',
      cost: 250,
    },
  ],
  vlad: [
    {
      id: 'default',
      name: 'Night Wing',
      rarity: 'legendary',
      cssFilter: 'none',
      auraHex: '#ec4899',
      unlockType: 'free',
    },
    {
      id: 'blood_gold',
      name: 'Solar Baron',
      rarity: 'legendary',
      cssFilter: 'hue-rotate(36deg) saturate(1.45) brightness(1.08)',
      auraHex: '#f59e0b',
      unlockType: 'code',
      codeName: 'SOLARIS',
    },
    {
      id: 'frost_count',
      name: 'Frost Fang',
      rarity: 'epic',
      cssFilter: 'hue-rotate(165deg) saturate(1.25) brightness(1.1)',
      auraHex: '#22d3ee',
      unlockType: 'gems',
      cost: 30,
    },
  ],
  longshot: [
    {
      id: 'default',
      name: 'Cyber Corsair',
      rarity: 'epic',
      cssFilter: 'none',
      auraHex: '#f59e0b',
      unlockType: 'free',
    },
    {
      id: 'phantom_teal',
      name: 'Phantom Tide',
      rarity: 'epic',
      cssFilter: 'hue-rotate(140deg) saturate(1.35) brightness(1.05)',
      auraHex: '#2dd4bf',
      unlockType: 'event',
      eventWinsReq: 1,
    },
    {
      id: 'royal_ace',
      name: 'Royal Admiral',
      rarity: 'legendary',
      cssFilter: 'hue-rotate(255deg) saturate(1.4) brightness(1.08)',
      auraHex: '#c084fc',
      unlockType: 'coins',
      cost: 300,
    },
  ],
  slimer: [
    {
      id: 'default',
      name: 'Acid Hazard',
      rarity: 'epic',
      cssFilter: 'none',
      auraHex: '#22c55e',
      unlockType: 'free',
    },
    {
      id: 'magma_ooze',
      name: 'Magma Core',
      rarity: 'epic',
      cssFilter: 'hue-rotate(290deg) saturate(1.45) brightness(1.06)',
      auraHex: '#fb923c',
      unlockType: 'coins',
      cost: 220,
    },
    {
      id: 'hyper_plasma',
      name: 'Hyper Plasma',
      rarity: 'legendary',
      cssFilter: 'hue-rotate(120deg) saturate(1.5) brightness(1.1)',
      auraHex: '#a855f7',
      unlockType: 'gems',
      cost: 25,
    },
  ],
  baron: [
    {
      id: 'default',
      name: 'Emerald Hex',
      rarity: 'legendary',
      cssFilter: 'none',
      auraHex: '#4ade80',
      unlockType: 'free',
    },
    {
      id: 'crimson_oracle',
      name: 'Crimson Oracle',
      rarity: 'epic',
      cssFilter: 'hue-rotate(140deg) saturate(1.35) brightness(1.06)',
      auraHex: '#f43f5e',
      unlockType: 'coins',
      cost: 280,
    },
    {
      id: 'cyber_loa',
      name: 'Cyber Loa',
      rarity: 'legendary',
      cssFilter: 'hue-rotate(240deg) saturate(1.45) brightness(1.1)',
      auraHex: '#38bdf8',
      unlockType: 'gems',
      cost: 35,
    },
  ],
  brutus: [
    {
      id: 'default',
      name: 'Pit Gladiator',
      rarity: 'rare',
      cssFilter: 'none',
      auraHex: '#f97316',
      unlockType: 'free',
    },
    {
      id: 'iron_titan',
      name: 'Iron Titan',
      rarity: 'epic',
      cssFilter: 'saturate(0.3) contrast(1.15) brightness(1.05)',
      auraHex: '#94a3b8',
      unlockType: 'coins',
      cost: 240,
    },
    {
      id: 'magma_champ',
      name: 'Magma Champion',
      rarity: 'legendary',
      cssFilter: 'hue-rotate(-18deg) saturate(1.5) brightness(1.08)',
      auraHex: '#ef4444',
      unlockType: 'gems',
      cost: 30,
    },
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
    label: 'Unlocks Dan · Neon Champion skin FREE',
    coins: 100,
    skinUnlock: { heroId: 'dan', skinId: 'neon_champ' },
  },
  {
    code: 'SOLARIS',
    label: 'Unlocks Vlad · Solar Baron skin FREE',
    gems: 15,
    skinUnlock: { heroId: 'vlad', skinId: 'blood_gold' },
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

export const PROFILE_STORAGE_KEY = 'frag2_profile_v2';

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
    cardLevels: { dan: 1, vlad: 1, longshot: 1, slimer: 1, baron: 1, brutus: 1 },
    unlockedSkins: {
      dan: ['default'],
      vlad: ['default'],
      longshot: ['default'],
      slimer: ['default'],
      baron: ['default'],
      brutus: ['default'],
    },
    equippedSkins: {
      dan: 'default',
      vlad: 'default',
      longshot: 'default',
      slimer: 'default',
      baron: 'default',
      brutus: 'default',
    },
    redeemedCodes: [],
  };
}

export function getHeroSkinDef(heroId: HeroClassId, skinId: string): HeroSkinDef {
  const list = HERO_SKINS[heroId] ?? HERO_SKINS.dan;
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
        dan: p.cardLevels?.dan ?? 1,
        vlad: p.cardLevels?.vlad ?? 1,
        longshot: p.cardLevels?.longshot ?? 1,
        slimer: p.cardLevels?.slimer ?? 1,
        baron: p.cardLevels?.baron ?? 1,
        brutus: p.cardLevels?.brutus ?? 1,
      },
      unlockedSkins: {
        dan: Array.isArray(p.unlockedSkins?.dan) ? Array.from(new Set(['default', ...p.unlockedSkins!.dan])) : ['default'],
        vlad: Array.isArray(p.unlockedSkins?.vlad) ? Array.from(new Set(['default', ...p.unlockedSkins!.vlad])) : ['default'],
        longshot: Array.isArray(p.unlockedSkins?.longshot) ? Array.from(new Set(['default', ...p.unlockedSkins!.longshot])) : ['default'],
        slimer: Array.isArray(p.unlockedSkins?.slimer) ? Array.from(new Set(['default', ...p.unlockedSkins!.slimer])) : ['default'],
        baron: Array.isArray(p.unlockedSkins?.baron) ? Array.from(new Set(['default', ...p.unlockedSkins!.baron])) : ['default'],
        brutus: Array.isArray(p.unlockedSkins?.brutus) ? Array.from(new Set(['default', ...p.unlockedSkins!.brutus])) : ['default'],
      },
      equippedSkins: {
        dan: typeof p.equippedSkins?.dan === 'string' ? p.equippedSkins.dan : 'default',
        vlad: typeof p.equippedSkins?.vlad === 'string' ? p.equippedSkins.vlad : 'default',
        longshot: typeof p.equippedSkins?.longshot === 'string' ? p.equippedSkins.longshot : 'default',
        slimer: typeof p.equippedSkins?.slimer === 'string' ? p.equippedSkins.slimer : 'default',
        baron: typeof p.equippedSkins?.baron === 'string' ? p.equippedSkins.baron : 'default',
        brutus: typeof p.equippedSkins?.brutus === 'string' ? p.equippedSkins.brutus : 'default',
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
