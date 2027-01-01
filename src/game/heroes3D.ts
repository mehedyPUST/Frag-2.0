import * as THREE from 'three';
import { getHeroById, type FraggoHeroId } from './roster';
import { createBackNumberTexture } from './textures';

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

// ==================== SHARED PROCEDURAL PBR TEXTURES (ZERO EXTERNAL 404s) ====================
interface SharedPbrMaps {
  carbonBump: THREE.CanvasTexture;
  carbonRough: THREE.CanvasTexture;
  armorBump: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
}

let cachedPbrMaps: SharedPbrMaps | null = null;

function getSharedPbrMaps(): SharedPbrMaps {
  if (cachedPbrMaps) return cachedPbrMaps;

  // 1. Hex fabric weave
  const cSize = 128;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cSize;
  cCanvas.height = cSize;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#505050';
  cCtx.fillRect(0, 0, cSize, cSize);
  for (let y = 0; y < cSize; y += 8) {
    for (let x = 0; x < cSize; x += 8) {
      const even = ((x / 8 + y / 8) | 0) % 2 === 0;
      cCtx.fillStyle = even ? '#8a8a8a' : '#2e2e2e';
      cCtx.fillRect(x, y, 7, 7);
    }
  }
  const carbonBump = new THREE.CanvasTexture(cCanvas);
  carbonBump.wrapS = carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(3, 3);
  carbonBump.colorSpace = THREE.NoColorSpace;

  const carbonRough = new THREE.CanvasTexture(cCanvas);
  carbonRough.wrapS = carbonRough.wrapT = THREE.RepeatWrapping;
  carbonRough.repeat.set(3, 3);
  carbonRough.colorSpace = THREE.NoColorSpace;

  // 2. Machined armor seam bump
  const aSize = 256;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = aSize;
  aCanvas.height = aSize;
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.fillStyle = '#808080';
  aCtx.fillRect(0, 0, aSize, aSize);
  aCtx.strokeStyle = '#383838';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(18, 18, aSize - 36, aSize - 36);
  aCtx.beginPath();
  aCtx.moveTo(0, aSize / 2);
  aCtx.lineTo(aSize, aSize / 2);
  aCtx.moveTo(aSize / 2, 0);
  aCtx.lineTo(aSize / 2, aSize);
  aCtx.stroke();
  aCtx.fillStyle = '#b4b4b4';
  for (const [rx, ry] of [
    [28, 28],
    [aSize - 28, 28],
    [28, aSize - 28],
    [aSize - 28, aSize - 28],
  ]) {
    aCtx.beginPath();
    aCtx.arc(rx, ry, 5, 0, Math.PI * 2);
    aCtx.fill();
  }
  const armorBump = new THREE.CanvasTexture(aCanvas);
  armorBump.wrapS = armorBump.wrapT = THREE.RepeatWrapping;
  armorBump.colorSpace = THREE.NoColorSpace;

  // 3. Brushed metal directional streaks
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128;
  bCanvas.height = 128;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#7c7c7c';
  bCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const shade = 100 + ((Math.sin(y * 1.9) * 28 + Math.cos(y * 7.3) * 14) | 0);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(0, y, 128, 1);
  }
  const brushedBump = new THREE.CanvasTexture(bCanvas);
  brushedBump.wrapS = brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.colorSpace = THREE.NoColorSpace;

  cachedPbrMaps = { carbonBump, carbonRough, armorBump, brushedBump };
  return cachedPbrMaps;
}

function makeArmorMat(hex: number, rough = 0.28, metal = 0.25): THREE.MeshPhysicalMaterial {
  const maps = getSharedPbrMaps();
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: rough,
    metalness: metal,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    bumpMap: maps.armorBump,
    bumpScale: 0.01,
  });
}

function makeMetalMat(hex: number, rough = 0.22, metal = 0.9): THREE.MeshPhysicalMaterial {
  const maps = getSharedPbrMaps();
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: rough,
    metalness: metal,
    bumpMap: maps.brushedBump,
    bumpScale: 0.009,
    anisotropy: 0.65,
  });
}

function makeFabricMat(hex: number, rough = 0.76): THREE.MeshStandardMaterial {
  const maps = getSharedPbrMaps();
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: rough,
    metalness: 0.08,
    bumpMap: maps.carbonBump,
    bumpScale: 0.014,
  });
}

function makeSkinMat(hex: number, rough = 0.56): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: rough,
    metalness: 0.04,
  });
}

function makeGlowMat(hex: number, intensity = 1.9): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.12,
    metalness: 0.15,
  });
}

function extrudeBevel(shape: THREE.Shape, depth: number, bevel = 0.02): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.center();
  return g;
}

function makeBatWingShape(len: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(len * 0.42, h * 0.92, len, h * 0.72);
  s.quadraticCurveTo(len * 0.76, h * 0.44, len * 0.88, h * 0.12);
  s.quadraticCurveTo(len * 0.64, h * 0.18, len * 0.66, -h * 0.2);
  s.quadraticCurveTo(len * 0.44, -h * 0.02, len * 0.42, -h * 0.34);
  s.quadraticCurveTo(len * 0.2, -h * 0.1, 0, -h * 0.42);
  s.closePath();
  return s;
}

function makeCapeShape(topW: number, botW: number, len: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-topW / 2, 0);
  s.lineTo(topW / 2, 0);
  s.lineTo(botW * 0.56, -len * 0.25);
  s.lineTo(botW * 0.48, -len * 0.42);
  s.lineTo(botW * 0.6, -len * 0.62);
  s.lineTo(botW * 0.46, -len * 0.82);
  s.lineTo(botW * 0.38, -len);
  s.lineTo(0, -len * 0.88);
  s.lineTo(-botW * 0.38, -len);
  s.lineTo(-botW * 0.46, -len * 0.82);
  s.lineTo(-botW * 0.6, -len * 0.62);
  s.lineTo(-botW * 0.48, -len * 0.42);
  s.lineTo(-botW * 0.56, -len * 0.25);
  s.closePath();
  return s;
}

function makeCoatTailShape(topW: number, botW: number, len: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-topW / 2, 0);
  s.lineTo(topW / 2, 0);
  s.quadraticCurveTo(botW * 0.5, -len * 0.5, botW / 2, -len);
  s.lineTo(0, -len * 0.88);
  s.lineTo(-botW / 2, -len);
  s.quadraticCurveTo(-botW * 0.5, -len * 0.5, -topW / 2, 0);
  return s;
}

function buildBoot(
  upperMat: THREE.Material,
  soleMat: THREE.Material,
  strapMat: THREE.Material,
  scale = 1,
  whiteSole = false
): THREE.Group {
  const g = new THREE.Group();
  const useSole = whiteSole ? makeFabricMat(0xf1f5f9, 0.55) : soleMat;

  const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.105 * scale, 0.19 * scale, 8, 16), useSole);
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.06, 1, 0.48);
  sole.position.set(0, 0.056 * scale, 0.075 * scale);
  sole.castShadow = true;
  g.add(sole);

  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.108 * scale, 16, 12), upperMat);
  toeCap.scale.set(1.02, 0.72, 1.2);
  toeCap.position.set(0, 0.095 * scale, 0.155 * scale);
  toeCap.castShadow = true;
  g.add(toeCap);

  const ankle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.096 * scale, 0.118 * scale, 0.22 * scale, 16),
    upperMat
  );
  ankle.position.set(0, 0.195 * scale, -0.01 * scale);
  ankle.castShadow = true;
  g.add(ankle);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.104 * scale, 0.02 * scale, 8, 22), strapMat);
  strap.rotation.x = Math.PI / 2;
  strap.position.set(0, 0.24 * scale, 0.0);
  g.add(strap);

  const frontBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.08 * scale, 0.05 * scale, 0.04 * scale),
    strapMat
  );
  frontBuckle.position.set(0, 0.145 * scale, 0.16 * scale);
  g.add(frontBuckle);
  return g;
}

function buildWeapon(
  heroId: FraggoHeroId,
  metal: THREE.Material,
  dark: THREE.Material,
  glow: THREE.Material
): { group: THREE.Group; muzzleZ: number; spinner: THREE.Object3D | null } {
  const g = new THREE.Group();
  let muzzleZ = 0.6;
  let spinner: THREE.Object3D | null = null;

  if (heroId === 'dan') {
    // Dan's tactical slate-blue dual laser pistol with top red-dot sight & laser beam
    const blueGun = makeMetalMat(0x334155, 0.3, 0.75);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.38), blueGun);
    slide.position.set(0, 0.04, 0.16);
    g.add(slide);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.14, 12), dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.035, 0.38);
    g.add(barrel);
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.12, 14), blueGun);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(0, 0.12, 0.13);
    g.add(optic);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), makeGlowMat(0xf43f5e, 1.8));
    lens.position.set(0, 0.12, 0.192);
    g.add(lens);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.16, 0.09), dark);
    grip.rotation.x = -0.25;
    grip.position.set(0, -0.075, 0.05);
    g.add(grip);
    // Subtle pink-red laser beam sight
    const laser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.55, 8),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.75 })
    );
    laser.rotation.x = Math.PI / 2;
    laser.position.set(0, -0.015, 0.62);
    g.add(laser);
    muzzleZ = 0.48;
  } else if (heroId === 'vlad') {
    // Vlad's silver-white & gold scoped vamp sniper rifle with crimson front spike
    const silver = makeMetalMat(0xe2e8f0, 0.16, 0.88);
    const gold = makeArmorMat(0xfacc15, 0.22, 0.55);
    const crimson = makeGlowMat(0xf43f5e, 1.6);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.36), dark);
    stock.position.set(0, 0, -0.06);
    g.add(stock);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 0.46), gold);
    body.position.set(0, 0.02, 0.26);
    g.add(body);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.82), silver);
    barrel.position.set(0, 0.025, 0.72);
    g.add(barrel);
    const yellowBand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.085, 0.14), gold);
    yellowBand.position.set(0, 0.025, 0.66);
    g.add(yellowBand);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), crimson);
    spike.position.set(0, 0.08, 1.06);
    g.add(spike);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.32, 16), silver);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.13, 0.22);
    g.add(scope);
    const scopeRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 18), gold);
    scopeRing.position.set(0, 0.13, 0.36);
    g.add(scopeRing);
    const redLens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), crimson);
    redLens.position.set(0, 0.13, 0.382);
    g.add(redLens);
    muzzleZ = 1.18;
  } else if (heroId === 'longshot') {
    // Long Shot's red, black & gold pirate rail rifle with huge sniper scope & silver hook
    const redStock = makeArmorMat(0xb91c1c, 0.3, 0.28);
    const goldMat = makeArmorMat(0xf59e0b, 0.24, 0.52);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.58), redStock);
    stock.position.set(0, 0.01, 0.22);
    g.add(stock);
    const accentBlock = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.11, 0.14), goldMat);
    accentBlock.position.set(0, 0.01, 0.08);
    g.add(accentBlock);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.9, 14), dark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, 0.84);
    g.add(barrel);
    const bipod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 10), metal);
    bipod.rotation.x = Math.PI / 2;
    bipod.position.set(0, -0.06, 0.66);
    g.add(bipod);
    // Pirate hook guard near front
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16, Math.PI * 1.4), metal);
    hook.rotation.y = Math.PI / 2;
    hook.position.set(0, -0.05, 0.56);
    g.add(hook);
    // Oversized tactical scope
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.42, 16), dark);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.15, 0.26);
    g.add(scope);
    const scopeMid = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.08, 16), metal);
    scopeMid.rotation.x = Math.PI / 2;
    scopeMid.position.set(0, 0.15, 0.26);
    g.add(scopeMid);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.044, 14), glow);
    lens.position.set(0, 0.15, 0.472);
    g.add(lens);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.12, 10), goldMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.03, 1.3);
    g.add(muzzle);
    muzzleZ = 1.36;
  } else if (heroId === 'slimer') {
    // Slimer's chunky orange & neon-green Slime Cannon
    const orange = makeArmorMat(0xea580c, 0.28, 0.25);
    const slime = makeGlowMat(0x22c55e, 1.7);

    const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.4, 8, 16), dark);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(0, 0.02, 0.24);
    g.add(frame);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.34), orange);
    shell.position.set(0, 0.03, 0.22);
    g.add(shell);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.26, 16), slime);
    jar.position.set(0, 0.15, 0.24);
    g.add(jar);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.082, 0.26, 18), orange);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.02, 0.56);
    g.add(nozzle);
    const slimeRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.024, 10, 20), slime);
    slimeRing.position.set(0, 0.02, 0.68);
    g.add(slimeRing);
    muzzleZ = 0.74;
  } else if (heroId === 'baron') {
    // Baron Voodoo's glowing green Voodoo Skull Staff
    const poleMat = makeMetalMat(0x1e293b, 0.38, 0.5);
    const neonGreen = makeGlowMat(0x4ade80, 2.1);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.38, 14), neonGreen);
    shaft.rotation.x = Math.PI / 2 - 0.18;
    shaft.position.set(0, 0.06, 0.28);
    g.add(shaft);
    for (const zOff of [-0.08, 0.22, 0.58]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 12), poleMat);
      band.rotation.x = Math.PI / 2 - 0.18;
      band.position.set(0, 0.06 + (zOff - 0.28) * -0.18, zOff);
      g.add(band);
    }
    const skullOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), neonGreen);
    skullOrb.position.set(0, 0.18, 0.94);
    g.add(skullOrb);
    const miniHat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12), makeGlowMat(0x22c55e, 1.8));
    miniHat.position.set(0, 0.32, 0.94);
    g.add(miniHat);
    const miniBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.025, 14), miniHat.material);
    miniBrim.position.set(0, 0.27, 0.94);
    g.add(miniBrim);
    spinner = skullOrb;
    muzzleZ = 1.02;
  } else {
    // Brutus: Heavy spiked iron gauntlet brawler proxy (with subtle muzzle anchor)
    const iron = makeMetalMat(0x334155, 0.45, 0.75);
    const redSpike = makeArmorMat(0xea580c, 0.3, 0.35);
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), iron);
    knuckle.position.set(0, 0, 0.14);
    g.add(knuckle);
    for (let i = -1; i <= 1; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 6), redSpike);
      sp.rotation.x = Math.PI / 2;
      sp.position.set(i * 0.08, 0.02, 0.32);
      g.add(sp);
    }
    muzzleZ = 0.44;
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { group: g, muzzleZ, spinner };
}

function addEyesAndBrows(
  head: THREE.Group,
  skinHex: number,
  eyeColor: number,
  browHex: number,
  eyelids: THREE.Mesh[],
  eyeY = 0.248,
  eyeZ = 0.184,
  browTilt = 0.14
): void {
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 });
  const irisMat = makeGlowMat(eyeColor, 1.35);
  const lidMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55 });
  const browMat = makeFabricMat(browHex, 0.65);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), scleraMat);
    eye.scale.set(1.0, 0.85, 0.6);
    eye.position.set(s * 0.068, eyeY, eyeZ);
    head.add(eye);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), irisMat);
    iris.position.set(s * 0.068, eyeY, eyeZ + 0.021);
    head.add(iris);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.025), browMat);
    brow.position.set(s * 0.072, eyeY + 0.044, eyeZ + 0.004);
    brow.rotation.z = -s * browTilt;
    head.add(brow);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.052, 0.03), lidMat);
    lid.position.set(s * 0.068, eyeY + 0.004, eyeZ + 0.018);
    lid.scale.y = 0.05;
    head.add(lid);
    eyelids.push(lid);
  }
}

/**
 * Builds an articulated, reference-matched PBR 3D hero rig for FRAGGO.
 * Grounded cleanly at y = 0 (bottom-center pivot). Used in BOTH Lobby and Live Match.
 * Every hero's colors, headgear, clothing, weapon & silhouette match its reference art 1:1.
 */
export function buildFraggoHero3D(
  heroId: FraggoHeroId,
  teamTint?: 'blue' | 'red'
): SculptedHeroRig {
  const spec = getHeroById(heroId);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Preserve authentic hero identity colors; in combat, add crisp subtle team ring/glow accent
  const glowOverride = teamTint === 'red' ? 0xfb7185 : teamTint === 'blue' ? 0x38bdf8 : spec.emissiveNum;

  const skinHex =
    heroId === 'vlad'
      ? 0xf1e6ea
      : heroId === 'slimer'
      ? 0x2dd4bf
      : heroId === 'baron'
      ? 0x784421
      : heroId === 'brutus'
      ? 0xe6bc9a
      : 0xf1c29b;

  const skinMat = makeSkinMat(skinHex);
  const metalMat = makeMetalMat(0x94a3b8, 0.2, 0.9);
  const darkMetalMat = makeMetalMat(0x1e293b, 0.36, 0.72);
  const glowMat = makeGlowMat(glowOverride, 1.9);

  // Authentic material colors per hero
  const primaryMat =
    heroId === 'dan'
      ? makeArmorMat(0xdc2626, 0.42, 0.14) // red jacket
      : heroId === 'vlad'
      ? makeArmorMat(0x2e1065, 0.36, 0.22) // dark plum trench coat
      : heroId === 'longshot'
      ? makeFabricMat(0x1e293b, 0.65) // navy pirate coat
      : heroId === 'slimer'
      ? makeArmorMat(0xf59e0b, 0.42, 0.12) // bright yellow hazmat suit
      : heroId === 'baron'
      ? makeArmorMat(0x7e22ce, 0.38, 0.18) // purple voodoo coat
      : makeSkinMat(0xe6bc9a); // Brutus shirtless muscular torso

  const secondaryMat =
    heroId === 'dan'
      ? makeFabricMat(0x64748b, 0.72) // grey cargo pants
      : heroId === 'vlad'
      ? makeFabricMat(0x1e1b4b, 0.65) // dark violet pants
      : heroId === 'longshot'
      ? makeFabricMat(0xb91c1c, 0.7) // crimson trousers
      : heroId === 'slimer'
      ? makeArmorMat(0xf59e0b, 0.45, 0.12) // yellow hazmat pants
      : heroId === 'baron'
      ? makeFabricMat(0x6b21a8, 0.65) // purple trousers
      : makeFabricMat(0xdc2626, 0.7); // red/orange split trunks

  const accentMat =
    heroId === 'dan'
      ? makeMetalMat(0x94a3b8, 0.25, 0.85) // silver knee pad
      : heroId === 'vlad'
      ? makeArmorMat(0xfacc15, 0.24, 0.45) // yellow gold coat trim
      : heroId === 'longshot'
      ? makeArmorMat(0xf59e0b, 0.26, 0.42) // gold pirate trim
      : heroId === 'slimer'
      ? makeGlowMat(0x22c55e, 1.4) // green slime
      : heroId === 'baron'
      ? makeGlowMat(0x4ade80, 1.8) // neon green voodoo trim
      : makeArmorMat(0xea580c, 0.45, 0.12); // orange fight sash

  const armorMats = [primaryMat instanceof THREE.MeshPhysicalMaterial ? primaryMat : makeArmorMat(spec.primaryNum), accentMat instanceof THREE.MeshPhysicalMaterial ? accentMat : makeArmorMat(spec.accentNum)];
  const baseArmorColors = [spec.primaryNum, spec.accentNum];

  const bulk = heroId === 'brutus' ? 1.42 : heroId === 'slimer' ? 1.16 : heroId === 'longshot' ? 1.08 : 1.0;

  // ==================== LEGS (Hip + Knee Articulation) ====================
  const legSpread = 0.2 * bulk;
  const makeLeg = (side: -1 | 1): { leg: THREE.Group; shinGroup: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * legSpread, 0.92, 0);

    // Brutus asymmetric fight pants: right leg red, left leg orange!
    const thighMat =
      heroId === 'brutus'
        ? side === -1
          ? makeFabricMat(0xdc2626, 0.7)
          : makeFabricMat(0xea580c, 0.7)
        : secondaryMat;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.118 * bulk, 0.32, 8, 16), thighMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    // Dan's thigh holster on left leg
    if (heroId === 'dan' && side === 1) {
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.12), darkMetalMat);
      holster.position.set(0.11, -0.22, 0.02);
      leg.add(holster);
    }

    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.44, 0);
    leg.add(shinGroup);

    // Distinct knee guards matching reference art
    if (heroId === 'vlad') {
      const flameKnee = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.19, 5), makeGlowMat(0xe11d48, 0.9));
      flameKnee.position.set(0, 0.04, 0.095);
      shinGroup.add(flameKnee);
    } else if (heroId === 'dan' && side === -1) {
      const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), metalMat);
      kneePad.position.set(0, 0.02, 0.095);
      shinGroup.add(kneePad);
    } else if (heroId === 'longshot' && side === -1) {
      const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.08), darkMetalMat);
      kneePad.position.set(0, 0.02, 0.095);
      shinGroup.add(kneePad);
    }

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.104 * bulk, 0.28, 8, 16),
      heroId === 'slimer' ? makeArmorMat(0xf59e0b, 0.45, 0.1) : thighMat
    );
    shin.position.y = -0.22;
    shin.castShadow = true;
    shinGroup.add(shin);

    // Slimer green toxic slime splatter blobs on legs
    if (heroId === 'slimer') {
      const splat = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 8),
        makeArmorMat(0x22c55e, 0.2, 0.1)
      );
      splat.scale.set(1.0, 1.3, 0.45);
      splat.position.set(side * 0.06, -0.05, 0.1);
      shinGroup.add(splat);
    }

    // Brutus heavy iron ankle shackle cuff on left leg
    if (heroId === 'brutus' && side === 1) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.2, 16), darkMetalMat);
      cuff.position.set(0, -0.28, 0);
      shinGroup.add(cuff);
    }

    // Hero-matched boots / feet
    if (heroId === 'brutus') {
      const tapeMat = makeFabricMat(0xe2e8f0, 0.85);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.34), skinMat);
      foot.position.set(0, -0.44, 0.08);
      shinGroup.add(foot);
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 14), tapeMat);
      wrap.position.set(0, -0.37, 0);
      shinGroup.add(wrap);
    } else if (heroId === 'dan') {
      const boot = buildBoot(darkMetalMat, darkMetalMat, metalMat, 1.0, true);
      boot.position.y = -0.48;
      shinGroup.add(boot);
    } else if (heroId === 'vlad') {
      const boot = buildBoot(primaryMat, darkMetalMat, makeArmorMat(0xfacc15, 0.28, 0.4), 1.02);
      boot.position.y = -0.48;
      shinGroup.add(boot);
    } else if (heroId === 'longshot') {
      const boot = buildBoot(darkMetalMat, darkMetalMat, makeArmorMat(0xf59e0b, 0.28, 0.35), 1.04);
      boot.position.y = -0.48;
      shinGroup.add(boot);
    } else if (heroId === 'slimer') {
      const teal = makeArmorMat(0x10b981, 0.35, 0.15);
      const boot = buildBoot(teal, darkMetalMat, darkMetalMat, 1.12);
      boot.position.y = -0.48;
      shinGroup.add(boot);
    } else {
      // Baron Voodoo: dark dress boots with white spats
      const boot = buildBoot(darkMetalMat, darkMetalMat, makeFabricMat(0xf8fafc, 0.7), 1.02);
      boot.position.y = -0.48;
      shinGroup.add(boot);
    }

    return { leg, shinGroup };
  };

  const L = makeLeg(-1);
  const R = makeLeg(1);
  body.add(L.leg, R.leg);

  // ==================== TORSO ====================
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  body.add(torso);

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * bulk, 0.22 * bulk, 0.22, 18),
    heroId === 'brutus' ? makeFabricMat(0xea580c, 0.7) : secondaryMat
  );
  pelvis.position.y = 0.08;
  pelvis.castShadow = true;
  torso.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.25 * bulk, 0.038 * bulk, 10, 26),
    heroId === 'brutus' ? makeFabricMat(0xea580c, 0.65) : darkMetalMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.14;
  torso.add(belt);

  // Signature belt buckles
  if (heroId === 'baron') {
    const skullBuckle = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), makeFabricMat(0xf8fafc, 0.4));
    skullBuckle.scale.set(1.0, 1.08, 0.65);
    skullBuckle.position.set(0, 0.14, 0.265);
    torso.add(skullBuckle);
  } else if (heroId === 'brutus') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.07), makeFabricMat(0xf8fafc, 0.75));
    tie.position.set(0, 0.04, 0.34);
    torso.add(tie);
  } else if (heroId === 'vlad') {
    const goldBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.05), accentMat);
    goldBuckle.position.set(0, 0.14, 0.255);
    torso.add(goldBuckle);
  }

  // Contoured muscular / jacket torso
  const chestPts = [
    new THREE.Vector2(0.01, 0.12),
    new THREE.Vector2(0.21 * bulk, 0.14),
    new THREE.Vector2(0.285 * bulk, 0.38),
    new THREE.Vector2(0.38 * bulk, 0.64),
    new THREE.Vector2(0.32 * bulk, 0.79),
    new THREE.Vector2(0.14 * bulk, 0.85),
    new THREE.Vector2(0.01, 0.85),
  ];
  const chestGeo = new THREE.LatheGeometry(chestPts, 22);
  chestGeo.scale(1.06, 1.0, 0.72);
  const chest = new THREE.Mesh(chestGeo, heroId === 'baron' ? skinMat : primaryMat);
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Hero-specific chest outfits & details
  if (heroId === 'dan') {
    // Open black undershirt beneath Dan's sculpted red jacket
    const shirtGeo = new THREE.CapsuleGeometry(0.145, 0.44, 6, 12);
    shirtGeo.scale(1.0, 1.0, 0.72);
    const shirt = new THREE.Mesh(shirtGeo, darkMetalMat);
    shirt.position.set(0, 0.48, 0.14);
    torso.add(shirt);
    // Dog-tag chain & gleaming silver tag
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.011, 6, 18, Math.PI), metalMat);
    chain.rotation.x = Math.PI * 0.46;
    chain.rotation.z = Math.PI;
    chain.position.set(0, 0.76, 0.18);
    torso.add(chain);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 0.012), metalMat);
    tag.position.set(0, 0.62, 0.255);
    torso.add(tag);
    // Sculpted beveled red jacket lapels
    const lapelShape = new THREE.Shape();
    lapelShape.moveTo(-0.07, -0.2);
    lapelShape.lineTo(0.06, -0.18);
    lapelShape.lineTo(0.09, 0.16);
    lapelShape.quadraticCurveTo(0, 0.22, -0.07, 0.14);
    lapelShape.closePath();
    const lapelGeo = extrudeBevel(lapelShape, 0.045, 0.018);
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(lapelGeo, primaryMat);
      lapel.position.set(s * 0.17, 0.58, 0.21);
      lapel.rotation.set(0, s * 0.22, s * 0.24);
      torso.add(lapel);
    }
    // Signature "#10" jersey badge on Dan's back
    const backNumTex = createBackNumberTexture('#b91c1c', '10', '#ffffff', '#facc15');
    const backBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshStandardMaterial({ map: backNumTex, roughness: 0.45 })
    );
    backBadge.rotation.y = Math.PI;
    backBadge.position.set(0, 0.54, -0.275);
    torso.add(backBadge);
    // Diagonal back sword strap & sculpted hilt
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.76, 0.5), darkMetalMat);
    strap.rotation.z = 0.68;
    strap.position.set(0, 0.5, 0);
    torso.add(strap);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.44, 12), metalMat);
    hilt.rotation.z = -0.68;
    hilt.position.set(0.32, 0.92, -0.24);
    torso.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.065), makeArmorMat(0xfacc15, 0.22, 0.7));
    guard.rotation.z = -0.68;
    guard.position.set(0.22, 0.8, -0.24);
    torso.add(guard);
  } else if (heroId === 'vlad') {
    // Royal beveled crimson-pink trench lapels + gold trim + glowing red chest gem
    const vLapelShape = new THREE.Shape();
    vLapelShape.moveTo(-0.075, -0.24);
    vLapelShape.lineTo(0.075, -0.18);
    vLapelShape.lineTo(0.1, 0.22);
    vLapelShape.lineTo(-0.06, 0.16);
    vLapelShape.closePath();
    const vLapelGeo = extrudeBevel(vLapelShape, 0.04, 0.016);
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(vLapelGeo, makeGlowMat(0xe11d48, 0.68));
      lapel.position.set(s * 0.16, 0.58, 0.23);
      lapel.rotation.set(-0.08, s * 0.26, s * 0.24);
      torso.add(lapel);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.078, 0), makeGlowMat(0xf43f5e, 2.0));
    gem.position.set(0, 0.61, 0.295);
    torso.add(gem);
    const gemRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 8, 18), makeArmorMat(0xfacc15, 0.2, 0.75));
    gemRing.position.set(0, 0.61, 0.285);
    torso.add(gemRing);
    const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.028, 8, 22), makeArmorMat(0xfacc15, 0.2, 0.7));
    goldCollar.rotation.x = Math.PI / 2;
    goldCollar.position.y = 0.8;
    torso.add(goldCollar);
  } else if (heroId === 'longshot') {
    // Gold pirate sash trim + sculpted ammo pouches across waist
    for (let i = -1; i <= 1; i++) {
      const pouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.07, 4, 10), darkMetalMat);
      pouch.position.set(i * 0.18, 0.15, 0.23);
      torso.add(pouch);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.025), makeArmorMat(0xf59e0b, 0.25, 0.8));
      clasp.position.set(i * 0.18, 0.18, 0.28);
      torso.add(clasp);
    }
    // Thick layered fluffy white fur shoulder mantle
    const furMat = makeFabricMat(0xe5e7eb, 0.96);
    const fur = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.15, 10, 22), furMat);
    fur.rotation.x = Math.PI / 2 - 0.16;
    fur.position.set(0, 0.78, -0.02);
    fur.castShadow = true;
    torso.add(fur);
    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), furMat);
      tuft.position.set(i * 0.16, 0.77 + Math.cos(i) * 0.03, -0.18 + Math.abs(i) * 0.05);
      torso.add(tuft);
    }
  } else if (heroId === 'slimer') {
    // Ribbed orange diagonal hazard zipper strap + valve + glowing green slime splatters
    const zipStrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.62, 6, 10), makeArmorMat(0xea580c, 0.36, 0.12));
    zipStrap.rotation.z = 0.42;
    zipStrap.position.set(0, 0.47, 0.275);
    torso.add(zipStrap);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.07, 16), darkMetalMat);
    valve.rotation.x = Math.PI / 2;
    valve.position.set(-0.14, 0.44, 0.275);
    torso.add(valve);
    const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.052, 14), makeGlowMat(0x4ade80, 1.4));
    gauge.position.set(-0.14, 0.44, 0.312);
    torso.add(gauge);
    // "51" black biohazard patch on chest/side
    const patch51Tex = createBackNumberTexture('#0f172a', '51', '#facc15', '#22c55e');
    const patch51 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.22),
      new THREE.MeshStandardMaterial({ map: patch51Tex, roughness: 0.5 })
    );
    patch51.position.set(0.18, 0.56, 0.268);
    torso.add(patch51);
  } else if (heroId === 'baron') {
    // Sculpted beveled purple sleeveless coat panels with jagged neon-green trim
    const coatPanelShape = new THREE.Shape();
    coatPanelShape.moveTo(-0.08, -0.34);
    coatPanelShape.lineTo(0.09, -0.3);
    coatPanelShape.lineTo(0.1, 0.34);
    coatPanelShape.lineTo(-0.07, 0.32);
    coatPanelShape.closePath();
    const coatPanelGeo = extrudeBevel(coatPanelShape, 0.05, 0.018);
    for (const s of [-1, 1]) {
      const coatSide = new THREE.Mesh(coatPanelGeo, primaryMat);
      coatSide.position.set(s * 0.24, 0.46, 0.06);
      coatSide.rotation.y = s * -0.58;
      torso.add(coatSide);
      const neonEdge = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.62, 6, 8), makeGlowMat(0x4ade80, 1.9));
      neonEdge.position.set(s * 0.16, 0.46, 0.18);
      torso.add(neonEdge);
    }
    const backCoatGeo = extrudeBevel(makeCoatTailShape(0.54, 0.72, 0.88), 0.055, 0.02);
    const backCoat = new THREE.Mesh(backCoatGeo, primaryMat);
    backCoat.position.set(0, 0.34, -0.2);
    backCoat.rotation.x = 0.1;
    torso.add(backCoat);
    // Bone-teeth necklace cord
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 6, 18, Math.PI), darkMetalMat);
    cord.rotation.x = Math.PI * 0.46;
    cord.rotation.z = Math.PI;
    cord.position.set(0, 0.78, 0.16);
    torso.add(cord);
    for (let i = -2; i <= 2; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.092, 6), makeFabricMat(0xf8fafc, 0.48));
      tooth.rotation.x = Math.PI;
      tooth.position.set(i * 0.065, 0.68 + Math.abs(i) * 0.018, 0.23 - Math.abs(i) * 0.015);
      torso.add(tooth);
    }
  } else if (heroId === 'brutus') {
    // Sculpted rounded muscular pecs & abs + riveted curved iron stitch-plate scar
    const muscSkin = makeSkinMat(0xd4a482, 0.52);
    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), muscSkin);
      pec.scale.set(1.05, 0.82, 0.68);
      pec.position.set(s * 0.175, 0.56, 0.2);
      torso.add(pec);
    }
    for (let row = 0; row < 2; row++) {
      for (const s of [-1, 1]) {
        const ab = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), muscSkin);
        ab.scale.set(1.05, 0.88, 0.6);
        ab.position.set(s * 0.085, 0.36 - row * 0.125, 0.235);
        torso.add(ab);
      }
    }
    // Curved iron stitch-plate on left chest
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.036, 10),
      darkMetalMat
    );
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0.2, 0.54, 0.315);
    plate.rotation.z = 0.25;
    torso.add(plate);
    for (let i = -1; i <= 1; i++) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), metalMat);
      rivet.position.set(0.2 + i * 0.06, 0.54, 0.335);
      torso.add(rivet);
    }
    const scar = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.22, 4, 8), makeArmorMat(0x991b1b, 0.68, 0.0));
    scar.rotation.z = 0.45;
    scar.position.set(-0.27, 0.63, 0.255);
    torso.add(scar);
  }

  // ==================== HEAD & SIGNATURE HEADGEAR ====================
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.14, 14), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const eyelids: THREE.Mesh[] = [];
  const accents: THREE.Object3D[] = [];

  if (heroId === 'dan') {
    // Heroic sculpted square-jaw face + curved grin + swept spiky blonde hair
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.186, 22, 18), skinMat);
    face.scale.set(0.96, 1.06, 0.98);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.08, 6, 12), skinMat);
    jaw.rotation.z = Math.PI / 2;
    jaw.position.set(0, 0.135, 0.075);
    jaw.scale.set(1, 1.05, 0.88);
    head.add(jaw);
    addEyesAndBrows(head, skinHex, 0x3b82f6, 0xeab308, eyelids, 0.258, 0.184, 0.08);
    // Curved heroic smile
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.016, 8, 16, Math.PI),
      makeFabricMat(0xf8fafc, 0.28)
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, 0.18, 0.186);
    head.add(smile);
    const blonde = makeFabricMat(0xfde047, 0.5);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.206, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
      blonde
    );
    hairCap.position.set(0, 0.265, -0.005);
    head.add(hairCap);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 8), blonde);
      spike.position.set(i * 0.05, 0.43 - Math.abs(i) * 0.015, 0.065 - Math.abs(i) * 0.02);
      spike.rotation.x = 0.68;
      spike.rotation.z = -i * 0.2;
      head.add(spike);
    }
  } else if (heroId === 'vlad') {
    // Pale sculpted vampire head, red eyes, pointed ears, goatee & flowing layered silver hair
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.184, 22, 18), skinMat);
    face.scale.set(0.92, 1.09, 0.96);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    addEyesAndBrows(head, skinHex, 0xef4444, 0x94a3b8, eyelids, 0.255, 0.18, 0.24);
    const silverHair = makeFabricMat(0xe2e8f0, 0.42);
    const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 8), silverHair);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, 0.1, 0.178);
    head.add(goatee);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 8), skinMat);
      ear.rotation.z = -s * 1.15;
      ear.position.set(s * 0.21, 0.25, 0);
      head.add(ear);
    }
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      silverHair
    );
    hairTop.position.set(0, 0.265, -0.01);
    head.add(hairTop);
    // Flowing layered silver locks replacing flat box mane
    for (let i = -3; i <= 3; i++) {
      const lock = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.052 - Math.abs(i) * 0.004, 0.34 + (3 - Math.abs(i)) * 0.04, 6, 10),
        silverHair
      );
      lock.position.set(i * 0.058, 0.12 - Math.abs(i) * 0.015, -0.14 - (3 - Math.abs(i)) * 0.012);
      lock.rotation.x = 0.28 + Math.abs(i) * 0.03;
      lock.rotation.z = -i * 0.08;
      head.add(lock);
    }
  } else if (heroId === 'longshot') {
    // Pirate face, bushy sculpted mustache & beard, glowing gold cyber eyepatch & headset + tricorn hat
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.184, 20, 16), skinMat);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    addEyesAndBrows(head, skinHex, 0xfacc15, 0xe5e7eb, eyelids, 0.255, 0.184, 0.18);
    const whiteHair = makeFabricMat(0xf1f5f9, 0.9);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), whiteHair);
    beard.scale.set(1.16, 1.0, 0.92);
    beard.position.set(0, 0.115, 0.12);
    head.add(beard);
    for (const s of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.11, 6, 10), whiteHair);
      stache.rotation.z = Math.PI / 2 - s * 0.32;
      stache.position.set(s * 0.075, 0.185, 0.2);
      head.add(stache);
    }
    // Gold cyber eyepatch + glowing optic lens + headset boom
    const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.04, 14), makeArmorMat(0xf59e0b, 0.24, 0.8));
    patch.rotation.x = Math.PI / 2;
    patch.position.set(0.072, 0.255, 0.185);
    head.add(patch);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), makeGlowMat(0xfacc15, 1.8));
    lens.position.set(0.072, 0.255, 0.208);
    head.add(lens);
    const redBand = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.032, 8, 24), makeFabricMat(0xb91c1c, 0.65));
    redBand.rotation.x = Math.PI / 2;
    redBand.position.set(0, 0.34, 0.0);
    head.add(redBand);
    // Curved tricorn pirate hat with bold gold rim
    const hatMat = makeFabricMat(0x1e293b, 0.6);
    const hatTrim = makeArmorMat(0xf59e0b, 0.24, 0.65);
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.24, 12), hatMat);
    hatCrown.position.set(0, 0.48, -0.02);
    head.add(hatCrown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.36, 0.07, 3), hatMat);
    brim.rotation.y = Math.PI / 2;
    brim.position.set(0, 0.4, 0.04);
    head.add(brim);
    const goldEdge = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.026, 8, 3), hatTrim);
    goldEdge.rotation.x = Math.PI / 2;
    goldEdge.rotation.z = Math.PI / 2;
    goldEdge.position.set(0, 0.44, 0.04);
    head.add(goldEdge);
  } else if (heroId === 'slimer') {
    // Curved yellow hazmat DOME hood + translucent mint curved visor showing grinning green scientist face & glasses!
    const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.14, 12, 22), primaryMat);
    hood.position.set(0, 0.26, -0.02);
    hood.castShadow = true;
    head.add(hood);
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.036, 10, 22), darkMetalMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 0.05, 0);
    head.add(collarRing);
    const visorBezel = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.032, 10, 22), darkMetalMat);
    visorBezel.position.set(0, 0.255, 0.175);
    head.add(visorBezel);
    const innerHead = new THREE.Mesh(new THREE.SphereGeometry(0.162, 18, 16), makeGlowMat(0x10b981, 0.72));
    innerHead.position.set(0, 0.245, 0.11);
    head.add(innerHead);
    // Grinning green scientist eyes, smile & round glasses
    for (const s of [-1, 1]) {
      const glassRim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 16), darkMetalMat);
      glassRim.position.set(s * 0.058, 0.275, 0.24);
      head.add(glassRim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.046, 14), makeGlowMat(0xd9f99d, 0.85));
      lens.position.set(s * 0.058, 0.275, 0.236);
      head.add(lens);
    }
    const grin = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 14, Math.PI), makeFabricMat(0xf8fafc, 0.3));
    grin.rotation.z = Math.PI;
    grin.position.set(0, 0.195, 0.248);
    head.add(grin);
    const domeGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 20, 16, -Math.PI * 0.5, Math.PI, 0, Math.PI),
      new THREE.MeshPhysicalMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.36,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
      })
    );
    domeGlass.position.set(0, 0.255, 0.165);
    head.add(domeGlass);
  } else if (heroId === 'baron') {
    // Baron Voodoo: dark sculpted skin, dreadlocks, glowing translucent skull mask, black top hat w/ curved green feathers
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.184, 20, 16), skinMat);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    const dreadMat = makeFabricMat(0x1f2937, 0.88);
    for (let i = -3; i <= 3; i++) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.24, 6, 10), dreadMat);
      lock.position.set(i * 0.052, 0.16, -0.16 - (3 - Math.abs(i)) * 0.01);
      lock.rotation.x = 0.42;
      lock.rotation.z = -i * 0.06;
      head.add(lock);
    }
    const holoMask = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 18, 16, -Math.PI * 0.45, Math.PI * 0.9, 0.2, Math.PI * 0.72),
      new THREE.MeshPhysicalMaterial({
        color: 0x4ade80,
        emissive: 0x22c55e,
        emissiveIntensity: 1.35,
        transparent: true,
        opacity: 0.84,
        roughness: 0.12,
        clearcoat: 0.85,
      })
    );
    holoMask.position.set(0, 0.23, 0.055);
    head.add(holoMask);
    // Dark hollowed skull eye sockets over mask
    for (const s of [-1, 1]) {
      const sock = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), new THREE.MeshBasicMaterial({ color: 0x052e16 }));
      sock.position.set(s * 0.062, 0.255, 0.245);
      head.add(sock);
    }
    // Black top hat + skull band + glowing emerald feathers
    const topHatMat = makeFabricMat(0x0f172a, 0.7);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.036, 22), topHatMat);
    brim.position.set(0, 0.41, 0);
    head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.16, 0.31, 22), topHatMat);
    crown.position.set(0, 0.565, 0);
    head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.169, 0.169, 0.055, 22), makeGlowMat(0x4ade80, 1.5));
    band.position.set(0, 0.45, 0);
    head.add(band);
    const miniSkull = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), makeFabricMat(0xf8fafc, 0.4));
    miniSkull.position.set(0, 0.46, 0.17);
    head.add(miniSkull);
    for (let f = 0; f < 2; f++) {
      const feather = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.028, 0.26 - f * 0.05, 6, 8),
        makeGlowMat(f === 0 ? 0x4ade80 : 0x22c55e, 1.9)
      );
      feather.rotation.z = -0.45 - f * 0.25;
      feather.position.set(0.17 + f * 0.05, 0.63 - f * 0.03, -0.02);
      head.add(feather);
    }
  } else {
    // Brutus: Rounded sculpted iron gladiator cage mask with dark recessed slits & faint ember glow
    const mask = new THREE.Mesh(new THREE.CapsuleGeometry(0.172, 0.16, 10, 18), darkMetalMat);
    mask.position.set(0, 0.26, 0.01);
    head.add(mask);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.06), metalMat);
    ridge.position.set(0, 0.32, 0.01);
    head.add(ridge);
    for (const s of [-1, 1]) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.072, 0.036, 0.03),
        makeGlowMat(0xf97316, 0.9)
      );
      slit.position.set(s * 0.068, 0.285, 0.168);
      head.add(slit);
    }
    for (let i = -1; i <= 1; i++) {
      const grill = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.011, 0.085, 4, 6),
        metalMat
      );
      grill.position.set(i * 0.046, 0.175, 0.168);
      head.add(grill);
    }
  }

  // ==================== ARMS & FOREARMS ====================
  const shoulderX = 0.42 * bulk;
  const makeArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * shoulderX, 0.68, 0);

    const sleeveMat =
      heroId === 'brutus' || heroId === 'baron'
        ? skinMat
        : heroId === 'vlad'
        ? primaryMat
        : primaryMat;

    // Stylized shoulder pads / puffs
    if (heroId === 'vlad' || heroId === 'longshot') {
      const shPad = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        heroId === 'vlad' ? primaryMat : makeArmorMat(0xb91c1c, 0.4, 0.2)
      );
      shPad.rotation.z = -side * 0.4;
      shPad.position.set(side * 0.02, 0.05, 0);
      arm.add(shPad);
    } else if (heroId === 'slimer') {
      const shPad = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), primaryMat);
      shPad.position.set(side * 0.02, 0.04, 0);
      arm.add(shPad);
    }

    const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * bulk, 0.24, 8, 14), sleeveMat);
    bicep.position.set(side * 0.02, -0.22, 0);
    bicep.castShadow = true;
    arm.add(bicep);

    const forearm = new THREE.Group();
    forearm.position.set(side * 0.03, -0.35, 0.02);
    arm.add(forearm);

    const cuffMat =
      heroId === 'vlad'
        ? makeGlowMat(0xe11d48, 0.7)
        : heroId === 'slimer'
        ? darkMetalMat
        : heroId === 'brutus'
        ? skinMat
        : sleeveMat;

    const gauntlet = new THREE.Mesh(new THREE.CapsuleGeometry(0.096 * bulk, 0.24, 8, 14), cuffMat);
    gauntlet.position.set(0, -0.1, 0.14);
    gauntlet.rotation.x = -0.85;
    gauntlet.castShadow = true;
    forearm.add(gauntlet);

    // Brutus massive spiked iron shackles on both forearms (red spikes right, orange spikes left!)
    if (heroId === 'brutus') {
      const shackle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.22, 16), darkMetalMat);
      shackle.rotation.x = Math.PI / 2 - 0.85;
      shackle.position.set(0, -0.12, 0.16);
      forearm.add(shackle);
      const spikeMat = makeArmorMat(side === -1 ? 0xe11d48 : 0xf97316, 0.3, 0.2);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 6), spikeMat);
        sp.position.set(Math.cos(a) * 0.21, -0.1 + Math.sin(a) * 0.18, 0.16);
        sp.rotation.z = -a + Math.PI / 2;
        forearm.add(sp);
      }
    }

    const handMat =
      heroId === 'slimer'
        ? makeArmorMat(0x10b981, 0.35, 0.15)
        : heroId === 'longshot'
        ? makeArmorMat(0xf59e0b, 0.4, 0.2)
        : heroId === 'baron'
        ? darkMetalMat
        : skinMat;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082 * bulk, 14, 12), handMat);
    hand.position.set(0, -0.19, 0.29);
    forearm.add(hand);

    return { arm, forearm };
  };

  const LA = makeArm(-1);
  const RA = makeArm(1);
  torso.add(LA.arm, RA.arm);

  // ==================== SIGNATURE WEAPONS + MUZZLE FLASH ANCHOR ====================
  const builtWep = buildWeapon(heroId, metalMat, darkMetalMat, glowMat);
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.19, 0.3);
  weaponPivot.rotation.x = 0.06;
  weaponPivot.add(builtWep.group);
  RA.forearm.add(weaponPivot);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.02, builtWep.muzzleZ);
  weaponPivot.add(muzzleNode);

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  muzzleFlash.scale.set(0.9, 0.9, 2.2);
  muzzleFlash.position.set(0, 0.02, builtWep.muzzleZ + 0.08);
  muzzleFlash.visible = false;
  weaponPivot.add(muzzleFlash);

  // Dan wields dual laser blasters with independent recoil & muzzle flash!
  let offWeaponPivot: THREE.Group | null = null;
  let muzzleFlashL: THREE.Mesh | null = null;
  if (heroId === 'dan') {
    const offWep = buildWeapon('dan', metalMat, darkMetalMat, glowMat);
    offWeaponPivot = new THREE.Group();
    offWeaponPivot.position.set(0, -0.19, 0.3);
    offWeaponPivot.rotation.x = 0.06;
    offWeaponPivot.add(offWep.group);
    muzzleFlashL = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    muzzleFlashL.scale.set(0.9, 0.9, 2.2);
    muzzleFlashL.position.set(0, 0.02, offWep.muzzleZ + 0.08);
    muzzleFlashL.visible = false;
    offWeaponPivot.add(muzzleFlashL);
    LA.forearm.add(offWeaponPivot);
  }

  // ==================== BACKPACKS, WINGS, CAPES & SIGNATURE SILHOUETTES ====================
  let orbiters: THREE.Group | null = null;
  let wingsL: THREE.Group | null = null;
  let wingsR: THREE.Group | null = null;

  if (heroId === 'vlad') {
    // Long royal purple trench coat tail with gold trim
    const coatGeo = extrudeBevel(makeCoatTailShape(0.68, 0.94, 1.05), 0.04, 0.015);
    const coat = new THREE.Mesh(coatGeo, primaryMat);
    coat.position.set(0, -0.12, -0.22);
    coat.rotation.x = 0.16;
    torso.add(coat);

    // Huge mechanical-hinged crimson-pink bat wings!
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0xec4899,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.15,
    });
    const wGeo = extrudeBevel(makeBatWingShape(1.18, 0.92), 0.036, 0.014);

    wingsL = new THREE.Group();
    wingsL.position.set(-0.22, 0.72, -0.22);
    const mL = new THREE.Mesh(wGeo, wingMat);
    mL.scale.x = -1;
    mL.position.set(-0.56, 0.22, 0);
    wingsL.add(mL);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.65, 10), primaryMat);
    armL.rotation.z = 0.7;
    armL.position.set(-0.32, 0.42, 0.02);
    wingsL.add(armL);
    torso.add(wingsL);

    wingsR = new THREE.Group();
    wingsR.position.set(0.22, 0.72, -0.22);
    const mR = new THREE.Mesh(wGeo, wingMat);
    mR.position.set(0.56, 0.22, 0);
    wingsR.add(mR);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.65, 10), primaryMat);
    armR.rotation.z = -0.7;
    armR.position.set(0.32, 0.42, 0.02);
    wingsR.add(armR);
    torso.add(wingsR);
  } else if (heroId === 'longshot') {
    // Sweeping fluffy white fur back cape + dark gold-trimmed pirate coat tails
    const capeGeo = extrudeBevel(makeCapeShape(0.82, 1.15, 1.48), 0.06, 0.025);
    const cape = new THREE.Mesh(capeGeo, makeFabricMat(0xe5e7eb, 0.96));
    cape.position.set(0, 0.04, -0.3);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    torso.add(cape);
    accents.push(cape);
  } else if (heroId === 'slimer') {
    // Pressurized glowing green slime tank on back + grey breathing hose wrapping around collar
    const tank = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.19, 0.4, 10, 18),
      makeGlowMat(0x22c55e, 1.45)
    );
    tank.position.set(0, 0.54, -0.34);
    torso.add(tank);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.08, 16), darkMetalMat);
    cap.position.set(0, 0.76, -0.34);
    torso.add(cap);
    const hose = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, 0.72, -0.28),
          new THREE.Vector3(-0.34, 0.76, 0.04),
          new THREE.Vector3(0, 0.78, 0.25),
          new THREE.Vector3(0.34, 0.76, 0.04),
        ]),
        18,
        0.045,
        10,
        false
      ),
      darkMetalMat
    );
    torso.add(hose);
  } else if (heroId === 'baron') {
    // Floating neon-green spirit aura wisps orbiting Baron Voodoo
    orbiters = new THREE.Group();
    orbiters.position.set(0, 0.85, -0.24);
    torso.add(orbiters);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), makeGlowMat(0x4ade80, 2.0));
      wisp.position.set(Math.cos(a) * 0.65, Math.sin(a) * 0.45, 0);
      orbiters.add(wisp);
    }
  }

  root.scale.setScalar(spec.heightScale);
  const baseY = heroId === 'vlad' ? 0.12 : 0;
  body.position.y = baseY;

  return {
    root,
    body,
    torso,
    head,
    leftArm: LA.arm,
    rightArm: RA.arm,
    leftForearm: LA.forearm,
    rightForearm: RA.forearm,
    leftLeg: L.leg,
    rightLeg: R.leg,
    leftShin: L.shinGroup,
    rightShin: R.shinGroup,
    eyelids,
    muzzleNode,
    muzzleFlash,
    muzzleFlashL,
    weaponPivot,
    offWeaponPivot,
    accents,
    heroId,
    orbiters,
    wingsL,
    wingsR,
    spinnerBarrel: builtWep.spinner,
    armorMats,
    baseArmorColors,
    baseY,
    baseHeight: 2.32 * spec.heightScale,
    animSeed: Math.random() * 10,
    lastShotSide: 0,
  };
}

/**
 * Full real-time smooth-blended animation state machine for FRAGGO sculpted 3D heroes.
 */
export function animateFraggoHero3D(
  rig: SculptedHeroRig,
  t: number,
  state: HeroAnimState = 'idle',
  speedFactor = 1.0,
  dt = 0.016
): void {
  const tt = t + rig.animSeed;
  const freq = rig.heroId === 'brutus' ? 1.8 : rig.heroId === 'dan' ? 3.1 : 2.35;
  const s = Math.sin(tt * freq);
  const c = Math.cos(tt * freq * 0.58);
  const stepDt = Math.min(Math.max(dt, 0.001), 0.05);
  const damp = (curr: number, target: number, lambda: number) =>
    THREE.MathUtils.damp(curr, target, lambda, stepDt);

  if (rig.eyelids.length > 0) {
    const cycle = tt % 3.7;
    const blink = cycle > 3.56 ? Math.sin(((cycle - 3.56) / 0.14) * Math.PI) : 0;
    for (const lid of rig.eyelids) {
      lid.scale.y = 0.04 + blink * 1.1;
    }
  }

  // Target joint angles blended cleanly per frame so poses never snap
  let bodyY = rig.baseY;
  let torsoX = 0;
  let torsoY = 0;
  let torsoZ = 0;
  let headX = 0;
  let headY = 0;
  let lArmX = -0.2;
  let lArmY = 0;
  let lArmZ = 0;
  let rArmX = -0.3;
  let rArmY = 0;
  let rArmZ = 0;
  let lForeX = 0;
  let rForeX = 0;
  let rForeY = 0;
  let lLegX = -0.04;
  let lLegZ = 0.055;
  let rLegX = 0.05;
  let rLegZ = -0.055;
  let lShinX = 0;
  let rShinX = 0;
  let wepZ = 0.3;
  let wepRX = 0.06;
  let wepRY = 0;
  let wepRZ = 0;
  let offWepZ = 0.3;
  let blendRate = 12;

  if (state === 'victory') {
    const hop = Math.abs(Math.sin(t * 4.5)) * 0.22;
    bodyY = rig.baseY + hop;
    torsoX = -0.07;
    torsoY = Math.sin(t * 2.8) * 0.24;
    rArmX = -2.15 + Math.sin(t * 7.2) * 0.26;
    rArmZ = 0.15;
    lArmX = -1.55 + Math.cos(t * 6.4) * 0.28;
    lArmZ = -0.2;
    headX = -0.14;
    headY = Math.sin(t * 2.4) * 0.2;
    lLegX = Math.sin(t * 4.5) * 0.22;
    rLegX = -Math.sin(t * 4.5) * 0.22;
    lShinX = Math.max(0, -Math.sin(t * 4.5)) * 0.32;
    rShinX = Math.max(0, Math.sin(t * 4.5)) * 0.32;
  } else if (state === 'defeat') {
    bodyY = rig.baseY - 0.18;
    torsoX = 0.42;
    torsoY = Math.sin(t * 1.4) * 0.08;
    headX = 0.36;
    headY = Math.sin(t * 1.1) * 0.12;
    lArmX = 0.15;
    lArmZ = -0.12;
    rArmX = 0.22;
    rArmZ = 0.1;
    lLegX = -0.45;
    rLegX = -0.35;
    lShinX = 0.85;
    rShinX = 0.72;
    blendRate = 7;
  } else if (state === 'inspect') {
    bodyY = rig.baseY + Math.sin(tt * 2.0) * 0.025;
    torsoX = 0.04;
    torsoY = -0.22 + Math.sin(t * 1.3) * 0.16;
    headX = 0.14;
    headY = -0.22 + Math.sin(t * 1.3) * 0.1;
    rArmX = -0.88;
    rArmY = -0.26;
    rArmZ = -0.18;
    rForeX = -0.35 + Math.sin(t * 1.9) * 0.12;
    rForeY = 0.28;
    lArmX = -0.62;
    lArmY = 0.3;
    lArmZ = 0.15;
    wepRX = 0.18;
    wepRY = 0.5 + Math.sin(t * 2.1) * 0.35;
    wepRZ = -0.25;
    blendRate = 9;
  } else if (state === 'jump') {
    bodyY = rig.baseY + 0.06;
    torsoX = -0.12;
    headX = 0.08;
    lLegX = -0.58;
    rLegX = 0.28;
    lShinX = 0.68;
    rShinX = 0.42;
    rArmX = -0.82;
    lArmX = -0.65;
    blendRate = 14;
  } else if (state === 'fall') {
    bodyY = rig.baseY + 0.04;
    torsoX = 0.14;
    headX = 0.16;
    lLegX = -0.25;
    rLegX = 0.15;
    lShinX = 0.35;
    rShinX = 0.5;
    rArmX = -0.95 + Math.sin(t * 8) * 0.08;
    rArmZ = 0.22;
    lArmX = -0.95 - Math.sin(t * 8) * 0.08;
    lArmZ = -0.22;
    blendRate = 12;
  } else if (state === 'reload') {
    const cyc = Math.sin(t * 7.5);
    bodyY = rig.baseY - 0.04;
    torsoX = 0.12;
    torsoY = 0.18;
    headX = 0.18;
    rArmX = -0.78 + cyc * 0.08;
    rArmY = -0.26;
    lArmX = -0.88 - cyc * 0.18;
    lArmY = 0.36;
    lForeX = -0.35 + cyc * 0.2;
    wepRX = 0.45;
    wepRZ = 0.32;
    blendRate = 12;
  } else if (state === 'run') {
    const runT = t * (9.5 * Math.max(0.45, speedFactor));
    const swing = Math.sin(runT);
    bodyY = rig.baseY + Math.abs(Math.cos(runT)) * 0.11;
    torsoX = 0.16;
    torsoY = -swing * 0.12;
    headX = -0.1;
    headY = swing * 0.06;
    lLegX = swing * 0.65;
    rLegX = -swing * 0.65;
    lLegZ = 0.03;
    rLegZ = -0.03;
    lShinX = Math.max(0, -swing) * 0.55;
    rShinX = Math.max(0, swing) * 0.55;
    rArmX = -0.55 + swing * 0.16;
    lArmX = -0.32 - swing * 0.48;
    blendRate = 16;
  } else if (state === 'shoot') {
    const kickR = Math.abs(Math.sin(t * 26));
    const kickL = rig.heroId === 'dan' ? Math.abs(Math.cos(t * 26)) : 0;
    bodyY = rig.baseY + 0.02;
    torsoX = -0.08 * kickR;
    torsoY = -0.06;
    headX = 0.02;
    headY = 0.04;
    rArmX = -0.54 - kickR * 0.2;
    lArmX = rig.heroId === 'dan' ? -0.54 - kickL * 0.2 : -0.42 - kickR * 0.1;
    wepZ = 0.3 - kickR * 0.14;
    offWepZ = 0.3 - kickL * 0.14;
    lLegX = -0.1;
    rLegX = 0.1;
    blendRate = 22;
  } else if (state === 'ability') {
    bodyY = rig.baseY + 0.22 + Math.sin(t * 9) * 0.06;
    torsoX = -0.16;
    torsoY = Math.sin(t * 5) * 0.14;
    headX = -0.12;
    rArmX = -1.38;
    rArmY = -0.15;
    rArmZ = 0.26;
    lArmX = -1.38;
    lArmY = 0.15;
    lArmZ = -0.26;
    lLegX = 0.22;
    rLegX = -0.18;
    blendRate = 16;
  } else if (state === 'hit') {
    bodyY = rig.baseY + 0.04;
    torsoX = -0.24;
    torsoY = 0.16;
    torsoZ = 0.08;
    headX = -0.18;
    headY = 0.18;
    rArmX = -0.2;
    rArmZ = 0.25;
    lArmX = -0.1;
    lArmZ = -0.22;
    blendRate = 20;
  } else {
    bodyY =
      rig.heroId === 'vlad'
        ? rig.baseY + Math.sin(tt * 2.2) * 0.12
        : rig.baseY + Math.abs(s) * 0.025;
    torsoX = 0.03 + s * 0.025;
    torsoY = c * 0.09;
    headX = Math.sin(tt * 0.85) * 0.05;
    headY = Math.sin(tt * 1.1) * 0.18;

    if (rig.heroId === 'dan') {
      rArmX = -0.32 + s * 0.06;
      lArmX = -0.36 - s * 0.06;
    } else if (rig.heroId === 'vlad' || rig.heroId === 'longshot') {
      rArmX = -0.4 + s * 0.03;
      lArmX = -0.18;
    } else if (rig.heroId === 'brutus') {
      rArmX = -0.42 + s * 0.05;
      rArmZ = 0.12;
      lArmX = -0.42 - s * 0.05;
      lArmZ = -0.12;
    } else {
      rArmX = -0.3 + s * 0.04;
      lArmX = -0.18 - s * 0.03;
    }
  }

  rig.body.position.y = damp(rig.body.position.y, bodyY, blendRate);
  rig.torso.rotation.x = damp(rig.torso.rotation.x, torsoX, blendRate);
  rig.torso.rotation.y = damp(rig.torso.rotation.y, torsoY, blendRate);
  rig.torso.rotation.z = damp(rig.torso.rotation.z, torsoZ, blendRate);
  rig.head.rotation.x = damp(rig.head.rotation.x, headX, blendRate);
  rig.head.rotation.y = damp(rig.head.rotation.y, headY, blendRate);

  rig.leftArm.rotation.x = damp(rig.leftArm.rotation.x, lArmX, blendRate);
  rig.leftArm.rotation.y = damp(rig.leftArm.rotation.y, lArmY, blendRate);
  rig.leftArm.rotation.z = damp(rig.leftArm.rotation.z, lArmZ, blendRate);
  rig.rightArm.rotation.x = damp(rig.rightArm.rotation.x, rArmX, blendRate);
  rig.rightArm.rotation.y = damp(rig.rightArm.rotation.y, rArmY, blendRate);
  rig.rightArm.rotation.z = damp(rig.rightArm.rotation.z, rArmZ, blendRate);
  rig.leftForearm.rotation.x = damp(rig.leftForearm.rotation.x, lForeX, blendRate);
  rig.rightForearm.rotation.x = damp(rig.rightForearm.rotation.x, rForeX, blendRate);
  rig.rightForearm.rotation.y = damp(rig.rightForearm.rotation.y, rForeY, blendRate);

  rig.leftLeg.rotation.x = damp(rig.leftLeg.rotation.x, lLegX, blendRate);
  rig.leftLeg.rotation.z = damp(rig.leftLeg.rotation.z, lLegZ, blendRate);
  rig.rightLeg.rotation.x = damp(rig.rightLeg.rotation.x, rLegX, blendRate);
  rig.rightLeg.rotation.z = damp(rig.rightLeg.rotation.z, rLegZ, blendRate);
  rig.leftShin.rotation.x = damp(rig.leftShin.rotation.x, lShinX, blendRate);
  rig.rightShin.rotation.x = damp(rig.rightShin.rotation.x, rShinX, blendRate);

  rig.weaponPivot.position.z = damp(rig.weaponPivot.position.z, wepZ, 24);
  rig.weaponPivot.rotation.x = damp(rig.weaponPivot.rotation.x, wepRX, blendRate);
  rig.weaponPivot.rotation.y = damp(rig.weaponPivot.rotation.y, wepRY, blendRate);
  rig.weaponPivot.rotation.z = damp(rig.weaponPivot.rotation.z, wepRZ, blendRate);
  if (rig.offWeaponPivot) {
    rig.offWeaponPivot.position.z = damp(rig.offWeaponPivot.position.z, offWepZ, 24);
  }

  // Orbiters (Baron Voodoo spirit wisps)
  if (rig.orbiters) {
    rig.orbiters.rotation.z = tt * (state === 'victory' || state === 'ability' ? 3.2 : 1.0);
    rig.orbiters.position.y = 0.85 + Math.sin(tt * 2.8) * 0.06;
  }

  // Vlad's crimson bat wings flap dynamically!
  if (rig.wingsL && rig.wingsR) {
    const fast = state === 'victory' || state === 'ability' || state === 'run' || state === 'jump' || state === 'fall';
    const flap = Math.sin(tt * (fast ? 6.0 : 2.2)) * (fast ? 0.38 : 0.14);
    rig.wingsL.rotation.y = 0.25 + flap;
    rig.wingsR.rotation.y = -0.25 - flap;
  }

  // Baron Voodoo's staff skull floats & rotates
  if (rig.spinnerBarrel && rig.heroId === 'baron') {
    rig.spinnerBarrel.rotation.y += stepDt * 2.4;
  }
}

export function setHeroHitFlash(rig: SculptedHeroRig, flashing: boolean): void {
  for (let i = 0; i < rig.armorMats.length; i++) {
    rig.armorMats[i].emissive.setHex(flashing ? 0xffffff : 0x000000);
    rig.armorMats[i].emissiveIntensity = flashing ? 0.65 : 0;
  }
}
