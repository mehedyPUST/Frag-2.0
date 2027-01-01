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
  loadMatchStats,
  saveMatchStats,
  type CameraMode,
  type DamagePopup,
  type GamePhase,
  type HeroClassId,
  type HudSnapshot,
  type KillFeedItem,
  type MatchStats,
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
  type HeroRig,
  type SharedAssets,
  type StructureRig,
} from './models';
import { gameAudio } from './audio';

// Reusable module-scope math temporaries (zero per-frame GC)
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
  shieldTimer: number;
  overchargeTimer: number;
  dashTimer: number;
  dashDir: THREE.Vector3;
  hitFlash: number;
  recoil: number;
  walkCycle: number;
  onGround: boolean;
  kills: number;
  deaths: number;
  damageDealt: number;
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

interface Projectile {
  team: Team;
  ownerId: string;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  splashRadius: number;
  life: number;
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

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMarkersUpdate: (markers: WorldMarker[]) => void;
  onDamagePopup: (popup: DamagePopup) => void;
  onHitMarker: (crit: boolean, elim: boolean) => void;
  onPlayerHurt: () => void;
  onStatsUpdate: (stats: MatchStats) => void;
  onContextLost: () => void;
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

  private heroes: HeroEntity[] = [];
  private structures: StructureEntity[] = [];
  private pickups: PickupEntity[] = [];
  private projectiles: Projectile[] = [];
  private beams: BeamFx[] = [];
  private particles: ParticleFx[] = [];
  private rings: RingFx[] = [];

  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'third';
  private controlledIdx = 0; // Index in heroes[] (0..3 are blue team)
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
  private stats: MatchStats;
  private elapsed = 0;

  // Input state
  private keys = new Set<string>();
  private mouseDown = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerLocked = false;
  private yawSmoothed = 0;
  private pitchSmoothed = -0.06;
  private hudEmitTimer = 0;
  private markerEmitTimer = 0;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private switchCooldown = 0;

  // Shared VFX geometries
  private particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private projGeo = new THREE.SphereGeometry(0.32, 10, 8);
  private ringGeo = new THREE.RingGeometry(0.6, 1.0, 24);
  private beamGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 6);

  // Loop management
  private frameId = 0;
  private timeoutId = 0;
  private disposed = false;
  private lastFrameTime = 0;

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;
    this.stats = loadMatchStats();
    this.cb.onStatsUpdate(this.stats);
    this.isSoftwareGl = detectSoftwareGl();

    this.beamGeo.rotateX(Math.PI / 2);
    this.ringGeo.rotateX(-Math.PI / 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.15, 360);

    // Procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm sunlit key + cool sky/ground hemisphere + subtle rim light
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0xc7bba4, 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 1.95);
    sun.position.set(42, 68, 46);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 175;
    sun.shadow.camera.left = -56;
    sun.shadow.camera.right = 56;
    sun.shadow.camera.top = 56;
    sun.shadow.camera.bottom = -56;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rim.position.set(-40, 26, -50);
    this.scene.add(rim);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.assets = createSharedAssets(maxAniso);

    const env = buildArenaEnvironment(this.scene, this.assets, maxAniso);
    this.seaMesh = env.seaMesh;
    this.jumpPadRings = env.jumpPadRings;

    this.initEntities();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.lastFrameTime = performance.now();
    this.scheduleNext(true);
  }

  private initEntities(): void {
    // Clear existing entities if resetting
    for (const h of this.heroes) this.scene.remove(h.rig.root);
    for (const s of this.structures) this.scene.remove(s.rig.root);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    for (const b of this.beams) this.scene.remove(b.mesh);
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    for (const r of this.rings) this.scene.remove(r.mesh);

    this.heroes = [];
    this.structures = [];
    this.pickups = [];
    this.projectiles = [];
    this.beams = [];
    this.particles = [];
    this.rings = [];
    this.killFeed = [];
    this.timeRemaining = MATCH_DURATION;
    this.blueScore = 0;
    this.redScore = 0;
    this.blueKills = 0;
    this.redKills = 0;
    this.bunkersDestroyedByPlayer = 0;
    this.controlledIdx = 0;
    this.cameraShake = 0;

    // 4v4 Heroes (indices 0..3 = Blue, 4..7 = Red)
    const lanes = [-14, 14, -4, 4];
    (['blue', 'red'] as Team[]).forEach((team) => {
      HERO_ORDER.forEach((heroId, idx) => {
        const spec = HERO_SPECS[heroId];
        const rig = buildHeroModel(heroId, team, this.assets);
        const spawn = team === 'blue' ? BLUE_SPAWNS[idx] : RED_SPAWNS[idx];
        const startYaw = team === 'blue' ? 0 : Math.PI;
        rig.root.position.set(spawn[0], 0, spawn[1]);
        rig.root.rotation.y = startYaw;
        this.scene.add(rig.root);

        this.heroes.push({
          id: `${team}-${heroId}`,
          heroId,
          team,
          rig,
          pos: new THREE.Vector3(spawn[0], 0, spawn[1]),
          vel: new THREE.Vector3(),
          yaw: startYaw,
          pitch: -0.04,
          hp: spec.maxHp,
          maxHp: spec.maxHp,
          alive: true,
          respawnTimer: 0,
          ammo: spec.magSize,
          reloading: false,
          reloadTimer: 0,
          fireCooldown: Math.random() * 0.4,
          abilityCooldown: 0,
          shieldTimer: 0,
          overchargeTimer: 0,
          dashTimer: 0,
          dashDir: new THREE.Vector3(),
          hitFlash: 0,
          recoil: 0,
          walkCycle: Math.random() * 6,
          onGround: true,
          kills: 0,
          deaths: 0,
          damageDealt: 0,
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

    // Structures: 2 Bunkers + 1 Core per team
    const structDefs: { id: string; team: Team; kind: 'bunker' | 'core'; x: number; z: number }[] = [
      { id: 'b-bunker-l', team: 'blue', kind: 'bunker', x: -13.5, z: 25.5 },
      { id: 'b-bunker-r', team: 'blue', kind: 'bunker', x: 13.5, z: 25.5 },
      { id: 'b-core', team: 'blue', kind: 'core', x: 0, z: 39.5 },
      { id: 'r-bunker-l', team: 'red', kind: 'bunker', x: -13.5, z: -25.5 },
      { id: 'r-bunker-r', team: 'red', kind: 'bunker', x: 13.5, z: -25.5 },
      { id: 'r-core', team: 'red', kind: 'core', x: 0, z: -39.5 },
    ];

    for (const def of structDefs) {
      const rig = def.kind === 'bunker'
        ? buildBunkerModel(def.team, this.assets)
        : buildCoreModel(def.team, this.assets);
      rig.root.position.set(def.x, 0, def.z);
      rig.root.rotation.y = def.team === 'blue' ? 0 : Math.PI;
      this.scene.add(rig.root);
      const maxHp = def.kind === 'bunker' ? 560 : 1200;
      this.structures.push({
        id: def.id,
        team: def.team,
        kind: def.kind,
        rig,
        pos: new THREE.Vector3(def.x, 0, def.z),
        radius: def.kind === 'bunker' ? 2.9 : 4.2,
        height: def.kind === 'bunker' ? 3.8 : 5.6,
        hp: maxHp,
        maxHp,
        alive: true,
        fireCooldown: 0.6,
        hitFlash: 0,
      });
    }

    // Pickups: Overcharge on mid bridge, Medkits on side lanes & back plazas
    const pickupDefs: { id: string; kind: 'med' | 'overcharge'; x: number; y: number; z: number }[] = [
      { id: 'pk-mid', kind: 'overcharge', x: 0, y: 2.2, z: 0 },
      { id: 'pk-w', kind: 'med', x: -21, y: 0, z: 0 },
      { id: 'pk-e', kind: 'med', x: 21, y: 0, z: 0 },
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

    const active = this.heroes[this.controlledIdx];
    this.yawSmoothed = active.yaw;
    this.pitchSmoothed = -0.06;
  }

  public startMatch(initialHero: HeroClassId = 'blaze'): void {
    gameAudio.unlock();
    this.initEntities();
    const idx = HERO_ORDER.indexOf(initialHero);
    this.controlledIdx = idx >= 0 ? idx : 0;
    this.yawSmoothed = 0;
    this.pitchSmoothed = -0.06;
    this.phase = 'playing';
    this.keys.clear();
    this.mouseDown = false;
    this.requestPointerLockSafe();
    this.emitHud();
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
    const idx = HERO_ORDER.indexOf(heroId);
    if (idx < 0 || idx === this.controlledIdx) return;
    const target = this.heroes[idx];
    if (!target || !target.alive) return;
    this.controlledIdx = idx;
    this.yawSmoothed = target.yaw;
    this.pitchSmoothed = target.pitch;
    this.switchCooldown = 0.25;
    gameAudio.playSwitch();
    this.spawnRing(target.pos.x, target.pos.y + 0.12, target.pos.z, 0xfacc15, 2.4, 0.35);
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

  public triggerAbility(): void {
    if (this.phase !== 'playing') return;
    const h = this.heroes[this.controlledIdx];
    if (h && h.alive) {
      this.activateAbility(h, true);
    }
  }

  public requestPointerLockSafe(): void {
    try {
      const el = this.renderer.domElement;
      if (document.pointerLockElement !== el && typeof el.requestPointerLock === 'function') {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Fallback drag-to-aim handles environments where pointer lock is blocked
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
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (this.phase === 'playing') {
      if (code === 'Digit1') this.switchHero('blaze');
      else if (code === 'Digit2') this.switchHero('aegis');
      else if (code === 'Digit3') this.switchHero('viper');
      else if (code === 'Digit4') this.switchHero('nova');
      else if (code === 'KeyQ' || code === 'Tab') this.cycleHero();
      else if (code === 'KeyE') this.triggerAbility();
      else if (code === 'KeyR') this.startReload(this.heroes[this.controlledIdx]);
      else if (code === 'KeyF') this.toggleAutoFire();
      else if (code === 'KeyV') this.toggleCameraMode();
      else if (code === 'KeyM') this.toggleMute();
      else if (code === 'KeyP' || code === 'Escape') this.togglePause();
    } else if (this.phase === 'paused' && (code === 'KeyP' || code === 'Escape')) {
      this.togglePause();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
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
      this.triggerAbility();
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseDown = false;
      this.draggingLook = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    const h = this.heroes[this.controlledIdx];
    if (!h) return;

    const sens = this.cameraMode === 'first' ? 0.0022 : 0.0026;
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
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(rawDt, 0.05);

    this.elapsed += dt;

    if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt, true);
      }
      this.updateCameraPlaying(dt);
    } else if (this.phase === 'title') {
      this.updateSimulation(dt, false);
      this.updateCameraTitle();
    } else {
      // paused / victory / defeat: gentle idle animation
      this.animateEnvironment(dt);
      this.updateParticles(dt);
      this.updateCameraEnd();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.phase === 'playing') {
      this.hudEmitTimer += dt;
      this.markerEmitTimer += dt;
      if (this.hudEmitTimer >= 0.065) {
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
    this.seaMesh.position.y = -8.5 + Math.sin(this.elapsed * 0.7) * 0.14;

    for (let i = 0; i < this.jumpPadRings.length; i++) {
      const s = 0.92 + Math.sin(this.elapsed * 5 + i) * 0.12;
      this.jumpPadRings[i].scale.setScalar(s);
    }

    for (const pk of this.pickups) {
      if (!pk.active) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.active = true;
          pk.mesh.visible = true;
          this.spawnRing(pk.pos.x, pk.pos.y + 0.12, pk.pos.z, pk.kind === 'med' ? 0x10b981 : 0xf59e0b, 1.8, 0.35);
        }
      } else {
        const icon = pk.mesh.getObjectByName('pickupIcon');
        if (icon) {
          icon.rotation.y += dt * 1.9;
          icon.position.y = 1.15 + Math.sin(this.elapsed * 3.2) * 0.16;
        }
      }
    }
  }

  private updateSimulation(dt: number, isMatch: boolean): void {
    this.animateEnvironment(dt);
    this.switchCooldown = Math.max(0, this.switchCooldown - dt);
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 12, dt);

    if (isMatch) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.finishMatch(this.blueScore >= this.redScore ? 'victory' : 'defeat');
        return;
      }
    }

    // Update heroes
    for (let i = 0; i < this.heroes.length; i++) {
      const h = this.heroes[i];
      const isPlayer = isMatch && i === this.controlledIdx;
      this.updateHero(h, dt, isPlayer, isMatch);
    }

    // Auto-switch if player's hero died
    if (isMatch && !this.heroes[this.controlledIdx].alive) {
      const nextAlive = this.heroes.findIndex((x) => x.team === 'blue' && x.alive);
      if (nextAlive >= 0) {
        this.controlledIdx = nextAlive;
        const nh = this.heroes[nextAlive];
        this.yawSmoothed = nh.yaw;
        this.pitchSmoothed = nh.pitch;
        gameAudio.playSwitch();
        this.spawnRing(nh.pos.x, nh.pos.y + 0.14, nh.pos.z, 0xfacc15, 2.5, 0.35);
      }
    }

    // Update structures (bunker turrets & core animation)
    for (const s of this.structures) {
      this.updateStructure(s, dt, isMatch);
    }

    this.updateProjectiles(dt, isMatch);
    this.updateParticles(dt);

    // Prune kill feed older than 6.5s
    const cutoff = this.elapsed - 6.5;
    if (this.killFeed.length > 0 && this.killFeed[0].timestamp < cutoff) {
      this.killFeed = this.killFeed.filter((k) => k.timestamp >= cutoff);
    }
  }

  private updateHero(h: HeroEntity, dt: number, isPlayer: boolean, isMatch: boolean): void {
    const spec = HERO_SPECS[h.heroId];

    // Respawn handling
    if (!h.alive) {
      h.rig.root.visible = false;
      h.respawnTimer -= dt;
      if (h.respawnTimer <= 0) {
        this.respawnHero(h);
      }
      return;
    }

    h.rig.root.visible = true;
    h.rig.selectRing.visible = isPlayer;
    h.rig.overchargeAura.visible = h.overchargeTimer > 0;
    h.rig.shieldMesh.visible = h.shieldTimer > 0;

    // Timers
    h.fireCooldown = Math.max(0, h.fireCooldown - dt);
    h.abilityCooldown = Math.max(0, h.abilityCooldown - dt);
    h.shieldTimer = Math.max(0, h.shieldTimer - dt);
    h.overchargeTimer = Math.max(0, h.overchargeTimer - dt);
    h.recoil = THREE.MathUtils.damp(h.recoil, 0, 18, dt);

    if (h.hitFlash > 0) {
      h.hitFlash -= dt;
      const white = h.hitFlash > 0;
      h.rig.hitFlashMaterials.forEach((m, idx) => {
        m.emissive.setHex(white ? 0xffffff : 0x000000);
        m.emissiveIntensity = white ? 0.55 : 0;
        if (!white) m.color.setHex(h.rig.baseColors[idx]);
      });
    }

    if (h.reloading) {
      h.reloadTimer -= dt;
      if (h.reloadTimer <= 0) {
        h.reloading = false;
        h.ammo = spec.magSize;
      }
    }

    // Movement vector
    const moveSpeed = spec.speed * (h.overchargeTimer > 0 ? 1.28 : 1.0);
    let wantsFire = false;
    let wantsJump = false;

    if (isPlayer) {
      let fwd = 0;
      let strafe = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
      wantsJump = this.keys.has('Space');

      _vDir.set(-Math.sin(h.yaw), 0, -Math.cos(h.yaw));
      _vRight.set(Math.cos(h.yaw), 0, -Math.sin(h.yaw));
      _vA.set(0, 0, 0).addScaledVector(_vDir, fwd).addScaledVector(_vRight, strafe);
      if (_vA.lengthSq() > 0.001) _vA.normalize().multiplyScalar(moveSpeed);

      h.vel.x = THREE.MathUtils.damp(h.vel.x, _vA.x, 14, dt);
      h.vel.z = THREE.MathUtils.damp(h.vel.z, _vA.z, 14, dt);

      // Check reticle lock for auto-fire assist
      this.targetLocked = this.checkReticleOnEnemy(h);
      wantsFire = this.mouseDown || this.keys.has('KeyJ') || (this.autoFire && this.targetLocked);
    } else {
      const aiRes = this.computeAi(h, dt, moveSpeed);
      wantsFire = aiRes.wantsFire;
      wantsJump = aiRes.wantsJump;
    }

    // Dash override
    if (h.dashTimer > 0) {
      h.dashTimer -= dt;
      h.vel.x = h.dashDir.x * 27;
      h.vel.z = h.dashDir.z * 27;
    }

    // Jump & gravity
    if (wantsJump && h.onGround) {
      h.vel.y = 11.2;
      h.onGround = false;
    }
    h.vel.y -= 28 * dt;

    // Move & collide horizontally
    const r = 0.65;
    let nx = h.pos.x + h.vel.x * dt;
    let nz = h.pos.z + h.vel.z * dt;
    const ny = h.pos.y + h.vel.y * dt;

    nx = THREE.MathUtils.clamp(nx, -ARENA_HALF_W + r, ARENA_HALF_W - r);
    nz = THREE.MathUtils.clamp(nz, -ARENA_HALF_L + r, ARENA_HALF_L - r);

    // Resolve horizontal obstacle AABBs
    for (const ob of ARENA_OBSTACLES) {
      if (h.pos.y >= ob.maxY - 0.18) continue; // standing on top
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

    // Resolve structure cylinder collision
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

    // Ground height check (ramps + mid bridge)
    const groundY = this.groundHeightAt(nx, nz, h.pos.y);
    if (ny <= groundY) {
      h.pos.y = groundY;
      h.vel.y = 0;
      h.onGround = true;
    } else {
      h.pos.y = ny;
      h.onGround = false;
    }

    h.pos.x = nx;
    h.pos.z = nz;

    // Jump pads check
    for (const jp of ARENA_JUMP_PADS) {
      if (h.pos.y <= 0.45 && Math.hypot(h.pos.x - jp.x, h.pos.z - jp.z) <= jp.radius) {
        h.vel.y = jp.boostY;
        h.onGround = false;
        this.spawnRing(jp.x, 0.25, jp.z, 0xf59e0b, 2.8, 0.35);
        if (isPlayer) gameAudio.playJumpPad();
      }
    }

    // Pickups check
    for (const pk of this.pickups) {
      if (!pk.active) continue;
      if (Math.hypot(h.pos.x - pk.pos.x, h.pos.z - pk.pos.z) < 1.9 && Math.abs(h.pos.y - pk.pos.y) < 1.8) {
        if (pk.kind === 'med' && h.hp < h.maxHp) {
          h.hp = Math.min(h.maxHp, h.hp + 60);
          pk.active = false;
          pk.respawnTimer = 11;
          pk.mesh.visible = false;
          this.spawnRing(pk.pos.x, pk.pos.y + 0.14, pk.pos.z, 0x10b981, 2.2, 0.35);
          if (isPlayer) gameAudio.playPickup();
        } else if (pk.kind === 'overcharge') {
          h.overchargeTimer = 7.5;
          pk.active = false;
          pk.respawnTimer = 16;
          pk.mesh.visible = false;
          this.spawnRing(pk.pos.x, pk.pos.y + 0.14, pk.pos.z, 0xf59e0b, 2.6, 0.4);
          if (isPlayer) gameAudio.playPickup();
        }
      }
    }

    // Fire weapon
    if (wantsFire && !h.reloading && h.fireCooldown <= 0) {
      this.fireWeapon(h, isPlayer, isMatch);
    }

    // Animate rig
    h.rig.root.position.copy(h.pos);
    h.rig.root.rotation.y = h.yaw;
    h.rig.root.visible = !(isPlayer && this.cameraMode === 'first');

    const horizSpeed = Math.hypot(h.vel.x, h.vel.z);
    if (horizSpeed > 0.6 && h.onGround) {
      h.walkCycle += dt * horizSpeed * 1.15;
      const swing = Math.sin(h.walkCycle) * 0.58;
      h.rig.legL.rotation.x = swing;
      h.rig.legR.rotation.x = -swing;
      h.rig.body.position.y = Math.abs(Math.sin(h.walkCycle)) * 0.08;
    } else {
      h.rig.legL.rotation.x = THREE.MathUtils.damp(h.rig.legL.rotation.x, 0, 12, dt);
      h.rig.legR.rotation.x = THREE.MathUtils.damp(h.rig.legR.rotation.x, 0, 12, dt);
      h.rig.body.position.y = THREE.MathUtils.damp(h.rig.body.position.y, 0, 12, dt);
    }

    h.rig.armR.rotation.x = h.pitch * 0.6 + h.recoil * 0.3;
    h.rig.weapon.position.z = -0.45 + h.recoil * 0.16;
  }

  private computeAi(h: HeroEntity, dt: number, moveSpeed: number): { wantsFire: boolean; wantsJump: boolean } {
    const spec = HERO_SPECS[h.heroId];
    const enemyTeam: Team = h.team === 'blue' ? 'red' : 'blue';

    // Find closest enemy hero or living structure
    let targetPos: THREE.Vector3 | null = null;
    let targetIsHero = false;
    let bestScore = Infinity;

    for (const e of this.heroes) {
      if (e.team !== enemyTeam || !e.alive) continue;
      const d = h.pos.distanceTo(e.pos);
      if (d < 40 && d < bestScore) {
        bestScore = d;
        targetPos = e.pos;
        targetIsHero = true;
      }
    }

    // Also evaluate enemy structures (bunkers prioritized before core)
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

    if (!targetPos && objStruct) {
      targetPos = objStruct.pos;
    }

    // Periodically pick a tactical movement goal
    h.aiThinkTimer -= dt;
    h.strafeTimer -= dt;
    if (h.strafeTimer <= 0) {
      h.strafeTimer = 1.1 + Math.random() * 1.4;
      h.strafeSign *= -1;
    }

    if (h.aiThinkTimer <= 0) {
      h.aiThinkTimer = 0.55 + Math.random() * 0.35;
      // Low HP? grab nearby active medkit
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
        if (bestMed) {
          h.aiTargetPos.copy(bestMed.pos);
        } else if (objStruct) {
          h.aiTargetPos.copy(objStruct.pos);
        }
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

    // Movement vector toward goal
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
      const dy = targetPos.y + 1.1 - (h.pos.y + 1.35);
      const dz = targetPos.z - h.pos.z;
      const dist = Math.hypot(dx, dz);
      const desiredYaw = Math.atan2(-dx, -dz);
      const diffYaw = Math.atan2(Math.sin(desiredYaw - h.yaw), Math.cos(desiredYaw - h.yaw));
      h.yaw += diffYaw * Math.min(1, dt * 6.5);
      h.pitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.max(1, dist)), -0.35, 0.35);

      const hasLos = this.hasLineOfSight(h.pos, targetPos);
      if (dist < spec.range * 0.92 && Math.abs(diffYaw) < 0.24 && hasLos) {
        wantsFire = true;
      }

      // Strafe in combat & hold preferred range
      const prefRange = h.heroId === 'aegis' ? 11 : h.heroId === 'viper' ? 28 : 17;
      if (dist < prefRange && hasLos) {
        const rightX = Math.cos(h.yaw) * h.strafeSign;
        const rightZ = -Math.sin(h.yaw) * h.strafeSign;
        desiredX = rightX * 0.85 - (dx / Math.max(1, dist)) * 0.2;
        desiredZ = rightZ * 0.85 - (dz / Math.max(1, dist)) * 0.2;
      }

      // Occasionally use AI ability
      if (h.abilityCooldown <= 0 && hasLos && dist < 24 && Math.random() < dt * 0.45) {
        this.activateAbility(h, false);
      }
    } else if (distToGoal > 1) {
      const desiredYaw = Math.atan2(-_vA.x, -_vA.z);
      const diffYaw = Math.atan2(Math.sin(desiredYaw - h.yaw), Math.cos(desiredYaw - h.yaw));
      h.yaw += diffYaw * Math.min(1, dt * 5.0);
    }

    // Stuck detection: nudge perpendicular or jump
    h.stuckTimer += dt;
    if (h.stuckTimer > 0.7) {
      if (h.pos.distanceTo(h.lastCheckPos) < 1.1 && targetIsHero === false) {
        h.strafeSign *= -1;
        h.aiTargetPos.x = THREE.MathUtils.clamp(h.pos.x + h.strafeSign * 10, -24, 24);
        wantsJump = Math.random() < 0.4;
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

    if (h.heroId === 'blaze') {
      // Jet Dash forward
      const fx = -Math.sin(h.yaw);
      const fz = -Math.cos(h.yaw);
      h.dashDir.set(fx, 0, fz).normalize();
      h.dashTimer = 0.28;
      this.spawnBurst(h.pos.x, h.pos.y + 1.0, h.pos.z, 0xf59e0b, 14, 7);
      if (isPlayer) this.cameraShake = 0.28;
    } else if (h.heroId === 'aegis') {
      // Deployable Front Energy Shield
      h.shieldTimer = 4.6;
      this.spawnRing(h.pos.x, h.pos.y + 0.14, h.pos.z, 0x06b6d4, 3.2, 0.45);
    } else if (h.heroId === 'viper') {
      // High-power Piercing Rail Shot
      this.fireShot(h, 88, 0.0, 115, 0x10b981, true, isPlayer, true);
      if (isPlayer) this.cameraShake = 0.42;
    } else {
      // Nova Shockwave Blast around self
      const blastR = 8.5;
      this.spawnRing(h.pos.x, h.pos.y + 0.25, h.pos.z, 0xa855f7, blastR, 0.42);
      this.spawnBurst(h.pos.x, h.pos.y + 1.1, h.pos.z, 0xa855f7, 22, 12);
      gameAudio.playExplosion(false);
      if (isPlayer) this.cameraShake = 0.45;
      const dmg = 58 * (h.overchargeTimer > 0 ? 1.35 : 1);
      for (const e of this.heroes) {
        if (e.team === h.team || !e.alive) continue;
        const d = e.pos.distanceTo(h.pos);
        if (d <= blastR) {
          this.damageHero(e, Math.round(dmg * (1 - d / (blastR * 1.4))), h, true, isPlayer);
          _vB.subVectors(e.pos, h.pos).setY(0).normalize();
          e.vel.addScaledVector(_vB, 14);
          e.vel.y = 6.5;
        }
      }
      for (const s of this.structures) {
        if (s.team === h.team || !s.alive) continue;
        if (s.pos.distanceTo(h.pos) <= blastR + s.radius) {
          this.damageStructure(s, Math.round(dmg), h, true);
        }
      }
    }
  }

  private startReload(h: HeroEntity): void {
    const spec = HERO_SPECS[h.heroId];
    if (h.reloading || h.ammo >= spec.magSize) return;
    h.reloading = true;
    h.reloadTimer = spec.reloadTime;
  }

  private fireWeapon(h: HeroEntity, isPlayer: boolean, isMatch: boolean): void {
    const spec = HERO_SPECS[h.heroId];
    if (h.ammo <= 0) {
      this.startReload(h);
      return;
    }

    h.ammo -= 1;
    h.fireCooldown = 1 / spec.fireRate;
    h.recoil = 1.0;

    if (h.ammo === 0) {
      this.startReload(h);
    }

    if (isMatch) {
      gameAudio.playShoot(h.heroId, isPlayer);
    }

    const dmgBoost = h.overchargeTimer > 0 ? 1.35 : 1.0;
    const baseDmg = Math.round(spec.damage * dmgBoost);

    if (spec.projectileSpeed > 0) {
      // Plasma orb projectile (Nova)
      h.rig.muzzlePoint.getWorldPosition(_vA);
      const dir = this.computeAimDirection(h, isPlayer, spec.spread);
      const mat = new THREE.MeshBasicMaterial({ color: h.team === 'blue' ? 0xc084fc : 0xfb7185 });
      const mesh = new THREE.Mesh(this.projGeo, mat);
      mesh.position.copy(_vA);
      this.scene.add(mesh);
      this.projectiles.push({
        team: h.team,
        ownerId: h.id,
        pos: _vA.clone(),
        vel: dir.clone().multiplyScalar(spec.projectileSpeed),
        damage: baseDmg,
        splashRadius: spec.splashRadius,
        life: 2.2,
        mesh,
      });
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
      this.cameraShake = Math.max(this.cameraShake, h.heroId === 'blaze' ? 0.08 : 0.22);
    }
  }

  private computeAimDirection(h: HeroEntity, isPlayer: boolean, spread: number): THREE.Vector3 {
    const out = _vDir;
    if (isPlayer) {
      // Aim through the center of the camera crosshair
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
    for (const e of this.heroes) {
      if (e.team === player.team || !e.alive) continue;
      _vB.set(e.pos.x, e.pos.y + 1.15, e.pos.z).sub(origin);
      const t = _vB.dot(_vDir);
      if (t < 2 || t > spec.range) continue;
      const perpSq = _vB.lengthSq() - t * t;
      if (perpSq < 1.35 * 1.35) return true;
    }
    for (const s of this.structures) {
      if (s.team === player.team || !s.alive) continue;
      _vB.set(s.pos.x, s.pos.y + 2.0, s.pos.z).sub(origin);
      const t = _vB.dot(_vDir);
      if (t < 2 || t > spec.range) continue;
      const perpSq = _vB.lengthSq() - t * t;
      if (perpSq < (s.radius + 0.6) * (s.radius + 0.6)) return true;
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
    h.rig.muzzlePoint.getWorldPosition(_vA);
    const origin = isPlayer ? this.camera.position : _vA;
    const dir = this.computeAimDirection(h, isPlayer, spread);

    let closestT = range;
    let hitType: 'none' | 'obstacle' | 'hero' | 'structure' | 'shield' = 'none';
    let hitHero: HeroEntity | null = null;
    let hitStruct: StructureEntity | null = null;

    // Obstacle AABB check
    for (const ob of ARENA_OBSTACLES) {
      const t = this.rayBoxIntersect(origin, dir, ob);
      if (t !== null && t > 0.3 && t < closestT) {
        closestT = t;
        hitType = 'obstacle';
      }
    }

    // Enemy heroes & deployable shields
    for (const e of this.heroes) {
      if (e.team === h.team || !e.alive) continue;
      // Check Aegis front shield
      if (e.shieldTimer > 0 && !pierce) {
        const shieldPosX = e.pos.x - Math.sin(e.yaw) * 1.9;
        const shieldPosZ = e.pos.z - Math.cos(e.yaw) * 1.9;
        const tS = this.raySphereIntersect(origin, dir, shieldPosX, e.pos.y + 1.3, shieldPosZ, 1.85);
        if (tS !== null && tS > 0.3 && tS < closestT) {
          closestT = tS;
          hitType = 'shield';
        }
      }
      const t = this.raySphereIntersect(origin, dir, e.pos.x, e.pos.y + 1.15, e.pos.z, 1.05);
      if (t !== null && t > 0.3 && (pierce || t < closestT)) {
        if (pierce && isMatch) {
          this.damageHero(e, damage, h, true, isPlayer);
        } else {
          closestT = t;
          hitType = 'hero';
          hitHero = e;
          hitStruct = null;
        }
      }
    }

    // Enemy structures
    for (const s of this.structures) {
      if (s.team === h.team || !s.alive) continue;
      const t = this.raySphereIntersect(origin, dir, s.pos.x, s.pos.y + s.height * 0.45, s.pos.z, s.radius + 0.35);
      if (t !== null && t > 0.3 && t < closestT) {
        closestT = t;
        hitType = 'structure';
        hitStruct = s;
        hitHero = null;
      }
    }

    const endX = origin.x + dir.x * closestT;
    const endY = origin.y + dir.y * closestT;
    const endZ = origin.z + dir.z * closestT;

    // Spawn crisp tracer beam from muzzle to impact point
    this.spawnBeam(_vA.x, _vA.y, _vA.z, endX, endY, endZ, beamColor, pierce ? 2.4 : 1.0);

    if (hitType === 'hero' && hitHero) {
      const crit = endY > hitHero.pos.y + 1.65;
      if (isMatch) {
        this.damageHero(hitHero, crit ? Math.round(damage * 1.45) : damage, h, crit, isPlayer);
      }
      this.spawnBurst(endX, endY, endZ, beamColor, 6, 6);
    } else if (hitType === 'structure' && hitStruct) {
      if (isMatch) {
        this.damageStructure(hitStruct, damage, h, isPlayer);
      }
      this.spawnBurst(endX, endY, endZ, beamColor, 5, 5);
    } else if (hitType === 'shield') {
      this.spawnBurst(endX, endY, endZ, 0x38bdf8, 8, 6);
    } else if (hitType === 'obstacle') {
      this.spawnBurst(endX, endY, endZ, 0xfef3c7, 4, 4);
    }
  }

  private updateStructure(s: StructureEntity, dt: number, isMatch: boolean): void {
    if (!s.alive) {
      s.rig.root.visible = false;
      return;
    }

    const hpPct = s.hp / s.maxHp;
    s.rig.hpRing.scale.setScalar(0.65 + hpPct * 0.35);
    s.rig.hpRingMat.opacity = 0.45 + hpPct * 0.45;

    if (s.hitFlash > 0) {
      s.hitFlash -= dt;
      s.rig.coreMat.emissiveIntensity = s.hitFlash > 0 ? 1.8 : s.kind === 'core' ? 0.9 : 0.45;
    }

    if (s.kind === 'core') {
      if (s.rig.crystal) {
        s.rig.crystal.rotation.y += dt * 1.1;
        s.rig.crystal.position.y = 3.85 + Math.sin(this.elapsed * 2.2) * 0.28;
      }
      if (s.rig.haloA) s.rig.haloA.rotation.z += dt * 0.9;
      if (s.rig.haloB) s.rig.haloB.rotation.x += dt * 1.2;
    } else if (s.rig.turret) {
      // Bunker turret targets nearest enemy hero within 24m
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
          this.spawnBeam(_vA.x, _vA.y, _vA.z, target.pos.x, target.pos.y + 1.1, target.pos.z, color, 1.3);
          if (isMatch) {
            this.damageHero(target, 11, null, false, false);
          }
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
    target.hp -= amount;
    target.hitFlash = 0.09;
    if (attacker) attacker.damageDealt += amount;

    const targetIsPlayer = this.phase === 'playing' && this.heroes[this.controlledIdx]?.id === target.id;
    if (targetIsPlayer) {
      this.cb.onPlayerHurt();
      this.cameraShake = Math.max(this.cameraShake, 0.25);
    }

    if (attackerIsPlayer) {
      this.projectPopup(target.pos.x, target.pos.y + 2.2, target.pos.z, amount, crit, crit ? '#facc15' : '#ffffff');
      gameAudio.playHit(crit);
      this.cb.onHitMarker(crit, target.hp <= 0);
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.deaths += 1;
      target.respawnTimer = 4.2;
      target.rig.root.visible = false;
      this.spawnBurst(target.pos.x, target.pos.y + 1.1, target.pos.z, target.team === 'blue' ? 0x38bdf8 : 0xfb7185, 22, 11);
      this.spawnRing(target.pos.x, target.pos.y + 0.2, target.pos.z, target.team === 'blue' ? 0x38bdf8 : 0xfb7185, 3.0, 0.4);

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
          gameAudio.playElim();
        }
      }

      this.pushKillFeed({
        id: this.nextId++,
        killerName: attacker ? HERO_SPECS[attacker.heroId].name : 'Bunker Turret',
        killerTeam: target.team === 'red' ? 'blue' : 'red',
        victimName: HERO_SPECS[target.heroId].name,
        victimTeam: target.team,
        kind: 'elim',
        timestamp: this.elapsed,
      });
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
      this.projectPopup(s.pos.x, s.pos.y + s.height + 0.5, s.pos.z, amount, false, '#fde047');
      gameAudio.playHit(false);
      this.cb.onHitMarker(false, s.hp <= 0);
    }

    if (s.hp <= 0) {
      s.hp = 0;
      s.alive = false;
      s.rig.root.visible = false;
      gameAudio.playExplosion(true);
      this.cameraShake = Math.max(this.cameraShake, 0.55);
      this.spawnBurst(s.pos.x, s.pos.y + 2.2, s.pos.z, s.team === 'blue' ? 0x38bdf8 : 0xfb7185, 34, 15);
      this.spawnRing(s.pos.x, 0.3, s.pos.z, 0xf59e0b, s.kind === 'core' ? 12 : 7, 0.65);

      const pts = s.kind === 'core' ? SCORE_CORE : SCORE_BUNKER;
      if (s.team === 'red') {
        this.blueScore += pts;
        if (attackerIsPlayer && s.kind === 'bunker') this.bunkersDestroyedByPlayer += 1;
      } else {
        this.redScore += pts;
      }

      this.pushKillFeed({
        id: this.nextId++,
        killerName: attacker ? HERO_SPECS[attacker.heroId].name : 'Team',
        killerTeam: s.team === 'red' ? 'blue' : 'red',
        victimName: s.kind === 'core' ? 'Base Core' : 'Bunker',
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
    const idx = HERO_ORDER.indexOf(h.heroId);
    const spawn = h.team === 'blue' ? BLUE_SPAWNS[idx] : RED_SPAWNS[idx];
    const spec = HERO_SPECS[h.heroId];
    h.pos.set(spawn[0], 0, spawn[1]);
    h.vel.set(0, 0, 0);
    h.yaw = h.team === 'blue' ? 0 : Math.PI;
    h.hp = spec.maxHp;
    h.ammo = spec.magSize;
    h.reloading = false;
    h.alive = true;
    h.rig.root.visible = true;
    this.spawnRing(h.pos.x, 0.14, h.pos.z, h.team === 'blue' ? 0x38bdf8 : 0xfb7185, 2.2, 0.35);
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

    const playerElims = this.heroes
      .filter((h) => h.team === 'blue')
      .reduce((acc, h) => acc + h.kills, 0);
    this.stats = {
      bestScore: Math.max(this.stats.bestScore, this.blueScore),
      wins: this.stats.wins + (result === 'victory' ? 1 : 0),
      matches: this.stats.matches + 1,
      totalElims: this.stats.totalElims + playerElims,
    };
    saveMatchStats(this.stats);
    this.cb.onStatsUpdate(this.stats);
    this.emitHud();
  }

  private updateProjectiles(dt: number, isMatch: boolean): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vel.y -= 9.5 * dt; // subtle arc
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let explode = p.life <= 0 || p.pos.y <= this.groundHeightAt(p.pos.x, p.pos.z, p.pos.y + 0.5);

      if (!explode) {
        for (const ob of ARENA_OBSTACLES) {
          if (
            p.pos.x >= ob.minX && p.pos.x <= ob.maxX &&
            p.pos.y >= ob.minY && p.pos.y <= ob.maxY &&
            p.pos.z >= ob.minZ && p.pos.z <= ob.maxZ
          ) {
            explode = true;
            break;
          }
        }
      }

      if (!explode) {
        for (const e of this.heroes) {
          if (e.team === p.team || !e.alive) continue;
          if (Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) < 1.15 && Math.abs(p.pos.y - (e.pos.y + 1.1)) < 1.4) {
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
        this.spawnBurst(p.pos.x, Math.max(0.2, p.pos.y), p.pos.z, 0xa855f7, 14, 9);
        this.spawnRing(p.pos.x, Math.max(0.15, p.pos.y * 0.2), p.pos.z, 0xc084fc, p.splashRadius, 0.35);
        if (isMatch) {
          if (ownerIsPlayer) gameAudio.playExplosion(false);
          for (const e of this.heroes) {
            if (e.team === p.team || !e.alive) continue;
            const d = e.pos.distanceTo(p.pos);
            if (d <= p.splashRadius) {
              const falloff = 1 - (d / p.splashRadius) * 0.45;
              this.damageHero(e, Math.round(p.damage * falloff), owner, false, ownerIsPlayer);
            }
          }
          for (const s of this.structures) {
            if (s.team === p.team || !s.alive) continue;
            const d = s.pos.distanceTo(p.pos);
            if (d <= p.splashRadius + s.radius) {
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
        pt.mesh.rotation.x += dt * 7;
        pt.mesh.rotation.y += dt * 5;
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
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      }
    }
  }

  private spawnBeam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: number, thick = 1): void {
    const dist = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    if (dist < 0.2) return;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.beamGeo, mat);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.scale.set(thick, thick, dist);
    mesh.lookAt(x2, y2, z2);
    this.scene.add(mesh);
    this.beams.push({ mesh, life: 0.085, maxLife: 0.085 });
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number, speed: number): void {
    if (this.particles.length > 90) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      const scale0 = 0.65 + Math.random() * 0.9;
      mesh.scale.setScalar(scale0);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 1.4,
          Math.random() * speed * 1.1 + 1.5,
          (Math.random() - 0.5) * speed * 1.4
        ),
        life: 0.35 + Math.random() * 0.32,
        maxLife: 0.67,
        gravity: 20,
        scale0,
      });
    }
  }

  private spawnRing(x: number, y: number, z: number, color: number, maxScale: number, duration: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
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
    this.pitchSmoothed = THREE.MathUtils.damp(this.pitchSmoothed, h.pitch, 20, dt);

    const sinY = Math.sin(this.yawSmoothed);
    const cosY = Math.cos(this.yawSmoothed);
    const sinP = Math.sin(this.pitchSmoothed);
    const cosP = Math.cos(this.pitchSmoothed);

    const shakeX = (Math.random() - 0.5) * this.cameraShake * 0.35;
    const shakeY = (Math.random() - 0.5) * this.cameraShake * 0.35;

    if (this.cameraMode === 'first') {
      _camPos.set(h.pos.x + shakeX, h.pos.y + 1.72 + shakeY, h.pos.z);
      _camTarget.set(
        _camPos.x - sinY * cosP * 20,
        _camPos.y + sinP * 20,
        _camPos.z - cosY * cosP * 20
      );
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
    } else {
      // Crisp FRAG-style 3rd-person over-the-shoulder camera
      const dist = 5.4;
      const rightOff = 1.1;
      const rightX = cosY;
      const rightZ = -sinY;

      _camTarget.set(
        h.pos.x + rightX * rightOff - sinY * 14,
        h.pos.y + 1.85 + sinP * 14,
        h.pos.z + rightZ * rightOff - cosY * 14
      );
      _camPos.set(
        h.pos.x + rightX * rightOff + sinY * cosP * dist + shakeX,
        Math.max(0.85, h.pos.y + 2.45 - sinP * dist * 0.72 + shakeY),
        h.pos.z + rightZ * rightOff + cosY * cosP * dist
      );
      // Keep camera inside arena perimeter
      _camPos.x = THREE.MathUtils.clamp(_camPos.x, -ARENA_HALF_W + 0.8, ARENA_HALF_W - 0.8);
      _camPos.z = THREE.MathUtils.clamp(_camPos.z, -ARENA_HALF_L + 0.8, ARENA_HALF_L - 0.8);

      this.camera.position.lerp(_camPos, Math.min(1, dt * 16));
      this.camera.lookAt(_camTarget);
    }

    const targetFov = h.dashTimer > 0 ? 74 : h.overchargeTimer > 0 ? 67 : this.cameraMode === 'first' ? 68 : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateCameraTitle(): void {
    const a = this.elapsed * 0.14;
    const radius = 38;
    this.camera.position.set(Math.sin(a) * radius, 21 + Math.sin(a * 1.4) * 3, Math.cos(a) * (radius + 6));
    this.camera.lookAt(0, 1.5, 0);
  }

  private updateCameraEnd(): void {
    const a = this.elapsed * 0.2;
    this.camera.position.set(Math.sin(a) * 40, 22, Math.cos(a) * 42);
    this.camera.lookAt(0, 1.8, 0);
  }

  private groundHeightAt(x: number, z: number, currentY: number): number {
    let h = 0;
    // Check ramps
    for (const r of ARENA_RAMPS) {
      if (Math.abs(x - r.x) <= r.width / 2 && Math.abs(z - r.z) <= r.length / 2) {
        const t = r.dirZ === -1
          ? (r.z + r.length / 2 - z) / r.length
          : (z - (r.z - r.length / 2)) / r.length;
        h = Math.max(h, THREE.MathUtils.clamp(t, 0, 1) * r.height);
      }
    }
    // Check walkable bridge top
    for (const ob of ARENA_OBSTACLES) {
      if (!ob.walkableTop) continue;
      if (x >= ob.minX - 0.15 && x <= ob.maxX + 0.15 && z >= ob.minZ - 0.15 && z <= ob.maxZ + 0.15) {
        if (currentY >= ob.maxY - 0.85) {
          h = Math.max(h, ob.maxY);
        }
      }
    }
    return h;
  }

  private isOnRampApproach(x: number, z: number, ob: (typeof ARENA_OBSTACLES)[number]): boolean {
    if (ob.id !== 'mid-bridge') return false;
    return Math.abs(x) < 3.9 && Math.abs(z) <= 6.2;
  }

  private hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    _vB.set(from.x, from.y + 1.4, from.z);
    _vC.set(to.x - from.x, to.y - from.y, to.z - from.z);
    const dist = _vC.length();
    if (dist < 0.5) return true;
    _vC.divideScalar(dist);
    for (const ob of ARENA_OBSTACLES) {
      if (ob.maxY < 1.8) continue;
      const t = this.rayBoxIntersect(_vB, _vC, ob);
      if (t !== null && t > 0.4 && t < dist - 0.5) return false;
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
    return tmin >= 0 ? tmin : tmax;
  }

  private raySphereIntersect(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    cx: number,
    cy: number,
    cz: number,
    r: number
  ): number | null {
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
      if (this.camera.position.distanceTo(hero.pos) > 52) continue;
      _vC.set(hero.pos.x, hero.pos.y + 2.55, hero.pos.z).project(this.camera);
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
      _vC.set(s.pos.x, s.pos.y + (s.kind === 'core' ? 6.4 : 4.4), s.pos.z).project(this.camera);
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
    const soonestRespawn = anyBlueAlive
      ? 0
      : Math.max(0, ...blueSquad.map((h) => h.respawnTimer));

    this.cb.onHudUpdate({
      phase: this.phase,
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
      abilityName: spec.abilityName,
      hp: Math.ceil(active.hp),
      maxHp: active.maxHp,
      ammo: active.ammo,
      maxAmmo: spec.magSize,
      reloading: active.reloading,
      reloadPct: active.reloading ? 1 - active.reloadTimer / spec.reloadTime : 1,
      abilityCooldownPct: Math.max(0, Math.min(1, 1 - active.abilityCooldown / spec.abilityCooldown)),
      overcharged: active.overchargeTimer > 0,
      shieldActive: active.shieldTimer > 0,
      pointerLocked: this.pointerLocked,
      autoFire: this.autoFire,
      cameraMode: this.cameraMode,
      muted: gameAudio.muted,
      targetLocked: this.targetLocked,
      respawnOverlay: soonestRespawn,
      squad: blueSquad.map((h, i) => {
        const hs = HERO_SPECS[h.heroId];
        return {
          id: h.id,
          heroId: h.heroId,
          name: hs.name,
          role: hs.role,
          hp: Math.ceil(h.hp),
          maxHp: h.maxHp,
          alive: h.alive,
          respawnIn: Math.ceil(h.respawnTimer),
          isControlled: i === this.controlledIdx,
          kills: h.kills,
          abilityReadyPct: Math.max(0, Math.min(1, 1 - h.abilityCooldown / hs.abilityCooldown)),
          accentHex: hs.accentHex,
          keyHint: hs.keyHint,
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
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
