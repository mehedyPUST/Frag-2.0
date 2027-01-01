import * as THREE from 'three';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ARENA_JUMP_PADS,
  ARENA_OBSTACLES,
  ARENA_RAMPS,
  type HeroClassId,
  type Team,
} from './types';
import {
  createArenaFloorTexture,
  createArenaRoughnessTexture,
  createBannerTexture,
  createConcretePanelTexture,
  createContactShadowTexture,
  createEnergyShieldTexture,
  createLedRibbonTexture,
  createSeaTexture,
  createSkyDome,
  createTurfBumpTexture,
} from './textures';

import {
  buildFraggoHero3D,
  setHeroHitFlash,
  type SculptedHeroRig,
} from './heroes3D';
import { mapEngineHeroToFraggo } from './roster';

export interface HeroRig {
  root: THREE.Group;
  spritePivot: THREE.Group;
  sculpted: SculptedHeroRig;
  muzzleOffset: THREE.Vector3;
  selectRing: THREE.Mesh;
  teamRing: THREE.Mesh;
  overchargeAura: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  baseHeight: number;
}

export interface StructureRig {
  root: THREE.Group;
  turret?: THREE.Group;
  crystal?: THREE.Mesh;
  haloA?: THREE.Mesh;
  haloB?: THREE.Mesh;
  shieldDome?: THREE.Mesh;
  hpRing: THREE.Mesh;
  hpRingMat: THREE.MeshBasicMaterial;
  muzzlePoint: THREE.Object3D;
  coreMat: THREE.MeshStandardMaterial;
}

export interface SharedAssets {
  contactShadowTex: THREE.CanvasTexture;
  shieldBlueTex: THREE.CanvasTexture;
  shieldRedTex: THREE.CanvasTexture;
  seaTex: THREE.CanvasTexture;
  concreteTex: THREE.CanvasTexture;
  ledRibbonTex: THREE.CanvasTexture;
}

export function createSharedAssets(anisotropy: number): SharedAssets {
  return {
    contactShadowTex: createContactShadowTexture(anisotropy),
    shieldBlueTex: createEnergyShieldTexture('#38bdf8', anisotropy),
    shieldRedTex: createEnergyShieldTexture('#fb7185', anisotropy),
    seaTex: createSeaTexture(anisotropy),
    concreteTex: createConcretePanelTexture(anisotropy),
    ledRibbonTex: createLedRibbonTexture(anisotropy),
  };
}

/**
 * REAL SCULPTED PBR 3D CHARACTER RIG (ZERO flat 2D cutouts or billboards!).
 * Built with contoured armor, expressive faces, articulated limbs, and real weapons.
 */
export function buildHeroModel(
  heroId: HeroClassId,
  team: Team,
  assets: SharedAssets
): HeroRig {
  const isBlue = team === 'blue';
  const teamBright = isBlue ? 0x38bdf8 : 0xfb7185;
  const fraggoId = mapEngineHeroToFraggo(heroId);

  const root = new THREE.Group();

  // Soft grounded contact shadow decal
  const shadowGeo = new THREE.PlaneGeometry(2.3, 2.3);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: assets.contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.03;
  root.add(shadowMesh);

  // Team identity floor halo ring
  const teamRingGeo = new THREE.RingGeometry(0.92, 1.16, 36);
  teamRingGeo.rotateX(-Math.PI / 2);
  const teamRingMat = new THREE.MeshBasicMaterial({
    color: teamBright,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const teamRing = new THREE.Mesh(teamRingGeo, teamRingMat);
  teamRing.position.y = 0.05;
  root.add(teamRing);

  // Controlled active hero golden halo ring
  const selectRingGeo = new THREE.RingGeometry(1.22, 1.46, 36);
  selectRingGeo.rotateX(-Math.PI / 2);
  const selectRingMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
  const selectRing = new THREE.Mesh(selectRingGeo, selectRingMat);
  selectRing.position.y = 0.065;
  selectRing.visible = false;
  root.add(selectRing);

  // Overcharge energy ring
  const auraGeo = new THREE.RingGeometry(1.5, 1.72, 36);
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const overchargeAura = new THREE.Mesh(auraGeo, auraMat);
  overchargeAura.position.y = 0.08;
  overchargeAura.visible = false;
  root.add(overchargeAura);

  // Pivot anchored at y = 0 holding the real sculpted 3D hero facing -Z (FragEngine forward)
  const spritePivot = new THREE.Group();
  root.add(spritePivot);

  const sculpted = buildFraggoHero3D(fraggoId, team);
  // Rotate PI so hero's +Z weapon aim matches FragEngine's -Z forward axis
  sculpted.root.rotation.y = Math.PI;
  // Slightly scale up for bold hero shooter arena readability
  sculpted.root.scale.multiplyScalar(1.16);
  spritePivot.add(sculpted.root);

  const muzzleOffset = new THREE.Vector3(0.45, heroId === 'titan' ? 1.65 : 1.5, -1.25);

  return {
    root,
    spritePivot,
    sculpted,
    muzzleOffset,
    selectRing,
    teamRing,
    overchargeAura,
    shadowMesh,
    baseHeight: sculpted.baseHeight * 1.16,
  };
}

export function updateHeroBillboard(
  rig: HeroRig,
  _heroPos: THREE.Vector3,
  _heroYaw: number,
  _cameraPos: THREE.Vector3
): void {
  // Real 3D heroes already face their true yaw — reset pivot rotation cleanly
  rig.spritePivot.rotation.y = 0;
}

export { setHeroHitFlash };

/** Multi-part fortified championship bunker with rotating turret & hex shield dome */
export function buildBunkerModel(team: Team, assets: SharedAssets): StructureRig {
  const isBlue = team === 'blue';
  const teamColor = isBlue ? 0x0284c7 : 0xe11d48;
  const teamBright = isBlue ? 0x38bdf8 : 0xfb7185;

  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 7.8),
    new THREE.MeshBasicMaterial({
      map: assets.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.concreteTex,
    roughness: 0.52,
    metalness: 0.16,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.22,
    metalness: 0.88,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.35,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 3.15, 1.0, 8), concreteMat);
  plinth.position.y = 0.5;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.6, 0.58, 8), coreMat);
  band.position.y = 1.28;
  band.castShadow = true;
  root.add(band);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.3, 1.25, 8), concreteMat);
  upper.position.y = 2.1;
  upper.castShadow = true;
  root.add(upper);

  const turret = new THREE.Group();
  turret.position.y = 2.9;
  root.add(turret);

  const domeCap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.38, 0.72, 8), metalMat);
  domeCap.castShadow = true;
  turret.add(domeCap);

  [-0.34, 0.34].forEach((bx) => {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.9, 8), metalMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(bx, 0.06, -1.3);
    gun.castShadow = true;
    turret.add(gun);
  });

  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.18), coreMat);
  lens.position.set(0, 0.1, -1.2);
  turret.add(lens);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.06, -2.35);
  turret.add(muzzlePoint);

  const hpRingGeo = new THREE.RingGeometry(3.3, 3.72, 32);
  hpRingGeo.rotateX(-Math.PI / 2);
  const hpRingMat = new THREE.MeshBasicMaterial({
    color: teamBright,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const hpRing = new THREE.Mesh(hpRingGeo, hpRingMat);
  hpRing.position.y = 0.06;
  root.add(hpRing);

  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.15, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({
      color: teamBright,
      map: isBlue ? assets.shieldBlueTex : assets.shieldRedTex,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.12,
    })
  );
  shieldDome.position.y = 0.1;
  shieldDome.renderOrder = 3;
  root.add(shieldDome);

  return { root, turret, shieldDome, hpRing, hpRingMat, muzzlePoint, coreMat };
}

/** Grand Championship Base Core monument */
export function buildCoreModel(team: Team, assets: SharedAssets): StructureRig {
  const isBlue = team === 'blue';
  const teamColor = isBlue ? 0x0284c7 : 0xe11d48;
  const teamBright = isBlue ? 0x38bdf8 : 0xfb7185;

  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.2, 11.2),
    new THREE.MeshBasicMaterial({
      map: assets.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.concreteTex,
    roughness: 0.48,
    metalness: 0.15,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.2,
    metalness: 0.92,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: teamBright,
    emissive: teamColor,
    emissiveIntensity: 1.15,
    roughness: 0.08,
    metalness: 0.55,
  });

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 0.75, 12), stoneMat);
  base1.position.y = 0.38;
  base1.castShadow = true;
  base1.receiveShadow = true;
  root.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.5, 0.95, 12), metalMat);
  base2.position.y = 1.15;
  base2.castShadow = true;
  root.add(base2);

  for (let i = 0; i < 4; i++) {
    const angle = (Math.PI / 2) * i + Math.PI / 4;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.6, 1.0), stoneMat);
    pylon.position.set(Math.cos(angle) * 2.9, 2.95, Math.sin(angle) * 2.9);
    pylon.rotation.y = -angle + Math.PI / 2;
    pylon.rotation.x = -0.14;
    pylon.castShadow = true;
    root.add(pylon);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 1.06), coreMat);
    tip.position.set(Math.cos(angle) * 2.55, 5.65, Math.sin(angle) * 2.55);
    tip.rotation.y = -angle + Math.PI / 2;
    root.add(tip);
  }

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.65, 0), coreMat);
  crystal.position.y = 4.05;
  crystal.scale.set(0.92, 1.5, 0.92);
  crystal.castShadow = true;
  root.add(crystal);

  const haloA = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.11, 10, 42), metalMat);
  haloA.position.y = 4.05;
  haloA.rotation.x = Math.PI * 0.36;
  root.add(haloA);

  const haloB = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.09, 10, 42), coreMat);
  haloB.position.y = 4.05;
  haloB.rotation.y = Math.PI * 0.4;
  haloB.rotation.x = -Math.PI * 0.25;
  root.add(haloB);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 4.6, 0);
  root.add(muzzlePoint);

  const hpRingGeo = new THREE.RingGeometry(5.1, 5.65, 40);
  hpRingGeo.rotateX(-Math.PI / 2);
  const hpRingMat = new THREE.MeshBasicMaterial({
    color: teamBright,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const hpRing = new THREE.Mesh(hpRingGeo, hpRingMat);
  hpRing.position.y = 0.06;
  root.add(hpRing);

  return { root, crystal, haloA, haloB, hpRing, hpRingMat, muzzlePoint, coreMat };
}

export function buildPickupModel(kind: 'med' | 'overcharge', assets: SharedAssets): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.28, 0.15, 18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.35 })
  );
  pad.position.y = 0.075;
  g.add(pad);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.26, 1.48, 24),
    new THREE.MeshBasicMaterial({
      color: kind === 'med' ? 0x10b981 : 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  const icon = new THREE.Group();
  icon.name = 'pickupIcon';
  icon.position.y = 1.2;
  g.add(icon);

  if (kind === 'med') {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.72,
      roughness: 0.18,
    });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.4), white);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.46), mat);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.46), mat);
    icon.add(box, barV, barH);
  } else {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.12,
      metalness: 0.72,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), mat);
    gem.scale.set(0.85, 1.38, 0.85);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 24), mat);
    halo.rotation.x = Math.PI / 3;
    icon.add(gem, halo);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({
      map: assets.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  return g;
}

/** Ultra-bright FC Mobile × FRAGGO Championship Stadium Arena */
export function buildArenaEnvironment(
  scene: THREE.Scene,
  assets: SharedAssets,
  maxAnisotropy: number
): {
  seaMesh: THREE.Mesh;
  jumpPadRings: THREE.Mesh[];
  crowdMesh: THREE.InstancedMesh;
  dustPoints: THREE.Points;
  banners: THREE.Mesh[];
} {
  const sky = createSkyDome();
  scene.add(sky);

  scene.fog = new THREE.Fog(0x7dd3fc, 115, 290);
  scene.background = new THREE.Color(0x0ea5e9);

  const seaMat = new THREE.MeshStandardMaterial({
    map: assets.seaTex,
    color: 0x0284c7,
    roughness: 0.22,
    metalness: 0.38,
  });
  const seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(540, 540), seaMat);
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = -9.5;
  scene.add(seaMesh);

  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.1 });
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(92, 6, 126), cliffMat);
  baseSlab.position.y = -3.05;
  baseSlab.receiveShadow = true;
  scene.add(baseSlab);

  const floorTex = createArenaFloorTexture(maxAnisotropy);
  const roughTex = createArenaRoughnessTexture(maxAnisotropy);
  const bumpTex = createTurfBumpTexture(maxAnisotropy);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughnessMap: roughTex,
    bumpMap: bumpTex,
    bumpScale: 0.075,
    roughness: 0.56,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF_W * 2, ARENA_HALF_L * 2),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.concreteTex,
    roughness: 0.46,
    metalness: 0.16,
  });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.35 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.25, metalness: 0.35 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.65 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.24, metalness: 0.86 });

  // Illuminated team spawn pads & tactical lane guide strips for instant combat readability
  const blueGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.72 });
  const goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.65 });

  for (const sideZ of [1, -1]) {
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.2, 48),
      sideZ > 0 ? blueGlowMat : redGlowMat
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.04, sideZ * 41);
    scene.add(pad);

    // 3 interconnected lane guide strips (Center + West + East flank routes)
    for (const lx of [0, -24.5, 24.5]) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(lx === 0 ? 0.55 : 0.38, 17),
        lx === 0 ? goldGlowMat : sideZ > 0 ? blueGlowMat : redGlowMat
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(lx, 0.035, sideZ * 26);
      scene.add(strip);
    }
  }

  for (const ob of ARENA_OBSTACLES) {
    const w = ob.maxX - ob.minX;
    const h = ob.maxY - ob.minY;
    const d = ob.maxZ - ob.minZ;
    const cx = (ob.minX + ob.maxX) / 2;
    const cy = (ob.minY + ob.maxY) / 2;
    const cz = (ob.minZ + ob.maxZ) / 2;

    if (ob.style === 'house') {
      const isBlue = cz > 0;
      const wallColor = cz > 8 ? 0xf1f5f9 : cz < -8 ? 0xf8fafc : 0xe2e8f0;
      const roofColor = cz > 8 ? 0x0369a1 : cz < -8 ? 0xbe123c : 0xb45309;
      const accentMat = cz > 8 ? blueTrimMat : cz < -8 ? redTrimMat : goldTrimMat;

      const houseWallMat = new THREE.MeshStandardMaterial({
        color: wallColor,
        map: assets.concreteTex,
        roughness: 0.62,
        metalness: 0.08,
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: roofColor,
        roughness: 0.42,
        metalness: 0.25,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: isBlue ? 0x0ea5e9 : 0xfb923c,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.85,
      });
      const doorMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.55,
        metalness: 0.4,
      });

      // Solid masonry house body
      const bodyH = h - 0.3;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), houseWallMat);
      body.position.set(cx, ob.minY + bodyH / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      scene.add(body);

      // Stone foundation plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.5, d + 0.36), darkMetalMat);
      plinth.position.set(cx, ob.minY + 0.25, cz);
      plinth.receiveShadow = true;
      scene.add(plinth);

      // Corner structural timber/steel pilasters
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, bodyH + 0.1, 0.42), accentMat);
          post.position.set(cx + sx * (w / 2 - 0.05), ob.minY + bodyH / 2, cz + sz * (d / 2 - 0.05));
          scene.add(post);
        }
      }

      // Pitched gable / hip roof with eaves overhang
      const roofOver = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.38, d + 0.7), darkMetalMat);
      roofOver.position.set(cx, ob.minY + bodyH + 0.15, cz);
      roofOver.castShadow = true;
      scene.add(roofOver);

      const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.74, 2.35, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.scale.set(w / Math.max(w, d) + 0.08, 1, d / Math.max(w, d) + 0.08);
      roof.position.set(cx, ob.minY + bodyH + 1.48, cz);
      roof.castShadow = true;
      roof.receiveShadow = true;
      scene.add(roof);

      // Chimney stack
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), darkMetalMat);
      chimney.position.set(cx + w * 0.24, ob.minY + bodyH + 1.55, cz - d * 0.16);
      chimney.castShadow = true;
      scene.add(chimney);

      // Front door facing center arena + awning
      const doorFaceZ = cz > 0 ? -1 : 1;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.3, 0.18), doorMat);
      door.position.set(cx, ob.minY + 1.15, cz + doorFaceZ * (d / 2 + 0.02));
      scene.add(door);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.9), accentMat);
      awning.position.set(cx, ob.minY + 2.45, cz + doorFaceZ * (d / 2 + 0.38));
      awning.rotation.x = doorFaceZ * 0.24;
      scene.add(awning);

      // Recessed framed windows on front, back, left & right walls
      for (const faceZ of [-1, 1]) {
        for (const wxOff of [-w * 0.28, w * 0.28]) {
          if (faceZ === doorFaceZ && Math.abs(wxOff) < 1.1) continue;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.16), darkMetalMat);
          frame.position.set(cx + wxOff, ob.minY + bodyH * 0.56, cz + faceZ * (d / 2 + 0.01));
          scene.add(frame);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.0, 0.2), glassMat);
          pane.position.set(cx + wxOff, ob.minY + bodyH * 0.56, cz + faceZ * (d / 2 + 0.02));
          scene.add(pane);
        }
      }
      for (const faceX of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 1.55), darkMetalMat);
        frame.position.set(cx + faceX * (w / 2 + 0.01), ob.minY + bodyH * 0.56, cz);
        scene.add(frame);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 1.3), glassMat);
        pane.position.set(cx + faceX * (w / 2 + 0.02), ob.minY + bodyH * 0.56, cz);
        scene.add(pane);
      }

      // Roofline team accent stripe
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, 0.24, d + 0.14),
        cz > 8 ? blueGlowMat : cz < -8 ? redGlowMat : goldGlowMat
      );
      band.position.set(cx, ob.minY + bodyH - 0.18, cz);
      scene.add(band);
      continue;
    }

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concreteMat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const trimMat =
      ob.style === 'platform'
        ? goldTrimMat
        : cz > 4
        ? blueTrimMat
        : cz < -4
        ? redTrimMat
        : goldTrimMat;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.26, d + 0.22), trimMat);
    cap.position.set(cx, ob.maxY - 0.1, cz);
    cap.receiveShadow = true;
    scene.add(cap);

    // Ground plinth cleanly at ob.minY (so elevated parapets sit flush on bridge deck!)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.22, d + 0.18), darkMetalMat);
    plinth.position.set(cx, ob.minY + 0.11, cz);
    scene.add(plinth);

    // Glowing edge trim strips on elevated combat platforms & tall framing pillars
    if (ob.style === 'platform') {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.3, 0.1, d + 0.3),
        goldGlowMat
      );
      strip.position.set(cx, ob.maxY - 0.28, cz);
      scene.add(strip);
    } else if (ob.style === 'pillar') {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.16, 0.2, d + 0.16),
        cz > 0 ? blueGlowMat : redGlowMat
      );
      band.position.set(cx, ob.minY + h * 0.65, cz);
      scene.add(band);
    }
  }

  // Dramatic overhead steel center-arena bridge arch truss for iconic landmark silhouette
  const centerArch = new THREE.Mesh(
    new THREE.TorusGeometry(24, 0.95, 10, 48, Math.PI),
    darkMetalMat
  );
  centerArch.position.set(0, 0, 0);
  centerArch.rotation.y = Math.PI / 2;
  scene.add(centerArch);
  const centerArchGlow = new THREE.Mesh(
    new THREE.TorusGeometry(23.1, 0.18, 8, 48, Math.PI),
    goldGlowMat
  );
  centerArchGlow.position.set(0, 0, 0);
  centerArchGlow.rotation.y = Math.PI / 2;
  scene.add(centerArchGlow);

  for (const r of ARENA_RAMPS) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(r.length, 0);
    shape.lineTo(r.dirZ === -1 ? 0 : r.length, r.height);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: r.width, bevelEnabled: false });
    geo.translate(-r.length / 2, 0, -r.width / 2);
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, concreteMat);
    mesh.position.set(r.x, 0, r.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const slopeAngle = Math.atan2(r.height, r.length);
    const slopeLen = Math.hypot(r.length, r.height);
    // Glowing center guide strip up the ramp
    const guide = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, slopeLen - 0.3),
      r.dirZ === -1 ? blueGlowMat : redGlowMat
    );
    guide.position.set(r.x, r.height / 2 + 0.08, r.z);
    guide.rotation.x = r.dirZ === -1 ? slopeAngle : -slopeAngle;
    scene.add(guide);

    [-r.width / 2, r.width / 2].forEach((sideX) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.42, slopeLen),
        r.dirZ === -1 ? blueTrimMat : redTrimMat
      );
      rail.position.set(r.x + sideX, r.height / 2 + 0.16, r.z);
      rail.rotation.x = r.dirZ === -1 ? slopeAngle : -slopeAngle;
      scene.add(rail);
    });
  }

  const jumpPadRings: THREE.Mesh[] = [];
  for (const jp of ARENA_JUMP_PADS) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(jp.radius, jp.radius + 0.3, 0.26, 22),
      darkMetalMat
    );
    base.position.set(jp.x, 0.13, jp.z);
    base.receiveShadow = true;
    scene.add(base);

    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.35, jp.radius * 0.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(jp.x, 0.28, jp.z);
    scene.add(inner);
    jumpPadRings.push(inner);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(jp.radius * 0.65, 0.09, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(jp.x, 0.56, jp.z);
    scene.add(halo);
  }

  const ledMat = new THREE.MeshBasicMaterial({ map: assets.ledRibbonTex });
  [-ARENA_HALF_W - 0.6, ARENA_HALF_W + 0.6].forEach((wx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.5, ARENA_HALF_L * 2 + 2.4), ledMat);
    wall.position.set(wx, 1.25, 0);
    scene.add(wall);
  });
  [-ARENA_HALF_L - 0.6, ARENA_HALF_L + 0.6].forEach((wz) => {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(ARENA_HALF_W * 2 + 2.4, 2.6, 1.2),
      wz > 0 ? blueTrimMat : redTrimMat
    );
    wall.position.set(0, 1.3, wz);
    scene.add(wall);
  });

  const standStepMatA = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const standStepMatB = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62 });
  const crowdGeo = new THREE.BoxGeometry(0.68, 1.05, 0.68);
  const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const maxCrowd = 420;
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, maxCrowd);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0x38bdf8, 0xfacc15, 0xfb7185, 0xffffff, 0x22c55e, 0xf97316, 0x818cf8];
  let crowdIdx = 0;

  [-1, 1].forEach((side) => {
    for (let tier = 0; tier < 4; tier++) {
      const tx = side * (ARENA_HALF_W + 4.5 + tier * 2.8);
      const ty = 1.6 + tier * 2.15;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 2.0, ARENA_HALF_L * 2 + 12),
        tier % 2 === 0 ? standStepMatA : standStepMatB
      );
      step.position.set(tx, ty, 0);
      step.receiveShadow = true;
      scene.add(step);

      for (let z = -44; z <= 44; z += 3.6) {
        if (crowdIdx >= maxCrowd) break;
        if ((Math.abs(z * 13 + tier * 7) % 5) === 0) continue;
        dummy.position.set(tx - side * 0.4, ty + 1.45, z + ((tier % 2) * 1.1));
        dummy.scale.set(0.9 + (crowdIdx % 3) * 0.1, 0.9 + ((crowdIdx * 7) % 4) * 0.12, 0.9);
        dummy.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(crowdIdx, dummy.matrix);
        color.setHex(palette[(crowdIdx * 3 + tier) % palette.length]);
        crowdMesh.setColorAt(crowdIdx, color);
        crowdIdx++;
      }
    }
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.85, ARENA_HALF_L * 2 + 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.32 })
    );
    roof.position.set(side * (ARENA_HALF_W + 9.5), 14.5, 0);
    roof.rotation.z = side * 0.16;
    scene.add(roof);
  });
  crowdMesh.count = crowdIdx;
  crowdMesh.computeBoundingSphere();
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  scene.add(crowdMesh);

  const bannerBlueMat = new THREE.MeshStandardMaterial({
    map: createBannerTexture('#0284c7', '#38bdf8', maxAnisotropy),
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  const bannerRedMat = new THREE.MeshStandardMaterial({
    map: createBannerTexture('#e11d48', '#fb7185', maxAnisotropy),
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const banners: THREE.Mesh[] = [];
  [-1, 1].forEach((sideZ) => {
    const az = sideZ * (ARENA_HALF_L + 3.2);
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(19, 1.45, 10, 32, Math.PI),
      sideZ > 0 ? blueTrimMat : redTrimMat
    );
    arch.position.set(0, 0, az);
    scene.add(arch);

    [-16, 16].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.5, 4, 4), sideZ > 0 ? bannerBlueMat : bannerRedMat);
      b.position.set(bx, 11.5, az - sideZ * 1.4);
      scene.add(b);
      banners.push(b);
    });
  });

  // Coastal resort islands & stylized palm trees surrounding Solaris Stadium
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.92, metalness: 0.0 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.08 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65, side: THREE.DoubleSide });
  const islandSpots = [
    [-72, -38, 16],
    [74, -42, 18],
    [-78, 36, 17],
    [72, 42, 15],
    [0, -92, 22],
    [0, 94, 20],
  ];
  for (const [ix, iz, ir] of islandSpots) {
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(ir * 0.72, ir, 8.5, 12), sandMat);
    isl.position.set(ix, -6.5, iz);
    scene.add(isl);
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(ir * 0.36, 0), rockMat);
    boulder.scale.set(1.2, 0.7, 1.0);
    boulder.position.set(ix + ir * 0.35, -1.6, iz - ir * 0.2);
    scene.add(boulder);

    // 2 stylized palm trees per island
    for (let p = 0; p < 2; p++) {
      const px = ix + (p === 0 ? -ir * 0.28 : ir * 0.18);
      const pz = iz + (p === 0 ? ir * 0.18 : -ir * 0.24);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 11.5, 8), trunkMat);
      trunk.position.set(px, 3.2, pz);
      trunk.rotation.z = p === 0 ? 0.14 : -0.12;
      scene.add(trunk);
      const crownX = px + (p === 0 ? -0.75 : 0.65);
      for (let f = 0; f < 5; f++) {
        const a = (f * Math.PI * 2) / 5;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.2, 4), frondMat);
        frond.scale.set(1.0, 1.0, 0.25);
        frond.position.set(crownX + Math.cos(a) * 2.5, 8.6, pz + Math.sin(a) * 2.5);
        frond.rotation.z = Math.cos(a) * -1.1;
        frond.rotation.x = Math.sin(a) * 1.1;
        scene.add(frond);
      }
    }
  }

  [
    [-ARENA_HALF_W - 6.5, -ARENA_HALF_L - 5.5],
    [ARENA_HALF_W + 6.5, -ARENA_HALF_L - 5.5],
    [-ARENA_HALF_W - 6.5, ARENA_HALF_L + 5.5],
    [ARENA_HALF_W + 6.5, ARENA_HALF_L + 5.5],
  ].forEach(([tx, tz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.0, 25, 8), darkMetalMat);
    mast.position.set(tx, 12.5, tz);
    scene.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.0, 1.2), concreteMat);
    head.position.set(tx, 25.2, tz);
    head.lookAt(0, 0, 0);
    scene.add(head);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 1.25, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xfefce8 })
    );
    lamp.position.set(tx, 25.2, tz);
    lamp.lookAt(0, 0, 0);
    lamp.translateZ(0.55);
    scene.add(lamp);
  });

  const moteCount = 220;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 68;
    motePositions[i * 3 + 1] = 2 + Math.random() * 19;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 96;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xfef08a,
    size: 0.36,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  scene.add(dustPoints);

  return { seaMesh, jumpPadRings, crowdMesh, dustPoints, banners };
}
