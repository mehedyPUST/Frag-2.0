import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ARENA_OBSTACLES,
  CameraMode,
  JUMP_PADS,
  Team,
  heroById,
} from '../data/fraggoModels';
import { ArenaEngine, ArenaHudSnapshot, ArenaInput } from '../game/arenaEngine';
import { afterDraw, blendHex, detectSoftwareGl, disposeObjectTree, hexToInt, setupStudioEnvironment } from './glUtils';
import { animateHeroRig, buildHeroRig, HeroRig } from './heroBuilder';

interface ArenaScene3DProps {
  engineRef: React.MutableRefObject<ArenaEngine | null>;
  inputRef: React.MutableRefObject<ArenaInput>;
  cameraMode: CameraMode;
  sensitivity: number;
  autoFire: boolean;
  onHudUpdate: (snap: ArenaHudSnapshot) => void;
  className?: string;
}

const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export const ArenaScene3D: React.FC<ArenaScene3DProps> = ({
  engineRef,
  inputRef,
  cameraMode,
  sensitivity,
  autoFire,
  onHudUpdate,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef({ cameraMode, sensitivity, autoFire, onHudUpdate });
  configRef.current = { cameraMode, sensitivity, autoFire, onHudUpdate };

  useEffect(() => {
    const container = mountRef.current;
    const overlay = overlayRef.current;
    if (!container || !overlay) return;

    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSw ? 1 : 2));
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 450);
    container.insertBefore(renderer.domElement, overlay);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x281e3f, 0.0085);
    const cleanupEnv = setupStudioEnvironment(renderer, scene, 0.55);

    const camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      260,
    );

    // Sky dome
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 4;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d')!;
    const grad = sctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0a1440');
    grad.addColorStop(0.32, '#2d1b69');
    grad.addColorStop(0.54, '#a2316c');
    grad.addColorStop(0.72, '#f97316');
    grad.addColorStop(0.84, '#facc15');
    grad.addColorStop(1, '#1e293b');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 4, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(170, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
      ),
    );

    // Sun disc
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(16, 32),
      new THREE.MeshBasicMaterial({ color: 0xfde047, fog: false }),
    );
    sun.position.set(22, 34, -125);
    scene.add(sun);

    // Lighting
    scene.add(new THREE.HemisphereLight(0xffcb8c, 0x1e293b, 1.05));
    const dirLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    dirLight.position.set(26, 48, 30);
    if (!isSw) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 10;
      dirLight.shadow.camera.far = 140;
      dirLight.shadow.camera.left = -45;
      dirLight.shadow.camera.right = 45;
      dirLight.shadow.camera.top = 56;
      dirLight.shadow.camera.bottom = -56;
      dirLight.shadow.bias = -0.001;
    }
    scene.add(dirLight);
    scene.add(new THREE.DirectionalLight(0x38bdf8, 0.75).translateX(-30).translateY(16).translateZ(-30));

    // Arena deck asphalt
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF_W * 2 + 4, ARENA_HALF_L * 2 + 4),
      new THREE.MeshStandardMaterial({ color: 0x19233c, roughness: 0.52, metalness: 0.25 }),
    );
    deck.rotation.x = -Math.PI / 2;
    deck.receiveShadow = true;
    scene.add(deck);

    // Lane markings & center divider
    const lineMatGold = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const lineMatBlue = new THREE.MeshBasicMaterial({ color: 0x22e5f6 });
    const lineMatRed = new THREE.MeshBasicMaterial({ color: 0xff334b });
    const midLine = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF_W * 2, 0.45), lineMatGold);
    midLine.rotation.x = -Math.PI / 2;
    midLine.position.y = 0.02;
    scene.add(midLine);

    const blueZone = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF_W * 1.9, 10),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.14 }),
    );
    blueZone.rotation.x = -Math.PI / 2;
    blueZone.position.set(0, 0.015, 38);
    scene.add(blueZone);

    const redZone = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF_W * 1.9, 10),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.14 }),
    );
    redZone.rotation.x = -Math.PI / 2;
    redZone.position.set(0, 0.015, -38);
    scene.add(redZone);

    for (let z = -38; z <= 38; z += 12) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 5), z > 0 ? lineMatBlue : z < 0 ? lineMatRed : lineMatGold);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      scene.add(dash);
    }

    // Perimeter low walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 });
    const addPerim = (w: number, h: number, d: number, x: number, y: number, z: number, trimColor: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      scene.add(m);
      const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.16, d + 0.08), new THREE.MeshBasicMaterial({ color: trimColor }));
      t.position.set(x, y + h / 2 + 0.06, z);
      scene.add(t);
    };
    addPerim(1.6, 3.2, ARENA_HALF_L * 2 + 2, -ARENA_HALF_W - 0.8, 1.6, 0, 0x38bdf8);
    addPerim(1.6, 3.2, ARENA_HALF_L * 2 + 2, ARENA_HALF_W + 0.8, 1.6, 0, 0xff4da6);
    addPerim(ARENA_HALF_W * 2 + 3, 3.6, 1.6, 0, 1.8, ARENA_HALF_L + 0.8, 0x22e5f6);
    addPerim(ARENA_HALF_W * 2 + 3, 3.6, 1.6, 0, 1.8, -ARENA_HALF_L - 0.8, 0xff334b);

    // Arena obstacles (houses, walls, pillars, platforms, covers)
    const platMat = new THREE.MeshStandardMaterial({ color: 0x243356, roughness: 0.55, metalness: 0.3 });
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.42 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.62 });
    const houseBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4073, roughness: 0.55, metalness: 0.25 });
    const houseRedMat = new THREE.MeshStandardMaterial({ color: 0x6e2541, roughness: 0.55, metalness: 0.25 });
    const roofTrim = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    for (const o of ARENA_OBSTACLES) {
      const w = o.maxX - o.minX;
      const d = o.maxZ - o.minZ;
      const cx = (o.minX + o.maxX) / 2;
      const cz = (o.minZ + o.maxZ) / 2;
      const h = o.style === 'platform' ? 0.32 : o.height;
      const mat =
        o.style === 'platform'
          ? platMat
          : o.style === 'pillar'
            ? pillarMat
            : o.style === 'house'
              ? cz >= 0
                ? houseBlueMat
                : houseRedMat
              : coverMat;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(cx, h / 2, cz);
      mesh.castShadow = o.style !== 'platform';
      mesh.receiveShadow = true;
      scene.add(mesh);

      if (o.style === 'house' || o.style === 'pillar') {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.18, d + 0.16), roofTrim);
        cap.position.set(cx, h + 0.08, cz);
        scene.add(cap);
      } else if (o.style === 'wall' || o.style === 'cover') {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.06, 0.14, d + 0.06),
          cz >= 0 ? lineMatBlue : lineMatRed,
        );
        stripe.position.set(cx, h - 0.12, cz);
        scene.add(stripe);
      }
    }

    // Jump pads
    const padRings: THREE.Mesh[] = [];
    for (const jp of JUMP_PADS) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(jp.radius, jp.radius * 1.1, 0.2, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 }),
      );
      base.position.set(jp.x, 0.1, jp.z);
      scene.add(base);
      const glow = new THREE.Mesh(
        new THREE.RingGeometry(jp.radius * 0.4, jp.radius * 0.85, 24),
        new THREE.MeshBasicMaterial({ color: 0x22e5f6, side: THREE.DoubleSide }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(jp.x, 0.23, jp.z);
      scene.add(glow);
      padRings.push(glow);
    }

    // Distant skyline
    const skyTowerMat = new THREE.MeshStandardMaterial({ color: 0x10172e, roughness: 0.8 });
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      const dist = 78 + (i % 3) * 14;
      const w = 6 + (i % 4) * 2.5;
      const h = 18 + ((i * 9) % 34);
      const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), skyTowerMat);
      t.position.set(Math.cos(angle) * dist, h / 2 - 4, Math.sin(angle) * dist);
      scene.add(t);
    }

    // Dynamic maps for units, bunkers, cores, turrets
    const unitRigs = new Map<string, { rig: HeroRig; heroId: string }>();
    const bunkerMeshes = new Map<string, THREE.Group>();
    const coreMeshes: Record<Team, { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh }> = {
      BLUE: createCoreMesh('BLUE'),
      RED: createCoreMesh('RED'),
    };
    scene.add(coreMeshes.BLUE.group);
    scene.add(coreMeshes.RED.group);

    function createCoreMesh(team: Team) {
      const g = new THREE.Group();
      const c = team === 'BLUE' ? 0x22e5f6 : 0xff334b;
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 3.2, 0.8, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.72 }),
      );
      ped.position.y = 0.4;
      g.add(ped);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.8, 0),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: 0.15, metalness: 0.25 }),
      );
      crystal.position.y = 3.2;
      g.add(crystal);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.4, 0.12, 8, 32),
        new THREE.MeshBasicMaterial({ color: c }),
      );
      ring.position.y = 3.2;
      g.add(ring);
      return { group: g, crystal, ring };
    }

    function createBunkerMesh(team: Team) {
      const g = new THREE.Group();
      const c = team === 'BLUE' ? 0x0ea5e9 : 0xef4444;
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.9, 2.2, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.65 }),
      );
      body.position.y = 1.1;
      body.castShadow = true;
      g.add(body);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 12, 10),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.85, roughness: 0.2 }),
      );
      dome.position.y = 2.45;
      g.add(dome);
      return g;
    }

    const turretMeshes = new Map<string, THREE.Group>();
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    // Resize sync
    const syncSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      overlay.width = w;
      overlay.height = h;
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    let rafId = 0;
    let disposed = false;
    let lastMs = performance.now();
    let elapsed = 0;
    let lastHudPushMs = 0;

    // Reusable FX pool helpers (cleared/rebuilt lightweight each frame for tracers/sparks/projectiles)
    const projGeo = new THREE.SphereGeometry(0.32, 8, 8);
    const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const tracerGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
    const shockGeo = new THREE.RingGeometry(0.75, 1.0, 24);
    const matCache = new Map<string, THREE.MeshBasicMaterial>();
    const getBasicMat = (hex: string, opacity = 1) => {
      const key = `${hex}_${Math.round(opacity * 20)}`;
      let m = matCache.get(key);
      if (!m) {
        m = new THREE.MeshBasicMaterial({
          color: hexToInt(hex, 0xffffff),
          transparent: opacity < 0.99,
          opacity,
          side: THREE.DoubleSide,
        });
        matCache.set(key, m);
      }
      return m;
    };

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;

      const engine = engineRef.current;
      const { cameraMode: camMode, sensitivity: sens, autoFire: af, onHudUpdate: pushHud } = configRef.current;

      if (engine) {
        // Consume one-shot input deltas & flags
        const inp = inputRef.current;
        const stepInput: ArenaInput = { ...inp };
        inp.lookDeltaX = 0;
        inp.lookDeltaY = 0;
        inp.jumpPressed = false;
        inp.reloadPressed = false;
        inp.abilityPressed = false;
        inp.ultPressed = false;

        engine.step(dt, stepInput, sens, af, camMode);

        // Animate jump pads
        padRings.forEach((r, idx) => {
          const s = 0.85 + Math.sin(elapsed * 4 + idx) * 0.14;
          r.scale.set(s, s, 1);
        });

        // Sync cores
        (['BLUE', 'RED'] as Team[]).forEach((tm) => {
          const core = engine.cores[tm];
          const cm = coreMeshes[tm];
          cm.group.visible = core.alive;
          if (core.alive) {
            cm.group.position.set(core.x, 0, core.z);
            cm.crystal.rotation.y = elapsed * 1.1;
            cm.crystal.position.y = 3.2 + Math.sin(elapsed * 2.4) * 0.25;
            cm.ring.rotation.x = Math.PI / 2 + Math.sin(elapsed * 1.4) * 0.45;
            cm.ring.rotation.y = elapsed * 0.8;
          }
        });

        // Sync bunkers
        const seenBunkers = new Set<string>();
        for (const b of engine.bunkers) {
          seenBunkers.add(b.id);
          let bm = bunkerMeshes.get(b.id);
          if (!bm) {
            bm = createBunkerMesh(b.team);
            scene.add(bm);
            bunkerMeshes.set(b.id, bm);
          }
          bm.visible = b.alive;
          bm.position.set(b.x, 0, b.z);
        }
        bunkerMeshes.forEach((bm, id) => {
          if (!seenBunkers.has(id)) {
            scene.remove(bm);
            disposeObjectTree(bm);
            bunkerMeshes.delete(id);
          }
        });

        // Sync turrets
        const seenTurrets = new Set<string>();
        for (const t of engine.turrets) {
          seenTurrets.add(t.id);
          let tm = turretMeshes.get(t.id);
          if (!tm) {
            tm = new THREE.Group();
            const base = new THREE.Mesh(
              new THREE.CylinderGeometry(0.45, 0.65, 0.6, 8),
              new THREE.MeshStandardMaterial({ color: 0x3b0764, metalness: 0.7, roughness: 0.3 }),
            );
            base.position.y = 0.3;
            tm.add(base);
            const head = new THREE.Mesh(
              new THREE.BoxGeometry(0.55, 0.42, 0.9),
              new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: 0xa855f7, emissiveIntensity: 0.9 }),
            );
            head.position.set(0, 0.82, 0.15);
            tm.add(head);
            scene.add(tm);
            turretMeshes.set(t.id, tm);
          }
          tm.position.set(t.x, t.y, t.z);
          tm.rotation.y = t.yaw + Math.PI;
        }
        turretMeshes.forEach((tm, id) => {
          if (!seenTurrets.has(id)) {
            scene.remove(tm);
            disposeObjectTree(tm);
            turretMeshes.delete(id);
          }
        });

        // Sync units
        const seenUnits = new Set<string>();
        for (const u of engine.units) {
          seenUnits.add(u.id);
          let entry = unitRigs.get(u.id);
          if (!entry || entry.heroId !== u.heroId) {
            if (entry) {
              scene.remove(entry.rig.root);
              disposeObjectTree(entry.rig.root);
            }
            const rig = buildHeroRig(u.heroId, u.team);
            scene.add(rig.root);
            entry = { rig, heroId: u.heroId };
            unitRigs.set(u.id, entry);
          }
          const isHiddenPlayer1P = u.isPlayer && camMode === 'FIRST';
          entry.rig.root.visible = u.alive && !isHiddenPlayer1P;
          if (u.alive) {
            entry.rig.root.position.set(u.x, u.y, u.z);
            entry.rig.root.rotation.y = u.yaw + Math.PI;
            animateHeroRig(entry.rig, {
              time: elapsed,
              speedRatio: Math.min(1, Math.hypot(u.vx, u.vz) / 10),
              walkPhase: u.walkPhase,
              recoil: u.recoilTimer,
              hitFlash: u.hitFlashTimer,
              aiming: u.isPlayer && engine.isAiming,
              grounded: u.grounded,
            });
          }
        }
        unitRigs.forEach((entry, id) => {
          if (!seenUnits.has(id)) {
            scene.remove(entry.rig.root);
            disposeObjectTree(entry.rig.root);
            unitRigs.delete(id);
          }
        });

        // Rebuild dynamic FX meshes
        while (fxGroup.children.length > 0) fxGroup.remove(fxGroup.children[0]);

        for (const p of engine.projectiles) {
          const m = new THREE.Mesh(projGeo, getBasicMat(p.colorHex, 1));
          m.position.set(p.x, p.y, p.z);
          fxGroup.add(m);
        }
        for (const sp of engine.sparks) {
          const a = Math.max(0.1, sp.life / sp.maxLife);
          const m = new THREE.Mesh(sparkGeo, getBasicMat(sp.colorHex, a));
          m.position.set(sp.x, sp.y, sp.z);
          m.scale.setScalar(sp.size * 5 * a);
          fxGroup.add(m);
        }
        for (const tr of engine.tracers) {
          const a = Math.max(0.1, tr.life / tr.maxLife);
          _tmpV1.set(tr.x1, tr.y1, tr.z1);
          _tmpV2.set(tr.x2, tr.y2, tr.z2);
          const len = _tmpV1.distanceTo(_tmpV2);
          if (len > 0.1) {
            const m = new THREE.Mesh(tracerGeo, getBasicMat(tr.colorHex, a));
            m.position.copy(_tmpV1).lerp(_tmpV2, 0.5);
            m.scale.set(tr.width * a, len, tr.width * a);
            m.quaternion.setFromUnitVectors(_up, _tmpV2.clone().sub(_tmpV1).normalize());
            fxGroup.add(m);
          }
        }
        for (const sw of engine.shockwaves) {
          const t = 1 - sw.life / sw.maxLife;
          const r = sw.startRadius + (sw.endRadius - sw.startRadius) * t;
          const m = new THREE.Mesh(shockGeo, getBasicMat(sw.colorHex, Math.max(0.05, 1 - t)));
          m.rotation.x = -Math.PI / 2;
          m.position.set(sw.x, Math.max(0.12, sw.y), sw.z);
          m.scale.setScalar(r);
          fxGroup.add(m);
        }

        // Camera positioning
        const player = engine.getPlayer();
        if (player) {
          const targetFov = engine.isAiming
            ? heroById(player.heroId).scopeType === 'scope'
              ? 30
              : 46
            : player.speedBoostTimer > 0
              ? 70
              : 62;
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
          camera.updateProjectionMatrix();

          const shakeX = (Math.random() - 0.5) * engine.screenShake * 0.45;
          const shakeY = (Math.random() - 0.5) * engine.screenShake * 0.45;
          const fwdX = -Math.sin(player.yaw);
          const fwdZ = -Math.cos(player.yaw);
          const rightX = Math.cos(player.yaw);
          const rightZ = -Math.sin(player.yaw);

          if (camMode === 'FIRST' || engine.isAiming) {
            const eyeY = player.y + 1.78 + shakeY;
            camera.position.set(player.x + fwdX * 0.4 + shakeX, eyeY, player.z + fwdZ * 0.4);
            camera.lookAt(
              player.x + fwdX * 24,
              eyeY + Math.sin(player.pitch) * 24,
              player.z + fwdZ * 24,
            );
          } else {
            const backDist = 5.4;
            const shoulder = 0.85;
            const camX = player.x - fwdX * backDist + rightX * shoulder + shakeX;
            const camZ = player.z - fwdZ * backDist + rightZ * shoulder;
            const camY = Math.max(1.5, player.y + 2.85 - Math.sin(player.pitch) * 2.1 + shakeY);
            camera.position.set(
              Math.max(-ARENA_HALF_W + 0.8, Math.min(ARENA_HALF_W - 0.8, camX)),
              camY,
              Math.max(-ARENA_HALF_L + 0.8, Math.min(ARENA_HALF_L - 0.8, camZ)),
            );
            camera.lookAt(
              player.x + fwdX * 16 + rightX * 0.25,
              player.y + 1.65 + Math.sin(player.pitch) * 12,
              player.z + fwdZ * 16 + rightZ * 0.25,
            );
          }
        }

        renderer.render(scene, camera);

        // Lightweight 2D Canvas overlay for world-space HP bars & floating damage popups
        const ctx = overlay.getContext('2d');
        if (ctx) {
          const ow = overlay.width;
          const oh = overlay.height;
          ctx.clearRect(0, 0, ow, oh);

          const project = (wx: number, wy: number, wz: number) => {
            _tmpV1.set(wx, wy, wz).project(camera);
            if (_tmpV1.z > 1 || _tmpV1.z < -1) return null;
            return {
              x: (_tmpV1.x * 0.5 + 0.5) * ow,
              y: (-_tmpV1.y * 0.5 + 0.5) * oh,
            };
          };

          // Unit HP bars
          for (const u of engine.units) {
            if (!u.alive || u.isPlayer) continue;
            const pt = project(u.x, u.y + 2.45, u.z);
            if (!pt || pt.x < -40 || pt.x > ow + 40 || pt.y < -40 || pt.y > oh + 40) continue;
            const bw = 48;
            const bh = 6;
            const pct = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
            ctx.fillStyle = 'rgba(6, 16, 40, 0.82)';
            ctx.fillRect(pt.x - bw / 2 - 1, pt.y - 1, bw + 2, bh + 2);
            ctx.fillStyle = u.team === 'BLUE' ? '#22E5F6' : '#FF334B';
            ctx.fillRect(pt.x - bw / 2, pt.y, bw * pct, bh);
            ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(u.name, pt.x, pt.y - 4);
          }

          // Bunker HP bars
          for (const b of engine.bunkers) {
            if (!b.alive) continue;
            const pt = project(b.x, 4.1, b.z);
            if (!pt) continue;
            const bw = 56;
            const pct = Math.max(0, b.hp / Math.max(1, b.maxHp));
            ctx.fillStyle = 'rgba(6, 16, 40, 0.8)';
            ctx.fillRect(pt.x - bw / 2 - 1, pt.y - 1, bw + 2, 7);
            ctx.fillStyle = b.team === 'BLUE' ? '#38BDF8' : '#FB7185';
            ctx.fillRect(pt.x - bw / 2, pt.y, bw * pct, 5);
          }

          // Floating damage popups
          for (const dp of engine.damagePopups) {
            const pt = project(dp.x, dp.y, dp.z);
            if (!pt) continue;
            const alpha = Math.max(0, Math.min(1, dp.life / dp.maxLife));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = dp.crit ? 'italic 900 22px "Barlow Condensed", sans-serif' : 'italic 800 17px "Barlow Condensed", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#0A142B';
            const txt = dp.crit ? `${dp.amount}!` : `${dp.amount}`;
            ctx.strokeText(txt, pt.x, pt.y);
            ctx.fillStyle = dp.colorHex;
            ctx.fillText(txt, pt.x, pt.y);
            ctx.restore();
          }
        }

        // Throttled HUD snapshot push (~18Hz)
        if (now - lastHudPushMs > 55) {
          lastHudPushMs = now;
          pushHud(engine.getHudSnapshot());
        }
      }

      if (isSw) {
        afterDraw(renderer, () => {
          rafId = requestAnimationFrame(loop);
        });
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
      unitRigs.forEach((e) => disposeObjectTree(e.rig.root));
      bunkerMeshes.forEach((b) => disposeObjectTree(b));
      turretMeshes.forEach((t) => disposeObjectTree(t));
      matCache.forEach((m) => m.dispose());
      projGeo.dispose();
      sparkGeo.dispose();
      tracerGeo.dispose();
      shockGeo.dispose();
      skyTex.dispose();
      cleanupEnv();
      disposeObjectTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [engineRef, inputRef]);

  // Avoid unused import warning
  void blendHex;

  return (
    <div ref={mountRef} className={`w-full h-full relative overflow-hidden ${className}`}>
      <canvas ref={overlayRef} className="absolute inset-0 w-full h-full pointer-events-none" />
    </div>
  );
};
