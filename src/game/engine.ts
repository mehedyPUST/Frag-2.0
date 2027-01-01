import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ARENA_JUMP_PADS,
  ARENA_OBSTACLES,
  ARENA_RAMPS,
  HERO_ORDER,
  HERO_SPECS,
  MATCH_DURATION,
  SCORE_BUNKER,
  SCORE_CORE,
  SCORE_ELIM,
  getLevelBonus,
  loadProfile,
  saveProfile,
  type CameraMode,
  type DamagePopup,
  type GamePhase,
  type HeroClassId,
  type HudSnapshot,
  type KillFeedItem,
  type MatchMode,
  type PlayerProfile,
  type Team,
  type WorldMarker,
} from './types';
import {
  buildArenaEnvironment,
  buildBunkerModel,
  buildCoreModel,
  buildHeroModel,
  buildPickupModel,
  createSharedAssets,
  setHeroHitFlash,
  updateHeroBillboard,
  type HeroRig,
  type SharedAssets,
  type StructureRig,
} from './models';
import { animateFraggoHero3D, type HeroAnimState } from './heroes3D';
import { gameAudio } from './audio';

// Pre-allocated math temps (zero GC in render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();

interface HeroEntity {
  id: string;
  heroId: HeroClassId;
  team: Team;
  rig: HeroRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  ammo: number;
  reloading: boolean;
  reloadTimer: number;
  fireCooldown: number;
  abilityCooldown: number;
  floatTimer: number;
  overchargeTimer: number;
  armorTimer: number;
  dashTimer: number;
  dashDir: THREE.Vector3;
  hitFlash: number;
  squash: number; // >1 stretched vertically, <1 squashed on landing
  tiltZ: number;
  walkCycle: number;
  onGround: boolean;
  wasOnGround: boolean;
  kills: number;
  deaths: number;
  damageDealt: number;
  shotSide: number;
  // AI fields
  laneX: number;
  strafeSign: number;
  strafeTimer: number;
  aiThinkTimer: number;
  aiTargetPos: THREE.Vector3;
  lastCheckPos: THREE.Vector3;
  stuckTimer: number;
}

interface StructureEntity {
  id: string;
  team: Team;
  kind: 'bunker' | 'core';
  rig: StructureRig;
  pos: THREE.Vector3;
  radius: number;
  height: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  fireCooldown: number;
  hitFlash: number;
}

interface PickupEntity {
  id: string;
  kind: 'med' | 'overcharge';
  pos: THREE.Vector3;
  mesh: THREE.Group;
  respawnTimer: number;
  active: boolean;
}

interface DeployableTurret {
  team: Team;
  ownerId: string;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  head: THREE.Group;
  life: number;
  fireCooldown: number;
  damage: number;
}

interface CombatTrap {
  team: Team;
  ownerId: string;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  life: number;
  damage: number;
}

interface PhysicsProp {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  radius: number;
  homePos: THREE.Vector3;
}

interface Projectile {
  team: Team;
  ownerId: string;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  splashRadius: number;
  bouncesLeft: number;
  life: number;
  mesh: THREE.Mesh;
}

interface ToxicPuddle {
  team: Team;
  ownerId: string;
  pos: THREE.Vector3;
  radius: number;
  life: number;
  tickTimer: number;
  mesh: THREE.Mesh;
}

interface BeamFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ParticleFx {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
}

interface RingFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

export interface DuelPlayerState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  heroId: HeroClassId;
}

export interface DuelShotEvent {
  sx: number;
  sy: number;
  sz: number;
  ex: number;
  ey: number;
  ez: number;
  color: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMarkersUpdate: (markers: WorldMarker[]) => void;
  onDamagePopup: (popup: DamagePopup) => void;
  onHitMarker: (crit: boolean, elim: boolean) => void;
  onHeroSwitched?: (heroId: HeroClassId, slot: number) => void;
  onPlayerHurt: () => void;
  onProfileUpdate: (profile: PlayerProfile) => void;
  onContextLost: () => void;
  onDuelLocalShot?: (shot: DuelShotEvent) => void;
  onDuelHitRemote?: (damage: number, crit: boolean) => void;
  onDuelLocalDied?: () => void;
}

const BLUE_SPAWNS: [number, number][] = [
  [-6, 42],
  [6, 42],
  [-15, 40],
  [15, 40],
];
const RED_SPAWNS: [number, number][] = [
  [-6, -42],
  [6, -42],
  [-15, -40],
  [15, -40],
];

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FragEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private assets: SharedAssets;
  private seaMesh: THREE.Mesh;
  private jumpPadRings: THREE.Mesh[];
  private dustPoints: THREE.Points;
  private banners: THREE.Mesh[] = [];
  private muzzleLight: THREE.PointLight;
  private muzzleLightTimer = 0;

  private heroes: HeroEntity[] = [];
  private structures: StructureEntity[] = [];
  private pickups: PickupEntity[] = [];
  private props: PhysicsProp[] = [];
  private projectiles: Projectile[] = [];
  private puddles: ToxicPuddle[] = [];
  private beams: BeamFx[] = [];
  private particles: ParticleFx[] = [];
  private rings: RingFx[] = [];
  private turrets: DeployableTurret[] = [];
  private traps: CombatTrap[] = [];

  private phase: GamePhase = 'title';
  private mode: MatchMode = 'classic';
  private cameraMode: CameraMode = 'third';
  private controlledIdx = 0;
  private blueSquadIds: HeroClassId[] = ['ranger', 'titan', 'vex', 'luna'];
  private redSquadIds: HeroClassId[] = ['bolt', 'drake', 'titan', 'vex'];
  private duelRemoteMode: 'none' | 'network' | 'bot' = 'none';
  private duelLocalTeam: Team = 'blue';
  private duelTargetKills = 5;
  private inputFrozen = false;
  private timeRemaining = MATCH_DURATION;
  private blueScore = 0;
  private redScore = 0;
  private blueKills = 0;
  private redKills = 0;
  private bunkersDestroyedByPlayer = 0;
  private killFeed: KillFeedItem[] = [];
  private nextId = 1;
  private autoFire = true;
  private targetLocked = false;
  private profile: PlayerProfile;
  private elapsed = 0;

  // Ultimate, banner, hit indicator & streak state
  private ultimateCharge = 25;
  private ultimateActiveTimer = 0;
  private hitIndicatorAngle: number | null = null;
  private hitIndicatorAlpha = 0;
  private bannerText = '';
  private bannerSub = '';
  private bannerColor = '#facc15';
  private bannerTimer = 0;
  private multiKillCount = 0;
  private multiKillTimer = 0;
  private sensitivity = 1.0;

  // Input state
  private keys = new Set<string>();
  private mouseDown = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerLocked = false;
  private yawSmoothed = 0;
  private pitchSmoothed = -0.05;
  private recoilPitch = 0;
  private cameraRoll = 0;
  private shotKick = 0;
  private hudEmitTimer = 0;
  private markerEmitTimer = 0;
  private hitstopTimer = 0;
  private cameraShake = 0;
  // ADS / Zoom & Mobile Virtual Control state
  private isAiming = false;
  private aimBlend = 0;
  private mobileMoveX = 0;
  private mobileMoveY = 0;
  private mobileFire = false;
  private mobileJump = false;
  private lastRewardCoins = 0;
  private lastRewardGems = 0;
  private lastRewardXp = 0;
  private lastRewardTrophies = 0;

  // Shared geometries
  private particleGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
  private smokeGeo = new THREE.DodecahedronGeometry(0.45, 0);
  private projGeo = new THREE.SphereGeometry(0.42, 12, 10);
  private ringGeo = new THREE.RingGeometry(0.6, 1.0, 26);
  private beamGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 6);
  private propGeo = new THREE.CylinderGeometry(0.75, 0.78, 1.4, 12);

  // Loop state
  private frameId = 0;
  private timeoutId = 0;
  private disposed = false;
  private backgroundPaused = false;
  private lastFrameTime = 0;

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;
    this.profile = loadProfile();
    this.cb.onProfileUpdate(this.profile);
    this.isSoftwareGl = detectSoftwareGl();

    this.beamGeo.rotateX(Math.PI / 2);
    this.ringGeo.rotateX(-Math.PI / 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      Math.max(1, container.clientHeight || window.innerHeight)
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.15, 380);

    // Subtle studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // Crisp stadium lighting (balanced so houses & heroes pop without glare)
    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x334155, 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 2.05);
    sun.position.set(44, 72, 48);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 185;
    sun.shadow.camera.left = -58;
    sun.shadow.camera.right = 58;
    sun.shadow.camera.top = 58;
    sun.shadow.camera.bottom = -58;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.72);
    rim.position.set(-42, 34, -52);
    this.scene.add(rim);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.assets = createSharedAssets(maxAniso);

    const env = buildArenaEnvironment(this.scene, this.assets, maxAniso);
    this.seaMesh = env.seaMesh;
    this.jumpPadRings = env.jumpPadRings;
    this.dustPoints = env.dustPoints;
    this.banners = env.banners;

    this.muzzleLight = new THREE.PointLight(0xfef08a, 0, 12);
    this.scene.add(this.muzzleLight);

    this.initEntities();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.lastFrameTime = performance.now();
    this.scheduleNext(true);
  }

  public setProfile(next: PlayerProfile): void {
    this.profile = next;
    saveProfile(next);
    this.cb.onProfileUpdate(next);
  }

  private initEntities(): void {
    for (const h of this.heroes) this.scene.remove(h.rig.root);
    for (const s of this.structures) this.scene.remove(s.rig.root);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const pr of this.props) this.scene.remove(pr.mesh);
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    for (const pd of this.puddles) this.scene.remove(pd.mesh);
    for (const b of this.beams) this.scene.remove(b.mesh);
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    for (const r of this.rings) this.scene.remove(r.mesh);
    for (const t of this.turrets) this.scene.remove(t.mesh);
    for (const tr of this.traps) this.scene.remove(tr.mesh);

    this.heroes = [];
    this.structures = [];
    this.pickups = [];
    this.props = [];
    this.projectiles = [];
    this.puddles = [];
    this.beams = [];
    this.particles = [];
    this.rings = [];
    this.turrets = [];
    this.traps = [];
    this.killFeed = [];
    this.timeRemaining = this.mode === 'practice' ? 300 : MATCH_DURATION;
    this.blueScore = 0;
    this.redScore = 0;
    this.blueKills = 0;
    this.redKills = 0;
    this.bunkersDestroyedByPlayer = 0;
    this.controlledIdx = 0;
    this.cameraShake = 0;
    this.shotKick = 0;
    this.recoilPitch = 0;
    this.ultimateCharge = 25;
    this.ultimateActiveTimer = 0;
    this.hitIndicatorAlpha = 0;
    this.hitIndicatorAngle = null;
    this.bannerTimer = 0;
    this.bannerText = '';
    this.multiKillCount = 0;
    this.multiKillTimer = 0;

    // 1v1 Duel or 4v4 Real Sculpted 3D FRAG Heroes
    const lanes = [-14, 14, -4, 4];
    (['blue', 'red'] as Team[]).forEach((team) => {
      const teamIds = team === 'blue' ? this.blueSquadIds : this.redSquadIds;
      teamIds.forEach((heroId, idx) => {
        const spec = HERO_SPECS[heroId];
        const lvl = this.mode === 'duel1v1' ? 1 : team === 'blue' ? this.profile.cardLevels[heroId] ?? 1 : 1;
        const maxHp = Math.round(spec.maxHp * getLevelBonus(lvl));
        const rig = buildHeroModel(heroId, team, this.assets);
        const spawn: [number, number] =
          this.mode === 'duel1v1'
            ? team === 'blue'
              ? [0, 30]
              : [0, -30]
            : team === 'blue'
            ? BLUE_SPAWNS[idx % 4]
            : RED_SPAWNS[idx % 4];
        const startYaw = team === 'blue' ? 0 : Math.PI;
        rig.root.position.set(spawn[0], 0, spawn[1]);
        this.scene.add(rig.root);

        this.heroes.push({
          id: `${team}-${heroId}-${idx}`,
          heroId,
          team,
          rig,
          pos: new THREE.Vector3(spawn[0], 0, spawn[1]),
          vel: new THREE.Vector3(),
          yaw: startYaw,
          pitch: -0.04,
          hp: maxHp,
          maxHp,
          alive: true,
          respawnTimer: 0,
          ammo: spec.magSize,
          reloading: false,
          reloadTimer: 0,
          fireCooldown: Math.random() * 0.4,
          abilityCooldown: 0,
          floatTimer: 0,
          overchargeTimer: 0,
          armorTimer: 0,
          dashTimer: 0,
          dashDir: new THREE.Vector3(),
          hitFlash: 0,
          squash: 1,
          tiltZ: 0,
          walkCycle: Math.random() * 6,
          onGround: true,
          wasOnGround: true,
          kills: 0,
          deaths: 0,
          damageDealt: 0,
          shotSide: 0,
          laneX: lanes[idx],
          strafeSign: idx % 2 === 0 ? 1 : -1,
          strafeTimer: 1 + Math.random() * 1.5,
          aiThinkTimer: 0,
          aiTargetPos: new THREE.Vector3(lanes[idx], 0, 0),
          lastCheckPos: new THREE.Vector3(spawn[0], 0, spawn[1]),
          stuckTimer: 0,
        });
      });
    });

    // Structures: 2 Bunkers + 1 Core per team (skipped in pure 1v1 Duel)
    const structDefs: { id: string; team: Team; kind: 'bunker' | 'core'; x: number; z: number }[] =
      this.mode === 'duel1v1'
        ? []
        : [
            { id: 'b-bunker-l', team: 'blue', kind: 'bunker', x: -13.5, z: 25.5 },
            { id: 'b-bunker-r', team: 'blue', kind: 'bunker', x: 13.5, z: 25.5 },
            { id: 'b-core', team: 'blue', kind: 'core', x: 0, z: 39.5 },
            { id: 'r-bunker-l', team: 'red', kind: 'bunker', x: -13.5, z: -25.5 },
            { id: 'r-bunker-r', team: 'red', kind: 'bunker', x: 13.5, z: -25.5 },
            { id: 'r-core', team: 'red', kind: 'core', x: 0, z: -39.5 },
          ];

    for (const def of structDefs) {
      const rig =
        def.kind === 'bunker'
          ? buildBunkerModel(def.team, this.assets)
          : buildCoreModel(def.team, this.assets);
      rig.root.position.set(def.x, 0, def.z);
      rig.root.rotation.y = def.team === 'blue' ? 0 : Math.PI;
      this.scene.add(rig.root);
      const maxHp = def.kind === 'bunker' ? 580 : 1250;
      this.structures.push({
        id: def.id,
        team: def.team,
        kind: def.kind,
        rig,
        pos: new THREE.Vector3(def.x, 0, def.z),
        radius: def.kind === 'bunker' ? 2.95 : 4.3,
        height: def.kind === 'bunker' ? 3.8 : 5.8,
        hp: maxHp,
        maxHp,
        alive: true,
        fireCooldown: 0.6,
        hitFlash: 0,
      });
    }

    // Pickups
    const pickupDefs: { id: string; kind: 'med' | 'overcharge'; x: number; y: number; z: number }[] = [
      { id: 'pk-mid', kind: 'overcharge', x: 0, y: 2.2, z: 0 },
      { id: 'pk-w', kind: 'med', x: -22, y: 0, z: 0 },
      { id: 'pk-e', kind: 'med', x: 22, y: 0, z: 0 },
      { id: 'pk-b', kind: 'med', x: 0, y: 0, z: 22 },
      { id: 'pk-r', kind: 'med', x: 0, y: 0, z: -22 },
    ];
    for (const pd of pickupDefs) {
      const mesh = buildPickupModel(pd.kind, this.assets);
      mesh.position.set(pd.x, pd.y, pd.z);
      this.scene.add(mesh);
      this.pickups.push({
        id: pd.id,
        kind: pd.kind,
        pos: new THREE.Vector3(pd.x, pd.y, pd.z),
        mesh,
        respawnTimer: 0,
        active: true,
      });
    }

    // Interactive bouncing physics barrels/bumper props on the pitch!
    const propCoords: [number, number, number][] = [
      [-6.5, 0.7, 2.2],
      [6.5, 0.7, -2.2],
      [-18, 0.7, 13],
      [18, 0.7, 13],
      [-18, 0.7, -13],
      [18, 0.7, -13],
    ];
    const propColors = [0xfacc15, 0xf97316, 0x38bdf8, 0x38bdf8, 0xfb7185, 0xfb7185];
    propCoords.forEach(([x, y, z], idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: propColors[idx],
        roughness: 0.28,
        metalness: 0.35,
      });
      const mesh = new THREE.Mesh(this.propGeo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.props.push({
        mesh,
        pos: new THREE.Vector3(x, y, z),
        vel: new THREE.Vector3(),
        angVel: new THREE.Vector3(),
        radius: 0.78,
        homePos: new THREE.Vector3(x, y, z),
      });
    });

    const active = this.heroes[this.controlledIdx];
    this.yawSmoothed = active.yaw;
    this.pitchSmoothed = -0.05;
  }

  public startMatch(
    initialHero: HeroClassId = 'ranger',
    mode: MatchMode = 'classic',
    customSquadIds?: HeroClassId[]
  ): void {
    gameAudio.unlock();
    this.mode = mode;
    const validInitial = HERO_ORDER.includes(initialHero) ? initialHero : 'ranger';
    const others = HERO_ORDER.filter((id) => id !== validInitial);
    if (customSquadIds && customSquadIds.length >= 4) {
      const unique = Array.from(
        new Set(customSquadIds.filter((id): id is HeroClassId => HERO_ORDER.includes(id)))
      );
      for (const fallbackId of [validInitial, ...others]) {
        if (unique.length >= 4) break;
        if (!unique.includes(fallbackId)) unique.push(fallbackId);
      }
      // Put selected lead hero in slot 0 when possible
      const leadIdx = unique.indexOf(validInitial);
      if (leadIdx > 0) {
        unique.splice(leadIdx, 1);
        unique.unshift(validInitial);
      }
      this.blueSquadIds = unique.slice(0, 4);
    } else {
      this.blueSquadIds = [validInitial, others[0], others[1], others[2]];
    }
    // Balanced varied enemy squad
    this.redSquadIds = [others[3] ?? 'drake', others[4] ?? 'bolt', others[0], validInitial];
    this.duelRemoteMode = 'none';
    this.duelLocalTeam = 'blue';
    this.inputFrozen = false;
    this.initEntities();
    this.controlledIdx = 0;
    this.yawSmoothed = 0;
    this.pitchSmoothed = -0.05;
    this.phase = 'playing';
    this.keys.clear();
    this.mouseDown = false;
    this.showBanner('MATCH START', mode === 'suddendeath' ? '2X DAMAGE' : 'DESTROY THE CORE', '#38bdf8', 2.0);
    gameAudio.playMatchStart();
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public startDuel1v1(
    localHero: HeroClassId,
    remoteHero: HeroClassId,
    localTeam: Team = 'blue',
    remoteMode: 'network' | 'bot' = 'bot'
  ): void {
    gameAudio.unlock();
    this.mode = 'duel1v1';
    this.duelLocalTeam = localTeam;
    this.duelRemoteMode = remoteMode;
    this.inputFrozen = true;
    const validLocal = HERO_ORDER.includes(localHero) ? localHero : 'ranger';
    const validRemote = HERO_ORDER.includes(remoteHero) ? remoteHero : 'titan';
    this.blueSquadIds = [localTeam === 'blue' ? validLocal : validRemote];
    this.redSquadIds = [localTeam === 'red' ? validLocal : validRemote];
    this.initEntities();
    const localIdx = this.heroes.findIndex((x) => x.team === localTeam);
    this.controlledIdx = localIdx >= 0 ? localIdx : 0;
    const lh = this.heroes[this.controlledIdx];
    this.yawSmoothed = lh.yaw;
    this.pitchSmoothed = -0.05;
    this.phase = 'playing';
    this.keys.clear();
    this.mouseDown = false;
    this.showBanner('1V1 DUEL', 'FIRST TO 5 KOs', '#facc15', 2.0);
    gameAudio.playMatchStart();
    this.emitHud();
  }

  public setInputFrozen(frozen: boolean): void {
    this.inputFrozen = frozen;
    if (frozen) {
      this.keys.clear();
      this.mouseDown = false;
      this.mobileFire = false;
      this.mobileJump = false;
      this.mobileMoveX = 0;
      this.mobileMoveY = 0;
    } else if (this.phase === 'playing') {
      this.requestPointerLockSafe();
    }
  }

  public getLocalDuelState(): DuelPlayerState | null {
    const h = this.heroes[this.controlledIdx];
    if (!h) return null;
    return {
      x: h.pos.x,
      y: h.pos.y,
      z: h.pos.z,
      yaw: h.yaw,
      pitch: h.pitch,
      hp: Math.round(h.hp),
      maxHp: h.maxHp,
      alive: h.alive,
      heroId: h.heroId,
    };
  }

  public applyRemoteDuelState(state: DuelPlayerState): void {
    const r = this.heroes.find((_, idx) => idx !== this.controlledIdx);
    if (!r) return;
    r.pos.set(state.x, state.y, state.z);
    r.yaw = state.yaw;
    r.pitch = state.pitch;
    r.hp = state.hp;
    r.maxHp = state.maxHp;
    r.alive = state.alive;
    r.rig.root.visible = state.alive;
    r.rig.root.position.set(state.x, state.y, state.z);
    r.rig.root.rotation.y = state.yaw;
  }

  public applyRemoteDuelShot(shot: DuelShotEvent): void {
    this.spawnBeam(shot.sx, shot.sy, shot.sz, shot.ex, shot.ey, shot.ez, shot.color, 1.8);
    this.spawnBurst(shot.ex, shot.ey, shot.ez, shot.color, 4, 5);
  }

  public applyRemoteDuelDamage(amount: number, crit: boolean): void {
    const local = this.heroes[this.controlledIdx];
    const remote = this.heroes.find((_, idx) => idx !== this.controlledIdx) ?? null;
    if (!local || !local.alive) return;
    this.damageHero(local, amount, remote, crit, false);
  }

  public forceDuelEnd(result: 'victory' | 'defeat'): void {
    this.finishMatch(result);
  }

  public resumeMatch(): void {
    if (this.phase !== 'paused') return;
    gameAudio.unlock();
    this.phase = 'playing';
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.mouseDown = false;
      this.keys.clear();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.resumeMatch();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.mouseDown = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.initEntities();
    this.emitHud();
  }

  public switchHero(heroId: HeroClassId): void {
    if (this.phase !== 'playing') return;
    const idx = this.blueSquadIds.indexOf(heroId);
    if (idx < 0 || idx === this.controlledIdx) return;
    const target = this.heroes[idx];
    if (!target || !target.alive) return;
    const prev = this.heroes[this.controlledIdx];
    if (prev) {
      prev.rig.selectRing.visible = false;
      prev.rig.root.visible = prev.alive;
    }
    this.controlledIdx = idx;
    this.yawSmoothed = target.yaw;
    this.pitchSmoothed = target.pitch;
    target.squash = 1.24;
    target.rig.selectRing.visible = true;
    target.rig.root.visible = this.cameraMode !== 'first';
    gameAudio.playSwitch();
    this.spawnRing(target.pos.x, target.pos.y + 0.14, target.pos.z, 0xfacc15, 3.0, 0.4);
    this.cb.onHeroSwitched?.(heroId, idx + 1);
    this.emitHud();
  }

  public cycleHero(): void {
    if (this.phase !== 'playing') return;
    for (let step = 1; step <= 4; step++) {
      const idx = (this.controlledIdx + step) % 4;
      if (this.heroes[idx]?.alive) {
        this.switchHero(this.heroes[idx].heroId);
        return;
      }
    }
  }

  public toggleAutoFire(): void {
    this.autoFire = !this.autoFire;
    this.emitHud();
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.emitHud();
  }

  public toggleMute(): void {
    gameAudio.setMuted(!gameAudio.muted);
    this.emitHud();
  }

  public playUiSwitch(): void {
    gameAudio.unlock();
    gameAudio.playSwitch();
  }

  public setBackgroundPaused(paused: boolean): void {
    if (this.backgroundPaused === paused) return;
    this.backgroundPaused = paused;
    if (!paused && !this.disposed) {
      this.lastFrameTime = performance.now();
      cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.timeoutId);
      this.scheduleNext(true);
    }
  }

  public triggerAbility(): void {
    if (this.phase !== 'playing') return;
    const h = this.heroes[this.controlledIdx];
    if (h && h.alive) this.activateAbility(h, true);
  }

  public triggerUltimate(): void {
    if (this.phase !== 'playing') return;
    const h = this.heroes[this.controlledIdx];
    if (h && h.alive) this.activateUltimate(h);
  }

  public setSensitivity(val: number): void {
    this.sensitivity = THREE.MathUtils.clamp(val, 0.35, 2.2);
    this.emitHud();
  }

  private showBanner(text: string, sub: string, color: string, duration = 2.0): void {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerColor = color;
    this.bannerTimer = duration;
  }

  public setMobileMove(x: number, y: number): void {
    this.mobileMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.mobileMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public addLookDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    const h = this.heroes[this.controlledIdx];
    if (!h) return;
    const sensBase = (this.cameraMode === 'first' ? 0.0044 : 0.0052) * this.sensitivity;
    const sens = sensBase * (1 - this.aimBlend * 0.54);
    h.yaw -= dx * sens;
    h.pitch = THREE.MathUtils.clamp(h.pitch - dy * sens, -0.58, 0.54);
  }

  public setMobileFire(down: boolean): void {
    this.mobileFire = down;
    if (down) gameAudio.unlock();
  }

  public setAiming(down: boolean): void {
    this.isAiming = down;
  }

  public triggerJump(): void {
    this.mobileJump = true;
    window.setTimeout(() => {
      this.mobileJump = false;
    }, 130);
  }

  public triggerReload(): void {
    const h = this.heroes[this.controlledIdx];
    if (h && h.alive) this.startReload(h);
  }

  public requestPointerLockSafe(): void {
    try {
      const el = this.renderer.domElement;
      if (document.pointerLockElement !== el && typeof el.requestPointerLock === 'function') {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Drag-to-aim fallback active
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.onMouseDown);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onContextMenu = (e: Event) => {
    e.preventDefault();
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.cb.onContextLost();
  };

  private onContextRestored = () => {
    if (!this.isSoftwareGl) this.renderer.compile(this.scene, this.camera);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    const key = e.key;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (this.phase === 'playing') {
      if (code === 'Digit1' || code === 'Numpad1' || key === '1') this.switchHero(this.blueSquadIds[0]);
      else if (code === 'Digit2' || code === 'Numpad2' || key === '2') this.switchHero(this.blueSquadIds[1]);
      else if (code === 'Digit3' || code === 'Numpad3' || key === '3') this.switchHero(this.blueSquadIds[2]);
      else if (code === 'Digit4' || code === 'Numpad4' || key === '4') this.switchHero(this.blueSquadIds[3]);
      else if (code === 'KeyQ') this.cycleHero();
      else if (code === 'KeyE') this.triggerAbility();
      else if (code === 'KeyU' || code === 'KeyC') this.triggerUltimate();
      else if (code === 'KeyR') this.startReload(this.heroes[this.controlledIdx]);
      else if (code === 'KeyF') this.toggleAutoFire();
      else if (code === 'KeyV') this.toggleCameraMode();
      else if (code === 'KeyM') this.toggleMute();
      else if (code === 'KeyP' || code === 'Escape') this.togglePause();
      else if (code === 'KeyB' || code === 'KeyX') this.returnToTitle();
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyZ') this.isAiming = true;
    } else if (this.phase === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || code === 'Enter') this.togglePause();
      else if (code === 'KeyB' || code === 'KeyX') this.returnToTitle();
      else if (code === 'KeyG') this.startMatch(this.heroes[this.controlledIdx]?.heroId ?? 'ranger', this.mode);
      else if (code === 'KeyM') this.toggleMute();
    } else if (this.phase === 'victory' || this.phase === 'defeat') {
      if (code === 'Enter' || code === 'KeyG') {
        this.startMatch(this.heroes[this.controlledIdx]?.heroId ?? 'ranger', this.mode);
      } else if (code === 'KeyB' || code === 'KeyX' || code === 'Escape') {
        this.returnToTitle();
      } else if (code === 'KeyM') {
        this.toggleMute();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyZ') {
      this.isAiming = false;
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    gameAudio.unlock();
    if (e.button === 0) {
      this.mouseDown = true;
      if (!this.pointerLocked) {
        this.requestPointerLockSafe();
        this.draggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    } else if (e.button === 2) {
      this.isAiming = true;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseDown = false;
      this.draggingLook = false;
    } else if (e.button === 2) {
      this.isAiming = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    const h = this.heroes[this.controlledIdx];
    if (!h) return;

    const baseSens = (this.cameraMode === 'first' ? 0.0022 : 0.0026) * this.sensitivity;
    const sens = baseSens * (1 - this.aimBlend * 0.54);
    if (this.pointerLocked) {
      h.yaw -= e.movementX * sens;
      h.pitch = THREE.MathUtils.clamp(h.pitch - e.movementY * sens, -0.58, 0.52);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      h.yaw -= dx * sens * 1.3;
      h.pitch = THREE.MathUtils.clamp(h.pitch - dy * sens * 1.2, -0.58, 0.52);
    }
  };

  private scheduleNext(first = false): void {
    if (this.disposed) return;
    if (first || !this.isSoftwareGl) {
      this.frameId = requestAnimationFrame(this.tick);
    } else {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.timeoutId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timeoutId = window.setTimeout(() => {
            if (!this.disposed) this.tick();
          }, 80);
        }
      };
      this.timeoutId = window.setTimeout(poll, 6);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    if (this.backgroundPaused && this.phase === 'title') {
      return;
    }
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) this.hitstopTimer -= dt;
      else this.updateSimulation(dt, true);
      this.updateCameraPlaying(dt);
    } else if (this.phase === 'title') {
      this.updateSimulation(dt, false);
      this.updateCameraTitle();
    } else {
      this.animateEnvironment(dt);
      this.updateParticles(dt);
      this.updateCameraEnd();
    }

    // Animate real sculpted PBR 3D hero rigs with full smooth-blended combat state machine
    for (const h of this.heroes) {
      if (h.alive && h.rig.root.visible) {
        h.rig.root.rotation.y = h.yaw;
        updateHeroBillboard(h.rig, h.pos, h.yaw, this.camera.position);
        const speed = Math.hypot(h.vel.x, h.vel.z);
        let animState: HeroAnimState = 'idle';
        if (this.phase === 'victory') animState = h.team === 'blue' ? 'victory' : 'defeat';
        else if (this.phase === 'defeat') animState = h.team === 'red' ? 'victory' : 'defeat';
        else if (h.hitFlash > 0.04) animState = 'hit';
        else if (h.floatTimer > 0 || h.dashTimer > 0) animState = 'ability';
        else if (!h.onGround) animState = h.vel.y > 0.4 ? 'jump' : 'fall';
        else if (h.reloading) animState = 'reload';
        else if (h.fireCooldown > 0.08) animState = 'shoot';
        else if (speed > 0.7) animState = 'run';
        animateFraggoHero3D(
          h.rig.sculpted,
          this.elapsed,
          animState,
          Math.min(1.4, speed / 9.5),
          dt
        );
        const flashOn = h.fireCooldown > Math.max(0.055, HERO_SPECS[h.heroId].fireRate > 0 ? 1 / HERO_SPECS[h.heroId].fireRate - 0.068 : 0.08);
        h.rig.sculpted.muzzleFlash.visible = flashOn;
        h.rig.spritePivot.position.y = h.floatTimer > 0 ? 0.35 + Math.sin(this.elapsed * 4.5) * 0.14 : 0;
        h.rig.spritePivot.scale.set(1, 1, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.phase === 'playing') {
      this.hudEmitTimer += dt;
      this.markerEmitTimer += dt;
      if (this.hudEmitTimer >= 0.06) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
      if (this.markerEmitTimer >= 0.04) {
        this.markerEmitTimer = 0;
        this.emitMarkers();
      }
    }

    this.scheduleNext(false);
  };

  private animateEnvironment(dt: number): void {
    this.assets.seaTex.offset.x += dt * 0.015;
    this.assets.seaTex.offset.y += dt * 0.009;
    this.assets.ledRibbonTex.offset.x += dt * 0.08;
    this.seaMesh.position.y = -9.5 + Math.sin(this.elapsed * 0.7) * 0.16;
    this.dustPoints.rotation.y += dt * 0.02;

    // Gentle stadium banner sway
    for (let i = 0; i < this.banners.length; i++) {
      this.banners[i].rotation.x = Math.sin(this.elapsed * 1.9 + i * 1.3) * 0.08;
    }

    // Muzzle PointLight fade
    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      this.muzzleLight.intensity = Math.max(0, (this.muzzleLightTimer / 0.07) * 4.8);
    } else {
      this.muzzleLight.intensity = 0;
    }

    for (let i = 0; i < this.jumpPadRings.length; i++) {
      const s = 0.92 + Math.sin(this.elapsed * 5 + i) * 0.14;
      this.jumpPadRings[i].scale.setScalar(s);
    }

    for (const pk of this.pickups) {
      if (!pk.active) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.active = true;
          pk.mesh.visible = true;
          this.spawnRing(pk.pos.x, pk.pos.y + 0.12, pk.pos.z, pk.kind === 'med' ? 0x10b981 : 0xfacc15, 2.0, 0.35);
        }
      } else {
        const icon = pk.mesh.getObjectByName('pickupIcon');
        if (icon) {
          icon.rotation.y += dt * 2.1;
          icon.position.y = 1.2 + Math.sin(this.elapsed * 3.4) * 0.18;
        }
      }
    }
  }

  private updateSimulation(dt: number, isMatch: boolean): void {
    this.animateEnvironment(dt);
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 12, dt);
    this.shotKick = THREE.MathUtils.damp(this.shotKick, 0, 16, dt);
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 13, dt);
    if (this.hitIndicatorAlpha > 0) this.hitIndicatorAlpha = Math.max(0, this.hitIndicatorAlpha - dt * 1.45);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = '';
        this.bannerSub = '';
      }
    }
    if (this.multiKillTimer > 0) {
      this.multiKillTimer -= dt;
      if (this.multiKillTimer <= 0) this.multiKillCount = 0;
    }
    if (this.ultimateActiveTimer > 0) this.ultimateActiveTimer = Math.max(0, this.ultimateActiveTimer - dt);
    if (isMatch) {
      this.ultimateCharge = Math.min(100, this.ultimateCharge + dt * 3.0);
    }

    if (isMatch) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.finishMatch(this.blueScore >= this.redScore ? 'victory' : 'defeat');
        return;
      }
    }

    for (let i = 0; i < this.heroes.length; i++) {
      const h = this.heroes[i];
      const isPlayer = isMatch && i === this.controlledIdx;
      this.updateHero(h, dt, isPlayer, isMatch);
    }

    // Character-vs-Character elastic shoulder-bump separation physics
    for (let i = 0; i < this.heroes.length; i++) {
      const a = this.heroes[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.heroes.length; j++) {
        const b = this.heroes[j];
        if (!b.alive) continue;
        if (Math.abs(a.pos.y - b.pos.y) > 2.2) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        const minDist = 1.55;
        if (dist > 0.001 && dist < minDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;
          a.pos.x -= nx * overlap;
          a.pos.z -= nz * overlap;
          b.pos.x += nx * overlap;
          b.pos.z += nz * overlap;
          a.vel.x -= nx * 2.5;
          a.vel.z -= nz * 2.5;
          b.vel.x += nx * 2.5;
          b.vel.z += nz * 2.5;
        }
      }
    }

    // Auto-switch if player's active card died
    if (isMatch && !this.heroes[this.controlledIdx].alive) {
      const nextAlive = this.heroes.findIndex((x) => x.team === 'blue' && x.alive);
      if (nextAlive >= 0) {
        this.controlledIdx = nextAlive;
        const nh = this.heroes[nextAlive];
        this.yawSmoothed = nh.yaw;
        this.pitchSmoothed = nh.pitch;
        nh.squash = 1.24;
        gameAudio.playSwitch();
        this.spawnRing(nh.pos.x, nh.pos.y + 0.14, nh.pos.z, 0xfacc15, 2.8, 0.36);
      }
    }

    this.updatePhysicsProps(dt);

    for (const s of this.structures) {
      this.updateStructure(s, dt, isMatch);
    }

    this.updateProjectiles(dt, isMatch);
    this.updatePuddles(dt, isMatch);
    this.updateTurretsAndTraps(dt, isMatch);
    this.updateParticles(dt);

    const cutoff = this.elapsed - 6.5;
    if (this.killFeed.length > 0 && this.killFeed[0].timestamp < cutoff) {
      this.killFeed = this.killFeed.filter((k) => k.timestamp >= cutoff);
    }
  }

  private updatePhysicsProps(dt: number): void {
    for (const p of this.props) {
      // Gravity & damping
      p.vel.y -= 26 * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.vel.x *= Math.pow(0.28, dt);
      p.vel.z *= Math.pow(0.28, dt);
      p.angVel.multiplyScalar(Math.pow(0.32, dt));

      // Floor bounce with restitution
      const floorY = this.groundHeightAt(p.pos.x, p.pos.z, p.pos.y) + 0.7;
      if (p.pos.y < floorY) {
        p.pos.y = floorY;
        if (Math.abs(p.vel.y) > 1.8) {
          p.vel.y = -p.vel.y * 0.48;
          gameAudio.playBounce();
        } else {
          p.vel.y = 0;
        }
      }

      // Arena walls bounce
      const boundX = ARENA_HALF_W - p.radius;
      const boundZ = ARENA_HALF_L - p.radius;
      if (p.pos.x < -boundX || p.pos.x > boundX) {
        p.pos.x = THREE.MathUtils.clamp(p.pos.x, -boundX, boundX);
        p.vel.x = -p.vel.x * 0.6;
      }
      if (p.pos.z < -boundZ || p.pos.z > boundZ) {
        p.pos.z = THREE.MathUtils.clamp(p.pos.z, -boundZ, boundZ);
        p.vel.z = -p.vel.z * 0.6;
      }

      // Hero kick collision!
      for (const h of this.heroes) {
        if (!h.alive) continue;
        const dx = p.pos.x - h.pos.x;
        const dz = p.pos.z - h.pos.z;
        const dist = Math.hypot(dx, dz);
        const minDist = p.radius + 0.8;
        if (dist > 0.001 && dist < minDist && Math.abs(p.pos.y - (h.pos.y + 0.7)) < 1.3) {
          const nx = dx / dist;
          const nz = dz / dist;
          p.pos.x += nx * (minDist - dist);
          p.pos.z += nz * (minDist - dist);
          const impact = 6 + Math.hypot(h.vel.x, h.vel.z) * 0.9;
          p.vel.x += nx * impact;
          p.vel.z += nz * impact;
          p.vel.y = Math.max(p.vel.y, 3.2);
          p.angVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
        }
      }

      p.mesh.position.copy(p.pos);
      p.mesh.rotation.x += p.angVel.x * dt;
      p.mesh.rotation.y += p.angVel.y * dt;
      p.mesh.rotation.z += p.angVel.z * dt;
    }
  }

  private updateHero(h: HeroEntity, dt: number, isPlayer: boolean, isMatch: boolean): void {
    const spec = HERO_SPECS[h.heroId];

    if (!h.alive) {
      h.rig.root.visible = false;
      if (this.duelRemoteMode === 'network' && !isPlayer) return;
      h.respawnTimer -= dt;
      if (h.respawnTimer <= 0) this.respawnHero(h);
      return;
    }

    // In network 1v1, remote hero position/rotation is driven by peer packets
    if (this.duelRemoteMode === 'network' && !isPlayer) {
      h.rig.root.visible = h.alive;
      h.rig.selectRing.visible = false;
      h.rig.root.position.copy(h.pos);
      h.rig.root.rotation.y = h.yaw;
      if (h.hitFlash > 0) {
        h.hitFlash -= dt;
        setHeroHitFlash(h.rig.sculpted, Math.max(0, Math.min(1, h.hitFlash * 6)));
      } else {
        setHeroHitFlash(h.rig.sculpted, 0);
      }
      h.walkCycle += dt * 4.5;
      animateFraggoHero3D(h.rig.sculpted, h.walkCycle, 'idle', 0.4, dt);
      return;
    }

    h.rig.root.visible = !(isPlayer && this.cameraMode === 'first');
    h.rig.selectRing.visible = isPlayer;
    h.rig.overchargeAura.visible = h.overchargeTimer > 0 || h.armorTimer > 0;

    h.fireCooldown = Math.max(0, h.fireCooldown - dt);
    h.abilityCooldown = Math.max(0, h.abilityCooldown - dt);
    h.floatTimer = Math.max(0, h.floatTimer - dt);
    h.overchargeTimer = Math.max(0, h.overchargeTimer - dt);
    h.armorTimer = Math.max(0, h.armorTimer - dt);

    if (h.hitFlash > 0) {
      h.hitFlash -= dt;
      setHeroHitFlash(h.rig.sculpted, Math.max(0, Math.min(1, h.hitFlash * 6)));
    } else {
      setHeroHitFlash(h.rig.sculpted, 0);
    }

    if (h.reloading) {
      h.reloadTimer -= dt;
      if (h.reloadTimer <= 0) {
        h.reloading = false;
        h.ammo = spec.magSize;
      }
    }

    // Slow check if standing in enemy toxic slime puddle
    let speedMult = h.overchargeTimer > 0 ? 1.28 : 1.0;
    for (const pd of this.puddles) {
      if (pd.team !== h.team && Math.hypot(h.pos.x - pd.pos.x, h.pos.z - pd.pos.z) <= pd.radius && Math.abs(h.pos.y - pd.pos.y) < 1.2) {
        speedMult *= 0.68;
      }
    }

    const moveSpeed = spec.speed * speedMult;
    let wantsFire = false;
    let wantsJump = false;

    if (isPlayer) {
      const frozen = this.inputFrozen;
      let fwd = frozen ? 0 : -this.mobileMoveY;
      let strafe = frozen ? 0 : this.mobileMoveX;
      if (!frozen) {
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
      }
      wantsJump = !frozen && (this.keys.has('Space') || this.mobileJump);

      _vDir.set(-Math.sin(h.yaw), 0, -Math.cos(h.yaw));
      _vRight.set(Math.cos(h.yaw), 0, -Math.sin(h.yaw));
      _vA.set(0, 0, 0).addScaledVector(_vDir, fwd).addScaledVector(_vRight, strafe);
      if (_vA.lengthSq() > 1) _vA.normalize();
      _vA.multiplyScalar(moveSpeed * (this.isAiming ? 0.72 : 1.0));

      const accel = h.onGround ? 15 : 6.5;
      h.vel.x = THREE.MathUtils.damp(h.vel.x, _vA.x, accel, dt);
      h.vel.z = THREE.MathUtils.damp(h.vel.z, _vA.z, accel, dt);

      // Subtle camera roll banking on strafe
      this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, -strafe * 0.025, 10, dt);

      // Dynamic lean tilt
      h.rig.spritePivot.rotation.z = THREE.MathUtils.damp(h.rig.spritePivot.rotation.z, -strafe * 0.07, 10, dt);

      this.targetLocked = !frozen && this.checkReticleOnEnemy(h);
      wantsFire = !frozen && (this.mouseDown || this.mobileFire || this.keys.has('KeyJ') || (this.autoFire && this.targetLocked));
    } else if (this.inputFrozen) {
      wantsFire = false;
      wantsJump = false;
      h.vel.x = 0;
      h.vel.z = 0;
    } else {
      const aiRes = this.computeAi(h, dt, moveSpeed);
      wantsFire = aiRes.wantsFire;
      wantsJump = aiRes.wantsJump;
      h.rig.spritePivot.rotation.z = THREE.MathUtils.damp(h.rig.spritePivot.rotation.z, -h.vel.x * 0.008, 8, dt);
    }

    if (h.dashTimer > 0) {
      h.dashTimer -= dt;
      h.vel.x = h.dashDir.x * 28;
      h.vel.z = h.dashDir.z * 28;
    }

    // Jump / Vlad Bat Float physics
    h.wasOnGround = h.onGround;
    if (h.floatTimer > 0) {
      const targetHover = 5.4 + Math.sin(this.elapsed * 4.5) * 0.45;
      h.vel.y = THREE.MathUtils.damp(h.vel.y, (targetHover - h.pos.y) * 4.5, 6, dt);
      h.onGround = false;
    } else {
      if (wantsJump && h.onGround) {
        h.vel.y = 11.8;
        h.onGround = false;
        h.squash = 1.24;
      }
      h.vel.y -= 28 * dt;
    }

    const r = 0.72;
    let nx = h.pos.x + h.vel.x * dt;
    let nz = h.pos.z + h.vel.z * dt;
    const ny = h.pos.y + h.vel.y * dt;

    nx = THREE.MathUtils.clamp(nx, -ARENA_HALF_W + r, ARENA_HALF_W - r);
    nz = THREE.MathUtils.clamp(nz, -ARENA_HALF_L + r, ARENA_HALF_L - r);

    for (const ob of ARENA_OBSTACLES) {
      if (h.pos.y >= ob.maxY - 0.18) continue;
      if (ob.walkableTop && this.isOnRampApproach(nx, nz, ob)) continue;
      if (nx + r > ob.minX && nx - r < ob.maxX && nz + r > ob.minZ && nz - r < ob.maxZ) {
        const penL = nx + r - ob.minX;
        const penR = ob.maxX - (nx - r);
        const penT = nz + r - ob.minZ;
        const penB = ob.maxZ - (nz - r);
        const m = Math.min(penL, penR, penT, penB);
        if (m === penL) nx = ob.minX - r;
        else if (m === penR) nx = ob.maxX + r;
        else if (m === penT) nz = ob.minZ - r;
        else nz = ob.maxZ + r;
      }
    }

    for (const s of this.structures) {
      if (!s.alive) continue;
      const dx = nx - s.pos.x;
      const dz = nz - s.pos.z;
      const dist = Math.hypot(dx, dz);
      const minDist = s.radius + r * 0.85;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) / dist;
        nx += dx * push;
        nz += dz * push;
      }
    }

    const groundY = this.groundHeightAt(nx, nz, h.pos.y);
    if (ny <= groundY) {
      if (!h.wasOnGround && h.vel.y < -6) {
        h.squash = 0.78; // crisp landing squash!
      }
      h.pos.y = groundY;
      h.vel.y = 0;
      h.onGround = true;
    } else {
      h.pos.y = ny;
      h.onGround = false;
    }

    h.pos.x = nx;
    h.pos.z = nz;

    // Jump pads launch physics
    for (const jp of ARENA_JUMP_PADS) {
      if (h.pos.y <= 0.5 && Math.hypot(h.pos.x - jp.x, h.pos.z - jp.z) <= jp.radius) {
        h.vel.y = jp.boostY;
        h.onGround = false;
        h.squash = 1.32;
        this.spawnRing(jp.x, 0.28, jp.z, 0xfacc15, 3.0, 0.36);
        if (isPlayer) gameAudio.playJumpPad();
      }
    }

    // Pickups
    for (const pk of this.pickups) {
      if (!pk.active) continue;
      if (Math.hypot(h.pos.x - pk.pos.x, h.pos.z - pk.pos.z) < 2.0 && Math.abs(h.pos.y - pk.pos.y) < 1.9) {
        if (pk.kind === 'med' && h.hp < h.maxHp) {
          h.hp = Math.min(h.maxHp, h.hp + 160);
          pk.active = false;
          pk.respawnTimer = 10.5;
          pk.mesh.visible = false;
          this.spawnRing(pk.pos.x, pk.pos.y + 0.14, pk.pos.z, 0x22c55e, 2.4, 0.35);
          if (isPlayer) gameAudio.playPickup();
        } else if (pk.kind === 'overcharge') {
          h.overchargeTimer = 8.0;
          pk.active = false;
          pk.respawnTimer = 15;
          pk.mesh.visible = false;
          this.spawnRing(pk.pos.x, pk.pos.y + 0.14, pk.pos.z, 0xfacc15, 2.8, 0.4);
          if (isPlayer) gameAudio.playPickup();
        }
      }
    }

    // Fire gun!
    if (wantsFire && !h.reloading && h.fireCooldown <= 0) {
      this.fireWeapon(h, isPlayer, isMatch);
    }

    // Keep real 3D character root planted with smooth squash/stretch
    h.rig.root.position.copy(h.pos);
    h.squash = THREE.MathUtils.damp(h.squash, 1, 14, dt);
    const invSq = 1 / Math.sqrt(Math.max(0.55, h.squash));
    h.rig.spritePivot.scale.set(invSq, h.squash, invSq);

    // Keep ground shadow anchored flush to terrain below even when jumping/floating
    const shScale = THREE.MathUtils.clamp(1 - (h.pos.y - groundY) * 0.08, 0.42, 1.0);
    h.rig.shadowMesh.position.y = groundY - h.pos.y + 0.03;
    h.rig.shadowMesh.scale.setScalar(shScale);
    h.rig.teamRing.position.y = groundY - h.pos.y + 0.05;
    h.rig.selectRing.position.y = groundY - h.pos.y + 0.065;
    h.rig.overchargeAura.position.y = groundY - h.pos.y + 0.08;
  }

  private computeAi(h: HeroEntity, dt: number, moveSpeed: number): { wantsFire: boolean; wantsJump: boolean } {
    const spec = HERO_SPECS[h.heroId];
    const enemyTeam: Team = h.team === 'blue' ? 'red' : 'blue';

    let targetPos: THREE.Vector3 | null = null;
    let bestScore = Infinity;

    for (const e of this.heroes) {
      if (e.team !== enemyTeam || !e.alive) continue;
      const d = h.pos.distanceTo(e.pos);
      if (d < 42 && d < bestScore) {
        bestScore = d;
        targetPos = e.pos;
      }
    }

    let objStruct: StructureEntity | null = null;
    let objDist = Infinity;
    const enemyBunkersAlive = this.structures.some((s) => s.team === enemyTeam && s.kind === 'bunker' && s.alive);
    for (const s of this.structures) {
      if (s.team !== enemyTeam || !s.alive) continue;
      if (s.kind === 'core' && enemyBunkersAlive) continue;
      const d = h.pos.distanceTo(s.pos);
      if (d < objDist) {
        objDist = d;
        objStruct = s;
      }
    }

    if (!targetPos && objStruct) targetPos = objStruct.pos;

    h.aiThinkTimer -= dt;
    h.strafeTimer -= dt;
    if (h.strafeTimer <= 0) {
      h.strafeTimer = 1.1 + Math.random() * 1.4;
      h.strafeSign *= -1;
    }

    if (h.aiThinkTimer <= 0) {
      h.aiThinkTimer = 0.55 + Math.random() * 0.35;
      if (h.hp < h.maxHp * 0.42) {
        let bestMed: PickupEntity | null = null;
        let bestMedD = 26;
        for (const pk of this.pickups) {
          if (pk.kind !== 'med' || !pk.active) continue;
          const d = h.pos.distanceTo(pk.pos);
          if (d < bestMedD) {
            bestMedD = d;
            bestMed = pk;
          }
        }
        if (bestMed) h.aiTargetPos.copy(bestMed.pos);
        else if (objStruct) h.aiTargetPos.copy(objStruct.pos);
      } else if (objStruct) {
        h.aiTargetPos.set(
          objStruct.pos.x + (Math.random() - 0.5) * 6,
          0,
          objStruct.pos.z + (h.team === 'blue' ? 9 : -9)
        );
      } else {
        h.aiTargetPos.set(h.laneX, 0, h.team === 'blue' ? -28 : 28);
      }
    }

    _vA.subVectors(h.aiTargetPos, h.pos);
    _vA.y = 0;
    const distToGoal = _vA.length();
    if (distToGoal > 1) _vA.normalize();

    let desiredX = _vA.x;
    let desiredZ = _vA.z;
    let wantsFire = false;
    let wantsJump = false;

    if (targetPos) {
      const dx = targetPos.x - h.pos.x;
      const dy = targetPos.y + 1.2 - (h.pos.y + 1.4);
      const dz = targetPos.z - h.pos.z;
      const dist = Math.hypot(dx, dz);
      const desiredYaw = Math.atan2(-dx, -dz);
      const diffYaw = Math.atan2(Math.sin(desiredYaw - h.yaw), Math.cos(desiredYaw - h.yaw));
      h.yaw += diffYaw * Math.min(1, dt * 6.5);
      h.pitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.max(1, dist)), -0.45, 0.45);

      const hasLos = this.hasLineOfSight(h.pos, targetPos);
      if (dist < spec.range * 0.92 && Math.abs(diffYaw) < 0.25 && hasLos) {
        wantsFire = true;
      }

      const prefRange = h.heroId === 'titan' ? 12 : h.heroId === 'vex' ? 32 : h.heroId === 'ranger' ? 18 : 22;
      if (dist < prefRange && hasLos) {
        const rightX = Math.cos(h.yaw) * h.strafeSign;
        const rightZ = -Math.sin(h.yaw) * h.strafeSign;
        desiredX = rightX * 0.85 - (dx / Math.max(1, dist)) * 0.18;
        desiredZ = rightZ * 0.85 - (dz / Math.max(1, dist)) * 0.18;
      }

      if (h.abilityCooldown <= 0 && hasLos && dist < 26 && Math.random() < dt * 0.42) {
        this.activateAbility(h, false);
      }
    } else if (distToGoal > 1) {
      const desiredYaw = Math.atan2(-_vA.x, -_vA.z);
      const diffYaw = Math.atan2(Math.sin(desiredYaw - h.yaw), Math.cos(desiredYaw - h.yaw));
      h.yaw += diffYaw * Math.min(1, dt * 5.0);
    }

    h.stuckTimer += dt;
    if (h.stuckTimer > 0.7) {
      if (h.pos.distanceTo(h.lastCheckPos) < 1.1) {
        h.strafeSign *= -1;
        h.aiTargetPos.x = THREE.MathUtils.clamp(h.pos.x + h.strafeSign * 10, -24, 24);
        wantsJump = Math.random() < 0.42;
      }
      h.lastCheckPos.copy(h.pos);
      h.stuckTimer = 0;
    }

    h.vel.x = THREE.MathUtils.damp(h.vel.x, desiredX * moveSpeed * 0.86, 9, dt);
    h.vel.z = THREE.MathUtils.damp(h.vel.z, desiredZ * moveSpeed * 0.86, 9, dt);

    return { wantsFire, wantsJump };
  }

  private activateAbility(h: HeroEntity, isPlayer: boolean): void {
    const spec = HERO_SPECS[h.heroId];
    if (h.abilityCooldown > 0) return;
    h.abilityCooldown = spec.abilityCooldown;
    if (isPlayer) gameAudio.playAbility();

    const dmgBoost = this.getDmgBoost(h);

    if (h.heroId === 'longshot') {
      // Piercing Lock: cyan rail bolt slices straight through enemies
      this.fireShot(h, Math.round(112 * dmgBoost), 0.0, 136, 0x38bdf8, true, isPlayer, true);
      if (isPlayer) {
        this.cameraShake = 0.42;
        this.shotKick = 1.0;
      }
    } else if (h.heroId === 'drcrow') {
      // Toxic Flask: volatile purple alchemy blast & knockback
      this.spawnBurst(h.pos.x, h.pos.y + 1.0, h.pos.z, 0xd946ef, 26, 13);
      this.spawnRing(h.pos.x, h.pos.y + 0.22, h.pos.z, 0xa855f7, 10.5, 0.56);
      for (const enemy of this.heroes) {
        if (enemy.team === h.team || !enemy.alive) continue;
        if (enemy.pos.distanceTo(h.pos) < 11.5) {
          this.damageHero(enemy, Math.round(68 * dmgBoost), h, true, isPlayer);
          _vB.subVectors(enemy.pos, h.pos).setY(0).normalize();
          enemy.vel.addScaledVector(_vB, 14);
          enemy.vel.y = 5.5;
        }
      }
      if (isPlayer) this.cameraShake = 0.34;
    } else if (h.heroId === 'andrometa') {
      // Phase Surge: swift forward dash + heal
      h.dashDir.set(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)).normalize();
      h.dashTimer = 0.26;
      h.hp = Math.min(h.maxHp, h.hp + 105);
      h.squash = 1.24;
      this.spawnBurst(h.pos.x, h.pos.y + 1.0, h.pos.z, 0xf43f8e, 18, 10);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0x38bdf8, 4.0, 0.42);
      if (isPlayer) this.cameraShake = 0.24;
    } else if (h.heroId === 'ronin') {
      // Blade Gale: armored katana slash wave knocking back enemies
      h.armorTimer = Math.max(h.armorTimer, 3.0);
      h.dashDir.set(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)).normalize();
      h.dashTimer = 0.2;
      this.spawnBurst(h.pos.x, h.pos.y + 0.9, h.pos.z, 0xef4444, 24, 14);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0xeab308, 9.2, 0.52);
      for (const enemy of this.heroes) {
        if (enemy.team === h.team || !enemy.alive) continue;
        if (enemy.pos.distanceTo(h.pos) < 10.5) {
          this.damageHero(enemy, Math.round(84 * dmgBoost), h, true, isPlayer);
          _vB.subVectors(enemy.pos, h.pos).setY(0).normalize();
          enemy.vel.addScaledVector(_vB, 18);
          enemy.vel.y = 7.5;
        }
      }
      if (isPlayer) this.cameraShake = 0.44;
    } else if (h.heroId === 'ranger') {
      // Flame Dash: forward fiery burst + heal 35 HP!
      h.dashDir.set(-Math.sin(h.yaw), 0, -Math.cos(h.yaw)).normalize();
      h.dashTimer = 0.28;
      h.hp = Math.min(h.maxHp, h.hp + 90);
      h.squash = 1.25;
      this.spawnBurst(h.pos.x, h.pos.y + 1.0, h.pos.z, 0xf97316, 18, 10);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0xfacc15, 3.6, 0.38);
      if (isPlayer) this.cameraShake = 0.26;
    } else if (h.heroId === 'titan') {
      // Shield Smash: iron armor + forward seismic slam!
      h.armorTimer = Math.max(h.armorTimer, 3.6);
      h.vel.y = Math.max(h.vel.y, 7.2);
      this.spawnBurst(h.pos.x, h.pos.y + 0.35, h.pos.z, 0xef4444, 24, 13);
      this.spawnSmoke(h.pos.x, h.pos.y + 0.3, h.pos.z, 6);
      this.spawnRing(h.pos.x, h.pos.y + 0.16, h.pos.z, 0xf97316, 8.6, 0.54);
      for (const enemy of this.heroes) {
        if (enemy.team === h.team || !enemy.alive) continue;
        if (enemy.pos.distanceTo(h.pos) < 9.5) {
          this.damageHero(enemy, Math.round(78 * dmgBoost), h, false, isPlayer);
          _vB.subVectors(enemy.pos, h.pos).setY(0).normalize();
          enemy.vel.addScaledVector(_vB, 19);
          enemy.vel.y = 8.5;
        }
      }
      if (isPlayer) {
        this.cameraShake = 0.52;
        gameAudio.playExplosion(false);
      }
    } else if (h.heroId === 'vex') {
      // Tactical Scope: massive violet piercing rail shot straight through cover!
      this.fireShot(h, Math.round(108 * dmgBoost), 0.0, 130, 0xc084fc, true, isPlayer, true);
      if (isPlayer) {
        this.cameraShake = 0.45;
        this.shotKick = 1.0;
      }
    } else if (h.heroId === 'luna') {
      // Healing Drone: emits glowing cyan recovery wave healing nearby teammates!
      for (const ally of this.heroes) {
        if (ally.team !== h.team || !ally.alive) continue;
        if (ally.pos.distanceTo(h.pos) < 18) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 145);
          ally.overchargeTimer = Math.max(ally.overchargeTimer, 2.8);
          this.spawnRing(ally.pos.x, ally.pos.y + 0.16, ally.pos.z, 0x22d3ee, 2.9, 0.48);
        }
      }
      this.spawnBurst(h.pos.x, h.pos.y + 1.5, h.pos.z, 0x67e8f9, 20, 9);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0x22d3ee, 9.0, 0.55);
      if (isPlayer) this.cameraShake = 0.2;
    } else if (h.heroId === 'bolt') {
      // EMP Blast: electric-blue shockwave damaging & pushing back enemies!
      this.spawnBurst(h.pos.x, h.pos.y + 1.0, h.pos.z, 0x38bdf8, 24, 12);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0x38bdf8, 10.5, 0.5);
      this.spawnRing(h.pos.x, h.pos.y + 0.35, h.pos.z, 0x60a5fa, 8.0, 0.42);
      for (const enemy of this.heroes) {
        if (enemy.team === h.team || !enemy.alive) continue;
        if (enemy.pos.distanceTo(h.pos) < 11) {
          this.damageHero(enemy, Math.round(62 * dmgBoost), h, true, isPlayer);
          _vB.subVectors(enemy.pos, h.pos).setY(0).normalize();
          enemy.vel.addScaledVector(_vB, 14);
          enemy.vel.y = 5.0;
        }
      }
      if (isPlayer) this.cameraShake = 0.36;
    } else {
      // DRAKE — Deployable Turret + Combat Shock Trap!
      const fwdX = -Math.sin(h.yaw);
      const fwdZ = -Math.cos(h.yaw);
      this.spawnDeployableTurret(h, h.pos.x + fwdX * 2.8, h.pos.z + fwdZ * 2.8, Math.round(18 * dmgBoost));
      this.spawnCombatTrap(h, h.pos.x + fwdX * 4.5, h.pos.z + fwdZ * 4.5, Math.round(58 * dmgBoost));
      this.spawnBurst(h.pos.x + fwdX * 2.8, h.pos.y + 0.6, h.pos.z + fwdZ * 2.8, 0xa855f7, 16, 8);
      if (isPlayer) this.cameraShake = 0.24;
    }
  }

  private activateUltimate(h: HeroEntity): void {
    if (this.ultimateCharge < 100) return;
    const spec = HERO_SPECS[h.heroId];
    this.ultimateCharge = 0;
    this.ultimateActiveTimer = 5.0;
    gameAudio.playUltimate();
    this.showBanner(spec.ultimateName.toUpperCase(), `${spec.name.toUpperCase()} ULTIMATE`, spec.accentHex, 2.2);
    const dmgBoost = this.getDmgBoost(h);
    this.cameraShake = Math.max(this.cameraShake, 0.48);

    if (h.heroId === 'longshot') {
      for (const ang of [-0.09, 0, 0.09]) {
        const origYaw = h.yaw;
        h.yaw += ang;
        this.fireShot(h, Math.round(126 * dmgBoost), 0.0, 140, 0x38bdf8, true, true, true);
        h.yaw = origYaw;
      }
      this.recoilPitch += 0.065;
      this.shotKick = 1.0;
    } else if (h.heroId === 'drcrow') {
      h.hp = Math.min(h.maxHp, h.hp + 140);
      this.spawnRing(h.pos.x, h.pos.y + 0.22, h.pos.z, 0xd946ef, 15.0, 0.72);
      this.spawnBurst(h.pos.x, h.pos.y + 1.3, h.pos.z, 0xa855f7, 32, 15);
      for (const e of this.heroes) {
        if (e.team !== h.team && e.alive && e.pos.distanceTo(h.pos) < 15.0) {
          this.damageHero(e, Math.round(98 * dmgBoost), h, true, true);
          _vB.subVectors(e.pos, h.pos).setY(0).normalize();
          e.vel.addScaledVector(_vB, 16);
          e.vel.y = 7.2;
        }
      }
    } else if (h.heroId === 'andrometa') {
      h.overchargeTimer = 5.4;
      h.hp = Math.min(h.maxHp, h.hp + 160);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0xf43f8e, 8.5, 0.56);
      this.spawnBurst(h.pos.x, h.pos.y + 1.2, h.pos.z, 0x38bdf8, 28, 13);
    } else if (h.heroId === 'ronin') {
      h.armorTimer = 5.4;
      h.hp = Math.min(h.maxHp, h.hp + 185);
      this.spawnBurst(h.pos.x, h.pos.y + 0.5, h.pos.z, 0xef4444, 34, 16);
      this.spawnRing(h.pos.x, h.pos.y + 0.22, h.pos.z, 0xeab308, 13.5, 0.64);
      for (const e of this.heroes) {
        if (e.team !== h.team && e.alive && e.pos.distanceTo(h.pos) < 14.0) {
          this.damageHero(e, Math.round(128 * dmgBoost), h, true, true);
          _vB.subVectors(e.pos, h.pos).setY(0).normalize();
          e.vel.addScaledVector(_vB, 22);
          e.vel.y = 9.5;
        }
      }
      gameAudio.playExplosion(true);
    } else if (h.heroId === 'ranger') {
      h.overchargeTimer = 5.2;
      h.hp = Math.min(h.maxHp, h.hp + 150);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0xf97316, 7.2, 0.55);
      this.spawnBurst(h.pos.x, h.pos.y + 1.2, h.pos.z, 0xfacc15, 26, 13);
    } else if (h.heroId === 'titan') {
      h.armorTimer = 5.8;
      h.hp = Math.min(h.maxHp, h.hp + 200);
      this.spawnBurst(h.pos.x, h.pos.y + 0.5, h.pos.z, 0xef4444, 34, 16);
      this.spawnSmoke(h.pos.x, h.pos.y + 0.4, h.pos.z, 8);
      this.spawnRing(h.pos.x, h.pos.y + 0.2, h.pos.z, 0xf97316, 13.0, 0.65);
      for (const e of this.heroes) {
        if (e.team !== h.team && e.alive && e.pos.distanceTo(h.pos) < 13.5) {
          this.damageHero(e, Math.round(125 * dmgBoost), h, true, true);
          _vB.subVectors(e.pos, h.pos).setY(0).normalize();
          e.vel.addScaledVector(_vB, 22);
          e.vel.y = 10.5;
        }
      }
      gameAudio.playExplosion(true);
    } else if (h.heroId === 'vex') {
      for (const ang of [-0.11, 0, 0.11]) {
        const origYaw = h.yaw;
        h.yaw += ang;
        this.fireShot(h, Math.round(120 * dmgBoost), 0.0, 135, 0xc084fc, true, true, true);
        h.yaw = origYaw;
      }
      this.recoilPitch += 0.07;
      this.shotKick = 1.0;
    } else if (h.heroId === 'luna') {
      this.spawnRing(h.pos.x, h.pos.y + 0.22, h.pos.z, 0x22d3ee, 18, 0.78);
      this.spawnBurst(h.pos.x, h.pos.y + 1.4, h.pos.z, 0x67e8f9, 28, 12);
      for (const ally of this.heroes) {
        if (ally.team === h.team && ally.alive) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 250);
          ally.overchargeTimer = Math.max(ally.overchargeTimer, 4.5);
          this.spawnRing(ally.pos.x, ally.pos.y + 0.2, ally.pos.z, 0x22d3ee, 3.2, 0.52);
        }
      }
    } else if (h.heroId === 'bolt') {
      h.overchargeTimer = 5.0;
      this.spawnRing(h.pos.x, h.pos.y + 0.22, h.pos.z, 0x38bdf8, 15.5, 0.7);
      this.spawnBurst(h.pos.x, h.pos.y + 1.3, h.pos.z, 0x60a5fa, 30, 14);
      for (const e of this.heroes) {
        if (e.team !== h.team && e.alive && e.pos.distanceTo(h.pos) < 15.5) {
          this.damageHero(e, Math.round(92 * dmgBoost), h, true, true);
          _vB.subVectors(e.pos, h.pos).setY(0).normalize();
          e.vel.addScaledVector(_vB, 17);
          e.vel.y = 7.0;
        }
      }
    } else {
      // DRAKE Apex Arsenal: twin overcharged sentry turrets + 3 shock traps!
      const rightX = Math.cos(h.yaw);
      const rightZ = -Math.sin(h.yaw);
      const fwdX = -Math.sin(h.yaw);
      const fwdZ = -Math.cos(h.yaw);
      this.spawnDeployableTurret(h, h.pos.x + fwdX * 3.0 + rightX * 2.2, h.pos.z + fwdZ * 3.0 + rightZ * 2.2, Math.round(24 * dmgBoost));
      this.spawnDeployableTurret(h, h.pos.x + fwdX * 3.0 - rightX * 2.2, h.pos.z + fwdZ * 3.0 - rightZ * 2.2, Math.round(24 * dmgBoost));
      for (const off of [-3.5, 0, 3.5]) {
        this.spawnCombatTrap(h, h.pos.x + fwdX * 5.0 + rightX * off, h.pos.z + fwdZ * 5.0 + rightZ * off, Math.round(72 * dmgBoost));
      }
      this.spawnRing(h.pos.x, h.pos.y + 0.22, h.pos.z, 0xa855f7, 9.5, 0.6);
    }
    this.emitHud();
  }

  private spawnDeployableTurret(owner: HeroEntity, x: number, z: number, damage: number): void {
    const cx = THREE.MathUtils.clamp(x, -ARENA_HALF_W + 2, ARENA_HALF_W - 2);
    const cz = THREE.MathUtils.clamp(z, -ARENA_HALF_L + 2, ARENA_HALF_L - 2);
    const gy = this.groundHeightAt(cx, cz, owner.pos.y + 0.5);

    const group = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: owner.team === 'blue' ? 0xa855f7 : 0xf43f5e,
      emissive: owner.team === 'blue' ? 0x7e22ce : 0xbe123c,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.55, 8), darkMat);
    base.position.y = 0.28;
    group.add(base);
    const head = new THREE.Group();
    head.position.y = 0.78;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.66), darkMat);
    head.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.78, 8), darkMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.55);
    head.add(barrel);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), trimMat);
    eye.position.set(0, 0.14, 0.33);
    head.add(eye);
    group.add(head);
    group.position.set(cx, gy, cz);
    this.scene.add(group);
    this.spawnRing(cx, gy + 0.14, cz, owner.team === 'blue' ? 0xa855f7 : 0xf43f5e, 2.2, 0.35);

    this.turrets.push({
      team: owner.team,
      ownerId: owner.id,
      pos: new THREE.Vector3(cx, gy, cz),
      mesh: group,
      head,
      life: 14.0,
      fireCooldown: 0.35,
      damage,
    });
  }

  private spawnCombatTrap(owner: HeroEntity, x: number, z: number, damage: number): void {
    const cx = THREE.MathUtils.clamp(x, -ARENA_HALF_W + 2, ARENA_HALF_W - 2);
    const cz = THREE.MathUtils.clamp(z, -ARENA_HALF_L + 2, ARENA_HALF_L - 2);
    const gy = this.groundHeightAt(cx, cz, owner.pos.y + 0.5);

    const group = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.7 })
    );
    disc.position.y = 0.08;
    group.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.06, 6, 16),
      new THREE.MeshBasicMaterial({ color: owner.team === 'blue' ? 0xe879f9 : 0xfb7185 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.16;
    group.add(ring);
    group.position.set(cx, gy, cz);
    this.scene.add(group);

    this.traps.push({
      team: owner.team,
      ownerId: owner.id,
      pos: new THREE.Vector3(cx, gy, cz),
      mesh: group,
      life: 20.0,
      damage,
    });
  }

  private updateTurretsAndTraps(dt: number, isMatch: boolean): void {
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        this.turrets.splice(i, 1);
        continue;
      }
      t.fireCooldown -= dt;
      let target: HeroEntity | null = null;
      let bestD = 26;
      for (const h of this.heroes) {
        if (h.team === t.team || !h.alive) continue;
        const d = h.pos.distanceTo(t.pos);
        if (d < bestD) {
          bestD = d;
          target = h;
        }
      }
      if (target) {
        const dx = target.pos.x - t.pos.x;
        const dz = target.pos.z - t.pos.z;
        t.head.rotation.y = Math.atan2(dx, dz);
        if (t.fireCooldown <= 0 && isMatch) {
          t.fireCooldown = 0.48;
          const color = t.team === 'blue' ? 0xa855f7 : 0xfb7185;
          this.spawnBeam(t.pos.x, t.pos.y + 0.8, t.pos.z, target.pos.x, target.pos.y + 1.2, target.pos.z, color, 1.5);
          const owner = this.heroes.find((h) => h.id === t.ownerId) ?? this.heroes[0];
          const isPlayerOwner = owner.id === this.heroes[this.controlledIdx]?.id;
          this.damageHero(target, t.damage, owner, false, isPlayerOwner);
        }
      }
    }

    for (let i = this.traps.length - 1; i >= 0; i--) {
      const tr = this.traps[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.mesh);
        this.traps.splice(i, 1);
        continue;
      }
      const triggered = this.heroes.find(
        (h) => h.team !== tr.team && h.alive && h.pos.distanceTo(tr.pos) < 3.0
      );
      if (triggered && isMatch) {
        const owner = this.heroes.find((h) => h.id === tr.ownerId) ?? this.heroes[0];
        const isPlayerOwner = owner.id === this.heroes[this.controlledIdx]?.id;
        this.spawnBurst(tr.pos.x, tr.pos.y + 0.4, tr.pos.z, 0xe879f9, 20, 10);
        this.spawnRing(tr.pos.x, tr.pos.y + 0.16, tr.pos.z, 0xa855f7, 5.2, 0.45);
        for (const e of this.heroes) {
          if (e.team !== tr.team && e.alive && e.pos.distanceTo(tr.pos) < 5.0) {
            this.damageHero(e, tr.damage, owner, true, isPlayerOwner);
            e.vel.y = 7.5;
          }
        }
        gameAudio.playExplosion(false);
        this.scene.remove(tr.mesh);
        this.traps.splice(i, 1);
      }
    }
  }

  private getDmgBoost(h: HeroEntity): number {
    const lvl = h.team === 'blue' ? getLevelBonus(this.profile.cardLevels[h.heroId] ?? 1) : 1;
    const modeBoost = this.mode === 'suddendeath' ? 2.0 : 1.0;
    const oc = h.overchargeTimer > 0 ? 1.35 : 1.0;
    return lvl * modeBoost * oc;
  }

  private startReload(h: HeroEntity): void {
    const spec = HERO_SPECS[h.heroId];
    if (h.reloading || h.ammo >= spec.magSize) return;
    h.reloading = true;
    h.reloadTimer = spec.reloadTime;
    if (this.heroes[this.controlledIdx]?.id === h.id) {
      gameAudio.playReload();
    }
  }

  private fireWeapon(h: HeroEntity, isPlayer: boolean, isMatch: boolean): void {
    const spec = HERO_SPECS[h.heroId];
    if (h.ammo <= 0) {
      this.startReload(h);
      return;
    }

    h.ammo -= 1;
    const rateMult = h.overchargeTimer > 0 && (h.heroId === 'ranger' || h.heroId === 'bolt') ? 1.42 : 1.0;
    h.fireCooldown = 1 / (spec.fireRate * rateMult);
    h.squash = 0.93;
    h.shotSide = (h.shotSide + 1) % 2;
    if (isPlayer) {
      this.shotKick = 1.0;
      this.recoilPitch = Math.min(0.11, this.recoilPitch + spec.recoil);
      h.rig.sculpted.muzzleNode.getWorldPosition(_vA);
      this.muzzleLight.position.copy(_vA);
      this.muzzleLight.color.setHex(spec.accentNum);
      this.muzzleLight.intensity = 4.6;
      this.muzzleLightTimer = 0.07;
    }
    if (h.ammo === 0) this.startReload(h);

    if (isMatch) gameAudio.playShoot(h.heroId, isPlayer);

    const baseDmg = Math.round(spec.damage * this.getDmgBoost(h));

    if (spec.projectileSpeed > 0) {
      this.spawnSlimeProjectile(h, isPlayer, baseDmg, 0, spec.splashRadius);
    } else {
      for (let p = 0; p < spec.pellets; p++) {
        this.fireShot(
          h,
          baseDmg,
          isPlayer ? spec.spread : spec.spread * 1.45 + 0.025,
          spec.range,
          h.team === 'blue' ? spec.accentNum : 0xfb7185,
          false,
          isPlayer,
          isMatch
        );
      }
    }

    if (isPlayer) {
      this.cameraShake = Math.max(this.cameraShake, h.heroId === 'ranger' || h.heroId === 'bolt' ? 0.08 : 0.22);
    }
  }

  private spawnSlimeProjectile(
    h: HeroEntity,
    isPlayer: boolean,
    damage: number,
    yawOffset: number,
    splashRadius: number
  ): void {
    const spec = HERO_SPECS[h.heroId];
    const startPos = _vA;
    if (h.rig.root.visible) {
      h.rig.sculpted.muzzleNode.getWorldPosition(startPos);
    } else {
      startPos.set(h.pos.x, h.pos.y + 1.55, h.pos.z);
    }
    const dir = this.computeAimDirection(h, isPlayer, spec.spread).clone();
    if (yawOffset !== 0) {
      dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yawOffset);
    }
    const projColor =
      h.team === 'red'
        ? 0xfb7185
        : h.heroId === 'drcrow'
        ? 0xd946ef
        : h.heroId === 'ronin'
        ? 0xef4444
        : h.heroId === 'andrometa'
        ? 0xf43f8e
        : h.heroId === 'luna'
        ? 0x22d3ee
        : h.heroId === 'drake'
        ? 0xa855f7
        : h.heroId === 'titan'
        ? 0xf97316
        : 0x38bdf8;
    const mat = new THREE.MeshStandardMaterial({
      color: projColor,
      emissive: projColor,
      emissiveIntensity: 0.9,
      roughness: 0.14,
    });
    const mesh = new THREE.Mesh(this.projGeo, mat);
    mesh.position.copy(startPos);
    this.scene.add(mesh);

    const vel = dir.multiplyScalar(spec.projectileSpeed);
    vel.y += 1.0;

    this.projectiles.push({
      team: h.team,
      ownerId: h.id,
      pos: startPos.clone(),
      vel,
      damage,
      splashRadius,
      bouncesLeft: 0,
      life: h.heroId === 'titan' ? 0.95 : 2.3,
      mesh,
    });
  }

  private computeAimDirection(h: HeroEntity, isPlayer: boolean, spread: number): THREE.Vector3 {
    const out = _vDir;
    if (isPlayer) {
      this.camera.getWorldDirection(out);
    } else {
      out.set(
        -Math.sin(h.yaw) * Math.cos(h.pitch),
        Math.sin(h.pitch),
        -Math.cos(h.yaw) * Math.cos(h.pitch)
      );
    }
    if (spread > 0) {
      out.x += (Math.random() - 0.5) * spread * 2;
      out.y += (Math.random() - 0.5) * spread * 2;
      out.z += (Math.random() - 0.5) * spread * 2;
    }
    return out.normalize();
  }

  private checkReticleOnEnemy(player: HeroEntity): boolean {
    this.camera.getWorldDirection(_vDir);
    const origin = this.camera.position;
    const spec = HERO_SPECS[player.heroId];
    let wallT = spec.range;
    for (const ob of ARENA_OBSTACLES) {
      const t = this.rayBoxIntersect(origin, _vDir, ob);
      if (t !== null && t >= 0 && t < wallT) wallT = t;
    }
    for (const e of this.heroes) {
      if (e.team === player.team || !e.alive) continue;
      _vB.set(e.pos.x, e.pos.y + 1.25, e.pos.z).sub(origin);
      const t = _vB.dot(_vDir);
      if (t < 1.2 || t > wallT) continue;
      if (_vB.lengthSq() - t * t < 1.45 * 1.45) return true;
    }
    for (const s of this.structures) {
      if (s.team === player.team || !s.alive) continue;
      _vB.set(s.pos.x, s.pos.y + 2.1, s.pos.z).sub(origin);
      const t = _vB.dot(_vDir);
      if (t < 1.2 || t > wallT) continue;
      if (_vB.lengthSq() - t * t < (s.radius + 0.65) * (s.radius + 0.65)) return true;
    }
    return false;
  }

  private fireShot(
    h: HeroEntity,
    damage: number,
    spread: number,
    range: number,
    beamColor: number,
    pierce: boolean,
    isPlayer: boolean,
    isMatch: boolean
  ): void {
    const muzzleWorld = _vA;
    if (h.rig.root.visible) {
      h.rig.sculpted.muzzleNode.getWorldPosition(muzzleWorld);
    } else {
      muzzleWorld.set(
        h.pos.x - Math.sin(h.yaw) * 0.9,
        h.pos.y + 1.48,
        h.pos.z - Math.cos(h.yaw) * 0.9
      );
    }
    const origin = isPlayer ? this.camera.position : muzzleWorld;
    const dir = this.computeAimDirection(h, isPlayer, spread);

    let closestT = range;
    let hitType: 'none' | 'obstacle' | 'hero' | 'structure' | 'prop' = 'none';
    let hitHero: HeroEntity | null = null;
    let hitStruct: StructureEntity | null = null;
    let hitProp: PhysicsProp | null = null;

    // HARD RULE: NO bullet or piercing rail can EVER penetrate any solid wall or house!
    let wallT = range;
    for (const ob of ARENA_OBSTACLES) {
      const t = this.rayBoxIntersect(origin, dir, ob);
      if (t !== null && t >= 0 && t < wallT) {
        wallT = t;
      }
    }
    if (wallT < closestT) {
      closestT = wallT;
      hitType = 'obstacle';
    }

    for (const p of this.props) {
      const t = this.raySphereIntersect(origin, dir, p.pos.x, p.pos.y, p.pos.z, p.radius + 0.15);
      if (t !== null && t >= 0.05 && t < closestT) {
        closestT = t;
        hitType = 'prop';
        hitProp = p;
        hitHero = null;
        hitStruct = null;
      }
    }

    for (const e of this.heroes) {
      if (e.team === h.team || !e.alive) continue;
      const t = this.raySphereIntersect(origin, dir, e.pos.x, e.pos.y + 1.25, e.pos.z, 1.15);
      if (t !== null && t >= 0.05 && t < (pierce ? wallT : closestT)) {
        if (pierce && isMatch) {
          this.damageHero(e, damage, h, true, isPlayer);
          if (this.mode === 'duel1v1' && this.duelRemoteMode === 'network' && isPlayer) {
            this.cb.onDuelHitRemote?.(damage, true);
          }
          e.vel.addScaledVector(dir, 9);
        } else {
          closestT = t;
          hitType = 'hero';
          hitHero = e;
          hitStruct = null;
          hitProp = null;
        }
      }
    }

    for (const s of this.structures) {
      if (s.team === h.team || !s.alive) continue;
      const t = this.raySphereIntersect(origin, dir, s.pos.x, s.pos.y + s.height * 0.45, s.pos.z, s.radius + 0.4);
      if (t !== null && t >= 0.05 && t < (pierce ? wallT : closestT)) {
        if (pierce && isMatch) {
          this.damageStructure(s, damage, h, isPlayer);
        } else {
          closestT = t;
          hitType = 'structure';
          hitStruct = s;
          hitHero = null;
          hitProp = null;
        }
      }
    }

    // Clamp muzzle-to-target segment against walls/houses so 3P peeking can never shoot through solid cover
    let endX = origin.x + dir.x * closestT;
    let endY = origin.y + dir.y * closestT;
    let endZ = origin.z + dir.z * closestT;
    if (isPlayer) {
      const segDx = endX - muzzleWorld.x;
      const segDy = endY - muzzleWorld.y;
      const segDz = endZ - muzzleWorld.z;
      const segLen = Math.hypot(segDx, segDy, segDz);
      if (segLen > 0.05) {
        _vC.set(segDx / segLen, segDy / segLen, segDz / segLen);
        let muzzleWallT = segLen;
        for (const ob of ARENA_OBSTACLES) {
          const wt = this.rayBoxIntersect(muzzleWorld, _vC, ob);
          if (wt !== null && wt >= 0 && wt < muzzleWallT - 0.05) {
            muzzleWallT = wt;
          }
        }
        if (muzzleWallT < segLen - 0.05) {
          endX = muzzleWorld.x + _vC.x * muzzleWallT;
          endY = muzzleWorld.y + _vC.y * muzzleWallT;
          endZ = muzzleWorld.z + _vC.z * muzzleWallT;
          hitType = 'obstacle';
          hitHero = null;
          hitStruct = null;
          hitProp = null;
        }
      }
    }

    if (h.heroId !== 'ranger' || Math.random() < 0.5) {
      this.spawnBurst(muzzleWorld.x, muzzleWorld.y, muzzleWorld.z, beamColor, 3, 4.0);
    }
    this.spawnBeam(muzzleWorld.x, muzzleWorld.y, muzzleWorld.z, endX, endY, endZ, beamColor, pierce ? 3.2 : 1.55);

    if (this.mode === 'duel1v1' && this.duelRemoteMode === 'network' && isPlayer) {
      this.cb.onDuelLocalShot?.({
        sx: muzzleWorld.x,
        sy: muzzleWorld.y,
        sz: muzzleWorld.z,
        ex: endX,
        ey: endY,
        ez: endZ,
        color: beamColor,
      });
    }

    if (hitType === 'hero' && hitHero) {
      const crit = endY > hitHero.pos.y + 1.8;
      if (isMatch) {
        const dealt = crit ? Math.round(damage * 1.45) : damage;
        this.damageHero(hitHero, dealt, h, crit, isPlayer);
        if (this.mode === 'duel1v1' && this.duelRemoteMode === 'network' && isPlayer) {
          this.cb.onDuelHitRemote?.(dealt, crit);
        }
        hitHero.vel.addScaledVector(dir, h.heroId === 'vex' ? 7 : 2.5);
      }
      this.spawnBurst(endX, endY, endZ, beamColor, 6, 7);
    } else if (hitType === 'structure' && hitStruct) {
      if (isMatch) this.damageStructure(hitStruct, damage, h, isPlayer);
      this.spawnBurst(endX, endY, endZ, beamColor, 5, 6);
    } else if (hitType === 'prop' && hitProp) {
      hitProp.vel.addScaledVector(dir, 14);
      hitProp.vel.y += 4.5;
      hitProp.angVel.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      this.spawnBurst(endX, endY, endZ, 0xfacc15, 5, 6);
    } else if (hitType === 'obstacle') {
      this.spawnBurst(endX, endY, endZ, 0xfef3c7, 5, 5);
    }
  }

  private updateStructure(s: StructureEntity, dt: number, isMatch: boolean): void {
    if (!s.alive) {
      s.rig.root.visible = false;
      return;
    }

    const hpPct = s.hp / s.maxHp;
    s.rig.hpRing.scale.setScalar(0.65 + hpPct * 0.35);
    s.rig.hpRingMat.opacity = 0.45 + hpPct * 0.5;

    if (s.hitFlash > 0) {
      s.hitFlash -= dt;
      s.rig.coreMat.emissiveIntensity = s.hitFlash > 0 ? 1.9 : s.kind === 'core' ? 1.0 : 0.58;
    }

    if (s.kind === 'core') {
      if (s.rig.crystal) {
        s.rig.crystal.rotation.y += dt * 1.15;
        s.rig.crystal.position.y = 4.05 + Math.sin(this.elapsed * 2.2) * 0.3;
      }
      if (s.rig.haloA) s.rig.haloA.rotation.z += dt * 0.9;
      if (s.rig.haloB) s.rig.haloB.rotation.x += dt * 1.25;
    } else if (s.rig.turret) {
      const enemyTeam: Team = s.team === 'blue' ? 'red' : 'blue';
      let target: HeroEntity | null = null;
      let bestD = 24;
      for (const h of this.heroes) {
        if (h.team !== enemyTeam || !h.alive) continue;
        const d = h.pos.distanceTo(s.pos);
        if (d < bestD) {
          bestD = d;
          target = h;
        }
      }
      if (target) {
        const dx = target.pos.x - s.pos.x;
        const dz = target.pos.z - s.pos.z;
        const desiredYaw = Math.atan2(-dx, -dz);
        const diff = Math.atan2(Math.sin(desiredYaw - s.rig.turret.rotation.y), Math.cos(desiredYaw - s.rig.turret.rotation.y));
        s.rig.turret.rotation.y += diff * Math.min(1, dt * 4);
        s.fireCooldown -= dt;
        if (s.fireCooldown <= 0 && Math.abs(diff) < 0.35 && this.hasLineOfSight(s.pos, target.pos)) {
          s.fireCooldown = 1.05;
          s.rig.muzzlePoint.getWorldPosition(_vA);
          const color = s.team === 'blue' ? 0x38bdf8 : 0xfb7185;
          this.spawnBeam(_vA.x, _vA.y, _vA.z, target.pos.x, target.pos.y + 1.2, target.pos.z, color, 1.35);
          if (isMatch) this.damageHero(target, 11, null, false, false);
        }
      } else {
        s.rig.turret.rotation.y += dt * 0.45;
      }
    }
  }

  private damageHero(
    target: HeroEntity,
    amount: number,
    attacker: HeroEntity | null,
    crit: boolean,
    attackerIsPlayer: boolean
  ): void {
    if (!target.alive) return;
    const dmg = target.armorTimer > 0 ? Math.max(1, Math.round(amount * 0.55)) : amount;
    target.hp -= dmg;
    target.hitFlash = 0.09;
    target.squash = 0.9;
    if (attacker) {
      attacker.damageDealt += dmg;
      // Vlad's signature life drain!
      const ls = HERO_SPECS[attacker.heroId].lifesteal;
      if (ls && attacker.alive) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(dmg * ls));
      }
      if (attackerIsPlayer) {
        this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.min(12, dmg * 0.14));
      }
    }

    const targetIsPlayer = this.phase === 'playing' && this.heroes[this.controlledIdx]?.id === target.id;
    if (targetIsPlayer) {
      this.cb.onPlayerHurt();
      this.cameraShake = Math.max(this.cameraShake, 0.25);
      if (attacker) {
        const dx = attacker.pos.x - target.pos.x;
        const dz = attacker.pos.z - target.pos.z;
        const worldAng = Math.atan2(-dx, -dz);
        this.hitIndicatorAngle = worldAng - target.yaw;
        this.hitIndicatorAlpha = 1.0;
      }
    }

    if (attackerIsPlayer) {
      this.projectPopup(target.pos.x, target.pos.y + 2.55, target.pos.z, dmg, crit, crit ? '#facc15' : '#ffffff');
      gameAudio.playHit(crit);
      this.cb.onHitMarker(crit, target.hp <= 0);
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.deaths += 1;
      target.respawnTimer = 4.2;
      target.rig.root.visible = false;
      this.spawnBurst(target.pos.x, target.pos.y + 1.2, target.pos.z, target.team === 'blue' ? 0x38bdf8 : 0xfb7185, 22, 12);
      this.spawnSmoke(target.pos.x, target.pos.y + 1.0, target.pos.z, 5);
      this.spawnRing(target.pos.x, target.pos.y + 0.2, target.pos.z, target.team === 'blue' ? 0x38bdf8 : 0xfb7185, 3.2, 0.4);

      if (target.team === 'red') {
        this.blueKills += 1;
        this.blueScore += SCORE_ELIM;
      } else {
        this.redKills += 1;
        this.redScore += SCORE_ELIM;
      }
      if (attacker) {
        attacker.kills += 1;
        if (attackerIsPlayer) {
          this.hitstopTimer = 0.04;
          this.ultimateCharge = Math.min(100, this.ultimateCharge + 18);
          this.multiKillCount += 1;
          this.multiKillTimer = 4.5;
          if (this.multiKillCount >= 2) {
            const label =
              this.multiKillCount === 2 ? 'DOUBLE KO!' : this.multiKillCount === 3 ? 'TRIPLE KO!' : 'RAMPAGE!';
            this.showBanner(label, `${HERO_SPECS[attacker.heroId].name.toUpperCase()} STREAK`, '#facc15', 2.0);
            gameAudio.playMultiKill(this.multiKillCount);
          } else {
            gameAudio.playElim();
          }
        }
      }

      this.pushKillFeed({
        id: this.nextId++,
        killerName: attacker ? HERO_SPECS[attacker.heroId].name : 'Bunker',
        killerTeam: target.team === 'red' ? 'blue' : 'red',
        victimName: HERO_SPECS[target.heroId].name,
        victimTeam: target.team,
        kind: 'elim',
        timestamp: this.elapsed,
      });

      if (this.mode === 'duel1v1') {
        if (targetIsPlayer) this.cb.onDuelLocalDied?.();
        const myKills = this.duelLocalTeam === 'blue' ? this.blueKills : this.redKills;
        const oppKills = this.duelLocalTeam === 'blue' ? this.redKills : this.blueKills;
        if (myKills >= this.duelTargetKills) {
          this.finishMatch('victory');
        } else if (oppKills >= this.duelTargetKills) {
          this.finishMatch('defeat');
        }
      }
    }
  }

  private damageStructure(
    s: StructureEntity,
    amount: number,
    attacker: HeroEntity | null,
    attackerIsPlayer: boolean
  ): void {
    if (!s.alive) return;
    s.hp -= amount;
    s.hitFlash = 0.1;
    if (attacker) attacker.damageDealt += amount;

    if (attackerIsPlayer) {
      this.projectPopup(s.pos.x, s.pos.y + s.height + 0.6, s.pos.z, amount, false, '#fde047');
      this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.min(8, amount * 0.08));
      gameAudio.playHit(false);
      this.cb.onHitMarker(false, s.hp <= 0);
    }

    if (s.hp <= 0) {
      s.hp = 0;
      s.alive = false;
      s.rig.root.visible = false;
      gameAudio.playExplosion(true);
      this.cameraShake = Math.max(this.cameraShake, 0.58);
      this.spawnBurst(s.pos.x, s.pos.y + 2.4, s.pos.z, s.team === 'blue' ? 0x38bdf8 : 0xfb7185, 36, 16);
      this.spawnSmoke(s.pos.x, s.pos.y + 1.8, s.pos.z, 9);
      this.spawnRing(s.pos.x, 0.3, s.pos.z, 0xfacc15, s.kind === 'core' ? 13 : 7.5, 0.65);

      const pts = s.kind === 'core' ? SCORE_CORE : SCORE_BUNKER;
      if (s.team === 'red') {
        this.blueScore += pts;
        if (attackerIsPlayer && s.kind === 'bunker') {
          this.bunkersDestroyedByPlayer += 1;
          this.ultimateCharge = Math.min(100, this.ultimateCharge + 22);
          this.showBanner('BUNKER DOWN!', `+${SCORE_BUNKER} POINTS`, '#facc15', 2.0);
        }
      } else {
        this.redScore += pts;
      }

      this.pushKillFeed({
        id: this.nextId++,
        killerName: attacker ? HERO_SPECS[attacker.heroId].name : 'Squad',
        killerTeam: s.team === 'red' ? 'blue' : 'red',
        victimName: s.kind === 'core' ? 'Core' : 'Bunker',
        victimTeam: s.team,
        kind: s.kind,
        timestamp: this.elapsed,
      });

      if (s.kind === 'core') {
        this.finishMatch(s.team === 'red' ? 'victory' : 'defeat');
      }
    }
  }

  private pushKillFeed(item: KillFeedItem): void {
    this.killFeed = [...this.killFeed.slice(-3), item];
  }

  private respawnHero(h: HeroEntity): void {
    const teamIds = h.team === 'blue' ? this.blueSquadIds : this.redSquadIds;
    const rawIdx = this.heroes.filter((x) => x.team === h.team).indexOf(h);
    const idx = rawIdx >= 0 ? rawIdx : Math.max(0, teamIds.indexOf(h.heroId));
    const spawn = h.team === 'blue' ? BLUE_SPAWNS[idx % 4] : RED_SPAWNS[idx % 4];
    const spec = HERO_SPECS[h.heroId];
    const lvl = h.team === 'blue' ? this.profile.cardLevels[h.heroId] ?? 1 : 1;
    h.maxHp = Math.round(spec.maxHp * getLevelBonus(lvl));
    h.pos.set(spawn[0], 0, spawn[1]);
    h.vel.set(0, 0, 0);
    h.yaw = h.team === 'blue' ? 0 : Math.PI;
    h.hp = h.maxHp;
    h.ammo = spec.magSize;
    h.reloading = false;
    h.floatTimer = 0;
    h.armorTimer = 0;
    h.alive = true;
    h.rig.root.visible = true;
    this.spawnRing(h.pos.x, 0.14, h.pos.z, h.team === 'blue' ? 0x38bdf8 : 0xfb7185, 2.4, 0.36);
  }

  private finishMatch(result: 'victory' | 'defeat'): void {
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    this.phase = result;
    this.mouseDown = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    gameAudio.playVictory(result === 'victory');

    const playerElims = this.heroes.filter((h) => h.team === 'blue').reduce((acc, h) => acc + h.kills, 0);
    const enemyBunkersDown = this.structures.filter((s) => s.team === 'red' && s.kind === 'bunker' && !s.alive).length;
    const coinReward = (result === 'victory' ? 180 : 60) + playerElims * 12 + enemyBunkersDown * 30;
    const gemReward = result === 'victory' ? 8 + enemyBunkersDown * 2 : 1;
    const xpReward = (result === 'victory' ? 220 : 95) + playerElims * 24 + enemyBunkersDown * 40;
    const trophyDelta = this.mode === 'practice' ? 0 : result === 'victory' ? 32 : -10;
    this.lastRewardCoins = coinReward;
    this.lastRewardGems = gemReward;
    this.lastRewardXp = xpReward;
    this.lastRewardTrophies = trophyDelta;
    this.profile = {
      ...this.profile,
      trophies: Math.max(0, this.profile.trophies + trophyDelta),
      coins: this.profile.coins + coinReward,
      gems: this.profile.gems + gemReward,
      bestScore: Math.max(this.profile.bestScore, this.blueScore),
      wins: this.profile.wins + (result === 'victory' ? 1 : 0),
      matches: this.profile.matches + 1,
      totalElims: this.profile.totalElims + playerElims,
    };
    saveProfile(this.profile);
    this.cb.onProfileUpdate(this.profile);
    this.emitHud();
  }

  private updateProjectiles(dt: number, isMatch: boolean): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const prevX = p.pos.x;
      const prevY = p.pos.y;
      const prevZ = p.pos.z;
      p.life -= dt;
      p.vel.y -= 20 * dt; // true gravity arc!
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let explode = p.life <= 0;

      // Swept segment-vs-AABB collision so NO fast projectile can ever tunnel through a wall or house!
      if (!explode) {
        const dx = p.pos.x - prevX;
        const dy = p.pos.y - prevY;
        const dz = p.pos.z - prevZ;
        const segLen = Math.hypot(dx, dy, dz);
        if (segLen > 1e-4) {
          _vB.set(prevX, prevY, prevZ);
          _vC.set(dx / segLen, dy / segLen, dz / segLen);
          for (const ob of ARENA_OBSTACLES) {
            const ht = this.rayBoxIntersect(_vB, _vC, ob);
            if (ht !== null && ht >= 0 && ht <= segLen) {
              p.pos.set(prevX + _vC.x * ht, prevY + _vC.y * ht, prevZ + _vC.z * ht);
              p.mesh.position.copy(p.pos);
              explode = true;
              break;
            }
          }
        }
      }

      // Floor bounce physics for globs!
      const floorY = this.groundHeightAt(p.pos.x, p.pos.z, p.pos.y + 0.5) + 0.4;
      if (!explode && p.pos.y <= floorY) {
        p.pos.y = floorY;
        if (p.bouncesLeft > 0) {
          p.bouncesLeft -= 1;
          p.vel.y = Math.abs(p.vel.y) * 0.58;
          p.vel.x *= 0.85;
          p.vel.z *= 0.85;
          gameAudio.playBounce();
        } else {
          explode = true;
        }
      }

      if (!explode) {
        for (const e of this.heroes) {
          if (e.team === p.team || !e.alive) continue;
          if (Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) < 1.25 && Math.abs(p.pos.y - (e.pos.y + 1.2)) < 1.5) {
            explode = true;
            break;
          }
        }
      }

      if (!explode) {
        for (const s of this.structures) {
          if (s.team === p.team || !s.alive) continue;
          if (Math.hypot(p.pos.x - s.pos.x, p.pos.z - s.pos.z) < s.radius + 0.4 && p.pos.y < s.height) {
            explode = true;
            break;
          }
        }
      }

      if (explode) {
        const owner = this.heroes.find((h) => h.id === p.ownerId) || null;
        const ownerIsPlayer = isMatch && this.heroes[this.controlledIdx]?.id === p.ownerId;
        const fxColor = p.team === 'blue' ? 0x22c55e : 0xfb7185;
        this.spawnBurst(p.pos.x, Math.max(0.2, p.pos.y), p.pos.z, fxColor, 16, 10);
        this.spawnRing(p.pos.x, Math.max(0.15, p.pos.y * 0.15), p.pos.z, fxColor, p.splashRadius, 0.4);

        // Leave a toxic slow/damage puddle on the pitch!
        const py = this.groundHeightAt(p.pos.x, p.pos.z, p.pos.y + 0.5) + 0.06;
        const pudMesh = new THREE.Mesh(
          new THREE.CircleGeometry(p.splashRadius * 0.72, 22),
          new THREE.MeshBasicMaterial({
            color: fxColor,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          })
        );
        pudMesh.rotation.x = -Math.PI / 2;
        pudMesh.position.set(p.pos.x, py, p.pos.z);
        this.scene.add(pudMesh);
        this.puddles.push({
          team: p.team,
          ownerId: p.ownerId,
          pos: new THREE.Vector3(p.pos.x, py, p.pos.z),
          radius: p.splashRadius * 0.72,
          life: 4.5,
          tickTimer: 0.5,
          mesh: pudMesh,
        });

        // Push nearby physics barrels!
        for (const bp of this.props) {
          const d = bp.pos.distanceTo(p.pos);
          if (d < p.splashRadius + 2.5) {
            _vB.subVectors(bp.pos, p.pos).normalize();
            bp.vel.addScaledVector(_vB, 14);
            bp.vel.y += 7;
          }
        }

        if (isMatch) {
          if (ownerIsPlayer) gameAudio.playExplosion(false);
          for (const e of this.heroes) {
            if (e.team === p.team || !e.alive) continue;
            const d = e.pos.distanceTo(p.pos);
            if (d <= p.splashRadius) {
              const falloff = 1 - (d / p.splashRadius) * 0.4;
              this.damageHero(e, Math.round(p.damage * falloff), owner, false, ownerIsPlayer);
              _vB.subVectors(e.pos, p.pos).setY(0).normalize();
              e.vel.addScaledVector(_vB, 12);
              e.vel.y = Math.max(e.vel.y, 5.5);
            }
          }
          for (const s of this.structures) {
            if (s.team === p.team || !s.alive) continue;
            if (s.pos.distanceTo(p.pos) <= p.splashRadius + s.radius) {
              this.damageStructure(s, p.damage, owner, ownerIsPlayer);
            }
          }
        }
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updatePuddles(dt: number, isMatch: boolean): void {
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const pd = this.puddles[i];
      pd.life -= dt;
      pd.tickTimer -= dt;
      if (pd.life <= 0) {
        this.scene.remove(pd.mesh);
        pd.mesh.geometry.dispose();
        (pd.mesh.material as THREE.Material).dispose();
        this.puddles.splice(i, 1);
        continue;
      }
      (pd.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.45, pd.life * 0.25);
      if (isMatch && pd.tickTimer <= 0) {
        pd.tickTimer = 0.55;
        const owner = this.heroes.find((h) => h.id === pd.ownerId) || null;
        const isPl = this.heroes[this.controlledIdx]?.id === pd.ownerId;
        for (const e of this.heroes) {
          if (e.team === pd.team || !e.alive) continue;
          if (Math.hypot(e.pos.x - pd.pos.x, e.pos.z - pd.pos.z) <= pd.radius && Math.abs(e.pos.y - pd.pos.y) < 1.2) {
            this.damageHero(e, 8, owner, false, isPl);
          }
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.beams.splice(i, 1);
      } else {
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = b.life / b.maxLife;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= pt.gravity * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        // Floor bounce physics for debris chunks!
        if (pt.mesh.position.y < 0.14) {
          pt.mesh.position.y = 0.14;
          pt.vel.y = -pt.vel.y * 0.44;
          pt.vel.x *= 0.72;
          pt.vel.z *= 0.72;
        }
        pt.mesh.rotation.x += pt.angVel.x * dt;
        pt.mesh.rotation.y += pt.angVel.y * dt;
        const s = pt.scale0 * (pt.life / pt.maxLife);
        pt.mesh.scale.setScalar(Math.max(0.01, s));
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
      } else {
        const t = 1 - r.life / r.maxLife;
        r.mesh.scale.setScalar(0.25 + t * r.maxScale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.92;
      }
    }
  }

  private spawnBeam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: number, thick = 1): void {
    const dist = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    if (dist < 0.2) return;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.94, depthWrite: false });
    const mesh = new THREE.Mesh(this.beamGeo, mat);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.scale.set(thick, thick, dist);
    mesh.lookAt(x2, y2, z2);
    this.scene.add(mesh);
    this.beams.push({ mesh, life: 0.09, maxLife: 0.09 });
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number, speed: number): void {
    if (this.particles.length > 96) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      const scale0 = 0.65 + Math.random() * 0.95;
      mesh.scale.setScalar(scale0);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 1.4,
          Math.random() * speed * 1.15 + 2,
          (Math.random() - 0.5) * speed * 1.4
        ),
        angVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        life: 0.42 + Math.random() * 0.36,
        maxLife: 0.78,
        gravity: 22,
        scale0,
      });
    }
  }

  private spawnSmoke(x: number, y: number, z: number, count = 5): void {
    if (this.particles.length > 105) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 1.4, y + Math.random() * 0.6, z + (Math.random() - 0.5) * 1.4);
      const scale0 = 1.2 + Math.random() * 1.1;
      mesh.scale.setScalar(scale0);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2.5, 2.4 + Math.random() * 2.5, (Math.random() - 0.5) * 2.5),
        angVel: new THREE.Vector3(Math.random(), Math.random(), Math.random()),
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        gravity: -1.5,
        scale0,
      });
    }
  }

  private spawnRing(x: number, y: number, z: number, color: number, maxScale: number, duration: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.rings.push({ mesh, life: duration, maxLife: duration, maxScale });
  }

  private updateCameraPlaying(dt: number): void {
    const h = this.heroes[this.controlledIdx];
    if (!h) return;

    this.yawSmoothed = h.yaw;
    this.pitchSmoothed = THREE.MathUtils.damp(this.pitchSmoothed, h.pitch + this.recoilPitch, 20, dt);

    const sinY = Math.sin(this.yawSmoothed);
    const cosY = Math.cos(this.yawSmoothed);
    const sinP = Math.sin(this.pitchSmoothed);
    const cosP = Math.cos(this.pitchSmoothed);

    this.aimBlend = THREE.MathUtils.damp(this.aimBlend, this.isAiming ? 1 : 0, 12, dt);

    const shakeX = (Math.random() - 0.5) * this.cameraShake * 0.36;
    const shakeY = (Math.random() - 0.5) * this.cameraShake * 0.36;

    const adsFov =
      h.heroId === 'vex' || h.heroId === 'longshot'
        ? 22
        : h.heroId === 'ranger' || h.heroId === 'bolt' || h.heroId === 'andrometa'
        ? 44
        : 50;

    if (this.cameraMode === 'first' || (this.aimBlend > 0.72 && (h.heroId === 'vex' || h.heroId === 'longshot'))) {
      _camPos.set(h.pos.x + shakeX, h.pos.y + 1.84 + shakeY, h.pos.z);
      _camTarget.set(_camPos.x - sinY * cosP * 20, _camPos.y + sinP * 20, _camPos.z - cosY * cosP * 20);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
    } else {
      const dist = THREE.MathUtils.lerp(5.9, 3.6, this.aimBlend);
      const rightOff = THREE.MathUtils.lerp(1.15, 0.85, this.aimBlend);
      const rightX = cosY;
      const rightZ = -sinY;

      _camTarget.set(
        h.pos.x + rightX * rightOff - sinY * 14,
        h.pos.y + 1.9 + sinP * 14,
        h.pos.z + rightZ * rightOff - cosY * 14
      );
      _camPos.set(
        h.pos.x + rightX * rightOff + sinY * cosP * dist + shakeX,
        Math.max(0.95, h.pos.y + THREE.MathUtils.lerp(2.65, 2.15, this.aimBlend) - sinP * dist * 0.72 + shakeY),
        h.pos.z + rightZ * rightOff + cosY * cosP * dist
      );
      _camPos.x = THREE.MathUtils.clamp(_camPos.x, -ARENA_HALF_W + 0.8, ARENA_HALF_W - 0.8);
      _camPos.z = THREE.MathUtils.clamp(_camPos.z, -ARENA_HALF_L + 0.8, ARENA_HALF_L - 0.8);

      // Pull third-person camera cleanly in front of any wall or house so players never peek through walls
      _vA.set(h.pos.x, h.pos.y + 1.85, h.pos.z);
      const cdx = _camPos.x - _vA.x;
      const cdy = _camPos.y - _vA.y;
      const cdz = _camPos.z - _vA.z;
      const cDist = Math.hypot(cdx, cdy, cdz);
      if (cDist > 0.25) {
        _vC.set(cdx / cDist, cdy / cDist, cdz / cDist);
        let safeT = cDist;
        for (const ob of ARENA_OBSTACLES) {
          const wt = this.rayBoxIntersect(_vA, _vC, ob);
          if (wt !== null && wt >= 0 && wt < safeT) {
            safeT = Math.max(0.35, wt - 0.35);
          }
        }
        if (safeT < cDist) {
          _camPos.set(_vA.x + _vC.x * safeT, _vA.y + _vC.y * safeT, _vA.z + _vC.z * safeT);
        }
      }

      this.camera.position.lerp(_camPos, Math.min(1, dt * 18));
      this.camera.lookAt(_camTarget);
    }

    this.camera.rotateZ(this.cameraRoll);

    const baseFov = h.dashTimer > 0 ? 75 : h.floatTimer > 0 ? 69 : h.overchargeTimer > 0 ? 67 : this.cameraMode === 'first' ? 68 : 62;
    const targetFov = THREE.MathUtils.lerp(baseFov, adsFov, this.aimBlend);
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 12, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateCameraTitle(): void {
    const a = this.elapsed * 0.14;
    const radius = 40;
    this.camera.position.set(Math.sin(a) * radius, 22 + Math.sin(a * 1.3) * 3, Math.cos(a) * (radius + 6));
    this.camera.lookAt(0, 1.8, 0);
  }

  private updateCameraEnd(): void {
    const a = this.elapsed * 0.2;
    this.camera.position.set(Math.sin(a) * 42, 23, Math.cos(a) * 44);
    this.camera.lookAt(0, 2.0, 0);
  }

  private groundHeightAt(x: number, z: number, currentY: number): number {
    let h = 0;
    for (const r of ARENA_RAMPS) {
      if (Math.abs(x - r.x) <= r.width / 2 && Math.abs(z - r.z) <= r.length / 2) {
        const t = r.dirZ === -1
          ? (r.z + r.length / 2 - z) / r.length
          : (z - (r.z - r.length / 2)) / r.length;
        h = Math.max(h, THREE.MathUtils.clamp(t, 0, 1) * r.height);
      }
    }
    for (const ob of ARENA_OBSTACLES) {
      if (!ob.walkableTop) continue;
      if (x >= ob.minX - 0.15 && x <= ob.maxX + 0.15 && z >= ob.minZ - 0.15 && z <= ob.maxZ + 0.15) {
        if (currentY >= ob.maxY - 0.85) h = Math.max(h, ob.maxY);
      }
    }
    return h;
  }

  private isOnRampApproach(x: number, z: number, ob: (typeof ARENA_OBSTACLES)[number]): boolean {
    if (!ob.walkableTop) return false;
    for (const r of ARENA_RAMPS) {
      if (r.targetPlatformId !== ob.id) continue;
      if (Math.abs(x - r.x) <= r.width * 0.55 && Math.abs(z - r.z) <= r.length * 0.65) {
        return true;
      }
      // Also allow smooth transition right at the seam where ramp meets platform
      const seamZ = r.dirZ === -1 ? r.z - r.length / 2 : r.z + r.length / 2;
      if (Math.abs(x - r.x) <= r.width * 0.55 && Math.abs(z - seamZ) <= 1.2) {
        return true;
      }
    }
    return false;
  }

  private hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    _vB.set(from.x, from.y + 1.4, from.z);
    _vC.set(to.x - from.x, to.y - from.y, to.z - from.z);
    const dist = _vC.length();
    if (dist < 0.25) return true;
    _vC.divideScalar(dist);
    for (const ob of ARENA_OBSTACLES) {
      if (ob.maxY < 1.6) continue;
      const t = this.rayBoxIntersect(_vB, _vC, ob);
      if (t !== null && t >= 0 && t < dist - 0.2) return false;
    }
    return true;
  }

  private rayBoxIntersect(origin: THREE.Vector3, dir: THREE.Vector3, box: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }): number | null {
    let tmin = -Infinity;
    let tmax = Infinity;
    if (Math.abs(dir.x) > 1e-6) {
      const tx1 = (box.minX - origin.x) / dir.x;
      const tx2 = (box.maxX - origin.x) / dir.x;
      tmin = Math.max(tmin, Math.min(tx1, tx2));
      tmax = Math.min(tmax, Math.max(tx1, tx2));
    } else if (origin.x < box.minX || origin.x > box.maxX) return null;
    if (Math.abs(dir.y) > 1e-6) {
      const ty1 = (box.minY - origin.y) / dir.y;
      const ty2 = (box.maxY - origin.y) / dir.y;
      tmin = Math.max(tmin, Math.min(ty1, ty2));
      tmax = Math.min(tmax, Math.max(ty1, ty2));
    } else if (origin.y < box.minY || origin.y > box.maxY) return null;
    if (Math.abs(dir.z) > 1e-6) {
      const tz1 = (box.minZ - origin.z) / dir.z;
      const tz2 = (box.maxZ - origin.z) / dir.z;
      tmin = Math.max(tmin, Math.min(tz1, tz2));
      tmax = Math.min(tmax, Math.max(tz1, tz2));
    } else if (origin.z < box.minZ || origin.z > box.maxZ) return null;
    if (tmax < Math.max(0, tmin)) return null;
    // Return 0 when starting inside a solid wall/house so bullets are immediately blocked (never skip to exit face tmax)
    return tmin >= 0 ? tmin : 0;
  }

  private raySphereIntersect(origin: THREE.Vector3, dir: THREE.Vector3, cx: number, cy: number, cz: number, r: number): number | null {
    const ocX = origin.x - cx;
    const ocY = origin.y - cy;
    const ocZ = origin.z - cz;
    const b = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
    const c = ocX * ocX + ocY * ocY + ocZ * ocZ - r * r;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return t >= 0 ? t : null;
  }

  private projectPopup(x: number, y: number, z: number, value: number, crit: boolean, color: string): void {
    _vC.set(x, y, z).project(this.camera);
    if (_vC.z > 1) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.cb.onDamagePopup({
      id: this.nextId++,
      x: (_vC.x * 0.5 + 0.5) * w,
      y: (-_vC.y * 0.5 + 0.5) * h,
      value,
      crit,
      color,
    });
  }

  private emitMarkers(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const markers: WorldMarker[] = [];

    for (let i = 0; i < this.heroes.length; i++) {
      const hero = this.heroes[i];
      if (!hero.alive || i === this.controlledIdx) continue;
      if (this.camera.position.distanceTo(hero.pos) > 54) continue;
      _vC.set(hero.pos.x, hero.pos.y + hero.rig.baseHeight + 0.35, hero.pos.z).project(this.camera);
      if (_vC.z > 1 || _vC.x < -0.95 || _vC.x > 0.95 || _vC.y < -0.95 || _vC.y > 0.95) continue;
      markers.push({
        id: hero.id,
        x: (_vC.x * 0.5 + 0.5) * w,
        y: (-_vC.y * 0.5 + 0.5) * h,
        pct: Math.max(0, hero.hp / hero.maxHp),
        team: hero.team,
        label: HERO_SPECS[hero.heroId].name,
        kind: 'hero',
      });
    }

    for (const s of this.structures) {
      if (!s.alive) continue;
      _vC.set(s.pos.x, s.pos.y + (s.kind === 'core' ? 6.6 : 4.5), s.pos.z).project(this.camera);
      if (_vC.z > 1 || _vC.x < -0.95 || _vC.x > 0.95 || _vC.y < -0.95 || _vC.y > 0.95) continue;
      markers.push({
        id: s.id,
        x: (_vC.x * 0.5 + 0.5) * w,
        y: (-_vC.y * 0.5 + 0.5) * h,
        pct: Math.max(0, s.hp / s.maxHp),
        team: s.team,
        label: s.kind === 'core' ? 'CORE' : 'BUNKER',
        kind: s.kind,
      });
    }

    this.cb.onMarkersUpdate(markers);
  }

  private emitHud(): void {
    const active = this.heroes[this.controlledIdx] || this.heroes[0];
    const spec = HERO_SPECS[active.heroId];
    const blueSquad = this.heroes.slice(0, 4);
    const totalPlayerKills = blueSquad.reduce((a, b) => a + b.kills, 0);
    const totalPlayerDeaths = blueSquad.reduce((a, b) => a + b.deaths, 0);
    const totalPlayerDamage = blueSquad.reduce((a, b) => a + b.damageDealt, 0);
    const anyBlueAlive = blueSquad.some((h) => h.alive);
    const soonestRespawn = anyBlueAlive ? 0 : Math.max(0, ...blueSquad.map((h) => h.respawnTimer));

    this.cb.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      timeRemaining: this.timeRemaining,
      blueScore: this.blueScore,
      redScore: this.redScore,
      blueKills: this.blueKills,
      redKills: this.redKills,
      playerKills: totalPlayerKills,
      playerDeaths: totalPlayerDeaths,
      playerDamage: totalPlayerDamage,
      bunkersDestroyed: this.bunkersDestroyedByPlayer,
      controlledHero: active.heroId,
      controlledName: spec.name,
      controlledRole: spec.role,
      weaponName: spec.weaponName,
      weaponImg: spec.assets.gun || '',
      abilityName: spec.abilityName,
      ultimateName: spec.ultimateName,
      ultimatePct: this.ultimateCharge / 100,
      ultimateActive: this.ultimateActiveTimer > 0,
      hp: Math.ceil(active.hp),
      maxHp: active.maxHp,
      ammo: active.ammo,
      maxAmmo: spec.magSize,
      reloading: active.reloading,
      reloadPct: active.reloading ? 1 - active.reloadTimer / spec.reloadTime : 1,
      abilityCooldownPct: Math.max(0, Math.min(1, 1 - active.abilityCooldown / spec.abilityCooldown)),
      overcharged: active.overchargeTimer > 0 || active.armorTimer > 0,
      floating: active.floatTimer > 0,
      shotKick: this.shotKick,
      pointerLocked: this.pointerLocked,
      autoFire: this.autoFire,
      cameraMode: this.cameraMode,
      muted: gameAudio.muted,
      targetLocked: this.targetLocked,
      respawnOverlay: soonestRespawn,
      isAiming: this.isAiming,
      aimBlend: this.aimBlend,
      scopeType:
        active.heroId === 'vex' || active.heroId === 'longshot'
          ? 'scope'
          : active.heroId === 'ranger' || active.heroId === 'bolt' || active.heroId === 'andrometa'
          ? 'reddot'
          : 'none',
      hitIndicatorAngle: this.hitIndicatorAngle,
      hitIndicatorAlpha: this.hitIndicatorAlpha,
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      bannerColor: this.bannerColor,
      sensitivity: this.sensitivity,
      radarUnits: [
        ...this.heroes
          .filter((h) => h.alive)
          .map((h, i) => ({
            id: h.id,
            x: h.pos.x,
            z: h.pos.z,
            team: h.team,
            kind: 'hero' as const,
            isPlayer: i === this.controlledIdx,
            yaw: h.yaw,
          })),
        ...this.structures
          .filter((s) => s.alive)
          .map((s) => ({
            id: s.id,
            x: s.pos.x,
            z: s.pos.z,
            team: s.team,
            kind: s.kind,
            isPlayer: false,
            yaw: 0,
          })),
      ],
      scoreboard: this.heroes.map((h, i) => {
        const hs = HERO_SPECS[h.heroId];
        return {
          id: h.id,
          name: hs.name,
          heroId: h.heroId,
          portrait: hs.assets.portrait,
          team: h.team,
          kills: h.kills,
          deaths: h.deaths,
          damage: h.damageDealt,
          alive: h.alive,
          isControlled: i === this.controlledIdx,
        };
      }),
      matchRewardCoins: this.lastRewardCoins,
      matchRewardGems: this.lastRewardGems,
      matchRewardXp: this.lastRewardXp,
      matchRewardTrophies: this.lastRewardTrophies,
      squad: blueSquad.map((h, i) => {
        const hs = HERO_SPECS[h.heroId];
        return {
          id: h.id,
          heroId: h.heroId,
          name: hs.name,
          role: hs.role,
          rarity: hs.rarity,
          level: this.profile.cardLevels[h.heroId] ?? 1,
          hp: Math.ceil(h.hp),
          maxHp: h.maxHp,
          alive: h.alive,
          respawnIn: Math.ceil(h.respawnTimer),
          isControlled: i === this.controlledIdx,
          kills: h.kills,
          abilityReadyPct: Math.max(0, Math.min(1, 1 - h.abilityCooldown / hs.abilityCooldown)),
          accentHex: hs.accentHex,
          cardGradFrom: hs.cardGradFrom,
          cardGradTo: hs.cardGradTo,
          portrait: hs.assets.portrait,
          keyHint: String(i + 1),
        };
      }),
      structures: this.structures.map((s) => ({
        id: s.id,
        team: s.team,
        kind: s.kind,
        hp: Math.ceil(s.hp),
        maxHp: s.maxHp,
        alive: s.alive,
      })),
      killFeed: this.killFeed,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('mousedown', this.onMouseDown);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) this.container.removeChild(dom);
  }
}
