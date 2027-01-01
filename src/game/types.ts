export type Team = 'blue' | 'red';

export type HeroClassId = 'blaze' | 'aegis' | 'viper' | 'nova';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type CameraMode = 'third' | 'first';

export interface HeroSpec {
  id: HeroClassId;
  name: string;
  role: string;
  weaponName: string;
  abilityName: string;
  maxHp: number;
  speed: number;
  fireRate: number; // shots per second
  damage: number;
  pellets: number;
  spread: number;
  range: number;
  magSize: number;
  reloadTime: number;
  abilityCooldown: number;
  projectileSpeed: number; // 0 = hitscan
  splashRadius: number;
  accentHex: string;
  accentNum: number;
  keyHint: string;
}

export const HERO_SPECS: Record<HeroClassId, HeroSpec> = {
  blaze: {
    id: 'blaze',
    name: 'Blaze',
    role: 'Assault',
    weaponName: 'Pulse Rifle',
    abilityName: 'Jet Dash',
    maxHp: 145,
    speed: 10.6,
    fireRate: 6.2,
    damage: 16,
    pellets: 1,
    spread: 0.018,
    range: 72,
    magSize: 28,
    reloadTime: 1.35,
    abilityCooldown: 4.5,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#f59e0b',
    accentNum: 0xf59e0b,
    keyHint: '1',
  },
  aegis: {
    id: 'aegis',
    name: 'Aegis',
    role: 'Tank',
    weaponName: 'Twin Scatter',
    abilityName: 'Aegis Wall',
    maxHp: 245,
    speed: 8.8,
    fireRate: 1.65,
    damage: 12,
    pellets: 6,
    spread: 0.085,
    range: 34,
    magSize: 8,
    reloadTime: 1.7,
    abilityCooldown: 8.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#06b6d4',
    accentNum: 0x06b6d4,
    keyHint: '2',
  },
  viper: {
    id: 'viper',
    name: 'Viper',
    role: 'Marksman',
    weaponName: 'Rail Carbine',
    abilityName: 'Pierce Shot',
    maxHp: 105,
    speed: 11.4,
    fireRate: 1.35,
    damage: 46,
    pellets: 1,
    spread: 0.004,
    range: 100,
    magSize: 6,
    reloadTime: 1.5,
    abilityCooldown: 6.0,
    projectileSpeed: 0,
    splashRadius: 0,
    accentHex: '#10b981',
    accentNum: 0x10b981,
    keyHint: '3',
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    role: 'Blaster',
    weaponName: 'Plasma Cannon',
    abilityName: 'Shockwave',
    maxHp: 130,
    speed: 9.8,
    fireRate: 1.55,
    damage: 44,
    pellets: 1,
    spread: 0.012,
    range: 64,
    magSize: 6,
    reloadTime: 1.6,
    abilityCooldown: 6.5,
    projectileSpeed: 36,
    splashRadius: 4.8,
    accentHex: '#a855f7',
    accentNum: 0xa855f7,
    keyHint: '4',
  },
};

export const HERO_ORDER: HeroClassId[] = ['blaze', 'aegis', 'viper', 'nova'];

// Arena dimensions (playable floor spans x: [-30, 30], z: [-48, 48])
export const ARENA_HALF_W = 30;
export const ARENA_HALF_L = 48;
export const MATCH_DURATION = 180; // 3 minutes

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
  style?: 'wall' | 'cover' | 'pillar' | 'platform' | 'arch';
}

export interface RampDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  /** Direction along Z in which elevation climbs: +1 means climbs toward +Z, -1 toward -Z */
  dirZ: 1 | -1;
}

export interface JumpPadDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  boostY: number;
}

// Symmetric tactical arena layout
export const ARENA_PLATFORM: AABB = {
  id: 'mid-bridge',
  minX: -10,
  maxX: 10,
  minY: 0,
  maxY: 2.2,
  minZ: -5.5,
  maxZ: 5.5,
  walkableTop: true,
  style: 'platform',
};

export const ARENA_RAMPS: RampDef[] = [
  { id: 'ramp-blue', x: 0, z: 9.0, width: 7.4, length: 7.0, height: 2.2, dirZ: -1 },
  { id: 'ramp-red', x: 0, z: -9.0, width: 7.4, length: 7.0, height: 2.2, dirZ: 1 },
];

export const ARENA_JUMP_PADS: JumpPadDef[] = [
  { id: 'jpad-west-b', x: -21, z: 6, radius: 1.9, boostY: 16.5 },
  { id: 'jpad-east-b', x: 21, z: 6, radius: 1.9, boostY: 16.5 },
  { id: 'jpad-west-r', x: -21, z: -6, radius: 1.9, boostY: 16.5 },
  { id: 'jpad-east-r', x: 21, z: -6, radius: 1.9, boostY: 16.5 },
];

export const ARENA_OBSTACLES: AABB[] = [
  ARENA_PLATFORM,
  // Mid plaza flanking pillars
  { id: 'mid-p-w', minX: -16.5, maxX: -13.5, minY: 0, maxY: 4.4, minZ: -2.2, maxZ: 2.2, style: 'pillar' },
  { id: 'mid-p-e', minX: 13.5, maxX: 16.5, minY: 0, maxY: 4.4, minZ: -2.2, maxZ: 2.2, style: 'pillar' },

  // Blue half tactical cover (z > 0)
  { id: 'cov-b-mid-w', minX: -11.5, maxX: -6.5, minY: 0, maxY: 2.1, minZ: 16.0, maxZ: 18.0, style: 'cover' },
  { id: 'cov-b-mid-e', minX: 6.5, maxX: 11.5, minY: 0, maxY: 2.1, minZ: 16.0, maxZ: 18.0, style: 'cover' },
  { id: 'cov-b-flank-w', minX: -24.5, maxX: -19.5, minY: 0, maxY: 2.8, minZ: 19.0, maxZ: 21.2, style: 'wall' },
  { id: 'cov-b-flank-e', minX: 19.5, maxX: 24.5, minY: 0, maxY: 2.8, minZ: 19.0, maxZ: 21.2, style: 'wall' },
  { id: 'cov-b-base-l', minX: -9.5, maxX: -4.5, minY: 0, maxY: 2.0, minZ: 31.5, maxZ: 33.2, style: 'cover' },
  { id: 'cov-b-base-r', minX: 4.5, maxX: 9.5, minY: 0, maxY: 2.0, minZ: 31.5, maxZ: 33.2, style: 'cover' },

  // Red half tactical cover (z < 0, mirrored)
  { id: 'cov-r-mid-w', minX: -11.5, maxX: -6.5, minY: 0, maxY: 2.1, minZ: -18.0, maxZ: -16.0, style: 'cover' },
  { id: 'cov-r-mid-e', minX: 6.5, maxX: 11.5, minY: 0, maxY: 2.1, minZ: -18.0, maxZ: -16.0, style: 'cover' },
  { id: 'cov-r-flank-w', minX: -24.5, maxX: -19.5, minY: 0, maxY: 2.8, minZ: -21.2, maxZ: -19.0, style: 'wall' },
  { id: 'cov-r-flank-e', minX: 19.5, maxX: 24.5, minY: 0, maxY: 2.8, minZ: -21.2, maxZ: -19.0, style: 'wall' },
  { id: 'cov-r-base-l', minX: -9.5, maxX: -4.5, minY: 0, maxY: 2.0, minZ: -33.2, maxZ: -31.5, style: 'cover' },
  { id: 'cov-r-base-r', minX: 4.5, maxX: 9.5, minY: 0, maxY: 2.0, minZ: -33.2, maxZ: -31.5, style: 'cover' },
];

export interface SquadMemberHud {
  id: string;
  heroId: HeroClassId;
  name: string;
  role: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnIn: number;
  isControlled: boolean;
  kills: number;
  abilityReadyPct: number; // 0..1
  accentHex: string;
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
  x: number; // px screen space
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

export interface HudSnapshot {
  phase: GamePhase;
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
  abilityName: string;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadPct: number;
  abilityCooldownPct: number; // 1 = ready
  overcharged: boolean;
  shieldActive: boolean;
  pointerLocked: boolean;
  autoFire: boolean;
  cameraMode: CameraMode;
  muted: boolean;
  targetLocked: boolean;
  squad: SquadMemberHud[];
  structures: StructureHud[];
  killFeed: KillFeedItem[];
  respawnOverlay: number; // seconds if all dead or switching
}

export interface MatchStats {
  bestScore: number;
  wins: number;
  matches: number;
  totalElims: number;
}

export const STATS_STORAGE_KEY = 'frag2_stats_v1';

export function loadMatchStats(): MatchStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { bestScore: 0, wins: 0, matches: 0, totalElims: 0 };
    const parsed = JSON.parse(raw) as Partial<MatchStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      matches: typeof parsed.matches === 'number' ? parsed.matches : 0,
      totalElims: typeof parsed.totalElims === 'number' ? parsed.totalElims : 0,
    };
  } catch {
    return { bestScore: 0, wins: 0, matches: 0, totalElims: 0 };
  }
}

export function saveMatchStats(stats: MatchStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}
