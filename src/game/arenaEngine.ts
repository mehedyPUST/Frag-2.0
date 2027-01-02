import { fraggoAudio } from '../audio/fraggoAudio';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ActiveMatchConfig,
  ArenaMatchResult,
  ChestTier,
  HEROES,
  HeroSpec,
  JUMP_PADS,
  MATCH_DURATION_SEC,
  MatchMode,
  PlayerProfile,
  SCORE_BUNKER,
  SCORE_CORE,
  SCORE_ELIM,
  SOLID_WALLS,
  Team,
  getLevelBonus,
  getWeaponClass,
  heroById,
} from '../data/fraggoModels';
import type { OpponentNetState } from '../net/duelClient';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class ArenaUnit {
  public readonly maxHp: number;
  public readonly damage: number;
  public hp: number;
  public y = 0;
  public vy = 0;
  public vx = 0;
  public vz = 0;
  public knockVx = 0;
  public knockVz = 0;
  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public wasAirborne = false;
  public landSquash = 0;
  public crouching = false;
  public crouchBlend = 0;
  public sprinting = false;
  public weaponSwitchTimer = 0;
  public alive = true;
  public respawnTimer = 0;
  public respawnDuration = 5;
  public ammo: number;
  public reloadTimer = 0;
  public fireCooldown = 0;
  public abilityCooldown = 0;
  public ultimateCharge = 0.25;
  public ultimateActiveTimer = 0;
  public overchargeTimer = 0;
  public hurtFlash = 0;
  public muzzleFlash = 0;
  public shotRecoil = 0;
  public deathProgress = 0;
  public walkPhase = 0;
  public footstepAccum = 0;
  public kills = 0;
  public deaths = 0;
  public damageDealt = 0;
  public aiStrafeDir: number = Math.random() < 0.5 ? 1 : -1;
  public aiStrafeTimer = 1.5;

  constructor(
    public readonly id: string,
    public readonly hero: HeroSpec,
    public readonly team: Team,
    public readonly level: number,
    public isPlayer: boolean,
    public x: number,
    public z: number,
    public yaw: number,
  ) {
    const bonus = getLevelBonus(level);
    this.maxHp = Math.round(hero.maxHp * bonus);
    this.damage = Math.round(hero.damage * bonus);
    this.hp = this.maxHp;
    this.ammo = hero.magSize;
  }

  public get levelBonus(): number {
    return getLevelBonus(this.level);
  }
}

export class ArenaStructure {
  public hp: number;
  public alive = true;
  public hurtFlash = 0;

  constructor(
    public readonly id: string,
    public readonly team: Team,
    public readonly kind: 'bunker' | 'core',
    public readonly x: number,
    public readonly z: number,
    public readonly radius: number,
    public readonly maxHp: number,
  ) {
    this.hp = maxHp;
  }
}

export interface ArenaTurret {
  team: Team;
  x: number;
  z: number;
  yaw: number;
  life: number;
  fireCd: number;
  damage: number;
  colorHex: number;
}

export interface ArenaProjectile {
  team: Team;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  splashRadius: number;
  colorHex: number;
  life: number;
  lifeInit: number;
  gravity: number;
}

export interface ArenaTracer {
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  colorHex: number;
  life: number;
  maxLife: number;
  width: number;
}

export interface ArenaWave {
  x: number;
  z: number;
  colorHex: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface ArenaSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  colorHex: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface KillFeedEntry {
  id: number;
  killerName: string;
  killerTeam: Team;
  victimName: string;
  victimTeam: Team;
  kind: string;
}

export interface FloatingDamage {
  id: number;
  screenXFrac: number;
  screenYFrac: number;
  value: number;
  crit: boolean;
  colorHex: number;
  life: number;
}

export interface RadarBlip {
  id: string;
  x: number;
  z: number;
  team: Team;
  kind: 'unit' | 'bunker' | 'core' | 'turret';
  isPlayer: boolean;
  yaw: number;
}

export interface ScoreboardEntry {
  id: string;
  name: string;
  heroId: string;
  team: Team;
  kills: number;
  deaths: number;
  damage: number;
  alive: boolean;
  isPlayer: boolean;
}

export interface SquadHudSlot {
  id: string;
  heroId: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnIn: number;
  isControlled: boolean;
  keyHint: number;
}

export interface MatchHudSnapshot {
  timeRemaining: number;
  blueScore: number;
  redScore: number;
  blueKills: number;
  redKills: number;
  controlledHeroId: string;
  controlledName: string;
  controlledRole: string;
  weaponName: string;
  weaponClass: string;
  abilityName: string;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadProgress: number;
  abilityReadyPct: number;
  ultimatePct: number;
  ultimateActive: boolean;
  overcharged: boolean;
  crouching: boolean;
  sprinting: boolean;
  targetLocked: boolean;
  scopeType: 'none' | 'reddot' | 'scope';
  isAiming: boolean;
  respawnSeconds: number;
  respawnProgress: number;
  lastKillerName: string;
  lastKillerHeroId: string;
  bannerText: string;
  bannerSub: string;
  bannerColorHex: string;
  multiKillStreak: number;
  screenShake: number;
  hitIndicatorAngle: number | null;
  hitIndicatorAlpha: number;
  squad: SquadHudSlot[];
  blueBunkersAlive: boolean[];
  redBunkersAlive: boolean[];
  blueCoreAlive: boolean;
  redCoreAlive: boolean;
  blueCoreHpFrac: number;
  redCoreHpFrac: number;
  killFeed: KillFeedEntry[];
  radarBlips: RadarBlip[];
  scoreboard: ScoreboardEntry[];
  popups: FloatingDamage[];
  hitMarkerId: number;
  hitMarkerCrit: boolean;
  hitMarkerElim: boolean;
  hurtFlashId: number;
}

function hexStr(c: number): string {
  return `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
}

export class ArenaEngine {
  public readonly units: ArenaUnit[] = [];
  public readonly structures: ArenaStructure[] = [];
  public readonly turrets: ArenaTurret[] = [];
  public readonly projectiles: ArenaProjectile[] = [];
  public readonly tracers: ArenaTracer[] = [];
  public readonly waves: ArenaWave[] = [];
  public readonly sparks: ArenaSpark[] = [];
  public readonly killFeed: KillFeedEntry[] = [];
  public readonly popups: FloatingDamage[] = [];

  public playerUnit: ArenaUnit;
  public timeRemaining: number;
  public blueScore = 0;
  public redScore = 0;
  public blueKills = 0;
  public redKills = 0;
  public bunkersDestroyed = 0;
  public finished = false;
  public inputFrozen = false;

  // Player controls & feel
  public moveX = 0;
  public moveY = 0;
  public firing = false;
  public autoFire = false;
  public isAiming = false;
  public wantsCrouch = false;
  public wantsSprint = false;
  public sensitivity = 1.0;
  public cameraPitch = -0.04;
  public cameraRoll = 0;
  public cameraDip = 0;
  public fovSurge = 0;
  public shotKick = 0;
  public screenShake = 0;
  public walkBobPhase = 0;
  private lookVelYaw = 0;
  private lookVelPitch = 0;
  private lastKillerName = '';
  private lastKillerHeroId = '';
  private hitstopTimer = 0;
  public renderTick = 0;

  // Feedback
  private hitMarkerId = 0;
  private hitMarkerCrit = false;
  private hitMarkerElim = false;
  private hurtFlashId = 0;
  private hitIndicatorAngle: number | null = null;
  private hitIndicatorAlpha = 0;
  private bannerText = '';
  private bannerSub = '';
  private bannerColorHex = 0xfacc15;
  private bannerTimer = 0;
  private nextEventId = 1;
  private multiKillStreak = 0;
  private multiKillTimer = 0;
  private targetLocked = false;

  public readonly isMayhem: boolean;
  public readonly isDuel: boolean;
  public readonly isOnlineDuel: boolean;
  public readonly onlineRole: 'host' | 'guest' | null;
  public readonly isPractice: boolean;
  private readonly damageMult: number;
  private readonly speedMult: number;

  // Real-time online 1v1 callbacks (wired by FraggoMatchScreen)
  public onLocalHit?: (damage: number, crit: boolean, fromX: number, fromZ: number) => void;
  public onLocalDeath?: () => void;
  public onLocalTracer?: (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex: number,
  ) => void;

  constructor(
    public readonly config: ActiveMatchConfig,
    public readonly profile: PlayerProfile,
    private readonly onFinished: (result: ArenaMatchResult) => void,
  ) {
    this.isMayhem = config.mode === MatchMode.SUDDEN_DEATH;
    this.isDuel = config.mode === MatchMode.DUEL_1V1;
    this.isOnlineDuel = Boolean(this.isDuel && config.onlineSession);
    this.onlineRole = config.onlineSession?.role ?? null;
    this.isPractice = config.mode === MatchMode.PRACTICE;
    this.damageMult = this.isMayhem ? 2.0 : 1.0;
    this.speedMult = this.isMayhem ? 1.25 : 1.0;
    this.timeRemaining = this.isDuel ? 120 : MATCH_DURATION_SEC;

    if (this.isDuel) {
      const leadHero = heroById(config.playerHeroId);
      const rivalHero = heroById(config.duelRivalHeroId ?? 'titan');
      const spawnAsGuest = this.onlineRole === 'guest';
      const p = new ArenaUnit(
        'blue_0',
        leadHero,
        Team.BLUE,
        profile.heroLevels[leadHero.id] ?? 1,
        true,
        0,
        spawnAsGuest ? -26 : 26,
        spawnAsGuest ? Math.PI : 0,
      );
      const r = new ArenaUnit(
        'red_0',
        rivalHero,
        Team.RED,
        profile.heroLevels[leadHero.id] ?? 1,
        false,
        0,
        spawnAsGuest ? 26 : -26,
        spawnAsGuest ? 0 : Math.PI,
      );
      this.units.push(p, r);
      this.playerUnit = p;
      this.setBanner(
        this.isOnlineDuel ? 'ONLINE 1v1 DUEL' : '1v1 DUEL',
        this.isOnlineDuel
          ? `VS ${config.onlineSession!.opponentName.toUpperCase()} · FIRST TO 5`
          : 'FIRST TO 5 KOs',
        0xe879f9,
        2.4,
      );
    } else {
      const blueSpawns: [number, number][] = [
        [-8, 31], [-2.5, 33], [2.5, 33], [8, 31],
      ];
      config.squadHeroIds.slice(0, 4).forEach((heroId, idx) => {
        const h = heroById(heroId);
        const [sx, sz] = blueSpawns[idx];
        this.units.push(
          new ArenaUnit(`blue_${idx}`, h, Team.BLUE, profile.heroLevels[h.id] ?? 1, heroId === config.playerHeroId, sx, sz, 0),
        );
      });
      if (!this.units.some((u) => u.isPlayer) && this.units.length > 0) {
        this.units[0].isPlayer = true;
      }
      this.playerUnit = this.units.find((u) => u.isPlayer) ?? this.units[0];

      const pool = [...HEROES.filter((h) => !config.squadHeroIds.includes(h.id))].sort(() => Math.random() - 0.5).concat(HEROES);
      const redSpawns: [number, number][] = [
        [-8, -31], [-2.5, -33], [2.5, -33], [8, -31],
      ];
      const redCount = this.isPractice ? 3 : 4;
      for (let idx = 0; idx < redCount; idx++) {
        const h = pool[idx % pool.length];
        const [sx, sz] = redSpawns[idx];
        this.units.push(
          new ArenaUnit(`red_${idx}`, h, Team.RED, Math.max(1, profile.heroLevels[this.playerUnit.hero.id] ?? 1), false, sx, sz, Math.PI),
        );
      }

      if (!this.isPractice) {
        this.structures.push(
          new ArenaStructure('b_bunk_l', Team.BLUE, 'bunker', -13, 27, 2.8, 950),
          new ArenaStructure('b_bunk_r', Team.BLUE, 'bunker', 13, 27, 2.8, 950),
          new ArenaStructure('b_core', Team.BLUE, 'core', 0, 41, 3.6, 2200),
          new ArenaStructure('r_bunk_l', Team.RED, 'bunker', -13, -27, 2.8, 950),
          new ArenaStructure('r_bunk_r', Team.RED, 'bunker', 13, -27, 2.8, 950),
          new ArenaStructure('r_core', Team.RED, 'core', 0, -41, 3.6, 2200),
        );
      }

      this.setBanner(
        this.isMayhem ? '2X MAYHEM' : this.isPractice ? 'PRACTICE RANGE' : 'SOLARIS ARENA',
        this.isPractice ? 'TEST ALL 4 HEROES' : 'DESTROY ENEMY CORE',
        0xfacc15,
        2.2,
      );
    }
  }

  private spatialAudioParams(wx: number, wz: number): { pan: number; gainScale: number } {
    const p = this.playerUnit;
    const dx = wx - p.x;
    const dz = wz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.2) return { pan: 0, gainScale: 1 };
    const rightX = Math.cos(p.yaw);
    const rightZ = Math.sin(p.yaw);
    const pan = clamp((dx * rightX + dz * rightZ) / Math.max(8, dist), -1, 1);
    const gainScale = clamp(1 - dist / 65, 0.08, 0.72);
    return { pan, gainScale };
  }

  public setBanner(text: string, sub: string, color: number, duration: number): void {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerColorHex = color;
    this.bannerTimer = duration;
  }

  public addLookDelta(dx: number, dy: number): void {
    if (this.inputFrozen || this.finished) return;
    const adsMult = this.isAiming && this.playerUnit.hero.scopeType === 'scope' ? 0.44 : this.isAiming ? 0.72 : 1.0;
    const speedMag = Math.hypot(dx, dy);
    const accel = 0.92 + Math.min(0.65, speedMag * 0.012);
    const factor = 0.0044 * this.sensitivity * adsMult * accel;
    this.lookVelYaw += dx * factor;
    this.lookVelPitch -= dy * factor * 0.56;
  }

  public triggerJump(): void {
    if (this.inputFrozen || this.finished || !this.playerUnit.alive) return;
    this.playerUnit.crouching = false;
    this.playerUnit.jumpBufferTimer = 0.14;
  }

  public toggleCrouch(): void {
    if (this.inputFrozen || this.finished) return;
    this.wantsCrouch = !this.wantsCrouch;
  }

  public triggerReload(): void {
    const u = this.playerUnit;
    if (this.inputFrozen || this.finished || !u.alive || u.reloadTimer > 0 || u.ammo >= u.hero.magSize) return;
    u.reloadTimer = u.hero.reloadTime;
    fraggoAudio.playReload();
  }

  public triggerAbility(): void {
    if (this.inputFrozen || this.finished || !this.playerUnit.alive) return;
    this.castAbility(this.playerUnit);
  }

  public triggerUltimate(): void {
    if (this.inputFrozen || this.finished || !this.playerUnit.alive) return;
    const u = this.playerUnit;
    if (u.ultimateCharge < 1) return;
    u.ultimateCharge = 0;
    u.ultimateActiveTimer = 5.5;
    u.overchargeTimer = 5.5;
    fraggoAudio.playUltimate();
    this.setBanner(u.hero.ultimateName.toUpperCase(), u.hero.name, u.hero.accentColor, 1.8);

    const dirX = Math.sin(u.yaw);
    const dirZ = -Math.cos(u.yaw);
    if (u.hero.id === 'longshot' || u.hero.id === 'vex') {
      for (const ang of [-0.08, 0, 0.08]) {
        const sy = u.yaw + ang;
        this.fireHitscanRay(u, Math.sin(sy), -Math.cos(sy), Math.round(u.damage * 2.1), u.hero.accentColor, 6, true);
      }
    } else if (u.hero.id === 'drcrow' || u.hero.id === 'ronin' || u.hero.id === 'titan' || u.hero.id === 'bolt') {
      this.waves.push({ x: u.x, z: u.z, colorHex: u.hero.accentColor, maxRadius: 16, life: 0.55, maxLife: 0.55 });
      u.hp = Math.min(u.maxHp, u.hp + 180);
      fraggoAudio.playExplosion();
      this.damageArea(u, u.x, u.z, 15, Math.round(u.damage * 2.6), u.hero.accentColor);
    } else if (u.hero.id === 'luna') {
      this.waves.push({ x: u.x, z: u.z, colorHex: 0x22d3ee, maxRadius: 22, life: 0.65, maxLife: 0.65 });
      for (const ally of this.units) {
        if (ally.team === u.team && ally.alive) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 210);
          ally.overchargeTimer = Math.max(ally.overchargeTimer, 4.5);
        }
      }
    } else if (u.hero.id === 'drake') {
      for (const side of [-2.4, 2.4]) {
        this.turrets.push({
          team: u.team,
          x: clamp(u.x + dirX * 3 + side, -ARENA_HALF_W + 2, ARENA_HALF_W - 2),
          z: clamp(u.z + dirZ * 3, -ARENA_HALF_L + 3, ARENA_HALF_L - 3),
          yaw: u.yaw,
          life: 16,
          fireCd: 0.1,
          damage: Math.round(28 * u.levelBonus),
          colorHex: u.hero.accentColor,
        });
      }
    } else {
      this.waves.push({ x: u.x, z: u.z, colorHex: u.hero.accentColor, maxRadius: 12, life: 0.45, maxLife: 0.45 });
      u.hp = Math.min(u.maxHp, u.hp + 140);
      u.ammo = u.hero.magSize;
    }
    this.screenShake = Math.max(this.screenShake, 0.55);
  }

  public switchSquadHero(unitId: string): void {
    if (this.finished) return;
    const next = this.units.find((u) => u.id === unitId && u.team === Team.BLUE);
    if (!next || next.id === this.playerUnit.id) return;
    if (!next.alive) return;
    this.playerUnit.isPlayer = false;
    next.isPlayer = true;
    next.weaponSwitchTimer = 0.35;
    this.playerUnit = next;
    this.isAiming = false;
    this.wantsCrouch = false;
    fraggoAudio.playSwitch();
    this.setBanner(next.hero.name, next.hero.weaponName, next.hero.accentColor, 1.0);
  }

  public switchByIndex(idx: number): void {
    const blues = this.units.filter((u) => u.team === Team.BLUE);
    const target = blues[idx];
    if (target) this.switchSquadHero(target.id);
  }

  public step(rawDt: number): void {
    if (this.finished) return;
    const dt = clamp(rawDt, 0.001, 0.05);
    this.renderTick++;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.screenShake = Math.max(0, this.screenShake - dt * 1.4);
      return;
    }

    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.hitIndicatorAlpha > 0) this.hitIndicatorAlpha = Math.max(0, this.hitIndicatorAlpha - dt * 1.5);
    if (this.multiKillTimer > 0) {
      this.multiKillTimer -= dt;
      if (this.multiKillTimer <= 0) this.multiKillStreak = 0;
    }
    this.screenShake = Math.max(0, this.screenShake - dt * 2.4);
    this.fovSurge = Math.max(0, this.fovSurge - dt * 14);
    this.shotKick = Math.max(0, this.shotKick - dt * 7.5);
    this.cameraDip *= Math.exp(-dt * 12);

    // Apply smooth look inertia
    if (Math.abs(this.lookVelYaw) > 0.0001 || Math.abs(this.lookVelPitch) > 0.0001) {
      this.playerUnit.yaw = wrapAngle(this.playerUnit.yaw + this.lookVelYaw);
      this.cameraPitch = clamp(this.cameraPitch + this.lookVelPitch, -0.58, 0.56);
      const damp = Math.exp(-dt * 22);
      this.lookVelYaw *= damp;
      this.lookVelPitch *= damp;
    }

    if (!this.inputFrozen) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.finishMatch();
        return;
      }
    }

    // Soft aim-assist & target lock indicator
    this.updateAimAssist(dt);

    // Step units
    for (const u of this.units) {
      this.updateUnit(u, dt);
    }

    // Unit-unit separation
    for (let i = 0; i < this.units.length; i++) {
      const a = this.units[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.units.length; j++) {
        const b = this.units[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = 1.45;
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
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.turrets.splice(i, 1);
        continue;
      }
      t.fireCd -= dt;
      const target = this.findNearestEnemyUnit(t.team, t.x, t.z, 28);
      if (target) {
        t.yaw = Math.atan2(target.x - t.x, -(target.z - t.z));
        if (t.fireCd <= 0) {
          t.fireCd = 0.42;
          const dx = target.x - t.x;
          const dz = target.z - t.z;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          this.tracers.push({
            x1: t.x, y1: 1.1, z1: t.z, x2: target.x, y2: 1.25, z2: target.z,
            colorHex: t.colorHex, life: 0.14, maxLife: 0.14, width: 2.2,
          });
          this.applyUnitDamage(target, t.damage, null, t.team, t.x, t.z, false);
          this.spawnSparks(target.x, 1.3, target.z, t.colorHex, 3);
          const sa = this.spatialAudioParams(t.x, t.z);
          fraggoAudio.playShoot('SMG', false, sa.pan, sa.gainScale * 0.45);
          void len;
        }
      }
    }

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      let hit = p.life <= 0 || p.y <= 0.1 || Math.abs(p.x) >= ARENA_HALF_W || Math.abs(p.z) >= ARENA_HALF_L;
      let hitMetal = false;
      if (!hit) {
        for (const w of SOLID_WALLS) {
          if (p.x >= w.minX && p.x <= w.maxX && p.z >= w.minZ && p.z <= w.maxZ && p.y <= w.height + 0.25) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const s of this.structures) {
          if (!s.alive || s.team === p.team) continue;
          if (Math.hypot(p.x - s.x, p.z - s.z) <= s.radius + 0.45 && p.y <= 4.4) {
            hit = true;
            hitMetal = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const u of this.units) {
          if (!u.alive || u.team === p.team) continue;
          const uTop = u.y + (u.crouching ? 1.5 : 2.1);
          if (Math.hypot(p.x - u.x, p.z - u.z) <= 0.95 && p.y >= u.y && p.y <= uTop) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        const owner = this.units.find((u) => u.id === p.ownerId) ?? null;
        if (p.splashRadius > 0.1) {
          this.waves.push({ x: p.x, z: p.z, colorHex: p.colorHex, maxRadius: p.splashRadius * 1.4, life: 0.34, maxLife: 0.34 });
          this.damageArea(owner, p.x, p.z, p.splashRadius, p.damage, p.colorHex);
          const sa = this.spatialAudioParams(p.x, p.z);
          fraggoAudio.playExplosion(sa.pan, sa.gainScale * 0.55);
        } else {
          const hitUnit = this.findNearestEnemyUnit(p.team, p.x, p.z, 2.2);
          if (hitUnit) this.applyUnitDamage(hitUnit, p.damage, owner, p.team, p.x, p.z, false);
          this.spawnSparks(p.x, Math.max(0.25, p.y), p.z, p.colorHex, 5);
          const sa = this.spatialAudioParams(p.x, p.z);
          fraggoAudio.playImpact(hitMetal, sa.pan, sa.gainScale * 0.5);
        }
        this.projectiles.splice(i, 1);
      }
    }

    // Structures hurt flash decay
    for (const s of this.structures) {
      if (s.hurtFlash > 0) s.hurtFlash = Math.max(0, s.hurtFlash - dt * 5);
    }

    // VFX decay
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) this.tracers.splice(i, 1);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].life -= dt;
      if (this.waves[i].life <= 0) this.waves.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vy -= 14 * dt;
      sp.x += sp.vx * dt;
      sp.y = Math.max(0.06, sp.y + sp.vy * dt);
      sp.z += sp.vz * dt;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].life -= dt;
      if (this.popups[i].life <= 0) this.popups.splice(i, 1);
    }

    // Win/Loss check (online duels are ended authoritatively by server MATCH_END)
    if (this.isDuel) {
      if (!this.isOnlineDuel && (this.blueKills >= 5 || this.redKills >= 5)) {
        this.finishMatch();
      }
    } else if (!this.isPractice) {
      const blueCore = this.structures.find((s) => s.id === 'b_core');
      const redCore = this.structures.find((s) => s.id === 'r_core');
      if ((blueCore && !blueCore.alive) || (redCore && !redCore.alive)) {
        this.finishMatch();
      }
    }
  }

  public getOpponentUnit(): ArenaUnit | null {
    return this.units.find((u) => u.id === 'red_0') ?? null;
  }

  public applyRemoteState(st: OpponentNetState): void {
    if (!this.isOnlineDuel) return;
    const opp = this.getOpponentUnit();
    if (!opp) return;
    opp.x = st.x;
    opp.y = st.y;
    opp.z = st.z;
    opp.yaw = st.yaw;
    opp.vx = st.vx;
    opp.vz = st.vz;
    opp.crouching = st.crouching;
    opp.sprinting = st.sprinting;
    opp.hp = Math.max(0, Math.min(opp.maxHp, st.hp));
    if (opp.alive && !st.alive) {
      opp.deathProgress = 0;
    }
    opp.alive = st.alive;
    if (st.alive) opp.deathProgress = 0;
    if (st.muzzleFlash > opp.muzzleFlash) opp.muzzleFlash = st.muzzleFlash;
    if (st.recoil > opp.shotRecoil) opp.shotRecoil = st.recoil;
  }

  public applyRemoteTracer(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex: number,
  ): void {
    this.tracers.push({ x1, y1, z1, x2, y2, z2, colorHex, life: 0.16, maxLife: 0.16, width: 2.8 });
    const sa = this.spatialAudioParams(x1, z1);
    fraggoAudio.playShoot('ASSAULT_RIFLE', false, sa.pan, sa.gainScale * 0.7);
  }

  public applyRemoteHit(damage: number, crit: boolean, fromX: number, fromZ: number): void {
    if (!this.isOnlineDuel || this.finished) return;
    const p = this.playerUnit;
    if (!p.alive) return;
    p.hp = Math.max(0, p.hp - damage);
    p.hurtFlash = 1;
    this.hurtFlashId = this.nextEventId++;
    this.screenShake = Math.max(this.screenShake, crit ? 0.35 : 0.24);
    const angToAttacker = Math.atan2(fromX - p.x, -(fromZ - p.z));
    this.hitIndicatorAngle = wrapAngle(angToAttacker - p.yaw);
    this.hitIndicatorAlpha = 1;
    fraggoAudio.playHit(crit);

    if (p.hp <= 0) {
      p.hp = 0;
      p.alive = false;
      p.deathProgress = 0;
      p.deaths++;
      p.respawnDuration = 2.5;
      p.respawnTimer = 2.5;
      const opp = this.getOpponentUnit();
      this.lastKillerName = this.config.onlineSession?.opponentName ?? opp?.hero.name ?? 'OPPONENT';
      this.lastKillerHeroId = opp?.hero.id ?? '';
      this.spawnSparks(p.x, 1.2, p.z, p.hero.accentColor, 14);
      this.onLocalDeath?.();
    }
  }

  public applyServerScore(hostKills: number, guestKills: number, killerRole: 'host' | 'guest'): void {
    if (!this.isOnlineDuel) return;
    const myKills = this.onlineRole === 'host' ? hostKills : guestKills;
    const oppKills = this.onlineRole === 'host' ? guestKills : hostKills;
    this.blueKills = myKills;
    this.redKills = oppKills;
    this.blueScore = myKills * SCORE_ELIM;
    this.redScore = oppKills * SCORE_ELIM;
    this.playerUnit.kills = myKills;
    const opp = this.getOpponentUnit();
    if (opp) opp.kills = oppKills;

    const iScored = killerRole === this.onlineRole;
    if (iScored) {
      fraggoAudio.playElim();
      this.setBanner('ELIMINATED!', this.config.onlineSession?.opponentName ?? 'OPPONENT', 0xfacc15, 1.4);
    }
    this.killFeed.unshift({
      id: this.nextEventId++,
      killerName: iScored ? 'YOU' : (this.config.onlineSession?.opponentName ?? 'OPPONENT'),
      killerTeam: iScored ? Team.BLUE : Team.RED,
      victimName: iScored ? (this.config.onlineSession?.opponentName ?? 'OPPONENT') : 'YOU',
      victimTeam: iScored ? Team.RED : Team.BLUE,
      kind: 'elim',
    });
    if (this.killFeed.length > 5) this.killFeed.pop();
  }

  public finishOnlineMatch(victory: boolean, hostKills: number, guestKills: number): void {
    if (this.finished) return;
    const myKills = this.onlineRole === 'host' ? hostKills : guestKills;
    const oppKills = this.onlineRole === 'host' ? guestKills : hostKills;
    this.blueKills = myKills;
    this.redKills = oppKills;
    this.blueScore = myKills * SCORE_ELIM;
    this.redScore = oppKills * SCORE_ELIM;
    this.playerUnit.kills = myKills;
    const opp = this.getOpponentUnit();
    if (opp) opp.kills = oppKills;
    this.finishMatch(victory);
  }

  private updateAimAssist(dt: number): void {
    const p = this.playerUnit;
    if (!p.alive || this.inputFrozen) {
      this.targetLocked = false;
      return;
    }
    const dirX = Math.sin(p.yaw);
    const dirZ = -Math.cos(p.yaw);
    let bestAngle = 0.14;
    let bestEnemy: ArenaUnit | null = null;
    for (const u of this.units) {
      if (!u.alive || u.team === p.team) continue;
      const dx = u.x - p.x;
      const dz = u.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1 || dist > p.hero.range + 6) continue;
      const dot = (dx * dirX + dz * dirZ) / dist;
      const ang = Math.acos(clamp(dot, -1, 1));
      if (ang < bestAngle) {
        bestAngle = ang;
        bestEnemy = u;
      }
    }
    this.targetLocked = bestEnemy !== null;
    if (bestEnemy && (this.isAiming || this.firing || this.autoFire)) {
      const targetYaw = Math.atan2(bestEnemy.x - p.x, -(bestEnemy.z - p.z));
      const diff = wrapAngle(targetYaw - p.yaw);
      if (Math.abs(diff) < 0.12) {
        p.yaw = wrapAngle(p.yaw + diff * Math.min(1, dt * 6.5));
      }
    }
  }

  private updateUnit(u: ArenaUnit, dt: number): void {
    if (u.hurtFlash > 0) u.hurtFlash = Math.max(0, u.hurtFlash - dt * 5);
    if (u.muzzleFlash > 0) u.muzzleFlash = Math.max(0, u.muzzleFlash - dt * 16);
    if (u.shotRecoil > 0) u.shotRecoil = Math.max(0, u.shotRecoil - dt * 9.5);
    if (u.weaponSwitchTimer > 0) u.weaponSwitchTimer = Math.max(0, u.weaponSwitchTimer - dt);
    if (u.landSquash > 0) u.landSquash = Math.max(0, u.landSquash - dt * 6);
    if (u.fireCooldown > 0) u.fireCooldown = Math.max(0, u.fireCooldown - dt);
    if (u.abilityCooldown > 0) u.abilityCooldown = Math.max(0, u.abilityCooldown - dt);
    if (u.overchargeTimer > 0) u.overchargeTimer = Math.max(0, u.overchargeTimer - dt);
    if (u.ultimateActiveTimer > 0) u.ultimateActiveTimer = Math.max(0, u.ultimateActiveTimer - dt);

    if (!u.alive) {
      u.deathProgress = Math.min(1, u.deathProgress + dt * 2.4);
      if (this.isOnlineDuel && !u.isPlayer) {
        return; // remote opponent respawn is controlled by their client
      }
      u.respawnTimer -= dt;
      if (u.respawnTimer <= 0) {
        u.alive = true;
        u.deathProgress = 0;
        u.hp = u.maxHp;
        u.ammo = u.hero.magSize;
        u.reloadTimer = 0;
        if (this.isOnlineDuel) {
          const isGuest = this.onlineRole === 'guest';
          u.x = (Math.random() - 0.5) * 10;
          u.z = isGuest ? -28 : 28;
          u.yaw = isGuest ? Math.PI : 0;
        } else {
          u.x = (u.team === Team.BLUE ? -6 : 6) + (Math.random() - 0.5) * 10;
          u.z = u.team === Team.BLUE ? (this.isDuel ? 28 : 34) : (this.isDuel ? -28 : -34);
          u.yaw = u.team === Team.BLUE ? 0 : Math.PI;
        }
        u.y = 0;
        u.vy = 0;
        u.hurtFlash = 0;
      }
      return;
    }

    if (u.reloadTimer > 0) {
      u.reloadTimer -= dt;
      if (u.reloadTimer <= 0) {
        u.reloadTimer = 0;
        u.ammo = u.hero.magSize;
      }
    }

    // Passive ult trickle
    u.ultimateCharge = Math.min(1, u.ultimateCharge + dt * 0.018);

    let desiredVx = 0;
    let desiredVz = 0;
    let wantsFire = false;
    let isMovingInput = false;

    if (u.isPlayer && !this.inputFrozen) {
      const mx = this.moveX;
      const my = this.moveY;
      const mag = Math.hypot(mx, my);
      isMovingInput = mag > 0.1;

      u.crouching = this.wantsCrouch && u.y <= 0.08;
      u.sprinting = this.wantsSprint && isMovingInput && !this.isAiming && !u.crouching && my > 0.15;

      let speed = u.hero.speed * this.speedMult * (u.overchargeTimer > 0 ? 1.24 : 1);
      if (u.crouching) speed *= 0.58;
      else if (this.isAiming) speed *= 0.72;
      else if (u.sprinting) speed *= 1.32;

      const fwdX = Math.sin(u.yaw);
      const fwdZ = -Math.cos(u.yaw);
      const rightX = Math.cos(u.yaw);
      const rightZ = Math.sin(u.yaw);

      const moveLen = mag > 1 ? mag : 1;
      const nmx = mx / moveLen;
      const nmy = my / moveLen;
      desiredVx = (rightX * nmx + fwdX * nmy) * speed;
      desiredVz = (rightZ * nmx + fwdZ * nmy) * speed;

      // Subtle camera strafe roll
      const targetRoll = -nmx * 0.032;
      this.cameraRoll += (targetRoll - this.cameraRoll) * Math.min(1, dt * 10);

      wantsFire = this.firing || (this.autoFire && this.targetLocked);
    } else if (!u.isPlayer && this.isOnlineDuel) {
      // Remote opponent is driven strictly by WebSocket state packets — never AI
      u.crouchBlend += ((u.crouching ? 1 : 0) - u.crouchBlend) * Math.min(1, dt * 12);
      const horizSpeed = Math.hypot(u.vx, u.vz);
      if (horizSpeed > 0.8) {
        u.walkPhase += dt * (u.sprinting ? 13.5 : u.crouching ? 6.5 : 10.2);
      }
      return;
    } else if (!u.isPlayer && !this.inputFrozen) {
      const ai = this.computeAi(u, dt);
      desiredVx = ai.vx;
      desiredVz = ai.vz;
      wantsFire = ai.fire;
    }

    // Smooth acceleration / deceleration
    const accelRate = Math.hypot(desiredVx, desiredVz) > 0.5 ? 14 : 11;
    const blend = 1 - Math.exp(-accelRate * dt);
    u.vx += (desiredVx - u.vx) * blend;
    u.vz += (desiredVz - u.vz) * blend;

    u.crouchBlend += ((u.crouching ? 1 : 0) - u.crouchBlend) * Math.min(1, dt * 12);

    // Knockback decay
    u.knockVx *= Math.exp(-dt * 9);
    u.knockVz *= Math.exp(-dt * 9);

    const stepX = (u.vx + u.knockVx) * dt;
    const stepZ = (u.vz + u.knockVz) * dt;
    u.x = clamp(u.x + stepX, -ARENA_HALF_W + 1.2, ARENA_HALF_W - 1.2);
    u.z = clamp(u.z + stepZ, -ARENA_HALF_L + 1.2, ARENA_HALF_L - 1.2);
    this.resolveWallCollision(u);

    // Jump & gravity with coyote time + jump buffer
    const onGround = u.y <= 0.02 && u.vy <= 0.01;
    if (onGround) {
      if (u.wasAirborne) {
        u.wasAirborne = false;
        u.landSquash = 1;
        if (u.isPlayer) {
          this.cameraDip = 0.28;
          fraggoAudio.playFootstep(true, 0, 0.9);
        }
      }
      u.coyoteTimer = 0.12;
    } else {
      u.wasAirborne = true;
      u.coyoteTimer = Math.max(0, u.coyoteTimer - dt);
    }

    if (u.jumpBufferTimer > 0) {
      u.jumpBufferTimer = Math.max(0, u.jumpBufferTimer - dt);
      if (u.coyoteTimer > 0) {
        u.vy = 11.4;
        u.coyoteTimer = 0;
        u.jumpBufferTimer = 0;
        if (u.isPlayer) fraggoAudio.playJump();
      }
    }

    // Jump pads
    for (const jp of JUMP_PADS) {
      if (Math.hypot(u.x - jp.x, u.z - jp.z) <= jp.radius && u.y <= 0.6 && u.vy <= 2) {
        u.vy = 18.8;
        this.waves.push({ x: jp.x, z: jp.z, colorHex: 0x38bdf8, maxRadius: 4.5, life: 0.42, maxLife: 0.42 });
        if (u.isPlayer) {
          fraggoAudio.playJump();
          this.fovSurge = Math.max(this.fovSurge, 6.5);
        }
      }
    }

    u.vy -= 27.5 * dt;
    u.y += u.vy * dt;
    if (u.y < 0) {
      u.y = 0;
      u.vy = 0;
    }

    // Walk animation phase & footsteps
    const horizSpeed = Math.hypot(u.vx, u.vz);
    if (onGround && horizSpeed > 0.8) {
      const cadence = u.sprinting ? 13.5 : u.crouching ? 6.5 : 10.2;
      u.walkPhase += dt * cadence * Math.min(1.4, horizSpeed / 8);
      u.footstepAccum += dt * (u.sprinting ? 3.5 : u.crouching ? 1.6 : 2.5);
      if (u.footstepAccum >= 1) {
        u.footstepAccum -= 1;
        if (u.isPlayer) {
          fraggoAudio.playFootstep(u.sprinting, 0, u.crouching ? 0.45 : 0.8);
        }
      }
      if (u.isPlayer) {
        this.walkBobPhase = u.walkPhase;
      }
    } else if (onGround) {
      u.footstepAccum = 0.6;
    }

    if (wantsFire && u.fireCooldown <= 0 && u.reloadTimer <= 0) {
      this.fireWeapon(u);
    }
  }

  private resolveWallCollision(u: ArenaUnit): void {
    const r = 0.85;
    for (const w of SOLID_WALLS) {
      if (u.y >= w.height - 0.15) continue;
      const cx = clamp(u.x, w.minX, w.maxX);
      const cz = clamp(u.z, w.minZ, w.maxZ);
      const dx = u.x - cx;
      const dz = u.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 0.0001) {
          u.x = cx + (dx / d) * r;
          u.z = cz + (dz / d) * r;
        } else {
          // Push out to nearest face
          const dLeft = Math.abs(u.x - w.minX);
          const dRight = Math.abs(w.maxX - u.x);
          const dBack = Math.abs(u.z - w.minZ);
          const dFront = Math.abs(w.maxZ - u.z);
          const m = Math.min(dLeft, dRight, dBack, dFront);
          if (m === dLeft) u.x = w.minX - r;
          else if (m === dRight) u.x = w.maxX + r;
          else if (m === dBack) u.z = w.minZ - r;
          else u.z = w.maxZ + r;
        }
      }
    }
  }

  private computeAi(u: ArenaUnit, dt: number): { vx: number; vz: number; fire: boolean } {
    u.aiStrafeTimer -= dt;
    if (u.aiStrafeTimer <= 0) {
      u.aiStrafeTimer = 1.1 + Math.random() * 1.4;
      u.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
    }

    const enemy = this.findNearestEnemyUnit(u.team, u.x, u.z, 62);
    const enemyStruct = !this.isDuel && !this.isPractice
      ? this.findNearestEnemyStructure(u.team, u.x, u.z)
      : null;

    let targetX = u.team === Team.BLUE ? 0 : 0;
    let targetZ = u.team === Team.BLUE ? -20 : 20;
    let hasCombatTarget = false;

    if (enemy && (!enemyStruct || Math.hypot(enemy.x - u.x, enemy.z - u.z) < 32)) {
      targetX = enemy.x;
      targetZ = enemy.z;
      hasCombatTarget = true;
    } else if (enemyStruct) {
      targetX = enemyStruct.x;
      targetZ = enemyStruct.z;
      hasCombatTarget = true;
    }

    const dx = targetX - u.x;
    const dz = targetZ - u.z;
    const dist = Math.hypot(dx, dz);
    const targetYaw = Math.atan2(dx, -dz);
    const yawDiff = wrapAngle(targetYaw - u.yaw);
    u.yaw = wrapAngle(u.yaw + yawDiff * Math.min(1, dt * 6.5));

    const speed = u.hero.speed * this.speedMult * (u.overchargeTimer > 0 ? 1.2 : 0.88);
    let moveFwd = 0;
    const idealDist = Math.min(u.hero.range * 0.55, u.hero.role === 'SNIPER' ? 32 : 16);
    if (dist > idealDist + 3) moveFwd = 1;
    else if (dist < idealDist - 5) moveFwd = -0.6;

    const fwdX = Math.sin(u.yaw);
    const fwdZ = -Math.cos(u.yaw);
    const rightX = Math.cos(u.yaw);
    const rightZ = Math.sin(u.yaw);

    if (u.abilityCooldown <= 0 && hasCombatTarget && dist < 24 && Math.random() < dt * 0.35) {
      this.castAbility(u);
    }

    return {
      vx: (fwdX * moveFwd + rightX * u.aiStrafeDir * 0.6) * speed,
      vz: (fwdZ * moveFwd + rightZ * u.aiStrafeDir * 0.6) * speed,
      fire: hasCombatTarget && dist <= u.hero.range && Math.abs(yawDiff) < 0.28 && (!this.isPractice || u.team === Team.BLUE),
    };
  }

  private fireWeapon(u: ArenaUnit): void {
    if (u.ammo <= 0) {
      u.reloadTimer = u.hero.reloadTime;
      if (u.isPlayer) fraggoAudio.playReload();
      return;
    }

    u.ammo--;
    const rofMult = u.overchargeTimer > 0 ? 1.48 : 1;
    u.fireCooldown = 1 / (u.hero.fireRate * rofMult);
    u.muzzleFlash = 1;
    u.shotRecoil = 1;

    const weaponClass = getWeaponClass(u.hero);
    const spreadBase = u.crouching ? u.hero.spread * 0.55 : this.isAiming && u.isPlayer ? u.hero.spread * 0.3 : u.hero.spread;
    const sa = u.isPlayer ? { pan: 0, gainScale: 1 } : this.spatialAudioParams(u.x, u.z);
    fraggoAudio.playShoot(weaponClass, false, sa.pan, sa.gainScale);

    if (u.isPlayer) {
      this.shotKick = Math.min(1.4, this.shotKick + (weaponClass === 'SNIPER' ? 0.9 : weaponClass === 'SHOTGUN' ? 0.72 : 0.32));
      this.screenShake = Math.max(this.screenShake, weaponClass === 'SNIPER' ? 0.22 : weaponClass === 'SHOTGUN' ? 0.16 : 0.055);
      this.cameraPitch = clamp(this.cameraPitch + (weaponClass === 'SNIPER' ? 0.022 : 0.006), -0.58, 0.56);
    }

    const dmg = Math.round(u.damage * this.damageMult * (u.overchargeTimer > 0 ? 1.2 : 1));
    const yawSpread = (Math.random() - 0.5) * 2 * spreadBase;
    const sy = u.yaw + yawSpread;
    const dirX = Math.sin(sy);
    const dirZ = -Math.cos(sy);

    if (u.hero.projectileSpeed <= 0) {
      this.fireHitscanRay(u, dirX, dirZ, dmg, u.hero.accentColor, weaponClass === 'SNIPER' ? 4.2 : 2.6, false);
    } else {
      const startY = u.y + (u.crouching ? 1.15 : 1.55);
      this.projectiles.push({
        team: u.team,
        ownerId: u.id,
        x: u.x + dirX * 1.1,
        y: startY,
        z: u.z + dirZ * 1.1,
        vx: dirX * u.hero.projectileSpeed,
        vy: 1.6,
        vz: dirZ * u.hero.projectileSpeed,
        damage: dmg,
        splashRadius: u.hero.splashRadius,
        colorHex: u.hero.accentColor,
        life: u.hero.range / u.hero.projectileSpeed,
        lifeInit: u.hero.range / u.hero.projectileSpeed,
        gravity: weaponClass === 'BLADE' ? 0.6 : 4.0,
      });
    }

    if (u.ammo <= 0) {
      u.reloadTimer = u.hero.reloadTime;
      if (u.isPlayer) fraggoAudio.playReload();
    }
  }

  private fireHitscanRay(
    shooter: ArenaUnit,
    dirX: number,
    dirZ: number,
    damage: number,
    colorHex: number,
    width: number,
    piercing: boolean,
  ): void {
    const startY = shooter.y + (shooter.crouching ? 1.15 : 1.55);
    const maxLen = shooter.hero.range;
    let endDist = maxLen;

    // Wall stop
    if (!piercing) {
      for (let d = 1; d < maxLen; d += 1.0) {
        const px = shooter.x + dirX * d;
        const pz = shooter.z + dirZ * d;
        if (Math.abs(px) >= ARENA_HALF_W || Math.abs(pz) >= ARENA_HALF_L) {
          endDist = d;
          break;
        }
        let hitWall = false;
        for (const w of SOLID_WALLS) {
          if (px >= w.minX && px <= w.maxX && pz >= w.minZ && pz <= w.maxZ && startY <= w.height + 0.1) {
            hitWall = true;
            endDist = d;
            this.spawnSparks(px, startY, pz, 0xfef08a, 4);
            break;
          }
        }
        if (hitWall) break;
      }
    }

    let hitSomething = false;
    // Unit hits along ray
    const hits: { u: ArenaUnit; dist: number; crit: boolean }[] = [];
    for (const target of this.units) {
      if (!target.alive || target.team === shooter.team) continue;
      const toX = target.x - shooter.x;
      const toZ = target.z - shooter.z;
      const proj = toX * dirX + toZ * dirZ;
      if (proj < 0.5 || proj > endDist) continue;
      const perp = Math.abs(toX * dirZ - toZ * dirX);
      const hitRadius = shooter.isPlayer && this.isAiming ? 1.25 : 0.98;
      if (perp <= hitRadius) {
        const crit = perp < 0.34 || (this.isAiming && shooter.hero.scopeType === 'scope' && Math.random() < 0.38);
        hits.push({ u: target, dist: proj, crit });
      }
    }
    hits.sort((a, b) => a.dist - b.dist);

    for (const h of hits) {
      const finalDmg = h.crit ? Math.round(damage * 1.45) : damage;
      this.applyUnitDamage(h.u, finalDmg, shooter, shooter.team, shooter.x, shooter.z, h.crit);
      this.spawnSparks(h.u.x, h.u.y + 1.35, h.u.z, h.crit ? 0xfacc15 : colorHex, h.crit ? 8 : 5);
      hitSomething = true;
      if (!piercing) {
        endDist = h.dist;
        break;
      }
    }

    // Structure hit
    if (!hitSomething || piercing) {
      for (const s of this.structures) {
        if (!s.alive || s.team === shooter.team) continue;
        const toX = s.x - shooter.x;
        const toZ = s.z - shooter.z;
        const proj = toX * dirX + toZ * dirZ;
        if (proj < 0.5 || proj > endDist) continue;
        const perp = Math.abs(toX * dirZ - toZ * dirX);
        if (perp <= s.radius) {
          this.applyStructureDamage(s, damage, shooter);
          this.spawnSparks(shooter.x + dirX * proj, startY, shooter.z + dirZ * proj, colorHex, 6);
          if (!piercing) {
            endDist = proj;
            break;
          }
        }
      }
    }

    const tx1 = shooter.x + dirX * 1.0;
    const tz1 = shooter.z + dirZ * 1.0;
    const tx2 = shooter.x + dirX * endDist;
    const tz2 = shooter.z + dirZ * endDist;
    this.tracers.push({
      x1: tx1,
      y1: startY,
      z1: tz1,
      x2: tx2,
      y2: startY,
      z2: tz2,
      colorHex,
      life: 0.14,
      maxLife: 0.14,
      width,
    });
    if (this.isOnlineDuel && shooter.isPlayer) {
      this.onLocalTracer?.(tx1, startY, tz1, tx2, startY, tz2, colorHex);
    }
  }

  private castAbility(u: ArenaUnit): void {
    if (u.abilityCooldown > 0) return;
    u.abilityCooldown = u.hero.abilityCooldown;
    if (u.isPlayer) fraggoAudio.playAbility();
    const dirX = Math.sin(u.yaw);
    const dirZ = -Math.cos(u.yaw);

    if (u.hero.id === 'ranger' || u.hero.id === 'andrometa') {
      u.knockVx += dirX * 26;
      u.knockVz += dirZ * 26;
      u.hp = Math.min(u.maxHp, u.hp + 90);
      this.waves.push({ x: u.x, z: u.z, colorHex: u.hero.accentColor, maxRadius: 5.5, life: 0.35, maxLife: 0.35 });
      if (u.isPlayer) this.fovSurge = 7;
    } else if (u.hero.id === 'luna') {
      this.waves.push({ x: u.x, z: u.z, colorHex: 0x22d3ee, maxRadius: 12, life: 0.5, maxLife: 0.5 });
      for (const ally of this.units) {
        if (ally.team === u.team && ally.alive && Math.hypot(ally.x - u.x, ally.z - u.z) <= 13) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 130);
        }
      }
    } else if (u.hero.id === 'drake') {
      this.turrets.push({
        team: u.team,
        x: clamp(u.x + dirX * 2.5, -ARENA_HALF_W + 2, ARENA_HALF_W - 2),
        z: clamp(u.z + dirZ * 2.5, -ARENA_HALF_L + 3, ARENA_HALF_L - 3),
        yaw: u.yaw,
        life: 14,
        fireCd: 0.2,
        damage: Math.round(24 * u.levelBonus),
        colorHex: u.hero.accentColor,
      });
    } else if (u.hero.id === 'longshot' || u.hero.id === 'vex') {
      this.fireHitscanRay(u, dirX, dirZ, Math.round(u.damage * 2.0), u.hero.accentColor, 5, true);
    } else {
      const fx = u.x + dirX * 5.2;
      const fz = u.z + dirZ * 5.2;
      this.waves.push({ x: fx, z: fz, colorHex: u.hero.accentColor, maxRadius: 7.5, life: 0.42, maxLife: 0.42 });
      this.damageArea(u, fx, fz, 7.5, Math.round(u.damage * 2.1), u.hero.accentColor);
      const sa = this.spatialAudioParams(fx, fz);
      fraggoAudio.playExplosion(sa.pan, sa.gainScale * 0.65);
    }
  }

  private damageArea(owner: ArenaUnit | null, cx: number, cz: number, radius: number, dmg: number, colorHex: number): void {
    const team = owner?.team ?? Team.BLUE;
    for (const u of this.units) {
      if (!u.alive || u.team === team) continue;
      const d = Math.hypot(u.x - cx, u.z - cz);
      if (d <= radius) {
        const falloff = 1 - (d / radius) * 0.45;
        this.applyUnitDamage(u, Math.round(dmg * falloff), owner, team, cx, cz, false);
        const nx = d > 0.05 ? (u.x - cx) / d : 0;
        const nz = d > 0.05 ? (u.z - cz) / d : 1;
        u.knockVx += nx * 13;
        u.knockVz += nz * 13;
      }
    }
    for (const s of this.structures) {
      if (!s.alive || s.team === team) continue;
      if (Math.hypot(s.x - cx, s.z - cz) <= radius + s.radius) {
        this.applyStructureDamage(s, dmg, owner);
      }
    }
    this.spawnSparks(cx, 0.8, cz, colorHex, 10);
  }

  private applyUnitDamage(
    target: ArenaUnit,
    damage: number,
    attacker: ArenaUnit | null,
    attackerTeam: Team,
    fromX: number,
    fromZ: number,
    crit: boolean,
  ): void {
    if (!target.alive) return;

    // In online 1v1, the victim client owns its own HP & death reporting.
    if (this.isOnlineDuel && !target.isPlayer && attacker?.isPlayer) {
      target.hurtFlash = 1;
      attacker.damageDealt += damage;
      attacker.ultimateCharge = Math.min(1, attacker.ultimateCharge + 0.032);
      this.hitMarkerId = this.nextEventId++;
      this.hitMarkerCrit = crit;
      this.hitMarkerElim = false;
      fraggoAudio.playHit(crit);
      this.popups.push({
        id: this.nextEventId++,
        screenXFrac: 0.46 + Math.random() * 0.08,
        screenYFrac: 0.36 + Math.random() * 0.06,
        value: damage,
        crit,
        colorHex: crit ? 0xfacc15 : target.hero.accentColor,
        life: 0.72,
      });
      this.onLocalHit?.(damage, crit, fromX, fromZ);
      return;
    }

    target.hp -= damage;
    target.hurtFlash = 1;

    if (attacker) {
      attacker.damageDealt += damage;
      attacker.ultimateCharge = Math.min(1, attacker.ultimateCharge + 0.032);
      if (attacker.isPlayer) {
        this.hitMarkerId = this.nextEventId++;
        this.hitMarkerCrit = crit;
        this.hitMarkerElim = target.hp <= 0;
        fraggoAudio.playHit(crit);
        this.popups.push({
          id: this.nextEventId++,
          screenXFrac: 0.46 + Math.random() * 0.08,
          screenYFrac: 0.36 + Math.random() * 0.06,
          value: damage,
          crit,
          colorHex: crit ? 0xfacc15 : target.hero.accentColor,
          life: 0.72,
        });
      }
    }

    if (target.isPlayer) {
      this.hurtFlashId = this.nextEventId++;
      this.screenShake = Math.max(this.screenShake, 0.25);
      const angToAttacker = Math.atan2(fromX - target.x, -(fromZ - target.z));
      this.hitIndicatorAngle = wrapAngle(angToAttacker - target.yaw);
      this.hitIndicatorAlpha = 1;
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.deathProgress = 0;
      target.deaths++;
      target.respawnDuration = this.isDuel ? 2.5 : 5;
      target.respawnTimer = target.respawnDuration;

      if (attackerTeam === Team.BLUE) {
        this.blueKills++;
        this.blueScore += SCORE_ELIM;
      } else {
        this.redKills++;
        this.redScore += SCORE_ELIM;
      }
      if (attacker) {
        attacker.kills++;
        attacker.ultimateCharge = Math.min(1, attacker.ultimateCharge + 0.16);
      }
      if (target.isPlayer) {
        this.lastKillerName = attacker?.hero.name ?? 'ENEMY';
        this.lastKillerHeroId = attacker?.hero.id ?? '';
      }

      if (attacker?.isPlayer) {
        fraggoAudio.playElim();
        this.hitstopTimer = 0.045;
        this.multiKillStreak++;
        this.multiKillTimer = 5.5;
        const streakLabel =
          this.multiKillStreak >= 4
            ? 'RAMPAGE!'
            : this.multiKillStreak === 3
              ? 'TRIPLE KO!'
              : this.multiKillStreak === 2
                ? 'DOUBLE KO!'
                : 'ELIMINATED';
        this.setBanner(streakLabel, target.hero.name, 0xfacc15, 1.5);
      }

      this.killFeed.unshift({
        id: this.nextEventId++,
        killerName: attacker?.hero.name ?? (attackerTeam === Team.BLUE ? 'BLUE' : 'RED'),
        killerTeam: attackerTeam,
        victimName: target.hero.name,
        victimTeam: target.team,
        kind: 'elim',
      });
      if (this.killFeed.length > 5) this.killFeed.pop();
      this.spawnSparks(target.x, 1.2, target.z, target.hero.accentColor, 14);
    }
  }

  private applyStructureDamage(s: ArenaStructure, damage: number, attacker: ArenaUnit | null): void {
    if (!s.alive) return;
    s.hp -= damage;
    s.hurtFlash = 1;
    if (attacker?.isPlayer) {
      attacker.damageDealt += damage;
      this.hitMarkerId = this.nextEventId++;
      this.hitMarkerCrit = false;
      this.hitMarkerElim = s.hp <= 0;
      fraggoAudio.playHit(false);
    }
    if (s.hp <= 0) {
      s.hp = 0;
      s.alive = false;
      const pts = s.kind === 'core' ? SCORE_CORE : SCORE_BUNKER;
      if (s.team === Team.RED) {
        this.blueScore += pts;
        if (s.kind === 'bunker') this.bunkersDestroyed++;
      } else {
        this.redScore += pts;
      }
      this.waves.push({ x: s.x, z: s.z, colorHex: s.team === Team.BLUE ? 0x38bdf8 : 0xff334b, maxRadius: 12, life: 0.7, maxLife: 0.7 });
      this.spawnSparks(s.x, 2.0, s.z, 0xfacc15, 22);
      fraggoAudio.playExplosion();
      this.setBanner(
        s.kind === 'core' ? 'CORE DESTROYED!' : 'BUNKER DOWN!',
        s.team === Team.RED ? '+BLUE TEAM' : 'ENEMY PUSH',
        s.team === Team.RED ? 0x22e5f6 : 0xff334b,
        2.0,
      );
      this.killFeed.unshift({
        id: this.nextEventId++,
        killerName: attacker?.hero.name ?? 'TEAM',
        killerTeam: attacker?.team ?? (s.team === Team.RED ? Team.BLUE : Team.RED),
        victimName: s.kind === 'core' ? 'CORE' : 'BUNKER',
        victimTeam: s.team,
        kind: s.kind,
      });
      if (this.killFeed.length > 5) this.killFeed.pop();
    }
  }

  private spawnSparks(x: number, y: number, z: number, colorHex: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= 160) this.sparks.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 7.5;
      this.sparks.push({
        x, y, z,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * 6.5,
        vz: Math.sin(ang) * spd,
        colorHex,
        life: 0.28 + Math.random() * 0.28,
        maxLife: 0.56,
        size: 0.14 + Math.random() * 0.14,
      });
    }
  }

  private findNearestEnemyUnit(team: Team, x: number, z: number, maxRange: number): ArenaUnit | null {
    let best: ArenaUnit | null = null;
    let bestD = maxRange;
    for (const u of this.units) {
      if (!u.alive || u.team === team) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findNearestEnemyStructure(team: Team, x: number, z: number): ArenaStructure | null {
    let best: ArenaStructure | null = null;
    let bestD = Infinity;
    for (const s of this.structures) {
      if (!s.alive || s.team === team) continue;
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  public finishMatch(forcedVictory?: boolean): void {
    if (this.finished) return;
    this.finished = true;
    const redCore = this.structures.find((s) => s.id === 'r_core');
    const blueCore = this.structures.find((s) => s.id === 'b_core');
    let victory = forcedVictory !== undefined ? forcedVictory : this.blueScore >= this.redScore;
    if (forcedVictory === undefined) {
      if (this.isDuel) victory = this.blueKills >= this.redKills;
      else if (!this.isPractice && redCore && !redCore.alive) victory = true;
      else if (!this.isPractice && blueCore && !blueCore.alive) victory = false;
    }

    const playerUnits = this.units.filter((u) => u.team === Team.BLUE);
    const totalPlayerKills = playerUnits.reduce((a, u) => a + u.kills, 0);
    const totalPlayerDeaths = playerUnits.reduce((a, u) => a + u.deaths, 0);
    const totalPlayerDamage = playerUnits.reduce((a, u) => a + u.damageDealt, 0);

    const chestEarned: ChestTier | null = this.isPractice
      ? null
      : victory
        ? Math.random() < 0.25 ? ChestTier.GOLD : Math.random() < 0.6 ? ChestTier.SILVER : ChestTier.WOOD
        : Math.random() < 0.35 ? ChestTier.WOOD : null;

    const result: ArenaMatchResult = {
      victory,
      blueScore: this.blueScore,
      redScore: this.redScore,
      blueKills: this.blueKills,
      redKills: this.redKills,
      playerKills: totalPlayerKills,
      playerDeaths: totalPlayerDeaths,
      playerDamage: totalPlayerDamage,
      bunkersDestroyed: this.bunkersDestroyed,
      rewardCoins: this.isPractice ? 25 : victory ? 160 + totalPlayerKills * 20 : 65 + totalPlayerKills * 10,
      rewardGems: this.isPractice ? 0 : victory ? 8 : 2,
      rewardXp: this.isPractice ? 15 : victory ? 75 : 35,
      rewardTrophies: this.isPractice ? 0 : victory ? 24 : -8,
      giftsEarned: this.isPractice ? 0 : victory ? 8 : 3,
      chestEarned,
    };
    this.onFinished(result);
  }

  public snapshot(): MatchHudSnapshot {
    const p = this.playerUnit;
    const blues = this.units.filter((u) => u.team === Team.BLUE);
    const blueCore = this.structures.find((s) => s.id === 'b_core');
    const redCore = this.structures.find((s) => s.id === 'r_core');
    const blueBunkers = this.structures.filter((s) => s.team === Team.BLUE && s.kind === 'bunker');
    const redBunkers = this.structures.filter((s) => s.team === Team.RED && s.kind === 'bunker');

    const radarBlips: RadarBlip[] = [
      ...this.units.filter((u) => u.alive).map((u) => ({
        id: u.id, x: u.x, z: u.z, team: u.team, kind: 'unit' as const, isPlayer: u.isPlayer, yaw: u.yaw,
      })),
      ...this.structures.filter((s) => s.alive).map((s) => ({
        id: s.id, x: s.x, z: s.z, team: s.team, kind: s.kind, isPlayer: false, yaw: 0,
      })),
      ...this.turrets.map((t, idx) => ({
        id: `tur_${idx}`, x: t.x, z: t.z, team: t.team, kind: 'turret' as const, isPlayer: false, yaw: t.yaw,
      })),
    ];

    const scoreboard: ScoreboardEntry[] = this.units
      .map((u) => ({
        id: u.id,
        name: u.hero.name,
        heroId: u.hero.id,
        team: u.team,
        kills: u.kills,
        deaths: u.deaths,
        damage: u.damageDealt,
        alive: u.alive,
        isPlayer: u.isPlayer,
      }))
      .sort((a, b) => b.kills - a.kills || b.damage - a.damage);

    return {
      timeRemaining: this.timeRemaining,
      blueScore: this.blueScore,
      redScore: this.redScore,
      blueKills: this.blueKills,
      redKills: this.redKills,
      controlledHeroId: p.hero.id,
      controlledName: p.hero.name,
      controlledRole: p.hero.role,
      weaponName: p.hero.weaponName,
      weaponClass: getWeaponClass(p.hero),
      abilityName: p.hero.abilityName,
      hp: p.hp,
      maxHp: p.maxHp,
      ammo: p.ammo,
      maxAmmo: p.hero.magSize,
      reloading: p.reloadTimer > 0,
      reloadProgress: p.reloadTimer > 0 ? clamp(1 - p.reloadTimer / p.hero.reloadTime, 0, 1) : 1,
      abilityReadyPct: p.abilityCooldown > 0 ? clamp(1 - p.abilityCooldown / p.hero.abilityCooldown, 0, 1) : 1,
      ultimatePct: p.ultimateCharge,
      ultimateActive: p.ultimateActiveTimer > 0,
      overcharged: p.overchargeTimer > 0,
      crouching: p.crouching,
      sprinting: p.sprinting,
      targetLocked: this.targetLocked,
      scopeType: p.hero.scopeType,
      isAiming: this.isAiming,
      respawnSeconds: Math.ceil(Math.max(0, p.respawnTimer)),
      respawnProgress: p.alive ? 1 : clamp(1 - p.respawnTimer / p.respawnDuration, 0, 1),
      lastKillerName: this.lastKillerName,
      lastKillerHeroId: this.lastKillerHeroId,
      bannerText: this.bannerTimer > 0 ? this.bannerText : '',
      bannerSub: this.bannerTimer > 0 ? this.bannerSub : '',
      bannerColorHex: hexStr(this.bannerColorHex),
      multiKillStreak: this.multiKillStreak,
      screenShake: this.screenShake,
      hitIndicatorAngle: this.hitIndicatorAngle,
      hitIndicatorAlpha: this.hitIndicatorAlpha,
      squad: blues.map((u, idx) => ({
        id: u.id,
        heroId: u.hero.id,
        name: u.hero.name,
        level: u.level,
        hp: u.hp,
        maxHp: u.maxHp,
        alive: u.alive,
        respawnIn: Math.ceil(Math.max(0, u.respawnTimer)),
        isControlled: u.id === p.id,
        keyHint: idx + 1,
      })),
      blueBunkersAlive: blueBunkers.map((s) => s.alive),
      redBunkersAlive: redBunkers.map((s) => s.alive),
      blueCoreAlive: blueCore?.alive ?? true,
      redCoreAlive: redCore?.alive ?? true,
      blueCoreHpFrac: blueCore ? clamp(blueCore.hp / blueCore.maxHp, 0, 1) : 1,
      redCoreHpFrac: redCore ? clamp(redCore.hp / redCore.maxHp, 0, 1) : 1,
      killFeed: [...this.killFeed],
      radarBlips,
      scoreboard,
      popups: [...this.popups],
      hitMarkerId: this.hitMarkerId,
      hitMarkerCrit: this.hitMarkerCrit,
      hitMarkerElim: this.hitMarkerElim,
      hurtFlashId: this.hurtFlashId,
    };
  }
}
