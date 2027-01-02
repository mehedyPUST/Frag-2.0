import * as THREE from 'three';
import { HeroSpec, HeroWeaponStyle } from '../data/fraggoModels';
import { createCarbonWeaveTexture, createFabricBumpTexture } from './glUtils';
import { BoundGltfInstance, instantiateCustomHeroGltf } from './gltfCharacterLoader';

export interface HeroRigState {
  dt: number;
  time: number;
  speed: number;
  walkPhase: number;
  crouch: number; // 0..1
  sprinting: boolean;
  airborne: boolean;
  landSquash: number; // 0..1
  aiming: boolean;
  recoil: number; // 0..1
  muzzleFlash: number; // 0..1
  reloading: number; // 0..1 progress
  weaponSwitch: number; // 0..1
  hurtFlash: number; // 0..1
  deathProgress: number; // 0..1
  headLookYaw?: number;
  headLookPitch?: number;
  inspect?: number; // 0..1 weapon inspect showcase animation
  selectPop?: number; // 0..1 hero selection entrance flourish
  lobbyIdle?: boolean; // relaxed showcase low-ready stance for lobby pedestals
}

export interface HeroRig {
  root: THREE.Group;
  customGltf: BoundGltfInstance | null;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  upperArmL: THREE.Group;
  forearmL: THREE.Group;
  upperArmR: THREE.Group;
  forearmR: THREE.Group;
  weaponPivot: THREE.Group;
  muzzleMesh: THREE.Mesh;
  muzzleLight: THREE.PointLight | null;
  thighL: THREE.Group;
  shinL: THREE.Group;
  footL: THREE.Group;
  thighR: THREE.Group;
  shinR: THREE.Group;
  footR: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseEmissives: THREE.Color[];
  baseScale: number;
}

let sharedFabricBump: THREE.CanvasTexture | null = null;
let sharedCarbonTex: THREE.CanvasTexture | null = null;

function getSharedTextures() {
  if (!sharedFabricBump && typeof document !== 'undefined') {
    sharedFabricBump = createFabricBumpTexture(2);
    sharedCarbonTex = createCarbonWeaveTexture(2);
  }
  return { fabricBump: sharedFabricBump, carbonTex: sharedCarbonTex };
}

function latheLimb(points: [number, number][], segs = 12): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const g = new THREE.LatheGeometry(vecs, segs);
  g.computeVertexNormals();
  return g;
}

function tintBlend(base: number, tint: number | null, strength = 0.55): number {
  if (tint === null) return base;
  const c1 = new THREE.Color(base);
  const c2 = new THREE.Color(tint);
  c1.lerp(c2, strength);
  return c1.getHex();
}

export function buildWeaponMesh(style: HeroWeaponStyle, primaryColor: number, accentColor: number, glowColor: number): {
  group: THREE.Group;
  muzzleMesh: THREE.Mesh;
} {
  const { carbonTex } = getSharedTextures();
  const group = new THREE.Group();

  const gunDark = new THREE.MeshStandardMaterial({
    color: 0x1a1f2b,
    map: carbonTex ?? undefined,
    roughness: 0.42,
    metalness: 0.72,
  });
  const gunSteel = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.24,
    metalness: 0.9,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.34,
    metalness: 0.58,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.28,
    metalness: 0.78,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.9,
    roughness: 0.15,
    metalness: 0.1,
  });

  const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  };
  const addCyl = (rt: number, rb: number, len: number, mat: THREE.Material, x: number, y: number, z: number, rx = Math.PI / 2) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, 10), mat);
    m.rotation.x = rx;
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  };

  let muzzleZ = -0.68;
  let muzzleY = 0.03;

  if (style === 'KATANA') {
    // Hilt + wrapped tsuka
    addCyl(0.022, 0.022, 0.24, gunDark, 0, -0.02, 0.06, Math.PI * 0.42);
    // Gold tsuba guard
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.09), accentMat);
    guard.position.set(0, 0.03, -0.04);
    group.add(guard);
    // Long energy-edged blade
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.055, 0.96), gunSteel);
    blade.position.set(0, 0.08, -0.52);
    blade.rotation.x = -0.08;
    group.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.96), glowMat);
    edge.position.set(0, 0.052, -0.52);
    edge.rotation.x = -0.08;
    group.add(edge);
    muzzleZ = -0.95;
    muzzleY = 0.08;
  } else if (style === 'RAIL_SNIPER' || style === 'STEALTH_SNIPER') {
    addBox(0.075, 0.11, 0.56, bodyMat, 0, 0.02, -0.04);
    addBox(0.055, 0.095, 0.26, gunDark, 0, 0.0, 0.28); // stock
    addBox(0.045, 0.14, 0.055, gunDark, 0, -0.08, 0.02); // grip
    addBox(0.048, 0.12, 0.07, gunDark, 0, -0.08, -0.14); // mag
    // Twin rail barrels + energy core strip
    addBox(0.022, 0.034, 0.68, gunSteel, -0.028, 0.035, -0.54);
    addBox(0.022, 0.034, 0.68, gunSteel, 0.028, 0.035, -0.54);
    addBox(0.026, 0.018, 0.62, glowMat, 0, 0.035, -0.5);
    // Muzzle brake
    addBox(0.07, 0.06, 0.08, accentMat, 0, 0.035, -0.89);
    // High-power optic scope
    addBox(0.032, 0.04, 0.14, gunDark, 0, 0.09, -0.08);
    addCyl(0.034, 0.03, 0.28, gunDark, 0, 0.125, -0.1);
    addCyl(0.028, 0.028, 0.02, glowMat, 0, 0.125, -0.245);
    muzzleZ = -0.96;
    muzzleY = 0.035;
  } else if (style === 'ROTARY_CANNON') {
    addBox(0.16, 0.18, 0.44, bodyMat, 0, 0.01, -0.05);
    addCyl(0.09, 0.09, 0.16, gunDark, 0, -0.12, -0.02, 0); // drum mag
    addBox(0.12, 0.04, 0.18, accentMat, 0, 0.11, -0.02); // top handle
    // Tri-rotary heavy barrels
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      addCyl(0.024, 0.024, 0.56, gunSteel, Math.cos(ang) * 0.042, 0.02 + Math.sin(ang) * 0.042, -0.46);
    }
    addCyl(0.076, 0.076, 0.06, accentMat, 0, 0.02, -0.64);
    addCyl(0.03, 0.03, 0.04, glowMat, 0, 0.02, -0.74);
    muzzleZ = -0.82;
    muzzleY = 0.02;
  } else if (style === 'VOLT_CANNON' || style === 'PLAGUE_LAUNCHER') {
    addBox(0.13, 0.16, 0.48, bodyMat, 0, 0.02, -0.08);
    addCyl(0.055, 0.055, 0.24, glowMat, 0, 0.03, -0.24); // glowing chamber
    addBox(0.05, 0.14, 0.06, gunDark, 0, -0.09, 0.06);
    addCyl(0.044, 0.058, 0.34, gunSteel, 0, 0.025, -0.44);
    addCyl(0.062, 0.062, 0.05, accentMat, 0, 0.025, -0.56);
    muzzleZ = -0.66;
    muzzleY = 0.025;
  } else if (style === 'PLASMA_PISTOL' || style === 'MED_BLASTER') {
    addBox(0.062, 0.095, 0.32, bodyMat, 0, 0.035, -0.09);
    addBox(0.05, 0.032, 0.24, glowMat, 0, 0.045, -0.14);
    addBox(0.046, 0.13, 0.065, gunDark, 0, -0.06, 0.04);
    addCyl(0.02, 0.024, 0.14, gunSteel, 0, 0.038, -0.29);
    muzzleZ = -0.39;
    muzzleY = 0.038;
  } else {
    // ASSAULT_RIFLE / TECH_CARBINE
    addBox(0.072, 0.11, 0.46, bodyMat, 0, 0.025, -0.06);
    addBox(0.056, 0.088, 0.24, gunDark, 0, 0.01, 0.24); // stock
    addBox(0.046, 0.13, 0.056, gunDark, 0, -0.08, 0.04); // grip
    const mag = addBox(0.042, 0.16, 0.072, accentMat, 0, -0.095, -0.11);
    mag.rotation.x = 0.22;
    addBox(0.03, 0.025, 0.32, gunSteel, 0, 0.088, -0.08); // picatinny rail
    // Holographic sight
    addBox(0.042, 0.044, 0.075, gunDark, 0, 0.118, -0.02);
    addBox(0.028, 0.026, 0.012, glowMat, 0, 0.12, -0.02);
    // Barrel & suppressor
    addCyl(0.02, 0.024, 0.32, gunSteel, 0, 0.032, -0.44);
    addCyl(0.028, 0.028, 0.14, gunDark, 0, 0.032, -0.56);
    addBox(0.022, 0.014, 0.28, glowMat, 0, 0.06, -0.24);
    muzzleZ = -0.68;
    muzzleY = 0.032;
  }

  // Muzzle flash star mesh
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfff3a8,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const muzzleMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), flashMat);
  muzzleMesh.position.set(0, muzzleY, muzzleZ);
  muzzleMesh.scale.set(0.9, 0.9, 2.2);
  muzzleMesh.visible = false;
  group.add(muzzleMesh);

  return { group, muzzleMesh };
}

export function buildHeroRig(hero: HeroSpec, skinTint: number | null = null, withMuzzleLight = false): HeroRig {
  const root = new THREE.Group();
  const v = hero.visual;
  const { fabricBump, carbonTex } = getSharedTextures();

  // Check if user imported a licensed GLB/GLTF character for this hero
  const customGltf = instantiateCustomHeroGltf(hero.id);

  // Body proportion tuning
  const isHeavy = v.bodyBuild === 'HEAVY_CYBORG';
  const isSlimF = v.bodyBuild === 'SLIM_FEMALE';
  const isAthF = v.bodyBuild === 'ATHLETIC_FEMALE';
  const shoulderW = isHeavy ? 0.31 : isSlimF ? 0.215 : isAthF ? 0.23 : 0.26;
  const waistR = isHeavy ? 0.175 : isSlimF ? 0.115 : isAthF ? 0.125 : 0.145;
  const hipW = isHeavy ? 0.135 : isSlimF || isAthF ? 0.11 : 0.105;
  const baseScale = isHeavy ? 1.07 : isSlimF ? 0.94 : isAthF ? 0.96 : 1.0;

  const primaryCol = tintBlend(hero.primaryColor, skinTint, 0.62);
  const secondaryCol = hero.secondaryColor;
  const trimCol = tintBlend(v.trimColor, skinTint, 0.35);
  const glowCol = v.glowColor;

  // PBR Material Library with realistic roughness/metalness contrast
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: v.skinColor,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.65,
    bumpMap: fabricBump ?? undefined,
    bumpScale: 0.002,
  });
  const suitMat = new THREE.MeshPhysicalMaterial({
    color: primaryCol,
    roughness: 0.78,
    metalness: 0.12,
    sheen: 0.45,
    sheenRoughness: 0.65,
    bumpMap: fabricBump ?? undefined,
    bumpScale: 0.008,
  });
  const underMat = new THREE.MeshStandardMaterial({
    color: secondaryCol,
    map: carbonTex ?? undefined,
    roughness: 0.64,
    metalness: 0.25,
  });
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: tintBlend(secondaryCol, primaryCol, 0.35),
    roughness: 0.28,
    metalness: 0.84,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimCol,
    roughness: 0.24,
    metalness: 0.88,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: v.pantsColor,
    roughness: 0.82,
    metalness: 0.08,
    bumpMap: fabricBump ?? undefined,
    bumpScale: 0.007,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: v.bootColor,
    roughness: 0.44,
    metalness: 0.35,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x101318,
    roughness: 0.92,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: v.hairColor,
    roughness: 0.42,
    metalness: 0.15,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38,
  });
  const hairHiMat = new THREE.MeshStandardMaterial({
    color: v.hairHighlightColor,
    roughness: 0.38,
    metalness: 0.18,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowCol,
    emissive: glowCol,
    emissiveIntensity: 1.7,
    roughness: 0.16,
    metalness: 0.1,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: v.irisColor,
    emissive: v.irisColor,
    emissiveIntensity: v.hasMask ? 1.8 : 0.35,
    roughness: 0.1,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.2 });
  const lipMat = new THREE.MeshStandardMaterial({ color: v.lipColor, roughness: 0.42 });

  const flashMaterials: THREE.MeshStandardMaterial[] = [suitMat, armorMat, skinMat, pantsMat];
  const baseEmissives = flashMaterials.map((m) => m.emissive.clone());

  // Skeletal hierarchy pivots
  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  const chest = new THREE.Group();
  chest.position.set(0, 0.24, 0);
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0);
  const upperArmL = new THREE.Group();
  upperArmL.rotation.order = 'YXZ';
  const forearmL = new THREE.Group();
  forearmL.rotation.order = 'YXZ';
  const upperArmR = new THREE.Group();
  upperArmR.rotation.order = 'YXZ';
  const forearmR = new THREE.Group();
  forearmR.rotation.order = 'YXZ';
  const weaponPivot = new THREE.Group();
  const thighL = new THREE.Group();
  const shinL = new THREE.Group();
  const footL = new THREE.Group();
  const thighR = new THREE.Group();
  const shinR = new THREE.Group();
  const footR = new THREE.Group();

  const { group: weaponGroup, muzzleMesh } = buildWeaponMesh(v.weaponStyle, primaryCol, trimCol, glowCol);
  let muzzleLight: THREE.PointLight | null = null;
  if (withMuzzleLight) {
    muzzleLight = new THREE.PointLight(0xffdd88, 0, 12, 2);
    muzzleLight.position.copy(muzzleMesh.position);
    weaponGroup.add(muzzleLight);
  }

  if (customGltf) {
    root.add(customGltf.group);
    root.add(muzzleMesh);
    return {
      root, customGltf, hips, spine, chest, head,
      upperArmL, forearmL, upperArmR, forearmR, weaponPivot,
      muzzleMesh, muzzleLight,
      thighL, shinL, footL, thighR, shinR, footR,
      flashMaterials: [], baseEmissives: [], baseScale: 1,
    };
  }

  root.scale.setScalar(baseScale);
  root.add(hips);
  hips.add(spine);
  spine.add(chest);
  chest.add(head);

  // ---- PELVIS & TACTICAL BELT ----
  const pelvis = new THREE.Mesh(
    latheLimb([
      [waistR * 0.92, -0.09],
      [waistR * 1.12, -0.02],
      [waistR * 1.06, 0.08],
      [waistR * 0.96, 0.14],
    ], 14),
    pantsMat,
  );
  pelvis.scale.set(1.16, 1, 0.82);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(waistR * 1.1, waistR * 1.1, 0.065, 16), underMat);
  belt.position.y = 0.07;
  belt.scale.set(1.14, 1, 0.84);
  belt.castShadow = true;
  hips.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.045), trimMat);
  buckle.position.set(0, 0.07, -waistR * 0.89);
  hips.add(buckle);

  // Hip tactical pouches
  for (const s of [-1, 1]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.1, 0.11), armorMat);
    pouch.position.set(s * (waistR * 1.24), 0.03, 0.01);
    pouch.castShadow = true;
    hips.add(pouch);
  }

  // ---- SCULPTED TORSO & CHEST ARMOR ----
  const abdomen = new THREE.Mesh(
    latheLimb([
      [waistR * 0.94, -0.02],
      [waistR * 0.98, 0.12],
      [waistR * 1.18, 0.28],
    ], 14),
    underMat,
  );
  abdomen.scale.set(1.12, 1, 0.78);
  abdomen.castShadow = true;
  spine.add(abdomen);

  const torsoMesh = new THREE.Mesh(
    latheLimb([
      [waistR * 1.08, -0.02],
      [waistR * 1.32, 0.12],
      [shoulderW * 0.94, 0.26],
      [shoulderW * 0.78, 0.34],
      [0.095, 0.36],
    ], 16),
    suitMat,
  );
  torsoMesh.scale.set(1.06, 1, 0.72);
  torsoMesh.castShadow = true;
  chest.add(torsoMesh);

  // Tactical chest rig plate + glowing arc/core
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(shoulderW * 1.16, 0.22, 0.07), armorMat);
  chestPlate.position.set(0, 0.19, -waistR * 0.86);
  chestPlate.castShadow = true;
  chest.add(chestPlate);

  const coreBadge = new THREE.Mesh(
    hero.id === 'drake' ? new THREE.ConeGeometry(0.048, 0.07, 3) : new THREE.OctahedronGeometry(0.042, 0),
    glowMat,
  );
  coreBadge.position.set(0, 0.2, -waistR * 0.86 - 0.038);
  if (hero.id === 'drake') coreBadge.rotation.x = Math.PI;
  chest.add(coreBadge);

  // Gold/accent shoulder collar lapel & back pack
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.32, 0.01);
  chest.add(collar);

  const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.11), armorMat);
  backPack.position.set(0, 0.18, waistR * 0.96);
  backPack.castShadow = true;
  chest.add(backPack);

  const packStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.025), glowMat);
  packStrip.position.set(0, 0.18, waistR * 0.96 + 0.06);
  chest.add(packStrip);

  // Coat tails / jacket skirt for trench-style heroes
  if (hero.id === 'longshot' || hero.id === 'drcrow' || hero.id === 'bolt' || hero.id === 'ronin') {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(waistR * 1.18, waistR * 1.48, 0.34, 14, 1, true, -Math.PI * 0.65, Math.PI * 1.3),
      suitMat,
    );
    skirt.material = suitMat.clone();
    skirt.material.side = THREE.DoubleSide;
    skirt.position.set(0, -0.1, 0.02);
    skirt.castShadow = true;
    hips.add(skirt);
  }

  // ---- NECK & SCULPTED HUMAN HEAD ----
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.13, 12), skinMat);
  neck.position.set(0, 0.03, 0);
  neck.castShadow = true;
  head.add(neck);

  // Cranium + jaw contour (organic Lathe silhouette)
  const cranium = new THREE.Mesh(
    latheLimb([
      [0.01, -0.02],
      [0.066, 0.01], // chin
      [0.095, 0.06], // jaw
      [0.112, 0.13], // cheekbones
      [0.118, 0.21], // temples
      [0.098, 0.27], // crown
      [0.01, 0.295],
    ], 16),
    skinMat,
  );
  cranium.position.set(0, 0.05, 0);
  cranium.scale.set(0.95, 1, 1.06);
  cranium.castShadow = true;
  head.add(cranium);

  // Ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(v.headgear === 'ELF_HIGH_BUN' ? 0.03 : 0.022, 8, 8),
      skinMat,
    );
    ear.position.set(s * 0.105, 0.175, 0.01);
    ear.scale.set(0.45, v.headgear === 'ELF_HIGH_BUN' ? 1.8 : 1.15, 0.72);
    if (v.headgear === 'ELF_HIGH_BUN') ear.rotation.z = s * -0.6;
    head.add(ear);
  }

  // Sculpted nose bridge & lips (unless masked)
  if (!v.hasMask) {
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.058, 5), skinMat);
    nose.position.set(0, 0.16, -0.118);
    nose.rotation.x = -Math.PI * 0.42;
    head.add(nose);

    const lips = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.016, 0.018), lipMat);
    lips.position.set(0, 0.108, -0.102);
    head.add(lips);
  }

  // Detailed eyes (sclera + iris + brow ridge)
  for (const s of [-1, 1]) {
    const eyeBg = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), scleraMat);
    eyeBg.position.set(s * 0.04, 0.188, -0.098);
    eyeBg.scale.set(1.1, 0.78, 0.65);
    head.add(eyeBg);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), irisMat);
    iris.position.set(s * 0.04, 0.188, -0.11);
    head.add(iris);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.018), hairMat);
    brow.position.set(s * 0.04, 0.214, -0.106);
    brow.rotation.z = s * -0.08;
    head.add(brow);
  }

  // ---- UNIQUE HEADGEAR & HAIR FOR ALL 10 HEROES ----
  const addHairCap = () => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.123, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    cap.position.set(0, 0.21, 0.008);
    cap.scale.set(0.98, 1.02, 1.08);
    head.add(cap);
  };

  switch (v.headgear) {
    case 'LONGSHOT_GOGGLES': {
      addHairCap();
      const slick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.18), hairHiMat);
      slick.position.set(0, 0.305, 0.02);
      slick.rotation.x = -0.22;
      head.add(slick);
      // Glowing cyan tactical goggles
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.042, 16), armorMat);
      strap.position.set(0, 0.21, 0.005);
      head.add(strap);
      for (const s of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.038, 12), glowMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(s * 0.046, 0.205, -0.118);
        head.add(lens);
      }
      break;
    }
    case 'PLAGUE_HAT': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.026, 20), armorMat);
      brim.position.set(0, 0.285, 0.01);
      head.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.16, 14), suitMat);
      crown.position.set(0, 0.365, 0.01);
      head.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.032, 14), trimMat);
      band.position.set(0, 0.305, 0.01);
      head.add(band);
      // Bone-white plague beak mask
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xe7e0d4, roughness: 0.45 }));
      beak.rotation.x = -Math.PI * 0.54;
      beak.position.set(0, 0.155, -0.175);
      head.add(beak);
      break;
    }
    case 'SHORT_BOB_PINK': {
      addHairCap();
      for (const s of [-1, 1]) {
        const bob = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.19, 0.16), s === 1 ? hairHiMat : hairMat);
        bob.position.set(s * 0.105, 0.18, 0.02);
        bob.rotation.z = s * 0.1;
        head.add(bob);
      }
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.045), glowMat);
      visor.position.set(0, 0.205, -0.105);
      head.add(visor);
      break;
    }
    case 'KASA_HAT_ONI': {
      const kasa = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.16, 20), armorMat);
      kasa.position.set(0, 0.33, 0);
      kasa.castShadow = true;
      head.add(kasa);
      const kasaRim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 8, 22), trimMat);
      kasaRim.rotation.x = Math.PI / 2;
      kasaRim.position.set(0, 0.258, 0);
      head.add(kasaRim);
      // Gold Oni mask lower face + red scarf
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.07), trimMat);
      mask.position.set(0, 0.12, -0.095);
      head.add(mask);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 8, 16), suitMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.045, 0.01);
      head.add(scarf);
      break;
    }
    case 'DREADS_SHADES': {
      addHairCap();
      for (let i = -3; i <= 3; i++) {
        const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.24, 6), hairMat);
        lock.position.set(i * 0.032, 0.21, 0.085 + Math.abs(i) * 0.01);
        lock.rotation.x = 0.32;
        head.add(lock);
      }
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.046, 0.038), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.12, metalness: 0.88 }));
      shades.position.set(0, 0.195, -0.11);
      head.add(shades);
      break;
    }
    case 'CYBORG_MOHAWK': {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.14, 0.24), glowMat);
      ridge.position.set(0, 0.33, 0.01);
      head.add(ridge);
      for (const s of [-1, 1]) {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.16), armorMat);
        plate.position.set(s * 0.105, 0.21, 0.02);
        head.add(plate);
      }
      break;
    }
    case 'ELF_HIGH_BUN': {
      addHairCap();
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), hairHiMat);
      bun.position.set(0, 0.34, 0.08);
      head.add(bun);
      const circuit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.02), glowMat);
      circuit.position.set(0, 0.15, -0.108);
      head.add(circuit);
      break;
    }
    case 'MEDIC_HEADSET': {
      addHairCap();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.016, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
      arc.position.set(0, 0.21, 0);
      head.add(arc);
      for (const s of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 12), glowMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.125, 0.19, 0);
        head.add(cup);
      }
      break;
    }
    case 'SPIKY_WING_ANIME': {
      addHairCap();
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 6), i % 2 === 0 ? hairMat : hairHiMat);
        spike.position.set((i - 2) * 0.048, 0.32, 0.02 + Math.abs(i - 2) * 0.02);
        spike.rotation.x = 0.55;
        spike.rotation.z = (i - 2) * -0.26;
        head.add(spike);
      }
      break;
    }
    case 'SHADOW_HOOD': {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.185, 0.34, 14), suitMat);
      hood.position.set(0, 0.26, 0.035);
      hood.rotation.x = 0.16;
      hood.castShadow = true;
      head.add(hood);
      const hoodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 8, 16), glowMat);
      hoodTrim.position.set(0, 0.195, -0.055);
      head.add(hoodTrim);
      const resp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), armorMat);
      resp.position.set(0, 0.115, -0.095);
      head.add(resp);
      break;
    }
  }

  // ---- ARMS, ELBOWS, HANDS WITH FINGERS ----
  const buildArm = (side: -1 | 1, uArm: THREE.Group, fArm: THREE.Group) => {
    uArm.position.set(side * shoulderW, 0.26, 0);
    chest.add(uArm);

    // Sculpted shoulder pauldron
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(isHeavy ? 0.125 : 0.095, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      armorMat,
    );
    pauldron.position.set(side * 0.025, 0.03, 0);
    pauldron.rotation.z = side * -0.35;
    pauldron.castShadow = true;
    uArm.add(pauldron);

    const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.13), trimMat);
    pTrim.position.set(side * 0.055, 0.05, 0);
    uArm.add(pTrim);

    // Upper arm bicep
    const bicep = new THREE.Mesh(
      latheLimb([
        [isHeavy ? 0.065 : 0.048, -0.28],
        [isHeavy ? 0.078 : 0.056, -0.14],
        [isHeavy ? 0.072 : 0.054, -0.02],
      ], 10),
      isHeavy ? skinMat : suitMat,
    );
    bicep.castShadow = true;
    uArm.add(bicep);

    // Elbow joint pivot
    fArm.position.set(0, -0.28, 0);
    uArm.add(fArm);

    const elbowPad = new THREE.Mesh(new THREE.SphereGeometry(isHeavy ? 0.058 : 0.044, 8, 8), armorMat);
    elbowPad.position.set(0, 0, 0.015);
    fArm.add(elbowPad);

    const forearm = new THREE.Mesh(
      latheLimb([
        [isHeavy ? 0.046 : 0.034, -0.24],
        [isHeavy ? 0.062 : 0.046, -0.10],
        [isHeavy ? 0.058 : 0.044, 0.0],
      ], 10),
      armorMat,
    );
    forearm.castShadow = true;
    fArm.add(forearm);

    // Sculpted gloved hand with palm + thumb + finger cluster
    const hand = new THREE.Group();
    hand.position.set(0, -0.255, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.075, 0.068), underMat);
    palm.castShadow = true;
    hand.add(palm);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 4, 6), underMat);
    thumb.position.set(-side * 0.028, -0.008, -0.034);
    thumb.rotation.x = 0.55;
    hand.add(thumb);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.034, 4, 5), underMat);
      finger.position.set(side * 0.008, -0.052, -0.022 + f * 0.015);
      finger.rotation.x = 0.25;
      hand.add(finger);
    }
    fArm.add(hand);
  };

  buildArm(-1, upperArmL, forearmL);
  buildArm(1, upperArmR, forearmR);

  // Mount weapon to right forearm hand (offset group so pistol grip sits inside palm)
  weaponGroup.position.set(0, 0.08, -0.04);
  weaponPivot.position.set(0, -0.255, -0.02);
  weaponPivot.rotation.set(-Math.PI * 0.37, 0, 0);
  weaponPivot.add(weaponGroup);
  forearmR.add(weaponPivot);

  // ---- LEGS, KNEES, CALVES & TACTICAL BOOTS ----
  const buildLeg = (side: -1 | 1, thigh: THREE.Group, shin: THREE.Group, foot: THREE.Group) => {
    thigh.position.set(side * hipW, -0.04, 0);
    hips.add(thigh);

    const thighMesh = new THREE.Mesh(
      latheLimb([
        [isHeavy ? 0.076 : 0.058, -0.42],
        [isHeavy ? 0.098 : 0.078, -0.22],
        [isHeavy ? 0.104 : 0.084, -0.02],
      ], 12),
      pantsMat,
    );
    thighMesh.castShadow = true;
    thigh.add(thighMesh);

    // Thigh tactical holster/strap
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(isHeavy ? 0.098 : 0.079, isHeavy ? 0.096 : 0.076, 0.055, 12), armorMat);
    strap.position.y = -0.18;
    thigh.add(strap);

    shin.position.set(0, -0.42, 0);
    thigh.add(shin);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.1, 0.055), armorMat);
    kneePad.position.set(0, 0.01, -0.052);
    kneePad.castShadow = true;
    shin.add(kneePad);

    const calf = new THREE.Mesh(
      latheLimb([
        [isHeavy ? 0.056 : 0.044, -0.40],
        [isHeavy ? 0.078 : 0.062, -0.18],
        [isHeavy ? 0.072 : 0.056, -0.02],
      ], 12),
      pantsMat,
    );
    calf.castShadow = true;
    shin.add(calf);

    // Ankle & tactical combat boot
    foot.position.set(0, -0.41, 0);
    shin.add(foot);

    const ankleGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.12, 10), bootMat);
    ankleGuard.position.set(0, 0.03, 0);
    ankleGuard.castShadow = true;
    foot.add(ankleGuard);

    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.078, 0.24), bootMat);
    bootUpper.position.set(0, -0.025, -0.055);
    bootUpper.castShadow = true;
    foot.add(bootUpper);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bootMat);
    toeCap.position.set(0, -0.032, -0.165);
    toeCap.scale.set(1.0, 0.72, 1.0);
    foot.add(toeCap);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.034, 0.28), soleMat);
    sole.position.set(0, -0.075, -0.055);
    sole.castShadow = true;
    foot.add(sole);
  };

  buildLeg(-1, thighL, shinL, footL);
  buildLeg(1, thighR, shinR, footR);

  return {
    root, customGltf: null, hips, spine, chest, head,
    upperArmL, forearmL, upperArmR, forearmR, weaponPivot,
    muzzleMesh, muzzleLight,
    thighL, shinL, footL, thighR, shinR, footR,
    flashMaterials, baseEmissives, baseScale,
  };
}

/**
 * Updates the articulated skeletal rig with smooth blended animations:
 * idle breathing, walk/run/sprint stride, crouch, jump, land squash, ADS aim, recoil, reload, death collapse.
 */
export function updateHeroRig(rig: HeroRig, st: HeroRigState): void {
  const { dt, time, speed, walkPhase, crouch, sprinting, airborne, landSquash, aiming, recoil, muzzleFlash, reloading, weaponSwitch, hurtFlash, deathProgress } = st;

  // Muzzle flash visibility + light
  if (muzzleFlash > 0.08) {
    rig.muzzleMesh.visible = true;
    const s = 0.65 + muzzleFlash * 0.9;
    rig.muzzleMesh.scale.set(s, s, s * 2.2);
    rig.muzzleMesh.rotation.z = time * 42;
    if (rig.muzzleLight) rig.muzzleLight.intensity = muzzleFlash * 6;
  } else {
    rig.muzzleMesh.visible = false;
    if (rig.muzzleLight) rig.muzzleLight.intensity = 0;
  }

  // Custom GLB animation mixer path
  if (rig.customGltf) {
    const cg = rig.customGltf;
    if (cg.mixer) {
      let desired = 'idle';
      if (deathProgress > 0.02 && cg.actions.death) desired = 'death';
      else if (reloading > 0 && reloading < 0.98 && cg.actions.reload) desired = 'reload';
      else if (airborne && cg.actions.jump) desired = 'jump';
      else if (crouch > 0.5 && cg.actions.crouch) desired = 'crouch';
      else if (sprinting && speed > 4 && cg.actions.sprint) desired = 'sprint';
      else if (speed > 2.5 && cg.actions.run) desired = 'run';
      else if (speed > 0.6 && cg.actions.walk) desired = 'walk';
      else if (recoil > 0.3 && cg.actions.shoot) desired = 'shoot';

      if (desired !== cg.activeAction && cg.actions[desired]) {
        const prev = cg.actions[cg.activeAction];
        const next = cg.actions[desired];
        next.reset().fadeIn(0.18).play();
        if (prev) prev.fadeOut(0.18);
        cg.activeAction = desired;
      }
      cg.mixer.update(dt);
    }
    if (deathProgress > 0 && !cg.actions.death) {
      rig.root.rotation.x = THREE.MathUtils.lerp(0, Math.PI * 0.48, deathProgress);
    }
    return;
  }

  // Hit-flash emissive pulse
  for (let i = 0; i < rig.flashMaterials.length; i++) {
    const m = rig.flashMaterials[i];
    if (hurtFlash > 0.01) {
      m.emissive.setHex(0xff334b);
      m.emissiveIntensity = hurtFlash * 0.95;
    } else {
      m.emissive.copy(rig.baseEmissives[i]);
      m.emissiveIntensity = 0;
    }
  }

  // Death collapse animation
  if (deathProgress > 0.001) {
    const d = THREE.MathUtils.smoothstep(deathProgress, 0, 1);
    rig.hips.position.y = THREE.MathUtils.lerp(0.96, 0.22, d);
    rig.root.rotation.x = THREE.MathUtils.lerp(0, Math.PI * 0.48, d);
    rig.spine.rotation.x = -d * 0.2;
    rig.upperArmL.rotation.set(0.5 * d, 0, -0.65 * d);
    rig.forearmL.rotation.set(0.35 * d, 0, 0);
    rig.upperArmR.rotation.set(0.4 * d, 0, 0.78 * d);
    rig.forearmR.rotation.set(0.3 * d, 0, 0);
    rig.thighL.rotation.x = -0.35 * d;
    rig.shinL.rotation.x = -0.65 * d;
    rig.thighR.rotation.x = -0.15 * d;
    rig.shinR.rotation.x = -0.35 * d;
    return;
  }
  rig.root.rotation.x = 0;

  const moveAmt = THREE.MathUtils.clamp(speed / 9.5, 0, 1);
  const breathe = Math.sin(time * 2.1);
  const stride = Math.sin(walkPhase);
  const strideCos = Math.cos(walkPhase);
  const inspect = THREE.MathUtils.clamp(st.inspect ?? 0, 0, 1);
  const selectPop = THREE.MathUtils.clamp(st.selectPop ?? 0, 0, 1);
  const lobbyIdle = Boolean(st.lobbyIdle);

  // Hip height with bob + crouch + land squash + hero select flourish
  const hipBob = moveAmt * Math.abs(stride) * (sprinting ? 0.075 : 0.045);
  const targetHipY = 0.96 - crouch * 0.28 - landSquash * 0.14 - selectPop * 0.075 + (airborne ? 0.06 : hipBob) + breathe * 0.01;
  rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, targetHipY, 16, dt);
  rig.hips.rotation.y = THREE.MathUtils.damp(rig.hips.rotation.y, moveAmt * stride * 0.14 + inspect * -0.14 + selectPop * 0.12, 14, dt);

  // Spine & chest counter-rotation (character faces -Z, so negative rx leans forward)
  const spineLean = -(crouch * 0.28 + (sprinting ? 0.22 : moveAmt * 0.07) + landSquash * 0.14 + selectPop * 0.1) + recoil * 0.08 + inspect * 0.04;
  rig.spine.rotation.x = THREE.MathUtils.damp(rig.spine.rotation.x, spineLean, 14, dt);
  rig.spine.rotation.y = THREE.MathUtils.damp(rig.spine.rotation.y, -moveAmt * stride * 0.12 + inspect * 0.18 - selectPop * 0.14, 14, dt);
  rig.chest.rotation.x = -breathe * 0.018;
  rig.chest.scale.set(1 + breathe * 0.01, 1, 1 + breathe * 0.014);

  // Head stabilization & look (facing -Z: negative rx glances downward)
  const targetHeadYaw = st.headLookYaw ?? (inspect > 0.05 ? inspect * 0.22 : aiming ? 0.04 : Math.sin(time * 0.72) * 0.08);
  const targetHeadPitch = (st.headLookPitch ?? 0) + crouch * 0.2 + (sprinting ? 0.14 : 0) - (aiming ? 0.04 : 0) - inspect * 0.22;
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, targetHeadYaw, 10, dt);
  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, targetHeadPitch, 12, dt);

  // Legs (facing -Z: thigh forward = +rx, knee bend backward = -rx)
  const legSwingAmp = airborne ? 0.42 : moveAmt * (sprinting ? 0.88 : crouch > 0.5 ? 0.42 : 0.62);
  if (airborne) {
    rig.thighL.rotation.x = THREE.MathUtils.damp(rig.thighL.rotation.x, 0.45, 10, dt);
    rig.shinL.rotation.x = THREE.MathUtils.damp(rig.shinL.rotation.x, -0.82, 10, dt);
    rig.thighR.rotation.x = THREE.MathUtils.damp(rig.thighR.rotation.x, -0.25, 10, dt);
    rig.shinR.rotation.x = THREE.MathUtils.damp(rig.shinR.rotation.x, -0.48, 10, dt);
  } else {
    const lHip = stride * legSwingAmp + crouch * 0.68;
    const rHip = -stride * legSwingAmp + crouch * 0.68;
    rig.thighL.rotation.x = THREE.MathUtils.damp(rig.thighL.rotation.x, lHip, 18, dt);
    rig.thighR.rotation.x = THREE.MathUtils.damp(rig.thighR.rotation.x, rHip, 18, dt);
    const lKnee = -(Math.max(0, -strideCos) * legSwingAmp * 1.15 + crouch * 1.24);
    const rKnee = -(Math.max(0, strideCos) * legSwingAmp * 1.15 + crouch * 1.24);
    rig.shinL.rotation.x = THREE.MathUtils.damp(rig.shinL.rotation.x, lKnee, 18, dt);
    rig.shinR.rotation.x = THREE.MathUtils.damp(rig.shinR.rotation.x, rKnee, 18, dt);
    rig.footL.rotation.x = -lKnee * 0.35;
    rig.footR.rotation.x = -rKnee * 0.35;
  }

  // Arms (YXZ order, facing -Z: +rx swings forward, elbow bend is +rx; +rz = right outward, -rz = left outward)
  const switchLift = Math.sin(weaponSwitch * Math.PI) * 0.38;
  const reloadDip = reloading > 0 && reloading < 1 ? Math.sin(reloading * Math.PI) : 0;

  let wPitch = -Math.PI * 0.48;
  let wYaw = 0;
  let wRoll = 0;

  if (sprinting && !aiming && recoil < 0.05) {
    // Low tactical sprint carry + clean forward arm pump
    rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 0.42 - stride * 0.25, 16, dt);
    rig.upperArmR.rotation.y = THREE.MathUtils.damp(rig.upperArmR.rotation.y, 0.18, 16, dt);
    rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, 0.1, 16, dt);
    rig.forearmR.rotation.set(1.05, 0, 0);

    rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 0.42 + stride * 0.35, 16, dt);
    rig.upperArmL.rotation.y = THREE.MathUtils.damp(rig.upperArmL.rotation.y, -0.18, 16, dt);
    rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, -0.1, 16, dt);
    rig.forearmL.rotation.set(1.02, 0, 0);
    wPitch = -Math.PI * 0.44;
  } else if (inspect > 0.02) {
    // Clean weapon inspect showcase across chest facing viewer (zero elbow twist)
    const wave = Math.sin(time * 2.8) * 0.055 * inspect;
    rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 0.92 + wave, 14, dt);
    rig.upperArmR.rotation.y = THREE.MathUtils.damp(rig.upperArmR.rotation.y, 0.42, 14, dt);
    rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, 0.08, 14, dt);
    rig.forearmR.rotation.set(0.78 + wave * 0.5, 0, 0);

    rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 0.8 + wave * 0.4, 14, dt);
    rig.upperArmL.rotation.y = THREE.MathUtils.damp(rig.upperArmL.rotation.y, -0.62, 14, dt);
    rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, -0.06, 14, dt);
    rig.forearmL.rotation.set(0.68, 0, 0);
    wPitch = -Math.PI * 0.46;
    wYaw = 0.55 * inspect;
    wRoll = 0.22 * inspect;
  } else if (lobbyIdle && !aiming && recoil < 0.05 && reloadDip < 0.02) {
    // Relaxed, confident AAA lobby stance: right holds weapon low-ready forward, left hangs naturally at side
    const idleSway = Math.sin(time * 1.4) * 0.022;
    rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 0.26 + selectPop * 0.16 + idleSway, 12, dt);
    rig.upperArmR.rotation.y = THREE.MathUtils.damp(rig.upperArmR.rotation.y, -0.08, 12, dt);
    rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, 0.14, 12, dt);
    rig.forearmR.rotation.set(0.88 - idleSway * 0.5, 0, 0);

    rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, 0.1 - idleSway * 0.6, 12, dt);
    rig.upperArmL.rotation.y = THREE.MathUtils.damp(rig.upperArmL.rotation.y, 0.05, 12, dt);
    rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, -0.14, 12, dt);
    rig.forearmL.rotation.set(0.28 + idleSway * 0.5, 0, 0);
    wPitch = -Math.PI * 0.37;
  } else {
    // Raised two-handed combat / aiming stance
    const aimRaise = aiming ? 0.12 : 0;
    const recoilKick = recoil * 0.18;
    const popLift = selectPop * 0.16;
    rig.upperArmR.rotation.x = THREE.MathUtils.damp(rig.upperArmR.rotation.x, 1.12 + aimRaise + recoilKick + switchLift + popLift - reloadDip * 0.32, 22, dt);
    rig.upperArmR.rotation.y = THREE.MathUtils.damp(rig.upperArmR.rotation.y, aiming ? 0.24 : 0.28, 16, dt);
    rig.upperArmR.rotation.z = THREE.MathUtils.damp(rig.upperArmR.rotation.z, 0.06, 16, dt);
    rig.forearmR.rotation.set(0.36 + recoil * 0.14, 0, 0);

    // Left support arm reaching naturally forward under handguard (or dipping toward magazine during reload)
    const lTargetX = reloadDip > 0.05 ? 0.68 - reloadDip * 0.25 : 1.16 + aimRaise + popLift * 0.4 + moveAmt * stride * 0.05;
    const lTargetY = reloadDip > 0.05 ? -0.45 : -0.64;
    rig.upperArmL.rotation.x = THREE.MathUtils.damp(rig.upperArmL.rotation.x, lTargetX, 18, dt);
    rig.upperArmL.rotation.y = THREE.MathUtils.damp(rig.upperArmL.rotation.y, lTargetY, 18, dt);
    rig.upperArmL.rotation.z = THREE.MathUtils.damp(rig.upperArmL.rotation.z, -0.04, 18, dt);
    rig.forearmL.rotation.set(reloadDip > 0.05 ? 0.62 - reloadDip * 0.25 : 0.24, 0, 0);
    wPitch = -Math.PI * 0.48 + recoil * 0.12 - reloadDip * 0.28;
    wYaw = 0.06;
    wRoll = reloadDip * 0.36;
  }

  // Weapon pivot micro-recoil & orientation
  rig.weaponPivot.position.z = -0.02 + recoil * 0.045;
  rig.weaponPivot.rotation.set(wPitch, wYaw, wRoll);
}
