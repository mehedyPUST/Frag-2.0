import * as THREE from 'three';
import { HeroSpec, heroById } from '../data/fraggoModels';
import { blendHex, hexToInt } from './glUtils';

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  weaponGroup: THREE.Group;
  muzzlePoint: THREE.Object3D;
  teamRing: THREE.Mesh;
  materials: Array<{ mat: THREE.MeshStandardMaterial; baseColor: number; baseEmissive: number }>;
  heroId: string;
}

function makeMat(
  color: number,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  } = {},
  registry?: HeroRig['materials'],
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.45,
    metalness: opts.metalness ?? 0.25,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  if (registry) {
    registry.push({
      mat,
      baseColor: color,
      baseEmissive: opts.emissive ?? 0x000000,
    });
  }
  return mat;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  seg = 10,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSphere(
  parent: THREE.Object3D,
  r: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildWeapon(spec: HeroSpec, primary: number, accent: number, glow: number, reg: HeroRig['materials']) {
  const g = new THREE.Group();
  const darkMetal = makeMat(0x1f2530, { roughness: 0.28, metalness: 0.8 }, reg);
  const alloy = makeMat(0x94a3b8, { roughness: 0.26, metalness: 0.82 }, reg);
  const trimMat = makeMat(accent, { roughness: 0.3, metalness: 0.65 }, reg);
  const bodyMat = makeMat(primary, { roughness: 0.38, metalness: 0.48 }, reg);
  const glowMat = makeMat(glow, {
    roughness: 0.15,
    metalness: 0.1,
    emissive: glow,
    emissiveIntensity: 1.65,
  }, reg);

  const muzzle = new THREE.Object3D();

  switch (spec.visual.weaponStyle) {
    case 'RAIL_SNIPER':
    case 'STEALTH_SNIPER': {
      addBox(g, 0.11, 0.14, 0.56, darkMetal, 0, 0, 0.08);
      addBox(g, 0.09, 0.11, 0.36, bodyMat, 0, 0.01, -0.05);
      addBox(g, 0.06, 0.06, 0.92, alloy, 0, 0.03, 0.64);
      addBox(g, 0.035, 0.025, 0.82, glowMat, 0, 0.07, 0.62);
      addCyl(g, 0.045, 0.045, 0.34, darkMetal, 0, 0.13, 0.12, Math.PI / 2, 0, 0);
      addCyl(g, 0.032, 0.032, 0.04, glowMat, 0, 0.13, 0.29, Math.PI / 2, 0, 0);
      addBox(g, 0.07, 0.09, 0.22, trimMat, 0, -0.07, 0.24);
      muzzle.position.set(0, 0.03, 1.12);
      break;
    }
    case 'KATANA': {
      addCyl(g, 0.03, 0.03, 0.28, darkMetal, 0, -0.08, 0.02, 0.35, 0, 0);
      addBox(g, 0.14, 0.03, 0.08, trimMat, 0, 0.05, 0.06);
      addBox(g, 0.025, 0.98, 0.065, alloy, 0, 0.55, 0.14, 0.24, 0, 0);
      addBox(g, 0.029, 0.92, 0.018, glowMat, 0, 0.56, 0.175, 0.24, 0, 0);
      muzzle.position.set(0, 0.72, 0.42);
      break;
    }
    case 'ROTARY_CANNON': {
      addBox(g, 0.22, 0.22, 0.48, bodyMat, 0, 0, 0.12);
      addBox(g, 0.24, 0.08, 0.3, trimMat, 0, 0.11, 0.14);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        addCyl(
          g,
          0.032,
          0.032,
          0.66,
          darkMetal,
          Math.cos(ang) * 0.065,
          Math.sin(ang) * 0.065,
          0.55,
          Math.PI / 2,
          0,
          0,
          8,
        );
      }
      addCyl(g, 0.11, 0.11, 0.06, glowMat, 0, 0, 0.86, Math.PI / 2, 0, 0);
      muzzle.position.set(0, 0, 0.95);
      break;
    }
    case 'VOLT_CANNON': {
      addBox(g, 0.18, 0.2, 0.58, bodyMat, 0, 0, 0.18);
      addBox(g, 0.2, 0.06, 0.4, trimMat, 0, 0.11, 0.22);
      addSphere(g, 0.09, glowMat, 0, 0.03, 0.46, 1, 1, 1.35);
      addBox(g, 0.06, 0.08, 0.34, darkMetal, -0.09, 0.02, 0.52);
      addBox(g, 0.06, 0.08, 0.34, darkMetal, 0.09, 0.02, 0.52);
      muzzle.position.set(0, 0.02, 0.72);
      break;
    }
    case 'PLAGUE_LAUNCHER': {
      addBox(g, 0.16, 0.18, 0.52, darkMetal, 0, 0, 0.12);
      addCyl(g, 0.075, 0.075, 0.28, glowMat, 0, 0.14, 0.18, Math.PI / 2, 0, 0);
      addCyl(g, 0.065, 0.08, 0.36, bodyMat, 0, 0.02, 0.5, Math.PI / 2, 0, 0);
      addBox(g, 0.1, 0.08, 0.12, trimMat, 0, 0.02, 0.68);
      muzzle.position.set(0, 0.02, 0.74);
      break;
    }
    case 'PLASMA_PISTOL': {
      addBox(g, 0.09, 0.14, 0.34, bodyMat, 0, 0.02, 0.12);
      addBox(g, 0.07, 0.07, 0.28, darkMetal, 0, 0.06, 0.2);
      addBox(g, 0.05, 0.03, 0.22, glowMat, 0, 0.1, 0.22);
      addBox(g, 0.07, 0.15, 0.08, darkMetal, 0, -0.09, 0.04, 0.24, 0, 0);
      muzzle.position.set(0, 0.05, 0.38);
      break;
    }
    case 'MED_BLASTER': {
      addBox(g, 0.12, 0.16, 0.44, bodyMat, 0, 0.01, 0.16);
      addBox(g, 0.13, 0.045, 0.36, glowMat, 0, 0.05, 0.24);
      addCyl(g, 0.042, 0.048, 0.26, alloy, 0, 0.02, 0.48, Math.PI / 2, 0, 0);
      muzzle.position.set(0, 0.02, 0.64);
      break;
    }
    case 'TECH_CARBINE':
    case 'ASSAULT_RIFLE':
    default: {
      addBox(g, 0.11, 0.16, 0.56, darkMetal, 0, 0.01, 0.14);
      addBox(g, 0.12, 0.09, 0.34, bodyMat, 0, 0.03, 0.1);
      addBox(g, 0.065, 0.03, 0.3, glowMat, 0, 0.09, 0.22);
      addCyl(g, 0.03, 0.03, 0.38, alloy, 0, 0.02, 0.54, Math.PI / 2, 0, 0);
      addBox(g, 0.07, 0.14, 0.08, trimMat, 0, -0.1, 0.22, 0.18, 0, 0);
      muzzle.position.set(0, 0.02, 0.76);
      break;
    }
  }

  g.add(muzzle);
  return { group: g, muzzle };
}

export function buildHeroRig(
  heroId: string,
  team: 'BLUE' | 'RED' = 'BLUE',
  skinTintHex: string | null = null,
): HeroRig {
  const spec = heroById(heroId);
  const v = spec.visual;
  const reg: HeroRig['materials'] = [];

  let primary = hexToInt(spec.primaryColor, 0x38bdf8);
  const secondary = hexToInt(spec.secondaryColor, 0x1e293b);
  const accent = hexToInt(spec.accentColor, 0xfacc15);
  if (skinTintHex) {
    const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(skinTintHex);
    if (match) {
      const tintInt = (Number(match[1]) << 16) | (Number(match[2]) << 8) | Number(match[3]);
      primary = blendHex(primary, tintInt, 0.45);
    }
  }

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isHeavy = v.bodyBuild === 'HEAVY_CYBORG';
  const isSlim = v.bodyBuild === 'SLIM_FEMALE';
  const isFem = v.bodyBuild === 'ATHLETIC_FEMALE';

  const torsoW = isHeavy ? 0.86 : isSlim ? 0.46 : isFem ? 0.52 : 0.62;
  const torsoH = isHeavy ? 0.84 : isSlim ? 0.66 : 0.72;
  const torsoD = isHeavy ? 0.48 : isSlim ? 0.26 : 0.34;
  const legW = isHeavy ? 0.28 : isSlim ? 0.16 : 0.2;
  const legH = isHeavy ? 0.74 : 0.8;
  const armW = isHeavy ? 0.24 : isSlim ? 0.12 : 0.16;
  const hipY = legH + 0.08;
  const torsoY = hipY + torsoH * 0.52;
  const shoulderY = hipY + torsoH - 0.08;

  const skinMat = makeMat(v.skinColor, { roughness: 0.62, metalness: 0.04 }, reg);
  const suitMat = makeMat(primary, { roughness: 0.42, metalness: 0.35 }, reg);
  const armorMat = makeMat(secondary, { roughness: 0.34, metalness: 0.55 }, reg);
  const trimMat = makeMat(v.trimColor, { roughness: 0.28, metalness: 0.7 }, reg);
  const pantsMat = makeMat(v.pantsColor, { roughness: 0.55, metalness: 0.22 }, reg);
  const bootMat = makeMat(v.bootColor, { roughness: 0.38, metalness: 0.4 }, reg);
  const hairMat = makeMat(v.hairColor, { roughness: 0.58, metalness: 0.12 }, reg);
  const highlightMat = makeMat(v.hairHighlightColor, { roughness: 0.45, metalness: 0.2 }, reg);
  const glowMat = makeMat(v.glowColor, {
    roughness: 0.15,
    metalness: 0.1,
    emissive: v.glowColor,
    emissiveIntensity: 1.55,
  }, reg);

  // Team ground ring
  const teamColor = team === 'BLUE' ? 0x22e5f6 : 0xff334b;
  const teamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.72, 24),
    new THREE.MeshBasicMaterial({
      color: teamColor,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    }),
  );
  teamRing.rotation.x = -Math.PI / 2;
  teamRing.position.y = 0.04;
  root.add(teamRing);

  // Pelvis / Belt
  addBox(bodyPivot, torsoW * 0.94, 0.19, torsoD * 0.92, armorMat, 0, hipY, 0);
  addBox(bodyPivot, torsoW * 0.32, 0.1, torsoD * 0.99, trimMat, 0, hipY, 0.02);

  // Torso jacket + chest core
  addBox(bodyPivot, torsoW, torsoH, torsoD, suitMat, 0, torsoY, 0);
  addBox(bodyPivot, torsoW * 0.68, torsoH * 0.72, torsoD * 1.04, armorMat, 0, torsoY + 0.02, 0.02);
  addBox(bodyPivot, torsoW * 0.26, torsoH * 0.26, 0.08, glowMat, 0, torsoY + 0.12, torsoD * 0.52);

  // Shoulder pauldrons
  const shOff = torsoW * 0.5 + armW * 0.32;
  addBox(bodyPivot, armW * 1.45, 0.22, torsoD * 1.05, isHeavy ? suitMat : armorMat, -shOff, shoulderY + 0.04, 0, 0, 0, 0.14);
  addBox(bodyPivot, armW * 1.45, 0.22, torsoD * 1.05, isHeavy ? suitMat : armorMat, shOff, shoulderY + 0.04, 0, 0, 0, -0.14);
  addBox(bodyPivot, armW * 1.15, 0.055, torsoD * 1.08, trimMat, -shOff, shoulderY + 0.15, 0, 0, 0, 0.14);
  addBox(bodyPivot, armW * 1.15, 0.055, torsoD * 1.08, trimMat, shOff, shoulderY + 0.15, 0, 0, 0, -0.14);

  // Coat tails / scarf / cape details per hero
  if (spec.id === 'longshot' || spec.id === 'drcrow' || spec.id === 'drake') {
    addBox(bodyPivot, torsoW * 0.96, 0.56, 0.09, suitMat, 0, hipY - 0.18, -torsoD * 0.48, -0.18, 0, 0);
    addBox(bodyPivot, torsoW * 0.98, 0.07, 0.1, trimMat, 0, hipY - 0.44, -torsoD * 0.53, -0.18, 0, 0);
  }
  if (spec.id === 'ronin') {
    addBox(bodyPivot, torsoW * 0.72, 0.16, torsoD * 1.18, makeMat(0xdc2626, { roughness: 0.5 }, reg), 0, shoulderY + 0.1, 0.02);
    addBox(bodyPivot, 0.2, 0.65, 0.06, makeMat(0xdc2626, { roughness: 0.5 }, reg), -0.18, shoulderY - 0.24, -torsoD * 0.62, -0.25, 0, 0.18);
  }
  if (spec.id === 'bolt') {
    // Winged coat fins
    addBox(bodyPivot, 0.1, 0.58, 0.42, suitMat, -torsoW * 0.58, torsoY + 0.2, -0.28, -0.35, -0.5, 0.28);
    addBox(bodyPivot, 0.1, 0.58, 0.42, suitMat, torsoW * 0.58, torsoY + 0.2, -0.28, -0.35, 0.5, -0.28);
    addBox(bodyPivot, 0.04, 0.52, 0.08, glowMat, -torsoW * 0.62, torsoY + 0.22, -0.46, -0.35, -0.5, 0.28);
    addBox(bodyPivot, 0.04, 0.52, 0.08, glowMat, torsoW * 0.62, torsoY + 0.22, -0.46, -0.35, 0.5, -0.28);
  }

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, shoulderY + 0.2, 0);
  bodyPivot.add(headPivot);

  // Neck
  addCyl(headPivot, 0.1, 0.115, 0.16, skinMat, 0, 0.02, 0);
  // Head sphere/box hybrid for stylized character look
  const headR = isHeavy ? 0.25 : 0.22;
  addSphere(headPivot, headR, skinMat, 0, 0.28, 0, 0.94, 1.06, 0.98);

  // Eyes / Visor
  const irisMat = makeMat(v.irisColor, { emissive: v.irisColor, emissiveIntensity: 1.4, roughness: 0.15 }, reg);
  addBox(headPivot, 0.068, 0.042, 0.03, irisMat, -0.075, 0.29, headR * 0.88);
  addBox(headPivot, 0.068, 0.042, 0.03, irisMat, 0.075, 0.29, headR * 0.88);

  // Headgear
  switch (v.headgear) {
    case 'LONGSHOT_GOGGLES': {
      addBox(headPivot, 0.34, 0.14, 0.34, hairMat, 0, 0.45, -0.03, -0.18, 0, 0);
      addBox(headPivot, 0.36, 0.1, 0.12, armorMat, 0, 0.33, headR * 0.72);
      addCyl(headPivot, 0.062, 0.062, 0.08, glowMat, -0.085, 0.33, headR * 0.92, Math.PI / 2, 0, 0);
      addCyl(headPivot, 0.062, 0.062, 0.08, glowMat, 0.085, 0.33, headR * 0.92, Math.PI / 2, 0, 0);
      break;
    }
    case 'PLAGUE_HAT': {
      addCyl(headPivot, 0.5, 0.52, 0.05, armorMat, 0, 0.46, 0);
      addCyl(headPivot, 0.22, 0.26, 0.24, armorMat, 0, 0.58, 0);
      addCyl(headPivot, 0.265, 0.265, 0.05, trimMat, 0, 0.49, 0);
      // Beak mask
      addCyl(headPivot, 0.015, 0.11, 0.34, makeMat(0xe7e5e4, { roughness: 0.42 }, reg), 0, 0.24, headR + 0.1, Math.PI / 2 + 0.15, 0, 0, 8);
      break;
    }
    case 'SHORT_BOB_PINK': {
      addSphere(headPivot, headR * 1.12, hairMat, 0, 0.34, -0.03, 1.04, 1.04, 1.08);
      addBox(headPivot, 0.14, 0.26, 0.18, highlightMat, 0.16, 0.28, 0.12, 0, 0, -0.18);
      addBox(headPivot, 0.26, 0.055, 0.26, glowMat, 0, 0.48, 0.02);
      break;
    }
    case 'KASA_HAT_ONI': {
      addCyl(headPivot, 0.04, 0.62, 0.22, makeMat(0x2a1c1d, { roughness: 0.5, metalness: 0.3 }, reg), 0, 0.52, 0, 0, 0, 0, 14);
      addCyl(headPivot, 0.59, 0.62, 0.035, trimMat, 0, 0.42, 0, 0, 0, 0, 14);
      addBox(headPivot, 0.26, 0.16, 0.09, trimMat, 0, 0.22, headR * 0.85);
      break;
    }
    case 'DREADS_SHADES': {
      addBox(headPivot, 0.34, 0.085, 0.09, makeMat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.7, roughness: 0.15 }, reg), 0, 0.31, headR * 0.88);
      for (let i = -2; i <= 2; i++) {
        addCyl(headPivot, 0.042, 0.032, 0.36, hairMat, i * 0.08, 0.42, -0.14, -0.65, 0, i * 0.12);
      }
      break;
    }
    case 'CYBORG_MOHAWK': {
      addBox(headPivot, 0.1, 0.2, 0.44, highlightMat, 0, 0.52, -0.02);
      addBox(headPivot, 0.12, 0.08, 0.36, glowMat, 0, 0.44, 0.01);
      addBox(headPivot, 0.34, 0.12, 0.22, armorMat, 0, 0.17, 0.08);
      break;
    }
    case 'ELF_HIGH_BUN': {
      addSphere(headPivot, headR * 1.06, hairMat, 0, 0.34, -0.02);
      addSphere(headPivot, 0.14, hairMat, 0, 0.58, -0.14);
      addBox(headPivot, 0.06, 0.05, 0.18, skinMat, -headR - 0.05, 0.32, -0.04, 0.2, -0.4, 0.4);
      addBox(headPivot, 0.06, 0.05, 0.18, skinMat, headR + 0.05, 0.32, -0.04, 0.2, 0.4, -0.4);
      addBox(headPivot, 0.32, 0.03, 0.04, trimMat, 0, 0.23, headR * 0.9);
      break;
    }
    case 'MEDIC_HEADSET': {
      addSphere(headPivot, headR * 1.08, hairMat, 0, 0.35, -0.03);
      addCyl(headPivot, 0.085, 0.085, 0.07, armorMat, -headR - 0.02, 0.28, 0, 0, 0, Math.PI / 2);
      addCyl(headPivot, 0.085, 0.085, 0.07, armorMat, headR + 0.02, 0.28, 0, 0, 0, Math.PI / 2);
      addCyl(headPivot, 0.05, 0.05, 0.08, glowMat, headR + 0.05, 0.28, 0, 0, 0, Math.PI / 2);
      addBox(headPivot, 0.34, 0.04, 0.08, glowMat, 0, 0.54, 0);
      break;
    }
    case 'SPIKY_WING_ANIME': {
      for (let i = -2; i <= 2; i++) {
        addBox(headPivot, 0.1, 0.28, 0.14, i % 2 === 0 ? hairMat : highlightMat, i * 0.09, 0.48, -0.04 + Math.abs(i) * 0.02, -0.32, 0, i * 0.26);
      }
      addBox(headPivot, 0.05, 0.22, 0.18, makeMat(0xffffff, { roughness: 0.3 }, reg), -headR - 0.03, 0.34, -0.05, 0.4, 0, 0.35);
      addBox(headPivot, 0.05, 0.22, 0.18, makeMat(0xffffff, { roughness: 0.3 }, reg), headR + 0.03, 0.34, -0.05, 0.4, 0, -0.35);
      break;
    }
    case 'SHADOW_HOOD': {
      addSphere(headPivot, headR * 1.32, suitMat, 0, 0.34, -0.05, 1.06, 1.12, 1.14);
      addBox(headPivot, 0.36, 0.32, 0.08, glowMat, 0, 0.3, headR * 0.64);
      addBox(headPivot, 0.32, 0.28, 0.14, armorMat, 0, 0.26, headR * 0.72);
      // Glowing slit eyes over dark mask
      addBox(headPivot, 0.09, 0.035, 0.03, irisMat, -0.075, 0.31, headR * 0.99);
      addBox(headPivot, 0.09, 0.035, 0.03, irisMat, 0.075, 0.31, headR * 0.99);
      break;
    }
  }

  // Left Arm
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-shOff, shoulderY - 0.04, 0);
  bodyPivot.add(leftArmPivot);
  addBox(leftArmPivot, armW, 0.34, armW, isHeavy ? skinMat : suitMat, 0, -0.17, 0);
  addBox(leftArmPivot, armW * 1.05, 0.3, armW * 1.08, armorMat, 0, -0.46, 0.04, -0.25, 0, 0);
  addSphere(leftArmPivot, armW * 0.48, skinMat, 0, -0.62, 0.08);

  // Right Arm + Weapon
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(shOff, shoulderY - 0.04, 0);
  bodyPivot.add(rightArmPivot);
  addBox(rightArmPivot, armW, 0.34, armW, isHeavy ? skinMat : suitMat, 0, -0.17, 0);
  addBox(rightArmPivot, armW * 1.05, 0.3, armW * 1.08, armorMat, 0, -0.46, 0.12, -0.82, 0, 0);
  addSphere(rightArmPivot, armW * 0.48, skinMat, 0, -0.52, 0.28);

  const builtWeapon = buildWeapon(spec, primary, accent, v.glowColor, reg);
  builtWeapon.group.position.set(0.02, -0.48, 0.32);
  rightArmPivot.add(builtWeapon.group);

  // Legs
  const hipX = torsoW * 0.25;
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-hipX, hipY - 0.06, 0);
  bodyPivot.add(leftLegPivot);
  addBox(leftLegPivot, legW, legH * 0.56, legW * 1.05, pantsMat, 0, -legH * 0.28, 0);
  addBox(leftLegPivot, legW * 1.08, legH * 0.36, legW * 1.12, bootMat, 0, -legH * 0.72, 0);
  addBox(leftLegPivot, legW * 1.12, 0.14, legW * 1.45, armorMat, 0, -legH + 0.07, 0.08);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(hipX, hipY - 0.06, 0);
  bodyPivot.add(rightLegPivot);
  addBox(rightLegPivot, legW, legH * 0.56, legW * 1.05, pantsMat, 0, -legH * 0.28, 0);
  addBox(rightLegPivot, legW * 1.08, legH * 0.36, legW * 1.12, bootMat, 0, -legH * 0.72, 0);
  addBox(rightLegPivot, legW * 1.12, 0.14, legW * 1.45, armorMat, 0, -legH + 0.07, 0.08);

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(isHeavy ? 0.85 : 0.65, 18),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  return {
    root,
    bodyPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponGroup: builtWeapon.group,
    muzzlePoint: builtWeapon.muzzle,
    teamRing,
    materials: reg,
    heroId: spec.id,
  };
}

export function animateHeroRig(
  rig: HeroRig,
  opts: {
    time: number;
    speedRatio: number;
    walkPhase: number;
    recoil: number;
    hitFlash: number;
    aiming?: boolean;
    grounded?: boolean;
    isLobby?: boolean;
  },
): void {
  const { time, speedRatio, walkPhase, recoil, hitFlash, aiming = false, grounded = true, isLobby = false } = opts;
  const move = Math.min(1, Math.max(0, speedRatio));
  const swing = Math.sin(walkPhase) * move;

  // Breathing & stride bob
  rig.bodyPivot.position.y = isLobby
    ? Math.sin(time * 2.1) * 0.045
    : grounded
      ? Math.abs(Math.cos(walkPhase)) * 0.08 * move + Math.sin(time * 2.4) * 0.02 * (1 - move)
      : 0.06;

  rig.bodyPivot.rotation.x = move * 0.08;
  rig.bodyPivot.rotation.y = isLobby ? Math.sin(time * 0.8) * 0.05 : Math.sin(walkPhase) * 0.04 * move;

  // Legs
  rig.leftLegPivot.rotation.x = grounded ? swing * 0.68 : -0.35;
  rig.rightLegPivot.rotation.x = grounded ? -swing * 0.68 : 0.28;

  // Arms
  rig.leftArmPivot.rotation.x = isLobby ? -0.18 + Math.sin(time * 1.6) * 0.05 : -swing * 0.48 - 0.14;
  rig.rightArmPivot.rotation.x = (aiming ? -0.55 : isLobby ? -0.26 : -0.32) - recoil * 0.36;
  rig.rightArmPivot.position.z = -recoil * 0.09;

  // Head
  rig.headPivot.rotation.y = isLobby ? Math.sin(time * 0.9) * 0.14 : Math.sin(time * 1.5) * 0.04 * (1 - move);
  rig.headPivot.rotation.x = isLobby ? Math.sin(time * 1.2) * 0.03 : -move * 0.05;

  // Weapon recoil kick
  rig.weaponGroup.rotation.x = -recoil * 0.28;

  // Hit flash
  for (let i = 0; i < rig.materials.length; i++) {
    const entry = rig.materials[i];
    if (hitFlash > 0.02) {
      entry.mat.color.setHex(blendHex(entry.baseColor, 0xffffff, Math.min(1, hitFlash * 0.85)));
    } else {
      entry.mat.color.setHex(entry.baseColor);
    }
  }
}
