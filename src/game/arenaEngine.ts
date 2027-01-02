import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ActiveMatchConfig,
  ArenaMatchResult,
  CHEST_TIERS,
  CameraMode,
  GamePhase,
  HEROES,
  JUMP_PADS,
  MATCH_DURATION_SEC,
  MatchMode,
  ObstacleRect,
  PlayerProfile,
  SCORE_BUNKER,
  SCORE_CORE,
  SCORE_ELIM,
  SOLID_WALLS,
  Team,
  getChestForWinStreak,
  getLevelBonus,
  heroById,
} from '../data/fraggoModels';
import { fraggoAudio } from '../audio/fraggoAudio';

export interface UnitState {
  id: string;
  name: string;
  team: Team;
  heroId: string;
  isPlayer: boolean;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reloadTimer: number;
  fireCd: number;
  abilityCd: number;
  ultCharge: number; // 0..100
  alive: boolean;
  respawnTimer: number;
  speedBoostTimer: number;
  armorTimer: number;
  overchargeTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  recoilTimer: number;
  jumpCoyoteTimer: number;
  jumpBufferTimer: number;
  grounded: boolean;
  kills: number;
  deaths: number;
  damage: number;
  score: number;
  aiThinkTimer: number;
  aiStrafeDir: number;
}

export interface BunkerState {
  id: string;
  team: Team;
  label: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  flashTimer: number;
}

export interface CoreState {
  team: Team;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  flashTimer: number;
}

export interface TurretState {
  id: string;
  team: Team;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  fireCd: number;
  lifeTimer: number;
}

export interface ProjectileState {
  id: number;
  ownerId: string;
  team: Team;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  splashRadius: number;
  colorHex: string;
  life: number;
  isAbility: boolean;
  radius: number;
}

export interface TracerState {
  id: number;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  colorHex: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface ShockwaveState {
  id: number;
  x: number;
  y: number;
  z: number;
  colorHex: string;
  life: number;
  maxLife: number;
  startRadius: number;
  endRadius: number;
}

export interface SparkState {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  colorHex: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface DamagePopup {
  id: number;
  x: number;
  y: number;
  z: number;
  amount: number;
  crit: boolean;
  colorHex: string;
  life: number;
  maxLife: number;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  killerTeam: Team;
  weapon: string;
  life: number;
}

export interface ArenaInput {
  moveX: number; // -1 left, +1 right
  moveY: number; // +1 forward, -1 back
  lookDeltaX: number;
  lookDeltaY: number;
  firing: boolean;
  aimHeld: boolean;
  jumpPressed: boolean;
  reloadPressed: boolean;
  abilityPressed: boolean;
  ultPressed: boolean;
}

export interface ArenaHudSnapshot {
  phase: GamePhase;
  mode: MatchMode;
  matchTimeLeft: number;
  duelCountdown: number;
  blueScore: number;
  redScore: number;
  blueKills: number;
  redKills: number;
  blueCorePct: number;
  redCorePct: number;
  blueBunkersAlive: number;
  redBunkersAlive: number;
  player: UnitState | null;
  playerHeroId: string;
  playerScope: 'none' | 'reddot' | 'scope';
  isAiming: boolean;
  hurtFlash: number;
  hitMarkerTimer: number;
  hitMarkerCrit: boolean;
  hitDirAngle: number | null;
  bannerText: string | null;
  bannerColor: string;
  killFeed: KillFeedEntry[];
  squadHeroIds: string[];
  scoreboard: UnitState[];
  radarBlips: Array<{ x: number; z: number; team: Team; isPlayer: boolean; kind: 'unit' | 'bunker' | 'core' }>;
  result: ArenaMatchResult | null;
}

const GRAVITY = 28;
const UNIT_RADIUS = 0.65;
const JUMP_VELOCITY = 11.4;
const JUMP_PAD_VELOCITY = 17.5;
const DUEL_TARGET_KILLS = 5;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function resolveCircleAabb(x: number, z: number, r: number, rect: ObstacleRect): { x: number; z: number } {
  const cx = clamp(x, rect.minX, rect.maxX);
  const cz = clamp(z, rect.minZ, rect.maxZ);
  const dx = x - cx;
  const dz = z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return { x, z };
  if (d2 < 0.00001) {
    const dl = Math.abs(x - rect.minX);
    const dr = Math.abs(rect.maxX - x);
    const dt = Math.abs(z - rect.minZ);
    const db = Math.abs(rect.maxZ - z);
    const m = Math.min(dl, dr, dt, db);
    if (m === dl) return { x: rect.minX - r, z };
    if (m === dr) return { x: rect.maxX + r, z };
    if (m === dt) return { x, z: rect.minZ - r };
    return { x, z: rect.maxZ + r };
  }
  const d = Math.sqrt(d2);
  const push = r - d;
  return { x: x + (dx / d) * push, z: z + (dz / d) * push };
}

function segIntersectsAabb2D(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  rect: ObstacleRect,
): number | null {
  const dx = x2 - x1;
  const dz = z2 - z1;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (x1 < rect.minX || x1 > rect.maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (rect.minX - x1) * inv;
    let t2 = (rect.maxX - x1) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (z1 < rect.minZ || z1 > rect.maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (rect.minZ - z1) * inv;
    let t2 = (rect.maxZ - z1) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  return tmin;
}

export class ArenaEngine {
  public phase: GamePhase = 'PLAYING';
  public mode: MatchMode = 'CLASSIC';
  public squadHeroIds: string[] = ['longshot', 'drcrow', 'andrometa', 'ronin'];
  public units: UnitState[] = [];
  public bunkers: BunkerState[] = [];
  public cores: Record<Team, CoreState> = {
    BLUE: { team: 'BLUE', x: 0, z: 42, hp: 2200, maxHp: 2200, alive: true, flashTimer: 0 },
    RED: { team: 'RED', x: 0, z: -42, hp: 2200, maxHp: 2200, alive: true, flashTimer: 0 },
  };
  public turrets: TurretState[] = [];
  public projectiles: ProjectileState[] = [];
  public tracers: TracerState[] = [];
  public shockwaves: ShockwaveState[] = [];
  public sparks: SparkState[] = [];
  public damagePopups: DamagePopup[] = [];
  public killFeed: KillFeedEntry[] = [];

  public matchTimeLeft = MATCH_DURATION_SEC;
  public duelCountdown = 0;
  public blueScore = 0;
  public redScore = 0;
  public blueKills = 0;
  public redKills = 0;
  public bunkersDestroyed = 0;

  public screenShake = 0;
  public hurtFlash = 0;
  public hitMarkerTimer = 0;
  public hitMarkerCrit = false;
  public hitDirTimer = 0;
  public hitDirAngle = 0;
  public hitstopTimer = 0;
  public isAiming = false;
  public bannerText: string | null = null;
  public bannerColor = '#FFD426';
  public bannerTimer = 0;
  public playerStreak = 0;
  public result: ArenaMatchResult | null = null;

  private nextFxId = 1;
  private profileSnapshot: PlayerProfile | null = null;
  private onMatchComplete?: (res: ArenaMatchResult) => void;
  private lastCountdownBeep = -1;

  constructor(onMatchComplete?: (res: ArenaMatchResult) => void) {
    this.onMatchComplete = onMatchComplete;
  }

  public startMatch(config: ActiveMatchConfig, profile: PlayerProfile, playerName: string): void {
    this.profileSnapshot = profile;
    this.mode = config.mode;
    this.squadHeroIds = config.squadHeroIds.length > 0 ? config.squadHeroIds.slice(0, 4) : ['longshot', 'drcrow', 'andrometa', 'ronin'];
    this.phase = 'PLAYING';
    this.matchTimeLeft = config.mode === 'PRACTICE' ? 999 : MATCH_DURATION_SEC;
    this.duelCountdown = config.mode === 'DUEL_1V1' ? 3.2 : 0;
    this.lastCountdownBeep = -1;
    this.blueScore = 0;
    this.redScore = 0;
    this.blueKills = 0;
    this.redKills = 0;
    this.bunkersDestroyed = 0;
    this.playerStreak = 0;
    this.result = null;
    this.turrets = [];
    this.projectiles = [];
    this.tracers = [];
    this.shockwaves = [];
    this.sparks = [];
    this.damagePopups = [];
    this.killFeed = [];
    this.screenShake = 0;
    this.hurtFlash = 0;
    this.hitMarkerTimer = 0;
    this.hitDirTimer = 0;
    this.bannerText = null;
    this.bannerTimer = 0;

    const lvlBonus = (hId: string) => getLevelBonus(profile.heroLevels[hId] ?? 1);
    const makeUnit = (
      id: string,
      name: string,
      team: Team,
      heroId: string,
      isPlayer: boolean,
      x: number,
      z: number,
    ): UnitState => {
      const spec = heroById(heroId);
      const scale = isPlayer ? lvlBonus(heroId) : 0.94 + Math.random() * 0.14;
      const maxHp = Math.round(spec.maxHp * scale);
      return {
        id,
        name,
        team,
        heroId: spec.id,
        isPlayer,
        isBot: !isPlayer,
        x,
        y: 0,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: team === 'BLUE' ? 0 : Math.PI, // 0 faces -Z (toward Red)
        pitch: 0,
        hp: maxHp,
        maxHp,
        ammo: spec.magSize,
        maxAmmo: spec.magSize,
        reloadTimer: 0,
        fireCd: 0,
        abilityCd: 0,
        ultCharge: 20,
        alive: true,
        respawnTimer: 0,
        speedBoostTimer: 0,
        armorTimer: 0,
        overchargeTimer: 0,
        hitFlashTimer: 0,
        walkPhase: Math.random() * 6,
        recoilTimer: 0,
        jumpCoyoteTimer: 0,
        jumpBufferTimer: 0,
        grounded: true,
        kills: 0,
        deaths: 0,
        damage: 0,
        score: 0,
        aiThinkTimer: 0.2,
        aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      };
    };

    this.units = [];
    this.bunkers = [];

    if (config.mode === 'DUEL_1V1') {
      const rivalHero = config.duelRivalHeroId || 'ronin';
      this.units.push(makeUnit('player', playerName || 'Pilot', 'BLUE', config.playerHeroId, true, 0, 22));
      this.units.push(makeUnit('red_rival', `${heroById(rivalHero).name} BOT`, 'RED', rivalHero, false, 0, -22));
      this.cores.BLUE.alive = false;
      this.cores.RED.alive = false;
      this.showBanner('1V1 DUEL · FIRST TO 5 KOS', '#FF4DA6', 2.4);
    } else if (config.mode === 'PRACTICE') {
      this.units.push(makeUnit('player', playerName || 'Pilot', 'BLUE', config.playerHeroId, true, 0, 20));
      const targets = ['ranger', 'titan', 'vex', 'luna'];
      targets.forEach((hid, i) => {
        this.units.push(makeUnit(`dummy_${i}`, `TARGET ${i + 1}`, 'RED', hid, false, -14 + i * 9.3, -12 - (i % 2) * 8));
      });
      this.cores.BLUE = { team: 'BLUE', x: 0, z: 42, hp: 2200, maxHp: 2200, alive: false, flashTimer: 0 };
      this.cores.RED = { team: 'RED', x: 0, z: -42, hp: 2200, maxHp: 2200, alive: true, flashTimer: 0 };
      this.showBanner('PRACTICE RANGE', '#2EE8A5', 2.0);
    } else {
      // 4v4 Classic or 2x Mayhem
      this.units.push(makeUnit('player', playerName || 'Pilot', 'BLUE', config.playerHeroId, true, 0, 36));
      const allies = this.squadHeroIds.filter((id) => id !== config.playerHeroId);
      const allyFallback = HEROES.map((h) => h.id).filter((id) => id !== config.playerHeroId && !allies.includes(id));
      const allyPool = [...allies, ...allyFallback].slice(0, 3);
      const allySpawns: Array<[number, number]> = [[-8, 35], [8, 35], [0, 30]];
      allyPool.forEach((hid, i) => {
        this.units.push(makeUnit(`blue_${i}`, heroById(hid).name, 'BLUE', hid, false, allySpawns[i][0], allySpawns[i][1]));
      });

      const redPool = HEROES.map((h) => h.id).sort(() => Math.random() - 0.5).slice(0, 4);
      const redSpawns: Array<[number, number]> = [[-9, -35], [9, -35], [-3, -30], [4, -30]];
      redPool.forEach((hid, i) => {
        this.units.push(makeUnit(`red_${i}`, heroById(hid).name, 'RED', hid, false, redSpawns[i][0], redSpawns[i][1]));
      });

      this.cores.BLUE = { team: 'BLUE', x: 0, z: 42, hp: 2200, maxHp: 2200, alive: true, flashTimer: 0 };
      this.cores.RED = { team: 'RED', x: 0, z: -42, hp: 2200, maxHp: 2200, alive: true, flashTimer: 0 };
      this.bunkers = [
        { id: 'b_w', team: 'BLUE', label: 'A', x: -13, z: 27, hp: 900, maxHp: 900, alive: true, flashTimer: 0 },
        { id: 'b_e', team: 'BLUE', label: 'B', x: 13, z: 27, hp: 900, maxHp: 900, alive: true, flashTimer: 0 },
        { id: 'r_w', team: 'RED', label: 'A', x: -13, z: -27, hp: 900, maxHp: 900, alive: true, flashTimer: 0 },
        { id: 'r_e', team: 'RED', label: 'B', x: 13, z: -27, hp: 900, maxHp: 900, alive: true, flashTimer: 0 },
      ];
      this.showBanner(config.mode === 'SUDDEN_DEATH' ? '2X MAYHEM · DOUBLE DAMAGE' : 'SOLARIS ARENA · 4V4', '#FFD426', 2.2);
    }
  }

  public getPlayer(): UnitState | null {
    return this.units.find((u) => u.isPlayer) ?? null;
  }

  public switchHero(newHeroId: string): void {
    const p = this.getPlayer();
    if (!p || this.phase !== 'PLAYING' || this.mode === 'DUEL_1V1') return;
    if (p.heroId === newHeroId) return;
    const spec = heroById(newHeroId);
    const lvlBonus = this.profileSnapshot ? getLevelBonus(this.profileSnapshot.heroLevels[newHeroId] ?? 1) : 1;
    const hpRatio = p.alive ? Math.max(0.25, p.hp / Math.max(1, p.maxHp)) : 1;
    p.heroId = spec.id;
    p.maxHp = Math.round(spec.maxHp * lvlBonus);
    p.hp = p.alive ? Math.max(1, Math.round(p.maxHp * hpRatio)) : p.maxHp;
    p.maxAmmo = spec.magSize;
    p.ammo = spec.magSize;
    p.reloadTimer = 0;
    p.fireCd = 0.12;
    this.spawnShockwave(p.x, p.y + 0.25, p.z, spec.accentColor, 0.3, 2.8, 0.35);
    fraggoAudio.playSwitch();
    this.showBanner(`DEPLOYED ${spec.name}`, spec.accentColor, 1.3);
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') this.phase = 'PAUSED';
    else if (this.phase === 'PAUSED') this.phase = 'PLAYING';
  }

  private showBanner(text: string, colorHex: string, duration = 1.6): void {
    this.bannerText = text;
    this.bannerColor = colorHex;
    this.bannerTimer = duration;
  }

  private spawnTracer(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, colorHex: string, width = 0.09): void {
    this.tracers.push({ id: this.nextFxId++, x1, y1, z1, x2, y2, z2, colorHex, life: 0.14, maxLife: 0.14, width });
    if (this.tracers.length > 48) this.tracers.shift();
  }

  private spawnShockwave(x: number, y: number, z: number, colorHex: string, startRadius: number, endRadius: number, maxLife = 0.42): void {
    this.shockwaves.push({ id: this.nextFxId++, x, y, z, colorHex, life: maxLife, maxLife, startRadius, endRadius });
    if (this.shockwaves.length > 24) this.shockwaves.shift();
  }

  private spawnSparks(x: number, y: number, z: number, colorHex: string, count = 8, speed = 8): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.15) * 1.4;
      const sp = speed * (0.45 + Math.random() * 0.7);
      this.sparks.push({
        id: this.nextFxId++,
        x,
        y,
        z,
        vx: Math.cos(a) * sp,
        vy: Math.sin(el) * sp + 2.5,
        vz: Math.sin(a) * sp,
        colorHex,
        life: 0.36 + Math.random() * 0.2,
        maxLife: 0.56,
        size: 0.14 + Math.random() * 0.14,
      });
    }
    if (this.sparks.length > 90) this.sparks.splice(0, this.sparks.length - 90);
  }

  private spawnDamagePopup(x: number, y: number, z: number, amount: number, crit: boolean, colorHex: string): void {
    this.damagePopups.push({
      id: this.nextFxId++,
      x: x + (Math.random() - 0.5) * 0.6,
      y: y + 1.85,
      z: z + (Math.random() - 0.5) * 0.6,
      amount: Math.round(amount),
      crit,
      colorHex,
      life: 0.75,
      maxLife: 0.75,
    });
    if (this.damagePopups.length > 32) this.damagePopups.shift();
  }

  public step(rawDt: number, input: ArenaInput, sensitivity: number, autoFire: boolean, _cameraMode: CameraMode): void {
    if (this.phase !== 'PLAYING') return;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Decay UI/FX timers
    this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    this.hitDirTimer = Math.max(0, this.hitDirTimer - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    // Duel countdown
    if (this.duelCountdown > 0) {
      this.duelCountdown = Math.max(0, this.duelCountdown - dt);
      const sec = Math.ceil(this.duelCountdown);
      if (sec !== this.lastCountdownBeep && sec >= 0 && sec <= 3) {
        this.lastCountdownBeep = sec;
        fraggoAudio.playCountdown(sec === 0);
      }
      return;
    }

    // Match timer
    if (this.mode !== 'PRACTICE') {
      this.matchTimeLeft -= dt;
      if (this.matchTimeLeft <= 0) {
        this.matchTimeLeft = 0;
        this.finishMatch(this.blueScore >= this.redScore);
        return;
      }
    }

    // Update units
    const player = this.getPlayer();
    for (const u of this.units) {
      u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt * 4);
      u.recoilTimer = Math.max(0, u.recoilTimer - dt * 5.2);
      u.speedBoostTimer = Math.max(0, u.speedBoostTimer - dt);
      u.armorTimer = Math.max(0, u.armorTimer - dt);
      u.overchargeTimer = Math.max(0, u.overchargeTimer - dt);
      u.fireCd = Math.max(0, u.fireCd - dt);
      u.abilityCd = Math.max(0, u.abilityCd - dt);

      if (!u.alive) {
        u.respawnTimer -= dt;
        if (u.respawnTimer <= 0) {
          this.respawnUnit(u);
        }
        continue;
      }

      const spec = heroById(u.heroId);
      if (u.reloadTimer > 0) {
        u.reloadTimer -= dt;
        if (u.reloadTimer <= 0) {
          u.ammo = u.maxAmmo;
        }
      }

      if (u.isPlayer) {
        this.updatePlayerUnit(u, spec.speed, input, sensitivity, autoFire, dt);
      } else if (this.mode !== 'PRACTICE') {
        this.updateBotUnit(u, spec.speed, dt);
      }

      // Gravity & Grounding
      u.vy -= GRAVITY * dt;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
      u.z += u.vz * dt;

      if (u.y <= 0) {
        u.y = 0;
        u.vy = 0;
        u.grounded = true;
        u.jumpCoyoteTimer = 0.14;
      } else {
        u.grounded = false;
        u.jumpCoyoteTimer = Math.max(0, u.jumpCoyoteTimer - dt);
      }

      // Jump pads
      for (const jp of JUMP_PADS) {
        const dx = u.x - jp.x;
        const dz = u.z - jp.z;
        if (dx * dx + dz * dz < jp.radius * jp.radius && u.y < 0.8 && u.vy <= 1.2) {
          u.vy = JUMP_PAD_VELOCITY;
          u.grounded = false;
          this.spawnShockwave(jp.x, 0.25, jp.z, '#22E5F6', 0.6, 3.0, 0.35);
          if (u.isPlayer) fraggoAudio.playJump();
        }
      }

      // Arena bounds & solid obstacles
      u.x = clamp(u.x, -ARENA_HALF_W + 1.2, ARENA_HALF_W - 1.2);
      u.z = clamp(u.z, -ARENA_HALF_L + 1.4, ARENA_HALF_L - 1.4);
      if (u.y < 3.4) {
        for (const wall of SOLID_WALLS) {
          if (u.y < wall.height - 0.15) {
            const res = resolveCircleAabb(u.x, u.z, UNIT_RADIUS, wall);
            u.x = res.x;
            u.z = res.z;
          }
        }
      }

      // Walk animation phase
      const hSpeed = Math.hypot(u.vx, u.vz);
      if (hSpeed > 0.6 && u.grounded) {
        u.walkPhase += dt * hSpeed * 1.15;
      }

      // Passive ultimate drip
      if (this.mode !== 'PRACTICE') {
        u.ultCharge = Math.min(100, u.ultCharge + dt * 2.2);
      }
    }

    // Soft unit separation
    for (let i = 0; i < this.units.length; i++) {
      for (let j = i + 1; j < this.units.length; j++) {
        const a = this.units[i];
        const b = this.units[j];
        if (!a.alive || !b.alive || Math.abs(a.y - b.y) > 1.8) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = UNIT_RADIUS * 2;
        if (dist > 0.001 && dist < minDist) {
          const push = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }

    // Turrets
    this.updateTurrets(dt);

    // Projectiles
    this.updateProjectiles(dt);

    // Structures flash decay
    for (const b of this.bunkers) b.flashTimer = Math.max(0, b.flashTimer - dt * 5);
    this.cores.BLUE.flashTimer = Math.max(0, this.cores.BLUE.flashTimer - dt * 5);
    this.cores.RED.flashTimer = Math.max(0, this.cores.RED.flashTimer - dt * 5);

    // FX lifetimes
    this.tracers = this.tracers.filter((t) => {
      t.life -= dt;
      return t.life > 0;
    });
    this.shockwaves = this.shockwaves.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
    this.sparks = this.sparks.filter((sp) => {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      sp.vy -= 14 * dt;
      sp.life -= dt;
      return sp.life > 0;
    });
    this.damagePopups = this.damagePopups.filter((dp) => {
      dp.y += dt * 1.45;
      dp.life -= dt;
      return dp.life > 0;
    });
    this.killFeed = this.killFeed.filter((k) => {
      k.life -= dt;
      return k.life > 0;
    });

    // Aiming state check
    if (player) {
      this.isAiming = input.aimHeld && player.alive;
    }
  }

  private updatePlayerUnit(
    u: UnitState,
    baseSpeed: number,
    input: ArenaInput,
    sensitivity: number,
    autoFire: boolean,
    dt: number,
  ): void {
    const yawSens = 0.0046 * sensitivity * (input.aimHeld ? 0.58 : 1);
    const pitchSens = 0.0038 * sensitivity * (input.aimHeld ? 0.58 : 1);
    u.yaw -= input.lookDeltaX * yawSens;
    u.pitch = clamp(u.pitch - input.lookDeltaY * pitchSens, -0.58, 0.58);

    const speedMult =
      (u.speedBoostTimer > 0 ? 1.38 : 1) *
      (u.overchargeTimer > 0 ? 1.2 : 1) *
      (this.mode === 'SUDDEN_DEATH' ? 1.16 : 1) *
      (input.aimHeld ? 0.72 : 1);

    const forwardX = -Math.sin(u.yaw);
    const forwardZ = -Math.cos(u.yaw);
    const rightX = Math.cos(u.yaw);
    const rightZ = -Math.sin(u.yaw);

    let desiredX = forwardX * input.moveY + rightX * input.moveX;
    let desiredZ = forwardZ * input.moveY + rightZ * input.moveX;
    const len = Math.hypot(desiredX, desiredZ);
    if (len > 1) {
      desiredX /= len;
      desiredZ /= len;
    }

    const moveSpeed = baseSpeed * speedMult;
    u.vx = desiredX * moveSpeed;
    u.vz = desiredZ * moveSpeed;

    if (input.jumpPressed) u.jumpBufferTimer = 0.14;
    else u.jumpBufferTimer = Math.max(0, u.jumpBufferTimer - dt);

    if (u.jumpBufferTimer > 0 && u.jumpCoyoteTimer > 0) {
      u.vy = JUMP_VELOCITY;
      u.grounded = false;
      u.jumpCoyoteTimer = 0;
      u.jumpBufferTimer = 0;
      fraggoAudio.playJump();
    }

    if (input.reloadPressed && u.reloadTimer <= 0 && u.ammo < u.maxAmmo) {
      u.reloadTimer = heroById(u.heroId).reloadTime;
      fraggoAudio.playReload();
    }

    if (input.abilityPressed && u.abilityCd <= 0) {
      this.triggerAbility(u);
    }

    if (input.ultPressed && u.ultCharge >= 100) {
      this.triggerUltimate(u);
    }

    // Soft auto-fire check
    let shouldFire = input.firing;
    if (!shouldFire && autoFire) {
      shouldFire = this.hasEnemyInCrosshair(u, 0.12);
    }

    if (shouldFire && u.fireCd <= 0 && u.reloadTimer <= 0) {
      this.fireWeapon(u);
    }
  }

  private hasEnemyInCrosshair(u: UnitState, coneRad: number): boolean {
    const dirX = -Math.sin(u.yaw);
    const dirZ = -Math.cos(u.yaw);
    const maxR = heroById(u.heroId).range;
    for (const t of this.units) {
      if (!t.alive || t.team === u.team) continue;
      const dx = t.x - u.x;
      const dz = t.z - u.z;
      const d = Math.hypot(dx, dz);
      if (d > maxR || d < 0.5) continue;
      const dot = (dx * dirX + dz * dirZ) / d;
      if (dot > Math.cos(coneRad)) return true;
    }
    return false;
  }

  private updateBotUnit(u: UnitState, baseSpeed: number, dt: number): void {
    u.aiThinkTimer -= dt;
    if (u.aiThinkTimer <= 0) {
      u.aiThinkTimer = 0.6 + Math.random() * 0.7;
      u.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
    }

    // Find closest alive enemy unit or structure
    let targetX = u.team === 'BLUE' ? 0 : 0;
    let targetZ = u.team === 'BLUE' ? -36 : 36;
    let bestDist = 9999;
    let hasEnemyUnit = false;

    for (const o of this.units) {
      if (!o.alive || o.team === u.team) continue;
      const d = Math.hypot(o.x - u.x, o.z - u.z);
      if (d < bestDist) {
        bestDist = d;
        targetX = o.x;
        targetZ = o.z;
        hasEnemyUnit = true;
      }
    }

    const enemyTeam: Team = u.team === 'BLUE' ? 'RED' : 'BLUE';
    if (!hasEnemyUnit || bestDist > 26) {
      for (const b of this.bunkers) {
        if (!b.alive || b.team !== enemyTeam) continue;
        const d = Math.hypot(b.x - u.x, b.z - u.z);
        if (d < bestDist) {
          bestDist = d;
          targetX = b.x;
          targetZ = b.z;
        }
      }
      const core = this.cores[enemyTeam];
      if (core.alive && Math.hypot(core.x - u.x, core.z - u.z) < bestDist) {
        targetX = core.x;
        targetZ = core.z;
        bestDist = Math.hypot(core.x - u.x, core.z - u.z);
      }
    }

    const dx = targetX - u.x;
    const dz = targetZ - u.z;
    const targetYaw = Math.atan2(-dx, -dz);
    const diff = normalizeAngle(targetYaw - u.yaw);
    u.yaw += clamp(diff, -dt * 5.2, dt * 5.2);

    const spec = heroById(u.heroId);
    const engageRange = Math.min(spec.range * 0.65, 28);
    const forwardX = -Math.sin(u.yaw);
    const forwardZ = -Math.cos(u.yaw);
    const rightX = Math.cos(u.yaw);
    const rightZ = -Math.sin(u.yaw);

    const moveFwd = bestDist > engageRange ? 1 : bestDist < 8 ? -0.4 : 0.15;
    const speed = baseSpeed * 0.78 * (u.speedBoostTimer > 0 ? 1.3 : 1);
    u.vx = (forwardX * moveFwd + rightX * u.aiStrafeDir * 0.65) * speed;
    u.vz = (forwardZ * moveFwd + rightZ * u.aiStrafeDir * 0.65) * speed;

    if (u.ammo <= 0 && u.reloadTimer <= 0) {
      u.reloadTimer = spec.reloadTime * 1.15;
    }

    if (bestDist <= Math.min(spec.range, 38) && Math.abs(diff) < 0.35 && u.fireCd <= 0 && u.reloadTimer <= 0) {
      this.fireWeapon(u, true);
    }

    if (hasEnemyUnit && bestDist < 16 && u.abilityCd <= 0 && Math.random() < dt * 0.35) {
      this.triggerAbility(u);
    }
  }

  private fireWeapon(u: UnitState, isBotShot = false): void {
    const spec = heroById(u.heroId);
    const mayhemMult = this.mode === 'SUDDEN_DEATH' ? 2 : 1;
    const overchargeMult = u.overchargeTimer > 0 ? 1.35 : 1;
    const damage = spec.damage * mayhemMult * (isBotShot ? 0.62 : 1) * (u.overchargeTimer > 0 ? 1.15 : 1);

    u.fireCd = 1 / (spec.fireRate * overchargeMult);
    u.recoilTimer = 1;
    u.ammo = Math.max(0, u.ammo - 1);
    if (u.ammo === 0) u.reloadTimer = spec.reloadTime;

    const muzzleX = u.x - Math.sin(u.yaw) * 0.75;
    const muzzleY = u.y + 1.48;
    const muzzleZ = u.z - Math.cos(u.yaw) * 0.75;

    const spread = spec.spread * (this.isAiming && u.isPlayer ? 0.35 : 1) * (isBotShot ? 1.9 : 1);
    const shotYaw = u.yaw + (Math.random() - 0.5) * spread;
    const shotPitch = u.pitch + (Math.random() - 0.5) * spread * 0.6;
    const dirX = -Math.sin(shotYaw) * Math.cos(shotPitch);
    const dirY = Math.sin(shotPitch);
    const dirZ = -Math.cos(shotYaw) * Math.cos(shotPitch);

    if (u.isPlayer) {
      fraggoAudio.playShoot(spec.role === 'SNIPER', spec.role === 'TANK');
      this.screenShake = Math.min(0.45, this.screenShake + (spec.role === 'SNIPER' ? 0.28 : 0.08));
    }

    if (spec.projectileSpeed > 0) {
      this.projectiles.push({
        id: this.nextFxId++,
        ownerId: u.id,
        team: u.team,
        x: muzzleX,
        y: muzzleY,
        z: muzzleZ,
        vx: dirX * spec.projectileSpeed,
        vy: dirY * spec.projectileSpeed,
        vz: dirZ * spec.projectileSpeed,
        damage,
        splashRadius: spec.splashRadius,
        colorHex: spec.accentColor,
        life: spec.range / Math.max(10, spec.projectileSpeed),
        isAbility: false,
        radius: 0.34,
      });
    } else {
      // Hitscan ray
      this.fireHitscan(u, muzzleX, muzzleY, muzzleZ, dirX, dirY, dirZ, spec.range, damage, spec.accentColor);
    }
  }

  private fireHitscan(
    owner: UnitState,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    range: number,
    damage: number,
    colorHex: string,
  ): void {
    const endX = ox + dx * range;
    const endZ = oz + dz * range;
    let bestT = 1;
    let hitUnit: UnitState | null = null;
    let hitBunker: BunkerState | null = null;
    let hitCore: CoreState | null = null;

    // Check walls
    for (const wall of SOLID_WALLS) {
      const t = segIntersectsAabb2D(ox, oz, endX, endZ, wall);
      if (t !== null && t < bestT && oy + dy * range * t < wall.height + 0.3) {
        bestT = t;
      }
    }

    // Check enemy units
    for (const u of this.units) {
      if (!u.alive || u.team === owner.team) continue;
      const vx = u.x - ox;
      const vz = u.z - oz;
      const proj = vx * dx + vz * dz;
      if (proj < 0 || proj > range * bestT) continue;
      const closestX = ox + dx * proj;
      const closestZ = oz + dz * proj;
      const d = Math.hypot(u.x - closestX, u.z - closestZ);
      const hitY = oy + dy * proj;
      if (d <= 0.92 && hitY >= u.y - 0.3 && hitY <= u.y + 2.35) {
        const t = proj / range;
        if (t < bestT) {
          bestT = t;
          hitUnit = u;
          hitBunker = null;
          hitCore = null;
        }
      }
    }

    // Check bunkers
    for (const b of this.bunkers) {
      if (!b.alive || b.team === owner.team) continue;
      const vx = b.x - ox;
      const vz = b.z - oz;
      const proj = vx * dx + vz * dz;
      if (proj < 0 || proj > range * bestT) continue;
      const d = Math.hypot(b.x - (ox + dx * proj), b.z - (oz + dz * proj));
      if (d <= 2.3) {
        bestT = proj / range;
        hitUnit = null;
        hitBunker = b;
        hitCore = null;
      }
    }

    // Check enemy core
    const enemyCore = this.cores[owner.team === 'BLUE' ? 'RED' : 'BLUE'];
    if (enemyCore.alive) {
      const vx = enemyCore.x - ox;
      const vz = enemyCore.z - oz;
      const proj = vx * dx + vz * dz;
      if (proj >= 0 && proj <= range * bestT) {
        const d = Math.hypot(enemyCore.x - (ox + dx * proj), enemyCore.z - (oz + dz * proj));
        if (d <= 2.9) {
          bestT = proj / range;
          hitUnit = null;
          hitBunker = null;
          hitCore = enemyCore;
        }
      }
    }

    const hx = ox + dx * range * bestT;
    const hy = Math.max(0.2, oy + dy * range * bestT);
    const hz = oz + dz * range * bestT;
    this.spawnTracer(ox, oy, oz, hx, hy, hz, colorHex, owner.isPlayer ? 0.1 : 0.065);
    this.spawnSparks(hx, hy, hz, colorHex, 5, 6);

    if (hitUnit) {
      const isCrit = hy >= hitUnit.y + 1.55 || Math.random() < 0.18;
      this.applyDamageToUnit(owner, hitUnit, damage * (isCrit ? 1.3 : 1), isCrit, colorHex);
    } else if (hitBunker) {
      this.applyDamageToBunker(owner, hitBunker, damage);
    } else if (hitCore) {
      this.applyDamageToCore(owner, hitCore, damage);
    }
  }

  private triggerAbility(u: UnitState): void {
    const spec = heroById(u.heroId);
    u.abilityCd = spec.abilityCooldown;
    if (u.isPlayer) fraggoAudio.playAbility();

    const fwdX = -Math.sin(u.yaw);
    const fwdZ = -Math.cos(u.yaw);

    if (spec.id === 'drake') {
      this.spawnTurret(u, u.x + fwdX * 2.2, u.z + fwdZ * 2.2);
      return;
    }

    if (spec.id === 'luna') {
      this.spawnShockwave(u.x, u.y + 0.35, u.z, '#22D3EE', 0.6, 8.5, 0.55);
      for (const ally of this.units) {
        if (ally.alive && ally.team === u.team && Math.hypot(ally.x - u.x, ally.z - u.z) < 9.5) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 130);
          ally.speedBoostTimer = 2.6;
        }
      }
      if (u.isPlayer) this.showBanner('HEALING DRONE ACTIVE', '#22D3EE', 1.2);
      return;
    }

    if (spec.id === 'ranger' || spec.id === 'andrometa') {
      u.x = clamp(u.x + fwdX * 6.5, -ARENA_HALF_W + 2, ARENA_HALF_W - 2);
      u.z = clamp(u.z + fwdZ * 6.5, -ARENA_HALF_L + 2, ARENA_HALF_L - 2);
      u.hp = Math.min(u.maxHp, u.hp + 95);
      u.speedBoostTimer = 2.5;
      this.spawnShockwave(u.x, u.y + 0.35, u.z, spec.accentColor, 0.5, 4.2, 0.38);
      return;
    }

    if (spec.id === 'longshot' || spec.id === 'vex') {
      this.fireHitscan(u, u.x, u.y + 1.5, u.z, fwdX, u.pitch, fwdZ, 130, spec.damage * 1.9, spec.accentColor);
      return;
    }

    // Shockwave / projectile burst for Ronin, Titan, Dr. Crow, Bolt
    this.spawnShockwave(u.x + fwdX * 1.8, u.y + 0.5, u.z + fwdZ * 1.8, spec.accentColor, 0.5, 6.8, 0.44);
    for (const enemy of this.units) {
      if (!enemy.alive || enemy.team === u.team) continue;
      if (Math.hypot(enemy.x - u.x, enemy.z - u.z) < 7.8) {
        this.applyDamageToUnit(u, enemy, spec.damage * 2.1, true, spec.accentColor);
      }
    }
    u.armorTimer = 2.2;
  }

  private triggerUltimate(u: UnitState): void {
    const spec = heroById(u.heroId);
    u.ultCharge = 0;
    u.overchargeTimer = 5.5;
    u.armorTimer = 4.0;
    u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.32));
    this.spawnShockwave(u.x, u.y + 0.4, u.z, spec.accentColor, 0.8, 11.5, 0.65);
    this.spawnSparks(u.x, u.y + 1.2, u.z, spec.accentColor, 18, 12);

    if (u.isPlayer) {
      fraggoAudio.playUltimate();
      this.screenShake = 0.55;
      this.showBanner(`${spec.ultimateName.toUpperCase()}!`, spec.accentColor, 1.8);
    }

    if (spec.id === 'drake') {
      const rx = Math.cos(u.yaw);
      const rz = -Math.sin(u.yaw);
      this.spawnTurret(u, u.x - rx * 2.2, u.z - rz * 2.2);
      this.spawnTurret(u, u.x + rx * 2.2, u.z + rz * 2.2);
    } else if (spec.id === 'longshot' || spec.id === 'vex') {
      for (const offset of [-0.08, 0, 0.08]) {
        const y = u.yaw + offset;
        this.fireHitscan(u, u.x, u.y + 1.5, u.z, -Math.sin(y), u.pitch, -Math.cos(y), 140, spec.damage * 2.2, spec.accentColor);
      }
    } else if (spec.id === 'luna') {
      for (const ally of this.units) {
        if (ally.alive && ally.team === u.team) {
          ally.hp = ally.maxHp;
          ally.speedBoostTimer = 4.5;
        }
      }
    } else {
      for (const enemy of this.units) {
        if (!enemy.alive || enemy.team === u.team) continue;
        if (Math.hypot(enemy.x - u.x, enemy.z - u.z) < 12) {
          this.applyDamageToUnit(u, enemy, spec.damage * 2.6, true, spec.accentColor);
        }
      }
    }
  }

  private spawnTurret(owner: UnitState, x: number, z: number): void {
    this.turrets.push({
      id: `tur_${this.nextFxId++}`,
      team: owner.team,
      ownerId: owner.id,
      x: clamp(x, -ARENA_HALF_W + 2, ARENA_HALF_W - 2),
      y: 0,
      z: clamp(z, -ARENA_HALF_L + 2, ARENA_HALF_L - 2),
      yaw: owner.yaw,
      hp: 260,
      maxHp: 260,
      fireCd: 0.4,
      lifeTimer: 16,
    });
    if (this.turrets.length > 6) this.turrets.shift();
  }

  private updateTurrets(dt: number): void {
    this.turrets = this.turrets.filter((t) => {
      t.lifeTimer -= dt;
      t.fireCd -= dt;
      if (t.lifeTimer <= 0 || t.hp <= 0) return false;
      let target: UnitState | null = null;
      let bestD = 26;
      for (const u of this.units) {
        if (!u.alive || u.team === t.team) continue;
        const d = Math.hypot(u.x - t.x, u.z - t.z);
        if (d < bestD) {
          bestD = d;
          target = u;
        }
      }
      if (target) {
        t.yaw = Math.atan2(-(target.x - t.x), -(target.z - t.z));
        if (t.fireCd <= 0) {
          t.fireCd = 0.48;
          const owner = this.units.find((u) => u.id === t.ownerId) ?? this.getPlayer() ?? target;
          this.spawnTracer(t.x, 1.0, t.z, target.x, target.y + 1.2, target.z, '#D946EF', 0.08);
          this.applyDamageToUnit(owner, target, 24, false, '#D946EF');
        }
      }
      return true;
    });
  }

  private updateProjectiles(dt: number): void {
    this.projectiles = this.projectiles.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      let hit = p.y < 0.05 || Math.abs(p.x) > ARENA_HALF_W || Math.abs(p.z) > ARENA_HALF_L;
      const owner = this.units.find((u) => u.id === p.ownerId);

      if (!hit) {
        for (const w of SOLID_WALLS) {
          if (p.y < w.height && p.x >= w.minX && p.x <= w.maxX && p.z >= w.minZ && p.z <= w.maxZ) {
            hit = true;
            break;
          }
        }
      }

      if (!hit) {
        for (const u of this.units) {
          if (!u.alive || u.team === p.team) continue;
          if (Math.hypot(u.x - p.x, u.z - p.z) < 1.05 && Math.abs(u.y + 1.1 - p.y) < 1.65) {
            hit = true;
            if (owner) this.applyDamageToUnit(owner, u, p.damage, false, p.colorHex);
            break;
          }
        }
      }

      if (!hit) {
        for (const b of this.bunkers) {
          if (!b.alive || b.team === p.team) continue;
          if (Math.hypot(b.x - p.x, b.z - p.z) < 2.35) {
            hit = true;
            if (owner) this.applyDamageToBunker(owner, b, p.damage);
            break;
          }
        }
      }

      if (!hit) {
        const core = this.cores[p.team === 'BLUE' ? 'RED' : 'BLUE'];
        if (core.alive && Math.hypot(core.x - p.x, core.z - p.z) < 3.0) {
          hit = true;
          if (owner) this.applyDamageToCore(owner, core, p.damage);
        }
      }

      if (hit) {
        this.spawnSparks(p.x, Math.max(0.25, p.y), p.z, p.colorHex, 7, 8);
        if (p.splashRadius > 0.5 && owner) {
          this.spawnShockwave(p.x, Math.max(0.2, p.y), p.z, p.colorHex, 0.35, p.splashRadius, 0.32);
          for (const u of this.units) {
            if (!u.alive || u.team === p.team) continue;
            const d = Math.hypot(u.x - p.x, u.z - p.z);
            if (d < p.splashRadius) {
              this.applyDamageToUnit(owner, u, p.damage * 0.45 * (1 - d / p.splashRadius), false, p.colorHex);
            }
          }
        }
        return false;
      }
      return true;
    });
  }

  private applyDamageToUnit(attacker: UnitState, victim: UnitState, rawDmg: number, crit: boolean, colorHex: string): void {
    if (!victim.alive) return;
    const dmg = Math.max(1, Math.round(rawDmg * (victim.armorTimer > 0 ? 0.65 : 1)));
    victim.hp -= dmg;
    victim.hitFlashTimer = 1;
    attacker.damage += dmg;
    attacker.ultCharge = Math.min(100, attacker.ultCharge + dmg * 0.14);

    if (attacker.isPlayer) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerCrit = crit;
      fraggoAudio.playHit(crit);
      this.spawnDamagePopup(victim.x, victim.y, victim.z, dmg, crit, crit ? '#FFD426' : colorHex);
    }

    if (victim.isPlayer) {
      this.hurtFlash = Math.min(1, this.hurtFlash + 0.45);
      this.hitDirTimer = 0.8;
      this.hitDirAngle = Math.atan2(attacker.x - victim.x, attacker.z - victim.z) - victim.yaw;
      this.screenShake = Math.min(0.5, this.screenShake + 0.14);
    }

    if (victim.hp <= 0) {
      victim.hp = 0;
      victim.alive = false;
      victim.deaths += 1;
      victim.respawnTimer = this.mode === 'PRACTICE' ? 1.8 : 4.2;
      attacker.kills += 1;
      attacker.score += SCORE_ELIM;

      this.spawnSparks(victim.x, victim.y + 1.1, victim.z, victim.team === 'RED' ? '#FF334B' : '#22E5F6', 16, 11);
      this.spawnShockwave(victim.x, victim.y + 0.4, victim.z, attacker.team === 'BLUE' ? '#22E5F6' : '#FF334B', 0.4, 3.8, 0.45);

      if (this.mode !== 'PRACTICE') {
        if (attacker.team === 'BLUE') {
          this.blueScore += SCORE_ELIM;
          this.blueKills += 1;
        } else {
          this.redScore += SCORE_ELIM;
          this.redKills += 1;
        }
      }

      this.killFeed.unshift({
        id: this.nextFxId++,
        killer: attacker.name,
        victim: victim.name,
        killerTeam: attacker.team,
        weapon: heroById(attacker.heroId).weaponName,
        life: 4.5,
      });
      if (this.killFeed.length > 4) this.killFeed.pop();

      if (attacker.isPlayer) {
        fraggoAudio.playElim();
        this.playerStreak += 1;
        this.hitstopTimer = 0.04;
        const streakLabel =
          this.playerStreak >= 4
            ? 'RAMPAGE!'
            : this.playerStreak === 3
              ? 'TRIPLE KILL!'
              : this.playerStreak === 2
                ? 'DOUBLE KILL!'
                : `KO ${victim.name}`;
        this.showBanner(streakLabel, '#FFD426', 1.7);
      } else if (victim.isPlayer) {
        this.playerStreak = 0;
      }

      if (this.mode === 'DUEL_1V1') {
        if (this.blueKills >= DUEL_TARGET_KILLS) {
          this.finishMatch(true);
        } else if (this.redKills >= DUEL_TARGET_KILLS) {
          this.finishMatch(false);
        }
      }
    }
  }

  private applyDamageToBunker(attacker: UnitState, b: BunkerState, rawDmg: number): void {
    b.hp -= rawDmg;
    b.flashTimer = 1;
    attacker.damage += rawDmg;
    if (attacker.isPlayer) {
      this.hitMarkerTimer = 0.16;
      this.spawnDamagePopup(b.x, 2.2, b.z, rawDmg, false, '#38BDF8');
    }
    if (b.hp <= 0) {
      b.hp = 0;
      b.alive = false;
      fraggoAudio.playExplosion();
      this.spawnShockwave(b.x, 0.6, b.z, '#FF7A1A', 1.0, 9.0, 0.65);
      this.spawnSparks(b.x, 1.8, b.z, '#FFD426', 20, 14);
      if (attacker.team === 'BLUE') {
        this.blueScore += SCORE_BUNKER;
        this.bunkersDestroyed += 1;
        this.showBanner('ENEMY BUNKER DESTROYED +400', '#22E5F6', 2.0);
      } else {
        this.redScore += SCORE_BUNKER;
        this.showBanner('ALLY BUNKER LOST!', '#FF334B', 2.0);
      }
    }
  }

  private applyDamageToCore(attacker: UnitState, core: CoreState, rawDmg: number): void {
    core.hp -= rawDmg;
    core.flashTimer = 1;
    attacker.damage += rawDmg;
    if (attacker.isPlayer) {
      this.hitMarkerTimer = 0.16;
      this.spawnDamagePopup(core.x, 3.0, core.z, rawDmg, true, '#FFD426');
    }
    if (core.hp <= 0) {
      core.hp = 0;
      core.alive = false;
      fraggoAudio.playExplosion();
      this.spawnShockwave(core.x, 1.0, core.z, '#FFD426', 1.2, 14, 0.85);
      if (core.team === 'RED') {
        this.blueScore += SCORE_CORE;
        this.finishMatch(true);
      } else {
        this.redScore += SCORE_CORE;
        this.finishMatch(false);
      }
    }
  }

  private respawnUnit(u: UnitState): void {
    u.alive = true;
    u.hp = u.maxHp;
    u.ammo = u.maxAmmo;
    u.reloadTimer = 0;
    u.x = (Math.random() - 0.5) * 14;
    u.y = 0;
    u.z = this.mode === 'PRACTICE' && u.team === 'RED' ? -14 - Math.random() * 10 : u.team === 'BLUE' ? 35 : -35;
    u.vx = 0;
    u.vy = 0;
    u.vz = 0;
    this.spawnShockwave(u.x, 0.25, u.z, u.team === 'BLUE' ? '#22E5F6' : '#FF334B', 0.4, 2.8, 0.4);
  }

  private finishMatch(victory: boolean): void {
    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') return;
    this.phase = victory ? 'VICTORY' : 'DEFEAT';
    const player = this.getPlayer();
    const isPractice = this.mode === 'PRACTICE';

    const prevStreak = this.profileSnapshot?.winStreak ?? 0;
    const newStreak = isPractice ? prevStreak : victory ? prevStreak + 1 : 0;
    const earnedTier = !isPractice && victory ? getChestForWinStreak(newStreak) : null;

    if (victory) fraggoAudio.playVictory();
    else fraggoAudio.playDefeat();

    const rewardCoins = isPractice ? 0 : victory ? 110 + (player?.kills ?? 0) * 12 : 45 + (player?.kills ?? 0) * 5;
    const rewardGems = isPractice ? 0 : victory ? (earnedTier === 'LEGENDARY' ? 12 : earnedTier === 'RARE' ? 6 : 3) : 1;
    const res: ArenaMatchResult = {
      victory,
      blueScore: this.blueScore,
      redScore: this.redScore,
      blueKills: this.blueKills,
      redKills: this.redKills,
      playerKills: player?.kills ?? 0,
      playerDeaths: player?.deaths ?? 0,
      playerDamage: Math.round(player?.damage ?? 0),
      bunkersDestroyed: this.bunkersDestroyed,
      rewardCoins,
      rewardGems,
      rewardXp: isPractice ? 0 : victory ? 90 : 35,
      rewardTrophies: isPractice ? 0 : victory ? 25 : -10,
      giftsEarned: isPractice ? 0 : victory ? (earnedTier ? CHEST_TIERS[earnedTier].giftsBonus : 6) : 2,
      chestEarned: earnedTier,
      newWinStreak: newStreak,
    };
    this.result = res;
    if (this.onMatchComplete) {
      this.onMatchComplete(res);
    }
  }

  public getHudSnapshot(): ArenaHudSnapshot {
    const player = this.getPlayer();
    const spec = player ? heroById(player.heroId) : heroById('longshot');
    const blips = [
      ...this.units
        .filter((u) => u.alive)
        .map((u) => ({ x: u.x, z: u.z, team: u.team, isPlayer: u.isPlayer, kind: 'unit' as const })),
      ...this.bunkers
        .filter((b) => b.alive)
        .map((b) => ({ x: b.x, z: b.z, team: b.team, isPlayer: false, kind: 'bunker' as const })),
      ...(this.cores.BLUE.alive ? [{ x: this.cores.BLUE.x, z: this.cores.BLUE.z, team: 'BLUE' as Team, isPlayer: false, kind: 'core' as const }] : []),
      ...(this.cores.RED.alive ? [{ x: this.cores.RED.x, z: this.cores.RED.z, team: 'RED' as Team, isPlayer: false, kind: 'core' as const }] : []),
    ];

    return {
      phase: this.phase,
      mode: this.mode,
      matchTimeLeft: Math.max(0, this.matchTimeLeft),
      duelCountdown: this.duelCountdown,
      blueScore: this.blueScore,
      redScore: this.redScore,
      blueKills: this.blueKills,
      redKills: this.redKills,
      blueCorePct: this.cores.BLUE.alive ? Math.max(0, this.cores.BLUE.hp / this.cores.BLUE.maxHp) : 0,
      redCorePct: this.cores.RED.alive ? Math.max(0, this.cores.RED.hp / this.cores.RED.maxHp) : 0,
      blueBunkersAlive: this.bunkers.filter((b) => b.team === 'BLUE' && b.alive).length,
      redBunkersAlive: this.bunkers.filter((b) => b.team === 'RED' && b.alive).length,
      player: player ? { ...player } : null,
      playerHeroId: spec.id,
      playerScope: spec.scopeType,
      isAiming: this.isAiming,
      hurtFlash: this.hurtFlash,
      hitMarkerTimer: this.hitMarkerTimer,
      hitMarkerCrit: this.hitMarkerCrit,
      hitDirAngle: this.hitDirTimer > 0 ? this.hitDirAngle : null,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      killFeed: [...this.killFeed],
      squadHeroIds: [...this.squadHeroIds],
      scoreboard: [...this.units].sort((a, b) => b.score - a.score || b.kills - a.kills),
      radarBlips: blips,
      result: this.result,
    };
  }
}
