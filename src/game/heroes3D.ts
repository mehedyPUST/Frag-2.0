import * as THREE from 'three';
import { getHeroById, type FraggoHeroId } from './roster';

export type HeroAnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'shoot'
  | 'reload'
  | 'ability'
  | 'hit'
  | 'victory'
  | 'defeat'
  | 'inspect';

export interface SculptedHeroRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  eyelids: THREE.Mesh[];
  muzzleNode: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  muzzleFlashL: THREE.Mesh | null;
  weaponPivot: THREE.Group;
  offWeaponPivot: THREE.Group | null;
  accents: THREE.Object3D[];
  heroId: FraggoHeroId;
  orbiters: THREE.Group | null;
  wingsL: THREE.Group | null;
  wingsR: THREE.Group | null;
  spinnerBarrel: THREE.Object3D | null;
  armorMats: THREE.MeshPhysicalMaterial[];
  baseArmorColors: number[];
  baseY: number;
  baseHeight: number;
  animSeed: number;
  lastShotSide: number;
}

// ==================== SHARED PROCEDURAL PBR TEXTURES ====================
interface SharedPbrMaps {
  carbonBump: THREE.CanvasTexture;
  armorBump: THREE.CanvasTexture;
  skullPlateTex: THREE.CanvasTexture;
  vexFaceTex: THREE.CanvasTexture;
}

let cachedPbrMaps: SharedPbrMaps | null = null;

function getSharedPbrMaps(): SharedPbrMaps {
  if (cachedPbrMaps) return cachedPbrMaps;

  // Hex fabric weave
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 128;
  cCanvas.height = 128;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#555';
  cCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      cCtx.fillStyle = ((x / 8 + y / 8) | 0) % 2 === 0 ? '#909090' : '#303030';
      cCtx.fillRect(x, y, 7, 7);
    }
  }
  const carbonBump = new THREE.CanvasTexture(cCanvas);
  carbonBump.wrapS = carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(3, 3);
  carbonBump.colorSpace = THREE.NoColorSpace;

  // Machined armor seam bump
  const aCanvas = document.createElement('canvas');
  aCanvas.width = 256;
  aCanvas.height = 256;
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.fillStyle = '#808080';
  aCtx.fillRect(0, 0, 256, 256);
  aCtx.strokeStyle = '#363636';
  aCtx.lineWidth = 4;
  aCtx.strokeRect(18, 18, 220, 220);
  aCtx.beginPath();
  aCtx.moveTo(0, 128);
  aCtx.lineTo(256, 128);
  aCtx.moveTo(128, 0);
  aCtx.lineTo(128, 256);
  aCtx.stroke();
  aCtx.fillStyle = '#c0c0c0';
  for (const [rx, ry] of [
    [28, 28],
    [228, 28],
    [28, 228],
    [228, 228],
  ]) {
    aCtx.beginPath();
    aCtx.arc(rx, ry, 5.5, 0, Math.PI * 2);
    aCtx.fill();
  }
  const armorBump = new THREE.CanvasTexture(aCanvas);
  armorBump.wrapS = armorBump.wrapT = THREE.RepeatWrapping;
  armorBump.colorSpace = THREE.NoColorSpace;

  // TITAN abdominal crimson skull plate decal
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.fillStyle = '#991b1b';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = '#450a0a';
  sCtx.lineWidth = 10;
  sCtx.strokeRect(12, 12, 232, 232);
  // Stylized white skull
  sCtx.fillStyle = '#f8fafc';
  sCtx.beginPath();
  sCtx.ellipse(128, 106, 56, 52, 0, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.fillRect(92, 140, 72, 42);
  sCtx.fillStyle = '#18181b';
  sCtx.beginPath();
  sCtx.ellipse(106, 108, 15, 19, -0.18, 0, Math.PI * 2);
  sCtx.ellipse(150, 108, 15, 19, 0.18, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.beginPath();
  sCtx.moveTo(128, 124);
  sCtx.lineTo(118, 144);
  sCtx.lineTo(138, 144);
  sCtx.closePath();
  sCtx.fill();
  for (let i = 0; i < 4; i++) {
    sCtx.fillRect(102 + i * 16, 158, 5, 22);
  }
  const skullPlateTex = new THREE.CanvasTexture(sCanvas);
  skullPlateTex.colorSpace = THREE.SRGBColorSpace;

  // VEX cybernetic cheek markings texture
  const vCanvas = document.createElement('canvas');
  vCanvas.width = 256;
  vCanvas.height = 256;
  const vCtx = vCanvas.getContext('2d')!;
  vCtx.fillStyle = '#c4bfd6';
  vCtx.fillRect(0, 0, 256, 256);
  vCtx.strokeStyle = '#fb923c';
  vCtx.lineWidth = 4;
  vCtx.beginPath();
  vCtx.moveTo(64, 90);
  vCtx.lineTo(95, 105);
  vCtx.lineTo(84, 134);
  vCtx.moveTo(60, 146);
  vCtx.lineTo(96, 140);
  vCtx.stroke();
  vCtx.strokeStyle = '#22d3ee';
  vCtx.beginPath();
  vCtx.moveTo(160, 134);
  vCtx.lineTo(194, 126);
  vCtx.moveTo(156, 148);
  vCtx.lineTo(186, 148);
  vCtx.stroke();
  const vexFaceTex = new THREE.CanvasTexture(vCanvas);
  vexFaceTex.colorSpace = THREE.SRGBColorSpace;

  cachedPbrMaps = { carbonBump, armorBump, skullPlateTex, vexFaceTex };
  return cachedPbrMaps;
}

function makeMat(
  color: number,
  roughness = 0.42,
  metalness = 0.25,
  opts?: { clearcoat?: number; emissive?: number; emissiveIntensity?: number; bump?: THREE.Texture; bumpScale?: number; map?: THREE.Texture }
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: opts?.clearcoat ?? 0.22,
    clearcoatRoughness: 0.25,
    emissive: opts?.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    bumpMap: opts?.bump ?? null,
    bumpScale: opts?.bumpScale ?? 0.014,
    map: opts?.map ?? null,
  });
}

function makeGlow(color: number, intensity = 2.0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.15,
    metalness: 0.1,
  });
}

function makeLimbTube(
  rTop: number,
  rBot: number,
  len: number,
  mat: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 12), mat);
  m.position.y = -len * 0.5;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function addEyes(
  head: THREE.Group,
  irisColor: number,
  spacing = 0.088,
  y = 0.04,
  z = 0.215,
  scale = 1.0,
  emissiveIris = false
): THREE.Mesh[] {
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = emissiveIris
    ? new THREE.MeshBasicMaterial({ color: irisColor })
    : new THREE.MeshBasicMaterial({ color: irisColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
  const eyelids: THREE.Mesh[] = [];

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044 * scale, 10, 10), whiteMat);
    sclera.scale.set(1.15, 0.85, 0.5);
    sclera.position.set(side * spacing, y, z);
    head.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.028 * scale, 12), irisMat);
    iris.position.set(side * spacing, y, z + 0.024 * scale);
    head.add(iris);

    if (!emissiveIris) {
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.015 * scale, 10), pupilMat);
      pupil.position.set(side * spacing, y, z + 0.026 * scale);
      head.add(pupil);
    }

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.098 * scale, 0.056 * scale, 0.03 * scale),
      lidMat
    );
    lid.position.set(side * spacing, y + 0.026 * scale, z + 0.018 * scale);
    lid.scale.y = 0.08;
    head.add(lid);
    eyelids.push(lid);
  }
  return eyelids;
}

function addMuzzleFlash(color: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
  mesh.scale.set(0.85, 0.85, 1.85);
  mesh.visible = false;
  return mesh;
}

function buildWeaponForHero(heroId: FraggoHeroId, accentColor: number): {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  spinner: THREE.Object3D | null;
} {
  const g = new THREE.Group();
  const darkMetal = makeMat(0x18181b, 0.3, 0.85, { clearcoat: 0.4 });
  const gunmetal = makeMat(0x334155, 0.32, 0.82);
  const glow = makeGlow(accentColor, 2.2);
  let muzzleLocal = new THREE.Vector3(0, 0.04, 0.96);
  let spinner: THREE.Object3D | null = null;

  if (heroId === 'ranger') {
    // Modern yellow & black Viper Assault Rifle
    const yellowMat = makeMat(0xfacc15, 0.28, 0.35, { clearcoat: 0.65 });
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.62), darkMetal);
    receiver.position.set(0, 0.03, 0.26);
    g.add(receiver);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.09, 0.38), yellowMat);
    shroud.position.set(0, 0.06, 0.34);
    g.add(shroud);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 10), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.045, 0.72);
    g.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 8), darkMetal);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.045, 0.92);
    g.add(muzzle);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.26), darkMetal);
    stock.position.set(0, 0.01, -0.14);
    g.add(stock);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.09), yellowMat);
    mag.position.set(0, -0.11, 0.28);
    mag.rotation.x = 0.25;
    g.add(mag);
    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.14), darkMetal);
    optic.position.set(0, 0.13, 0.22);
    g.add(optic);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glow);
    dot.position.set(0, 0.13, 0.295);
    g.add(dot);
    muzzleLocal = new THREE.Vector3(0, 0.045, 0.98);
  } else if (heroId === 'titan') {
    // Heavy Crimson & Gunmetal Siege Riot Cannon
    const redMat = makeMat(0xb91c1c, 0.34, 0.58, { clearcoat: 0.5 });
    const orangeGlow = makeGlow(0xf97316, 2.3);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.72), darkMetal);
    body.position.set(0, 0.04, 0.32);
    g.add(body);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.48), redMat);
    shell.position.set(0, 0.08, 0.34);
    g.add(shell);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 14), gunmetal);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.06, 0.38);
    g.add(drum);
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(0, 0.04, 0.78);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.42, 10), gunmetal);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0);
      barrelGroup.add(b);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), orangeGlow);
    core.rotation.x = Math.PI / 2;
    barrelGroup.add(core);
    g.add(barrelGroup);
    spinner = barrelGroup;
    muzzleLocal = new THREE.Vector3(0, 0.04, 1.05);
  } else if (heroId === 'vex') {
    // Sleek Eclipse Precision Sniper Rifle (black & violet)
    const violetMat = makeMat(0x6b21a8, 0.28, 0.55, { clearcoat: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.72), darkMetal);
    body.position.set(0, 0.04, 0.26);
    g.add(body);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.12, 0.34), darkMetal);
    stock.position.set(0, 0.01, -0.2);
    g.add(stock);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.88, 10), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.055, 0.94);
    g.add(barrel);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.04, 0.56), violetMat);
    rail.position.set(0, 0.08, 0.56);
    g.add(rail);
    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 10), darkMetal);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.055, 1.38);
    g.add(suppressor);
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.36, 12), darkMetal);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.16, 0.28);
    g.add(scopeTube);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 12), glow);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.16, 0.465);
    g.add(lens);
    muzzleLocal = new THREE.Vector3(0, 0.055, 1.52);
  } else if (heroId === 'luna') {
    // Sleek White & Cyan Pulse Med-Blaster
    const whiteMat = makeMat(0xf8fafc, 0.22, 0.18, { clearcoat: 0.78 });
    const cyanMat = makeMat(0x06b6d4, 0.25, 0.35, { clearcoat: 0.7 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 6, 12), whiteMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.05, 0.26);
    g.add(body);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.08), cyanMat);
    grip.position.set(0, -0.07, 0.12);
    grip.rotation.x = -0.25;
    g.add(grip);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 12), glow);
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0, 0.08, 0.34);
    g.add(canister);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.22, 10), cyanMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.05, 0.56);
    g.add(nozzle);
    muzzleLocal = new THREE.Vector3(0, 0.05, 0.72);
  } else if (heroId === 'bolt') {
    // Oversized Futuristic Electric-Blue Volt Energy Cannon
    const blueMat = makeMat(0x1d4ed8, 0.22, 0.5, { clearcoat: 0.8 });
    const silverMat = makeMat(0xe2e8f0, 0.2, 0.82);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.76), blueMat);
    housing.position.set(0, 0.05, 0.32);
    g.add(housing);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 14), glow);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.06, 0.5);
    g.add(core);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.36, 12), silverMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(0, 0.06, 0.76);
    g.add(shroud);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.42), darkMetal);
    topRail.position.set(0, 0.19, 0.34);
    g.add(topRail);
    const cellMag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.14), darkMetal);
    cellMag.position.set(0, -0.14, 0.24);
    cellMag.rotation.x = 0.2;
    g.add(cellMag);
    muzzleLocal = new THREE.Vector3(0, 0.06, 0.98);
  } else {
    // Drake Void Tech Carbine (black & glowing violet)
    const purpleMat = makeMat(0x7e22ce, 0.28, 0.52, { clearcoat: 0.65 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.62), darkMetal);
    body.position.set(0, 0.04, 0.26);
    g.add(body);
    const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 0.48), purpleMat);
    sideRailL.position.set(-0.065, 0.05, 0.38);
    g.add(sideRailL);
    const sideRailR = sideRailL.clone();
    sideRailR.position.x = 0.065;
    g.add(sideRailR);
    const energyStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.44), glow);
    energyStrip.position.set(0, 0.125, 0.38);
    g.add(energyStrip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.42, 10), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, 0.72);
    g.add(barrel);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.26), darkMetal);
    stock.position.set(0, 0.02, -0.15);
    g.add(stock);
    muzzleLocal = new THREE.Vector3(0, 0.05, 0.96);
  }

  return { group: g, muzzleLocal, spinner };
}

export function buildFraggoHero3D(heroId: FraggoHeroId, team: 'blue' | 'red' = 'blue'): SculptedHeroRig {
  const spec = getHeroById(heroId);
  const maps = getSharedPbrMaps();

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Group();
  torso.position.y = 1.0;
  body.add(torso);

  const head = new THREE.Group();
  head.position.y = 0.62;
  torso.add(head);

  const armorMats: THREE.MeshPhysicalMaterial[] = [];
  const registerArmor = (m: THREE.MeshPhysicalMaterial) => {
    armorMats.push(m);
    return m;
  };

  // Hero-specific base proportions & core materials
  const isTitan = heroId === 'titan';
  const isFemale = heroId === 'vex' || heroId === 'luna';
  const shoulderW = isTitan ? 0.5 : isFemale ? 0.28 : 0.33;
  const hipW = isTitan ? 0.22 : isFemale ? 0.14 : 0.15;
  const torsoH = isTitan ? 0.66 : 0.56;

  // Color palette synced strictly to reference artwork
  let skinHex = 0xd9a07b;
  if (heroId === 'ranger') skinHex = 0x8d5b3e;
  else if (heroId === 'titan') skinHex = 0xd4a49a;
  else if (heroId === 'vex') skinHex = 0xc4bfd6;
  else if (heroId === 'luna') skinHex = 0xf2d1c1;
  else if (heroId === 'bolt') skinHex = 0xf3d4c4;
  else if (heroId === 'drake') skinHex = 0x3b1e54;

  const skinMat = makeMat(skinHex, 0.52, 0.04, {
    clearcoat: 0.14,
    map: heroId === 'vex' ? maps.vexFaceTex : undefined,
  });
  const metalMat = makeMat(0x475569, 0.3, 0.85, { clearcoat: 0.45 });
  const darkMetalMat = makeMat(0x18181b, 0.34, 0.78, { bump: maps.armorBump, bumpScale: 0.015 });
  const glowMat = makeGlow(spec.emissiveNum, 2.2);
  const accents: THREE.Object3D[] = [];
  let eyelids: THREE.Mesh[] = [];
  let orbiters: THREE.Group | null = null;
  let wingsL: THREE.Group | null = null;
  let wingsR: THREE.Group | null = null;

  // ==================== BUILD UNIQUE PER-HERO TORSO, HEAD & ACCESSORIES ====================
  let suitMat: THREE.MeshPhysicalMaterial;
  let pantsMat: THREE.MeshPhysicalMaterial;
  let bootMat: THREE.MeshPhysicalMaterial;
  let armMat: THREE.MeshPhysicalMaterial;
  let handMat: THREE.MeshPhysicalMaterial;

  if (heroId === 'ranger') {
    suitMat = registerArmor(makeMat(0xfacc15, 0.32, 0.18, { clearcoat: 0.45, bump: maps.carbonBump, bumpScale: 0.008 }));
    const blackShirt = makeMat(0x111827, 0.65, 0.05);
    pantsMat = makeMat(0x27272a, 0.6, 0.1);
    bootMat = makeMat(0x18181b, 0.38, 0.35);
    armMat = suitMat;
    handMat = makeMat(0x5c4033, 0.55, 0.12);

    // Athletic torso: black turtleneck + tailored yellow jacket panels & popped collar
    const innerChest = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 8, 16), blackShirt);
    innerChest.position.y = 0.28;
    innerChest.scale.set(1.05, 1.0, 0.76);
    torso.add(innerChest);

    const lapelShape = new THREE.Shape();
    lapelShape.moveTo(0, 0);
    lapelShape.lineTo(0.19, 0.02);
    lapelShape.lineTo(0.22, 0.52);
    lapelShape.lineTo(0.06, 0.54);
    lapelShape.lineTo(0.02, 0.26);
    lapelShape.closePath();
    const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 });
    for (const side of [-1, 1]) {
      const sidePanel = new THREE.Mesh(lapelGeo, suitMat);
      sidePanel.position.set(side * 0.04, 0.02, 0.095);
      sidePanel.scale.x = side;
      sidePanel.rotation.y = side * 0.2;
      torso.add(sidePanel);
    }
    const backJacket = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.34, 8, 14), suitMat);
    backJacket.position.set(0, 0.28, -0.05);
    backJacket.scale.set(1.08, 1.0, 0.62);
    torso.add(backJacket);

    // Cyan diamond pendant necklace
    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), makeGlow(0x22d3ee, 2.0));
    pendant.scale.set(0.7, 1.35, 0.45);
    pendant.position.set(0, 0.44, 0.175);
    torso.add(pendant);
    accents.push(pendant);

    // Popped collar ring
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.036, 8, 18), suitMat);
    collar.rotation.x = Math.PI * 0.45;
    collar.position.set(0, 0.54, -0.01);
    torso.add(collar);

    // Head: sculpted athletic face + shades + dreadlock crest
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 16), skinMat);
    skull.scale.set(0.92, 1.06, 0.96);
    skull.position.y = 0.06;
    head.add(skull);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.2), skinMat);
    jaw.position.set(0, -0.05, 0.065);
    head.add(jaw);

    // Amber rectangular tactical sunglasses
    const frameMat = makeMat(0x18181b, 0.2, 0.6);
    const lensMat = makeMat(0xb45309, 0.12, 0.85, { clearcoat: 0.95, emissive: 0x78350f, emissiveIntensity: 0.35 });
    for (const s of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.085, 0.032), frameMat);
      frame.position.set(s * 0.082, 0.075, 0.205);
      head.add(frame);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.065, 0.012), lensMat);
      lens.position.set(s * 0.082, 0.075, 0.22);
      head.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.025), frameMat);
    bridge.position.set(0, 0.085, 0.21);
    head.add(bridge);

    // Swept dreadlock hairstyle
    const hairMat = makeMat(0x3b261c, 0.72, 0.05);
    for (let i = 0; i < 9; i++) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.22 + (i % 3) * 0.05, 6, 10), hairMat);
      const spreadX = (i - 4) * 0.036;
      lock.position.set(spreadX - 0.02, 0.28 + (i % 2) * 0.03, 0.04 + (i % 3) * 0.045);
      lock.rotation.set(0.75 + (i % 2) * 0.18, 0, -0.35 - (i - 4) * 0.08);
      head.add(lock);
    }
    const buzzBase = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    buzzBase.position.y = 0.095;
    head.add(buzzBase);
  } else if (heroId === 'titan') {
    suitMat = registerArmor(makeMat(0xb91c1c, 0.34, 0.55, { clearcoat: 0.55, bump: maps.armorBump, bumpScale: 0.02 }));
    const plateMat = registerArmor(makeMat(0x27272a, 0.38, 0.78, { bump: maps.armorBump, bumpScale: 0.02 }));
    pantsMat = plateMat;
    bootMat = suitMat;
    armMat = skinMat;
    handMat = suitMat;

    // Massive muscular upper body
    const upperTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 10, 18), skinMat);
    upperTorso.position.y = 0.36;
    upperTorso.scale.set(1.22, 1.0, 0.88);
    torso.add(upperTorso);

    // Crimson skull-plate abdominal armor
    const skullPlateMat = new THREE.MeshPhysicalMaterial({
      map: maps.skullPlateTex,
      roughness: 0.32,
      metalness: 0.52,
      clearcoat: 0.55,
    });
    const absArmor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.14), skullPlateMat);
    absArmor.position.set(0, 0.22, 0.23);
    torso.add(absArmor);

    // Heavy black & red chest harness + glowing belt core
    const harness = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.38), plateMat);
    harness.position.set(0, 0.44, 0);
    torso.add(harness);
    const beltCore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16), glowMat);
    beltCore.rotation.x = Math.PI / 2;
    beltCore.position.set(0, 0.04, 0.27);
    torso.add(beltCore);
    accents.push(beltCore);

    // Massive crimson shoulder pauldrons
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), suitMat);
      pauldron.position.set(s * 0.48, 0.52, 0);
      pauldron.rotation.z = -s * 0.5;
      torso.add(pauldron);
      const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10), suitMat);
      canister.position.set(s * 0.26, 0.06, 0.22);
      torso.add(canister);
      // Neck hydraulic tube
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 8, 16, Math.PI * 0.9), plateMat);
      tube.position.set(s * 0.08, 0.56, 0.02);
      tube.rotation.y = s * 0.4;
      torso.add(tube);
    }

    // Back spine armor reactor
    const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.2), plateMat);
    backPack.position.set(0, 0.36, -0.24);
    torso.add(backPack);

    // Head: stern scarred juggernaut with cybernetic mohawk crest
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 14), skinMat);
    skull.scale.set(0.95, 1.08, 1.0);
    skull.position.y = 0.07;
    head.add(skull);
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.22), skinMat);
    chin.position.set(0, -0.05, 0.06);
    head.add(chin);
    eyelids = addEyes(head, 0xfacc15, 0.08, 0.08, 0.205, 0.85, true);

    // Cybernetic mohawk crest
    for (let i = 0; i < 6; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14 - i * 0.01, 0.1), i % 2 === 0 ? plateMat : suitMat);
      fin.position.set(0, 0.29 - i * 0.018, 0.12 - i * 0.06);
      fin.rotation.x = -0.2 - i * 0.15;
      head.add(fin);
    }
  } else if (heroId === 'vex') {
    suitMat = registerArmor(makeMat(0x1e1b2e, 0.3, 0.45, { clearcoat: 0.6, bump: maps.carbonBump, bumpScale: 0.008 }));
    const purpleArmor = registerArmor(makeMat(0x581c87, 0.26, 0.6, { clearcoat: 0.72 }));
    pantsMat = suitMat;
    bootMat = purpleArmor;
    armMat = suitMat;
    handMat = makeMat(0x111827, 0.4, 0.6);

    // Sleek armored tactical bodysuit
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.32, 10, 16), suitMat);
    chest.position.y = 0.3;
    chest.scale.set(0.98, 1.0, 0.74);
    torso.add(chest);
    const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.22, 14), purpleArmor);
    corset.position.y = 0.12;
    torso.add(corset);
    const capeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.036, 8, 18), purpleArmor);
    capeCollar.rotation.x = Math.PI * 0.42;
    capeCollar.position.set(0, 0.54, -0.02);
    torso.add(capeCollar);
    // Glowing shoulder node
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), makeGlow(0xd946ef, 2.3));
    node.position.set(-0.29, 0.52, 0.04);
    torso.add(node);
    accents.push(node);

    // Sleek head + pointed cyber ears + glowing cyber markings
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 16), skinMat);
    skull.scale.set(0.9, 1.05, 0.94);
    skull.position.y = 0.06;
    head.add(skull);
    eyelids = addEyes(head, 0x22d3ee, 0.078, 0.065, 0.195, 1.0, true);

    // Pointed cyber elf ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 8), skinMat);
      ear.position.set(s * 0.22, 0.075, -0.01);
      ear.rotation.z = -s * 1.15;
      ear.rotation.y = -s * 0.2;
      head.add(ear);
    }

    // White hair: sleek crown bun + swept bangs covering one eye
    const hairMat = makeMat(0xe2e8f0, 0.28, 0.12, { clearcoat: 0.4 });
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCap.position.y = 0.08;
    head.add(hairCap);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), hairMat);
    bun.position.set(0, 0.26, -0.1);
    head.add(bun);
    const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 6, 10), hairMat);
    bang.position.set(0.08, 0.11, 0.17);
    bang.rotation.set(0.2, 0.1, -0.45);
    head.add(bang);
  } else if (heroId === 'luna') {
    suitMat = registerArmor(makeMat(0xf1f5f9, 0.2, 0.2, { clearcoat: 0.78 }));
    const cyanTrim = registerArmor(makeMat(0x0891b2, 0.24, 0.35, { clearcoat: 0.7 }));
    const greyQuilt = makeMat(0x94a3b8, 0.48, 0.3, { bump: maps.carbonBump, bumpScale: 0.012 });
    pantsMat = greyQuilt;
    bootMat = suitMat;
    armMat = suitMat;
    handMat = cyanTrim;

    // White & cyan sculpted medic suit
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.31, 10, 16), suitMat);
    chest.position.y = 0.3;
    chest.scale.set(0.98, 1.0, 0.75);
    torso.add(chest);
    const vestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.22), cyanTrim);
    vestTrim.position.set(0, 0.3, 0.05);
    torso.add(vestTrim);
    const medHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), makeGlow(0x22d3ee, 2.2));
    medHeart.position.set(0, 0.47, 0.17);
    torso.add(medHeart);
    accents.push(medHeart);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.075, 16), suitMat);
    belt.position.y = 0.04;
    torso.add(belt);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.055), i % 2 === 0 ? cyanTrim : makeMat(0xfacc15, 0.4, 0.2));
      pouch.position.set(Math.sin(a) * 0.19, 0.04, Math.cos(a) * 0.19);
      torso.add(pouch);
    }

    // Head + glowing cyan headphones + high white ponytail
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 16), skinMat);
    skull.scale.set(0.92, 1.04, 0.95);
    skull.position.y = 0.06;
    head.add(skull);
    eyelids = addEyes(head, 0x06b6d4, 0.078, 0.065, 0.195, 1.02);

    const hairMat = makeMat(0xf8fafc, 0.3, 0.08);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairCap.position.y = 0.085;
    head.add(hairCap);
    const ponytail = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.28, 6, 12), hairMat);
    ponytail.position.set(0, 0.14, -0.25);
    ponytail.rotation.x = 0.6;
    head.add(ponytail);

    // Glowing cyan headphones
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 12), suitMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.205, 0.075, 0);
      head.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 16), glowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 0.228, 0.075, 0);
      head.add(ring);
    }

    // Orbiting Healing Drone!
    orbiters = new THREE.Group();
    orbiters.position.set(0, 1.55, 0);
    const drone = new THREE.Group();
    drone.position.set(-0.62, 0.22, -0.1);
    const dShell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), suitMat);
    dShell.scale.set(1.15, 0.72, 1.15);
    drone.add(dShell);
    const dEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), makeGlow(0x22d3ee, 2.5));
    dEye.position.z = 0.13;
    drone.add(dEye);
    const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.014, 6, 20), makeGlow(0x67e8f9, 1.8));
    dRing.rotation.x = Math.PI / 2;
    drone.add(dRing);
    orbiters.add(drone);
    body.add(orbiters);
    accents.push(dEye, dRing);
  } else if (heroId === 'bolt') {
    suitMat = registerArmor(makeMat(0xf1f5f9, 0.22, 0.35, { clearcoat: 0.75 }));
    const blueArmor = registerArmor(makeMat(0x2563eb, 0.24, 0.58, { clearcoat: 0.82 }));
    const darkSuit = makeMat(0x0f172a, 0.42, 0.4);
    pantsMat = darkSuit;
    bootMat = blueArmor;
    armMat = suitMat;
    handMat = blueArmor;

    // Futuristic white/blue armored torso + arc reactor core
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.34, 8, 16), suitMat);
    chest.position.y = 0.3;
    chest.scale.set(1.06, 1.0, 0.76);
    torso.add(chest);
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.25), blueArmor);
    vest.position.set(0, 0.34, 0.06);
    torso.add(vest);
    const arcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), makeGlow(0x38bdf8, 2.5));
    arcCore.rotation.x = Math.PI / 2;
    arcCore.position.set(0, 0.35, 0.195);
    torso.add(arcCore);
    accents.push(arcCore);

    // Signature 6 radiating electric-blue energy wing fins on back!
    wingsL = new THREE.Group();
    wingsL.position.set(-0.14, 0.42, -0.2);
    wingsR = new THREE.Group();
    wingsR.position.set(0.14, 0.42, -0.2);
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.62 - i * 0.08, 0.11),
          blueArmor
        );
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.56 - i * 0.08, 0.03), glowMat);
        strip.position.z = 0.055;
        fin.add(strip);
        fin.position.set(side * (0.2 + i * 0.08), 0.16 - i * 0.16, -0.04);
        fin.rotation.z = side * (-0.52 - i * 0.38);
        fin.rotation.y = side * -0.18;
        if (side < 0) wingsL.add(fin);
        else wingsR.add(fin);
      }
    }
    torso.add(wingsL, wingsR);

    // Head + spiky electric-blue hair
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 16), skinMat);
    skull.scale.set(0.92, 1.04, 0.94);
    skull.position.y = 0.06;
    head.add(skull);
    eyelids = addEyes(head, 0x38bdf8, 0.078, 0.065, 0.195, 1.0, true);

    const hairMat = makeMat(0x0284c7, 0.25, 0.25, { emissive: 0x0ea5e9, emissiveIntensity: 0.35, clearcoat: 0.5 });
    for (let i = 0; i < 10; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26 + (i % 3) * 0.06, 6), hairMat);
      const ang = (i / 10) * Math.PI * 2;
      spike.position.set(Math.sin(ang) * 0.12, 0.22 + (i % 2) * 0.05, Math.cos(ang) * 0.09);
      spike.rotation.z = -Math.sin(ang) * 0.62;
      spike.rotation.x = Math.cos(ang) * 0.45 - 0.18;
      head.add(spike);
    }
  } else {
    // DRAKE — mysterious purple & black hooded engineer
    suitMat = registerArmor(makeMat(0x18181b, 0.36, 0.48, { clearcoat: 0.45, bump: maps.armorBump, bumpScale: 0.015 }));
    const violetMat = registerArmor(makeMat(0x7e22ce, 0.26, 0.42, { emissive: 0x581c87, emissiveIntensity: 0.35, clearcoat: 0.65 }));
    pantsMat = suitMat;
    bootMat = darkMetalMat;
    armMat = suitMat;
    handMat = darkMetalMat;

    // Armored tech trench torso
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.215, 0.36, 8, 16), suitMat);
    chest.position.y = 0.29;
    chest.scale.set(1.06, 1.0, 0.78);
    torso.add(chest);

    // Glowing inverted triangle reactor core on chest
    const triGeo = new THREE.ConeGeometry(0.075, 0.12, 3);
    triGeo.rotateZ(Math.PI);
    triGeo.scale(1, 1, 0.35);
    const triCore = new THREE.Mesh(triGeo, makeGlow(0xe879f9, 2.8));
    triCore.position.set(0, 0.33, 0.195);
    torso.add(triCore);
    accents.push(triCore);

    // Twin harness straps with circular violet shoulder couplings
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.24), darkMetalMat);
      strap.position.set(s * 0.15, 0.31, 0.03);
      torso.add(strap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16), violetMat);
      ring.position.set(s * 0.15, 0.42, 0.155);
      torso.add(ring);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.2), violetMat);
      pad.position.set(s * 0.31, 0.52, 0);
      torso.add(pad);
    }

    // Back tech turret pack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.18), darkMetalMat);
    pack.position.set(0, 0.34, -0.2);
    torso.add(pack);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 10), makeGlow(0xa855f7, 2.4));
    coil.position.set(0, 0.42, -0.29);
    torso.add(coil);
    accents.push(coil);

    // Hooded head with deep cowl + glowing purple eyes + tactical rebreather mask
    const innerHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), skinMat);
    innerHead.position.y = 0.06;
    head.add(innerHead);

    const hoodOuter = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), suitMat);
    hoodOuter.scale.set(1.02, 1.15, 1.12);
    hoodOuter.position.set(0, 0.08, -0.02);
    head.add(hoodOuter);

    const hoodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.028, 8, 22), violetMat);
    hoodTrim.position.set(0, 0.06, 0.14);
    hoodTrim.rotation.x = -0.15;
    head.add(hoodTrim);

    // Rebreather mask
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.12), darkMetalMat);
    mask.position.set(0, -0.025, 0.15);
    head.add(mask);

    // Intense glowing purple eyes
    eyelids = addEyes(head, 0xe879f9, 0.072, 0.09, 0.185, 0.9, true);
  }

  // ==================== SHARED ARTICULATED ARMS, LEGS & FEET ====================
  const legLen = isTitan ? 0.54 : 0.5;
  const shinLen = isTitan ? 0.48 : 0.46;
  const armLen = isTitan ? 0.44 : 0.36;
  const foreLen = isTitan ? 0.4 : 0.34;
  const legRadius = isTitan ? 0.125 : isFemale ? 0.08 : 0.09;
  const armRadius = isTitan ? 0.115 : isFemale ? 0.06 : 0.072;

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-hipW, 0.98, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(hipW, 0.98, 0);
  body.add(leftLeg, rightLeg);

  leftLeg.add(makeLimbTube(legRadius, legRadius * 0.85, legLen, pantsMat));
  rightLeg.add(makeLimbTube(legRadius, legRadius * 0.85, legLen, pantsMat));

  // Ranger gold thigh strap detail
  if (heroId === 'ranger') {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 16), makeMat(0xfacc15, 0.3, 0.4));
    strap.rotation.x = Math.PI / 2;
    strap.position.y = -0.22;
    rightLeg.add(strap);
  }

  const leftShin = new THREE.Group();
  leftShin.position.y = -legLen;
  const rightShin = new THREE.Group();
  rightShin.position.y = -legLen;
  leftLeg.add(leftShin);
  rightLeg.add(rightShin);

  leftShin.add(makeLimbTube(legRadius * 0.84, legRadius * 0.72, shinLen, bootMat));
  rightShin.add(makeLimbTube(legRadius * 0.84, legRadius * 0.72, shinLen, bootMat));

  // Articulated boots/feet
  for (const shin of [leftShin, rightShin]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(legRadius * 1.9, 0.1, legRadius * 2.9), darkMetalMat);
    foot.position.set(0, -shinLen + 0.02, 0.075);
    foot.castShadow = true;
    shin.add(foot);
  }

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderW, 0.5, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderW, 0.5, 0);
  torso.add(leftArm, rightArm);

  leftArm.add(makeLimbTube(armRadius, armRadius * 0.88, armLen, armMat));
  rightArm.add(makeLimbTube(armRadius, armRadius * 0.88, armLen, armMat));

  const leftForearm = new THREE.Group();
  leftForearm.position.y = -armLen;
  const rightForearm = new THREE.Group();
  rightForearm.position.y = -armLen;
  leftArm.add(leftForearm);
  rightArm.add(rightForearm);

  leftForearm.add(makeLimbTube(armRadius * 0.88, armRadius * 0.78, foreLen, handMat));
  rightForearm.add(makeLimbTube(armRadius * 0.88, armRadius * 0.78, foreLen, handMat));

  // Ranger forearm cyan blade/injector mount on left forearm
  if (heroId === 'ranger') {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.28, 6), makeGlow(0x22d3ee, 1.8));
    blade.position.set(-0.08, -0.14, -0.02);
    leftForearm.add(blade);
  }

  // Titan massive armored wrist cuffs
  if (isTitan) {
    for (const f of [leftForearm, rightForearm]) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.24, 12), suitMat);
      cuff.position.y = -foreLen * 0.55;
      f.add(cuff);
    }
  }

  // Hands
  for (const f of [leftForearm, rightForearm]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(armRadius * 0.92, 10, 10), handMat);
    hand.position.y = -foreLen;
    f.add(hand);
  }

  // ==================== WEAPON MOUNT & MUZZLE FLASH ====================
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -foreLen, 0.06);
  rightForearm.add(weaponPivot);

  const builtWep = buildWeaponForHero(heroId, spec.accentNum);
  weaponPivot.add(builtWep.group);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.copy(builtWep.muzzleLocal);
  weaponPivot.add(muzzleNode);

  const muzzleFlash = addMuzzleFlash(team === 'red' ? 0xfb7185 : spec.accentNum);
  muzzleNode.add(muzzleFlash);

  const heightScale = spec.heightScale;
  root.scale.setScalar(heightScale);

  const baseY = heroId === 'bolt' ? 0.08 : 0;

  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    eyelids,
    muzzleNode,
    muzzleFlash,
    muzzleFlashL: null,
    weaponPivot,
    offWeaponPivot: null,
    accents,
    heroId,
    orbiters,
    wingsL,
    wingsR,
    spinnerBarrel: builtWep.spinner,
    armorMats,
    baseArmorColors: armorMats.map((m) => m.color.getHex()),
    baseY,
    baseHeight: 2.05 * heightScale,
    animSeed: Math.random() * 10,
    lastShotSide: 0,
  };
}

export function setHeroHitFlash(rig: SculptedHeroRig, amount: number): void {
  const f = Math.max(0, Math.min(1, amount));
  for (let i = 0; i < rig.armorMats.length; i++) {
    const m = rig.armorMats[i];
    if (f > 0.02) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = f * 0.9;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }
}

export function animateFraggoHero3D(
  rig: SculptedHeroRig,
  t: number,
  state: HeroAnimState,
  speedFactor = 1.0,
  dt = 0.016
): void {
  const ph = t + rig.animSeed;
  const k = Math.min(1, dt * 12);
  const breath = Math.sin(ph * 2.4);

  // Blinking
  const blinkWave = Math.sin(ph * 0.9) * Math.sin(ph * 0.37);
  const blink = blinkWave > 0.96 ? 1 : 0.08;
  for (const lid of rig.eyelids) {
    lid.scale.y = blink;
  }

  // Orbiting Healing Drone (LUNA)
  if (rig.orbiters) {
    rig.orbiters.rotation.y = t * 1.15;
    rig.orbiters.position.y = 1.52 + Math.sin(t * 2.8) * 0.1;
  }

  // Energy Wings pulse (BOLT)
  if (rig.wingsL && rig.wingsR) {
    const flare = state === 'ability' ? 0.32 : state === 'shoot' ? 0.18 : 0.06;
    const flap = Math.sin(t * 3.8) * 0.05;
    rig.wingsL.rotation.y = 0.15 + flare + flap;
    rig.wingsR.rotation.y = -0.15 - flare - flap;
  }

  // Titan spinner barrel
  if (rig.spinnerBarrel && (state === 'shoot' || state === 'ability')) {
    rig.spinnerBarrel.rotation.z += dt * 16;
  }

  // Default target pose (aimed athletic stance)
  let bodyY = rig.baseY + breath * 0.024;
  let bodyRotX = 0;
  let bodyRotY = 0;
  let torsoRotX = 0;
  let torsoRotY = 0;
  let headRotX = 0;
  let headRotY = 0;
  let lArmX = -0.25;
  let lArmZ = 0.14;
  let rArmX = -0.95;
  let rArmZ = -0.08;
  let lForeX = -0.35;
  let rForeX = -0.35;
  let lLegX = 0;
  let rLegX = 0;
  let lShinX = 0;
  let rShinX = 0;

  if (state === 'run') {
    const freq = rig.heroId === 'titan' ? 6.2 : 9.2;
    const s = Math.sin(t * freq * Math.max(0.55, speedFactor));
    bodyY = rig.baseY + Math.abs(s) * 0.085;
    bodyRotX = 0.14;
    torsoRotY = s * 0.14;
    lLegX = -s * 0.65;
    rLegX = s * 0.65;
    lShinX = Math.max(0, s) * 0.55;
    rShinX = Math.max(0, -s) * 0.55;
    lArmX = s * 0.52 - 0.18;
    rArmX = -0.82 - s * 0.12;
  } else if (state === 'jump') {
    bodyY = rig.baseY + 0.1;
    lLegX = -0.45;
    rLegX = 0.35;
    lShinX = 0.65;
    rShinX = 0.25;
    lArmX = -0.65;
    rArmX = -1.1;
  } else if (state === 'fall') {
    lLegX = 0.25;
    rLegX = -0.22;
    lArmX = -0.85;
    lArmZ = 0.38;
    rArmX = -0.95;
    rArmZ = -0.28;
  } else if (state === 'shoot') {
    const kick = Math.abs(Math.sin(t * 24));
    torsoRotX = -0.05 * kick;
    rArmX = -1.18 - kick * 0.18;
    rForeX = -0.22 - kick * 0.1;
    lArmX = -0.58;
    lArmZ = -0.26;
    lForeX = -0.45;
  } else if (state === 'reload') {
    rArmX = -0.55;
    rForeX = -0.95;
    lArmX = -0.75;
    lForeX = -0.95;
    headRotX = 0.22;
  } else if (state === 'ability') {
    bodyY = rig.baseY + 0.08 + Math.sin(t * 10) * 0.04;
    torsoRotX = -0.14;
    lArmX = -1.35;
    lArmZ = 0.45;
    rArmX = -1.35;
    rArmZ = -0.45;
    lForeX = -0.25;
    rForeX = -0.25;
  } else if (state === 'hit') {
    torsoRotX = -0.26;
    headRotX = -0.18;
    lArmZ = 0.32;
    rArmZ = -0.32;
  } else if (state === 'victory') {
    const bounce = Math.abs(Math.sin(t * 5.2));
    bodyY = rig.baseY + bounce * 0.12;
    torsoRotY = Math.sin(t * 2.5) * 0.2;
    rArmX = -2.35;
    rArmZ = -0.32;
    rForeX = -0.2;
    lArmX = -0.45;
    lArmZ = 0.32;
    headRotX = -0.12;
  } else if (state === 'defeat') {
    bodyY = rig.baseY - 0.12;
    torsoRotX = 0.38;
    headRotX = 0.42;
    lArmX = 0.15;
    rArmX = 0.22;
    lLegX = -0.2;
    rLegX = 0.2;
  } else if (state === 'inspect') {
    torsoRotY = -0.28 + Math.sin(t * 1.4) * 0.14;
    rArmX = -1.2;
    rForeX = -0.58;
    lArmX = -0.65;
    lForeX = -0.7;
    headRotY = 0.18;
    headRotX = 0.12;
  } else {
    // Idle heroic breathing stance
    torsoRotY = Math.sin(ph * 0.7) * 0.08;
    headRotY = -torsoRotY * 0.6;
    rArmX = -0.62 + breath * 0.03;
    lArmX = -0.18 - breath * 0.02;
    lLegX = -0.05;
    rLegX = 0.06;
  }

  rig.body.position.y = THREE.MathUtils.lerp(rig.body.position.y, bodyY, k);
  rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, bodyRotX, k);
  rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, bodyRotY, k);
  rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, torsoRotX, k);
  rig.torso.rotation.y = THREE.MathUtils.lerp(rig.torso.rotation.y, torsoRotY, k);
  rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, headRotX, k);
  rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, headRotY, k);

  rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, lArmX, k);
  rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, lArmZ, k);
  rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, rArmX, k);
  rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, rArmZ, k);

  rig.leftForearm.rotation.x = THREE.MathUtils.lerp(rig.leftForearm.rotation.x, lForeX, k);
  rig.rightForearm.rotation.x = THREE.MathUtils.lerp(rig.rightForearm.rotation.x, rForeX, k);

  rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, lLegX, k);
  rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, rLegX, k);
  rig.leftShin.rotation.x = THREE.MathUtils.lerp(rig.leftShin.rotation.x, lShinX, k);
  rig.rightShin.rotation.x = THREE.MathUtils.lerp(rig.rightShin.rotation.x, rShinX, k);
}
