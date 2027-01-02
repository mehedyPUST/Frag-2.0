import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ARENA_OBSTACLES,
  CameraMode,
  GraphicsQuality,
  JUMP_PADS,
  LightingPreset,
  PlayerProfile,
  SOLID_WALLS,
  Team,
  getEquippedSkin,
} from '../data/fraggoModels';
import { ArenaEngine } from '../game/arenaEngine';
import {
  afterDraw,
  createAsphaltTextures,
  createBuildingFacadeTexture,
  createConcreteTextures,
  createContactShadowTexture,
  createRenderer,
  createSkyDome,
  disposeObject3D,
  getLightingConfig,
  setupRoomEnvironment,
} from './glUtils';
import { HeroRig, buildHeroRig, buildWeaponMesh, updateHeroRig } from './heroRigBuilder';

export interface WorldHudMarker {
  id: string;
  screenX: number; // 0..1
  screenY: number; // 0..1
  name: string;
  hpFrac: number;
  team: Team;
  kind: 'unit' | 'bunker' | 'core';
  isPlayer: boolean;
}

interface ArenaScene3DProps {
  engine: ArenaEngine;
  profile: PlayerProfile;
  cameraMode: CameraMode;
  cameraDistance: number;
  graphicsQuality: GraphicsQuality;
  lightingPreset: LightingPreset;
  isPlaying: boolean;
  onMarkers?: (markers: WorldHudMarker[]) => void;
  onFps?: (fps: number) => void;
}

// Reusable scratch math objects (zero GC in loop)
const _projVec = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _camOrigin = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export const ArenaScene3D: React.FC<ArenaScene3DProps> = ({
  engine,
  profile,
  cameraMode,
  cameraDistance,
  graphicsQuality,
  lightingPreset,
  isPlaying,
  onMarkers,
  onFps,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const refs = useRef({ engine, profile, cameraMode, cameraDistance, isPlaying, onMarkers, onFps });
  refs.current = { engine, profile, cameraMode, cameraDistance, isPlaying, onMarkers, onFps };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, profile: qProf, isSoftwareGl } = createRenderer(container, graphicsQuality);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const lCfg = getLightingConfig(lightingPreset);
    renderer.toneMappingExposure = lCfg.exposure;
    scene.fog = new THREE.Fog(lCfg.fogColor, qProf.fogNear, qProf.fogFar);
    const envTex = setupRoomEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      420,
    );
    scene.add(camera);

    // Atmospheric sky dome
    const sky = createSkyDome(lightingPreset);
    scene.add(sky.mesh);

    // 3-point lighting rig
    const keyLight = new THREE.DirectionalLight(lCfg.keyColor, lCfg.keyIntensity);
    keyLight.position.set(24, 38, 18);
    if (qProf.shadows) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(qProf.shadowMapSize, qProf.shadowMapSize);
      const d = 42;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.near = 4;
      keyLight.shadow.camera.far = 110;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.03;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(lCfg.hemiSky, lCfg.hemiGround, lCfg.hemiIntensity);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(lCfg.rimColor, lCfg.rimIntensity);
    rimLight.position.set(-28, 18, -32);
    scene.add(rimLight);

    // ---- REALISTIC URBAN ENVIRONMENT ----
    const asphalt = createAsphaltTextures(maxAniso);
    const concrete = createConcreteTextures(maxAniso);

    // Expanded outer city ground (eliminates floating-box void look)
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshStandardMaterial({ color: 0x202735, roughness: 0.9, metalness: 0.05 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.08;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    // Main playable wet-asphalt street combat deck
    const arenaFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF_W * 2 + 4, ARENA_HALF_L * 2 + 4),
      new THREE.MeshStandardMaterial({
        map: asphalt.map,
        roughnessMap: asphalt.roughnessMap,
        bumpMap: asphalt.bumpMap,
        bumpScale: 0.025,
        roughness: 0.78,
        metalness: 0.14,
      }),
    );
    arenaFloor.rotation.x = -Math.PI / 2;
    arenaFloor.position.y = 0;
    arenaFloor.receiveShadow = true;
    scene.add(arenaFloor);

    // Raised concrete sidewalks flanking the combat boulevard
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: concrete.map,
      bumpMap: concrete.bumpMap,
      bumpScale: 0.02,
      roughness: 0.86,
      metalness: 0.06,
    });
    for (const side of [-1, 1]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(8, 0.24, ARENA_HALF_L * 2 + 24), sidewalkMat);
      walk.position.set(side * (ARENA_HALF_W + 4.2), 0.12, 0);
      walk.receiveShadow = true;
      scene.add(walk);
    }

    // Center gold lane divider, crosswalks & team spawn circles
    const roadLineMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 });
    for (const off of [-0.36, 0.36]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.18, ARENA_HALF_L * 2 - 4), roadLineMat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(off, 0.02, 0);
      scene.add(l);
    }
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1 });
    for (const zMark of [-22, 22]) {
      for (let i = -3; i <= 3; i++) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), whiteMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(i * 2.2, 0.022, zMark);
        scene.add(stripe);
      }
    }
    for (const [zPos, col] of [[34, 0x38bdf8], [-34, 0xff334b]] as const) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.2, 4.65, 48),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.03, zPos);
      scene.add(ring);
    }

    // Perimeter low Jersey walls & metal safety guardrails
    const barrierMat = new THREE.MeshStandardMaterial({ map: concrete.map, roughness: 0.84, metalness: 0.08 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.85 });
    for (const zWall of [-ARENA_HALF_L - 0.6, ARENA_HALF_L + 0.6]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ARENA_HALF_W * 2 + 2, 2.2, 1.2), barrierMat);
      wall.position.set(0, 1.1, zWall);
      wall.receiveShadow = true;
      wall.castShadow = true;
      scene.add(wall);
    }
    for (const xSide of [-ARENA_HALF_W - 0.6, ARENA_HALF_W + 0.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, ARENA_HALF_L * 2), railMat);
      rail.position.set(xSide, 0.7, 0);
      scene.add(rail);
    }

    // Surrounding multi-story urban buildings (rich city silhouette depth)
    const facades = [
      createBuildingFacadeTexture(0, lCfg.nightFactor, maxAniso),
      createBuildingFacadeTexture(1, lCfg.nightFactor, maxAniso),
      createBuildingFacadeTexture(2, lCfg.nightFactor, maxAniso),
    ];
    const buildFacadeMat = (idx: number) =>
      new THREE.MeshStandardMaterial({
        map: facades[idx % 3].map,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: facades[idx % 3].emissiveMap,
        emissiveIntensity: lCfg.nightFactor > 0.5 ? 0.92 : 0.3,
        roughness: 0.48,
        metalness: 0.42,
      });

    const addBuilding = (x: number, z: number, w: number, h: number, d: number, idx: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildFacadeMat(idx));
      b.position.set(x, h * 0.5, z);
      b.receiveShadow = true;
      scene.add(b);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.8, d + 0.5), barrierMat);
      parapet.position.set(x, h + 0.4, z);
      scene.add(parapet);
      // Rooftop HVAC unit
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, 1.4, d * 0.28), railMat);
      hvac.position.set(x + w * 0.14, h + 1.1, z - d * 0.12);
      scene.add(hvac);
    };
    for (let z = -66; z <= 66; z += 22) {
      addBuilding(-48, z, 18, 22 + Math.abs(z % 17), 16, Math.abs(z));
      addBuilding(48, z, 18, 26 + Math.abs((z + 7) % 19), 16, Math.abs(z + 1));
    }
    for (let x = -34; x <= 34; x += 22) {
      addBuilding(x, -74, 18, 30 + Math.abs(x % 14), 16, Math.abs(x + 2));
      addBuilding(x, 74, 18, 26 + Math.abs((x + 5) % 16), 16, Math.abs(x));
    }

    // Parked multi-part urban tactical vehicles along outer sidewalks (environmental storytelling)
    const addParkedVehicle = (x: number, z: number, rotY: number, bodyHex: number) => {
      const car = new THREE.Group();
      const paintMat = new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: 0.26, metalness: 0.72, clearcoat: 0.85, clearcoatRoughness: 0.12 });
      const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.92 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 4.5), paintMat);
      body.position.y = 0.72;
      body.castShadow = true;
      car.add(body);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.68, 2.35), glassMat);
      cabin.position.set(0, 1.38, -0.2);
      car.add(cabin);
      const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const [wx, wz] of [[-1.02, 1.35], [1.02, 1.35], [-1.02, -1.35], [1.02, -1.35]]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.4, wz);
        car.add(w);
      }
      // Headlights & taillights
      const headMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a3a });
      for (const sx of [-0.68, 0.68]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), headMat);
        hl.position.set(sx, 0.76, 2.26);
        car.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), tailMat);
        tl.position.set(sx, 0.76, -2.26);
        car.add(tl);
      }
      car.position.set(x, 0.24, z);
      car.rotation.y = rotY;
      scene.add(car);
    };
    addParkedVehicle(-34.2, -14, 0, 0x334155);
    addParkedVehicle(-34.2, 18, Math.PI, 0x7f1d1d);
    addParkedVehicle(34.2, -20, Math.PI, 0x1e3a8a);
    addParkedVehicle(34.2, 14, 0, 0x475569);

    // Streetlights lining the outer sidewalks
    const lampMat = new THREE.MeshBasicMaterial({ color: lCfg.nightFactor > 0.5 ? 0xffe4a8 : 0xfff7e6 });
    for (let z = -38; z <= 38; z += 19) {
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 8), railMat);
        pole.position.set(side * (ARENA_HALF_W + 2.2), 3.8, z);
        scene.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), railMat);
        arm.position.set(side * (ARENA_HALF_W + 1.2), 7.55, z);
        scene.add(arm);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.3), lampMat);
        bulb.position.set(side * (ARENA_HALF_W + 0.5), 7.42, z);
        scene.add(bulb);
      }
    }

    // Instanced coastal vegetation palms (fast draw calls + per-instance tint variation)
    const palmPositions: [number, number][] = [];
    for (let z = -42; z <= 42; z += 21) {
      palmPositions.push([-37.8, z + 6], [37.8, z - 6]);
    }
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.32, 6.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
    const frondGeo = new THREE.ConeGeometry(1.9, 1.4, 7);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.78 });
    const fronds = new THREE.InstancedMesh(frondGeo, frondMat, palmPositions.length * 2);
    const tintColor = new THREE.Color();
    palmPositions.forEach(([px, pz], i) => {
      const s = 0.88 + (i % 3) * 0.12;
      _dummy.position.set(px, 3.1 * s, pz);
      _dummy.rotation.set(0, i * 0.9, 0.04);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      trunks.setMatrixAt(i, _dummy.matrix);

      for (let f = 0; f < 2; f++) {
        _dummy.position.set(px, 6.1 * s + f * 0.65, pz);
        _dummy.rotation.set(0, i * 1.1 + f * 0.7, 0);
        _dummy.scale.set(s * (f === 0 ? 1.18 : 0.78), s * 0.85, s * (f === 0 ? 1.18 : 0.78));
        _dummy.updateMatrix();
        fronds.setMatrixAt(i * 2 + f, _dummy.matrix);
        tintColor.setHSL(0.32 + (i % 4) * 0.015, 0.44, 0.28 + f * 0.06);
        fronds.setColorAt(i * 2 + f, tintColor);
      }
    });
    trunks.instanceMatrix.needsUpdate = true;
    fronds.instanceMatrix.needsUpdate = true;
    if (fronds.instanceColor) fronds.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    fronds.computeBoundingSphere();
    scene.add(trunks, fronds);

    // ---- ARENA OBSTACLES (matching physics AABBs exactly) ----
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.4 });
    const glassTrimMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.2 });

    for (const o of ARENA_OBSTACLES) {
      const w = o.maxX - o.minX;
      const d = o.maxZ - o.minZ;
      const cx = (o.minX + o.maxX) * 0.5;
      const cz = (o.minZ + o.maxZ) * 0.5;
      const h = o.height;
      const isPlatform = o.style === 'platform';

      const mat = isPlatform
        ? new THREE.MeshStandardMaterial({ color: 0x2d3a4f, map: concrete.map, roughness: 0.78, metalness: 0.16 })
        : o.style === 'house'
          ? new THREE.MeshStandardMaterial({ color: 0x3b485e, map: concrete.map, roughness: 0.72, metalness: 0.24 })
          : o.style === 'pillar'
            ? new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.58 })
            : barrierMat;

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(w, isPlatform ? 0.34 : h, d),
        mat,
      );
      box.position.set(cx, isPlatform ? 0.17 : h * 0.5, cz);
      box.castShadow = !isPlatform;
      box.receiveShadow = true;
      scene.add(box);

      if (o.style === 'wall' || o.style === 'cover') {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.16, d + 0.08), hazardMat);
        cap.position.set(cx, h - 0.08, cz);
        scene.add(cap);
      } else if (o.style === 'house') {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.34, d + 0.35), railMat);
        roof.position.set(cx, h + 0.17, cz);
        scene.add(roof);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.38, d + 0.08), glassTrimMat);
        strip.position.set(cx, h * 0.65, cz);
        scene.add(strip);
      } else if (o.style === 'pillar') {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.35, d + 0.18), glassTrimMat);
        band.position.set(cx, h - 0.7, cz);
        scene.add(band);
      }
    }

    // ---- JUMP PADS ----
    const jumpPadRings: THREE.Mesh[] = [];
    for (const jp of JUMP_PADS) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(jp.radius * 0.85, jp.radius, 0.22, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.84 }),
      );
      base.position.set(jp.x, 0.11, jp.z);
      scene.add(base);
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(jp.radius * 0.68, 0.09, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(jp.x, 0.28, jp.z);
      scene.add(glowRing);
      jumpPadRings.push(glowRing);
    }

    // ---- BUNKERS & CORES ----
    const structMeshes = new Map<string, { group: THREE.Group; ring: THREE.Mesh; bodyMat: THREE.MeshStandardMaterial }>();
    for (const s of engine.structures) {
      const g = new THREE.Group();
      const teamCol = s.team === Team.BLUE ? 0x0ea5e9 : 0xff334b;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: s.kind === 'core' ? teamCol : 0x334155,
        emissive: teamCol,
        emissiveIntensity: s.kind === 'core' ? 0.9 : 0.25,
        roughness: 0.28,
        metalness: 0.78,
      });
      const mainMesh = s.kind === 'core'
        ? new THREE.Mesh(new THREE.OctahedronGeometry(2.15, 0), bodyMat)
        : new THREE.Mesh(new THREE.CylinderGeometry(s.radius * 0.72, s.radius * 0.92, 3.0, 8), bodyMat);
      mainMesh.position.y = s.kind === 'core' ? 2.6 : 1.5;
      mainMesh.castShadow = true;
      g.add(mainMesh);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(s.radius * 0.88, 0.12, 10, 32),
        new THREE.MeshBasicMaterial({ color: teamCol }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = s.kind === 'core' ? 2.6 : 2.9;
      g.add(ring);
      g.position.set(s.x, 0, s.z);
      scene.add(g);
      structMeshes.set(s.id, { group: g, ring, bodyMat });
    }

    // ---- HERO RIGS + GROUND RINGS + CONTACT SHADOWS ----
    const contactTex = createContactShadowTexture();
    const unitVisuals = new Map<string, { rig: HeroRig; ring: THREE.Mesh; shadow: THREE.Mesh }>();
    for (const u of engine.units) {
      const skin = u.team === Team.BLUE ? getEquippedSkin(refs.current.profile, u.hero.id) : null;
      const rig = buildHeroRig(u.hero, skin?.tintHex ?? null, u.isPlayer);
      scene.add(rig.root);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.86, 24),
        new THREE.MeshBasicMaterial({
          color: u.team === Team.BLUE ? 0x38bdf8 : 0xff334b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      scene.add(ring);

      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 1.7),
        new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.55, depthWrite: false }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.025;
      scene.add(shadow);

      unitVisuals.set(u.id, { rig, ring, shadow });
    }

    // ---- FIRST-PERSON WEAPON VIEWMODEL ----
    let fpWeaponHeroId = '';
    let fpWeaponGroup: THREE.Group | null = null;
    let fpMuzzle: THREE.Mesh | null = null;
    const ensureFpWeapon = () => {
      const h = refs.current.engine.playerUnit.hero;
      if (fpWeaponHeroId === h.id && fpWeaponGroup) return;
      if (fpWeaponGroup) {
        camera.remove(fpWeaponGroup);
        disposeObject3D(fpWeaponGroup);
      }
      const built = buildWeaponMesh(h.visual.weaponStyle, h.primaryColor, h.visual.trimColor, h.visual.glowColor);
      fpWeaponGroup = built.group;
      fpMuzzle = built.muzzleMesh;
      fpWeaponGroup.position.set(0.32, -0.26, -0.52);
      camera.add(fpWeaponGroup);
      fpWeaponHeroId = h.id;
    };
    ensureFpWeapon();

    // ---- DYNAMIC VFX POOLS ----
    const projMeshes: THREE.Mesh[] = [];
    const projGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const tracerMeshes: THREE.Mesh[] = [];
    const tracerGeo = new THREE.BoxGeometry(0.08, 0.08, 1);
    const waveMeshes: THREE.Mesh[] = [];
    const waveGeo = new THREE.RingGeometry(0.84, 1.0, 28);
    waveGeo.rotateX(-Math.PI / 2);
    const sparkMeshes: THREE.Mesh[] = [];
    const sparkGeo = new THREE.BoxGeometry(1, 1, 1);
    const turretMeshes: THREE.Group[] = [];

    // Ambient atmospheric dust particles
    const dustPositions = new Float32Array(qProf.dustCount * 3);
    for (let i = 0; i < qProf.dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * ARENA_HALF_W * 2;
      dustPositions[i * 3 + 1] = 0.8 + Math.random() * 14;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * ARENA_HALF_L * 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0xffe4b5, size: 0.14, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    scene.add(dustPoints);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const onLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let timeoutId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;
    let markerTimer = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;
    let fpsTimer = 0;

    // Smooth camera state
    const curCamPos = new THREE.Vector3(0, 4, 38);

    const syncPoolCount = <T extends THREE.Object3D>(arr: T[], count: number, create: () => T) => {
      while (arr.length < count) {
        const obj = create();
        scene.add(obj);
        arr.push(obj);
      }
      for (let i = 0; i < arr.length; i++) {
        arr[i].visible = i < count;
      }
    };

    // Camera wall collision check (prevents camera clipping through buildings/walls)
    const resolveCameraCollision = (origin: THREE.Vector3, desired: THREE.Vector3) => {
      let bestT = 1.0;
      const steps = 8;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = THREE.MathUtils.lerp(origin.x, desired.x, t);
        const py = THREE.MathUtils.lerp(origin.y, desired.y, t);
        const pz = THREE.MathUtils.lerp(origin.z, desired.z, t);
        let blocked = Math.abs(px) > ARENA_HALF_W + 0.4 || Math.abs(pz) > ARENA_HALF_L + 0.4;
        if (!blocked) {
          for (const w of SOLID_WALLS) {
            if (px >= w.minX - 0.35 && px <= w.maxX + 0.35 && pz >= w.minZ - 0.35 && pz <= w.maxZ + 0.35 && py <= w.height + 0.3) {
              blocked = true;
              break;
            }
          }
        }
        if (blocked) {
          bestT = Math.max(0.28, (i - 1) / steps);
          break;
        }
      }
      if (bestT < 1.0) {
        desired.lerpVectors(origin, desired, bestT);
      }
    };

    const scheduleNext = (cb: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) afterDraw(renderer, cb, (id) => { timeoutId = id; });
      else frameId = requestAnimationFrame(cb);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      elapsed += dt;
      sky.uniforms.uTime.value = elapsed;

      const eng = refs.current.engine;
      if (refs.current.isPlaying) {
        eng.step(dt);
      }

      // FPS counter
      fpsAccum += dt;
      fpsFrames++;
      fpsTimer += dt;
      if (fpsTimer >= 0.5) {
        refs.current.onFps?.(Math.round(fpsFrames / Math.max(0.01, fpsAccum)));
        fpsAccum = 0;
        fpsFrames = 0;
        fpsTimer = 0;
      }

      // Animate jump pads & cores
      jumpPadRings.forEach((r, idx) => {
        r.position.y = 0.28 + Math.sin(elapsed * 4.2 + idx) * 0.14;
      });
      for (const s of eng.structures) {
        const sm = structMeshes.get(s.id);
        if (!sm) continue;
        sm.group.visible = s.alive;
        if (s.alive) {
          sm.ring.rotation.z = elapsed * (s.kind === 'core' ? 1.4 : 0.7);
          sm.bodyMat.emissiveIntensity = s.hurtFlash > 0.05 ? 1.9 : s.kind === 'core' ? 0.9 + Math.sin(elapsed * 3) * 0.2 : 0.25;
        }
      }

      // Update units & articulated rigs
      const pUnit = eng.playerUnit;
      const isFirstPerson = refs.current.cameraMode === CameraMode.FIRST;
      for (const u of eng.units) {
        const vis = unitVisuals.get(u.id);
        if (!vis) continue;
        const showMesh = !(u.isPlayer && isFirstPerson && u.alive);
        const visible = (u.alive || u.deathProgress < 0.98);
        vis.rig.root.visible = visible && showMesh;
        vis.ring.visible = u.alive && showMesh;
        vis.shadow.visible = u.alive && showMesh;

        vis.rig.root.position.set(u.x, u.y, u.z);
        vis.rig.root.rotation.y = u.yaw;
        vis.ring.position.set(u.x, Math.max(0.04, u.y + 0.04), u.z);
        vis.shadow.position.set(u.x, 0.025, u.z);
        const shadowScale = Math.max(0.45, 1 - u.y * 0.06);
        vis.shadow.scale.setScalar(shadowScale);

        updateHeroRig(vis.rig, {
          dt,
          time: elapsed,
          speed: Math.hypot(u.vx, u.vz),
          walkPhase: u.walkPhase,
          crouch: u.crouchBlend,
          sprinting: u.sprinting,
          airborne: u.y > 0.08,
          landSquash: u.landSquash,
          aiming: u.isPlayer && eng.isAiming,
          recoil: u.shotRecoil,
          muzzleFlash: u.muzzleFlash,
          reloading: u.reloadTimer > 0 ? 1 - u.reloadTimer / u.hero.reloadTime : 0,
          weaponSwitch: u.weaponSwitchTimer / 0.35,
          hurtFlash: u.hurtFlash,
          deathProgress: u.alive ? 0 : u.deathProgress,
        });
      }

      // Sync turrets
      syncPoolCount(turretMeshes, eng.turrets.length, () => {
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.7, 10), railMat);
        base.position.y = 0.35;
        g.add(base);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.9), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.7 }));
        head.position.y = 0.95;
        g.add(head);
        return g;
      });
      eng.turrets.forEach((t, i) => {
        turretMeshes[i].position.set(t.x, 0, t.z);
        turretMeshes[i].rotation.y = t.yaw;
      });

      // Sync projectiles
      syncPoolCount(projMeshes, eng.projectiles.length, () =>
        new THREE.Mesh(projGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })),
      );
      eng.projectiles.forEach((p, i) => {
        projMeshes[i].position.set(p.x, p.y, p.z);
        (projMeshes[i].material as THREE.MeshBasicMaterial).color.setHex(p.colorHex);
      });

      // Sync tracers
      syncPoolCount(tracerMeshes, eng.tracers.length, () =>
        new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })),
      );
      eng.tracers.forEach((tr, i) => {
        const m = tracerMeshes[i];
        const mx = (tr.x1 + tr.x2) * 0.5;
        const my = (tr.y1 + tr.y2) * 0.5;
        const mz = (tr.z1 + tr.z2) * 0.5;
        const len = Math.max(0.2, Math.hypot(tr.x2 - tr.x1, tr.y2 - tr.y1, tr.z2 - tr.z1));
        m.position.set(mx, my, mz);
        m.lookAt(tr.x2, tr.y2, tr.z2);
        const w = 0.045 * (tr.width * 0.5);
        m.scale.set(w, w, len);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.color.setHex(tr.colorHex);
        mat.opacity = Math.max(0, tr.life / tr.maxLife);
      });

      // Sync expanding shockwaves
      syncPoolCount(waveMeshes, eng.waves.length, () =>
        new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })),
      );
      eng.waves.forEach((w, i) => {
        const frac = 1 - w.life / w.maxLife;
        const sc = Math.max(0.3, frac * w.maxRadius);
        waveMeshes[i].position.set(w.x, 0.22, w.z);
        waveMeshes[i].scale.setScalar(sc);
        const mat = waveMeshes[i].material as THREE.MeshBasicMaterial;
        mat.color.setHex(w.colorHex);
        mat.opacity = Math.max(0, (1 - frac) * 0.85);
      });

      // Sync sparks
      const sparkLimit = Math.min(eng.sparks.length, qProf.maxSparks);
      syncPoolCount(sparkMeshes, sparkLimit, () =>
        new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15 })),
      );
      for (let i = 0; i < sparkLimit; i++) {
        const sp = eng.sparks[i];
        sparkMeshes[i].position.set(sp.x, sp.y, sp.z);
        sparkMeshes[i].scale.setScalar(sp.size * Math.max(0.2, sp.life / sp.maxLife));
        (sparkMeshes[i].material as THREE.MeshBasicMaterial).color.setHex(sp.colorHex);
      }

      // ---- CAMERA CONTROL (Spring-damped 3P / 1P with wall collision) ----
      const shakeAmt = eng.screenShake * 0.26;
      const sx = (Math.random() - 0.5) * shakeAmt;
      const sy = (Math.random() - 0.5) * shakeAmt;
      const fwdX = Math.sin(pUnit.yaw);
      const fwdZ = -Math.cos(pUnit.yaw);
      const rightX = Math.cos(pUnit.yaw);
      const rightZ = Math.sin(pUnit.yaw);

      const crouchDrop = pUnit.crouchBlend * 0.45;
      const headH = 2.02 - crouchDrop - eng.cameraDip;
      const targetFov = eng.isAiming && pUnit.hero.scopeType === 'scope'
        ? 26
        : eng.isAiming
          ? 42
          : Math.min(76, 60 + eng.fovSurge + (pUnit.sprinting ? 4.5 : 0));
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, dt);
      camera.updateProjectionMatrix();

      if (isFirstPerson) {
        _desiredCamPos.set(pUnit.x + sx, pUnit.y + headH + sy, pUnit.z);
        curCamPos.copy(_desiredCamPos);
        camera.position.copy(curCamPos);
        _targetLook.set(
          pUnit.x + fwdX * 14,
          pUnit.y + headH + Math.sin(eng.cameraPitch) * 14,
          pUnit.z + fwdZ * 14,
        );
        camera.lookAt(_targetLook);
        camera.rotation.z += eng.cameraRoll;
      } else {
        // Over-the-shoulder tactical third-person camera
        const dist = eng.isAiming ? Math.max(2.9, refs.current.cameraDistance * 0.54) : refs.current.cameraDistance;
        const shoulderOffset = eng.isAiming ? 0.85 : 0.72;
        const camY = pUnit.y + (eng.isAiming ? 2.18 : 3.25) - crouchDrop - Math.sin(eng.cameraPitch) * 1.9;
        _camOrigin.set(pUnit.x + rightX * shoulderOffset, pUnit.y + 1.85 - crouchDrop, pUnit.z + rightZ * shoulderOffset);
        _desiredCamPos.set(
          pUnit.x - fwdX * dist + rightX * shoulderOffset + sx,
          Math.max(1.05, camY) + sy,
          pUnit.z - fwdZ * dist + rightZ * shoulderOffset,
        );
        resolveCameraCollision(_camOrigin, _desiredCamPos);
        curCamPos.lerp(_desiredCamPos, 1 - Math.exp(-dt * 16));
        camera.position.copy(curCamPos);

        _targetLook.set(
          pUnit.x + fwdX * 16 + rightX * 0.35,
          pUnit.y + 1.65 - crouchDrop + Math.sin(eng.cameraPitch) * 14,
          pUnit.z + fwdZ * 16 + rightZ * 0.35,
        );
        camera.lookAt(_targetLook);
      }

      // First-person weapon viewmodel update
      ensureFpWeapon();
      if (fpWeaponGroup) {
        fpWeaponGroup.visible = isFirstPerson && pUnit.alive && !(eng.isAiming && pUnit.hero.scopeType === 'scope');
        if (fpWeaponGroup.visible) {
          const bob = Math.sin(eng.walkBobPhase) * 0.015 * Math.min(1, Math.hypot(pUnit.vx, pUnit.vz) / 8);
          const aimShift = eng.isAiming ? -0.18 : 0;
          const reloadTilt = pUnit.reloadTimer > 0 ? Math.sin((1 - pUnit.reloadTimer / pUnit.hero.reloadTime) * Math.PI) * 0.45 : 0;
          fpWeaponGroup.position.set(0.3 + aimShift, -0.25 + bob - reloadTilt * 0.14, -0.52 + eng.shotKick * 0.08);
          fpWeaponGroup.rotation.set(eng.shotKick * 0.12 - reloadTilt * 0.4, 0, reloadTilt * 0.3);
          if (fpMuzzle) {
            fpMuzzle.visible = pUnit.muzzleFlash > 0.12;
            fpMuzzle.rotation.z = elapsed * 45;
          }
        }
      }

      // Project floating world HP bars (throttled ~25Hz)
      markerTimer += dt;
      if (markerTimer >= 0.04 && refs.current.onMarkers) {
        markerTimer = 0;
        const markers: WorldHudMarker[] = [];
        for (const u of eng.units) {
          if (!u.alive || (u.isPlayer && isFirstPerson)) continue;
          _projVec.set(u.x, u.y + 2.55 - u.crouchBlend * 0.4, u.z).project(camera);
          if (_projVec.z > 0 && _projVec.z < 1) {
            markers.push({
              id: u.id,
              screenX: (_projVec.x + 1) * 0.5,
              screenY: (1 - _projVec.y) * 0.5,
              name: u.hero.name,
              hpFrac: Math.max(0, u.hp / u.maxHp),
              team: u.team,
              kind: 'unit',
              isPlayer: u.isPlayer,
            });
          }
        }
        for (const s of eng.structures) {
          if (!s.alive) continue;
          _projVec.set(s.x, s.kind === 'core' ? 5.2 : 3.8, s.z).project(camera);
          if (_projVec.z > 0 && _projVec.z < 1) {
            markers.push({
              id: s.id,
              screenX: (_projVec.x + 1) * 0.5,
              screenY: (1 - _projVec.y) * 0.5,
              name: s.kind === 'core' ? 'CORE' : 'BUNKER',
              hpFrac: Math.max(0, s.hp / s.maxHp),
              team: s.team,
              kind: s.kind,
              isPlayer: false,
            });
          }
        }
        refs.current.onMarkers(markers);
      }

      dustPoints.rotation.y = elapsed * 0.015;
      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      window.removeEventListener('resize', onResize);
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [engine, graphicsQuality, lightingPreset]);

  return <div ref={mountRef} className="w-full h-full" />;
};
