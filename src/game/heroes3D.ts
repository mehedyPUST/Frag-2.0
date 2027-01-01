import * as THREE from 'three';
import { getHeroById, type FraggoHeroId } from './roster';

export type HeroAnimState = 'idle' | 'run' | 'shoot' | 'inspect' | 'ability' | 'victory' | 'hit';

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
  weaponPivot: THREE.Group;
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
    // Open black undershirt beneath Dan's red jacket
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.22), darkMetalMat);
    shirt.position.set(0, 0.48, 0.17);
    torso.add(shirt);
    // Red jacket lapels
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.12), primaryMat);
      lapel.position.set(s * 0.17, 0.62, 0.2);
      lapel.rotation.z = s * 0.25;
      torso.add(lapel);
    }
    // Dog-tag & diagonal back sword hilt
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.74, 0.46), darkMetalMat);
    strap.rotation.z = 0.68;
    strap.position.set(0, 0.5, 0);
    torso.add(strap);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 12), metalMat);
    hilt.rotation.z = -0.68;
    hilt.position.set(0.32, 0.92, -0.24);
    torso.add(hilt);
  } else if (heroId === 'vlad') {
    // Royal crimson-pink lapels + gold trim + glowing red chest gem
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.09), makeGlowMat(0xe11d48, 0.65));
      lapel.position.set(s * 0.16, 0.58, 0.22);
      lapel.rotation.z = s * 0.26;
      torso.add(lapel);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), makeGlowMat(0xf43f5e, 1.8));
    gem.position.set(0, 0.6, 0.285);
    torso.add(gem);
    const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 22), makeArmorMat(0xfacc15, 0.22, 0.5));
    goldCollar.rotation.x = Math.PI / 2;
    goldCollar.position.y = 0.8;
    torso.add(goldCollar);
  } else if (heroId === 'longshot') {
    // Gold coat trim + ammo pouches across waist
    for (let i = -1; i <= 1; i++) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.1), darkMetalMat);
      pouch.position.set(i * 0.18, 0.14, 0.24);
      torso.add(pouch);
    }
    // Thick white fur shoulder mantle
    const furMat = makeFabricMat(0xe5e7eb, 0.95);
    const fur = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.15, 10, 20), furMat);
    fur.rotation.x = Math.PI / 2 - 0.15;
    fur.position.set(0, 0.78, -0.02);
    fur.castShadow = true;
    torso.add(fur);
  } else if (heroId === 'slimer') {
    // Orange vertical hazard strap + grey ribbed front valve
    const zipStrap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.68, 0.06), makeArmorMat(0xea580c, 0.4, 0.1));
    zipStrap.rotation.z = 0.42;
    zipStrap.position.set(0, 0.46, 0.29);
    torso.add(zipStrap);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14), darkMetalMat);
    valve.rotation.x = Math.PI / 2;
    valve.position.set(-0.14, 0.42, 0.28);
    torso.add(valve);
  } else if (heroId === 'baron') {
    // Open purple sleeveless coat flaps with neon-green trim + bone teeth necklace
    for (const s of [-1, 1]) {
      const coatSide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.34), primaryMat);
      coatSide.position.set(s * 0.24, 0.46, -0.04);
      torso.add(coatSide);
      const neonEdge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.68, 0.045), makeGlowMat(0x4ade80, 1.8));
      neonEdge.position.set(s * 0.16, 0.46, 0.15);
      torso.add(neonEdge);
    }
    const backCoat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.12), primaryMat);
    backCoat.position.set(0, 0.46, -0.18);
    torso.add(backCoat);
    for (let i = -1; i <= 1; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), makeFabricMat(0xf8fafc, 0.5));
      tooth.rotation.x = Math.PI;
      tooth.position.set(i * 0.065, 0.72, 0.22);
      torso.add(tooth);
    }
  } else if (heroId === 'brutus') {
    // Sculpted iron stitch-plate scar on Brutus's left chest + shoulder scar
    const stitchMat = darkMetalMat;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.04), stitchMat);
    plate.position.set(0.2, 0.54, 0.34);
    plate.rotation.y = 0.25;
    torso.add(plate);
    const ab1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.08), makeSkinMat(0xd4a482));
    ab1.position.set(0, 0.3, 0.26);
    torso.add(ab1);
    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.05), makeArmorMat(0x991b1b, 0.7, 0.0));
    scar.rotation.z = 0.45;
    scar.position.set(-0.28, 0.62, 0.26);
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
    // Heroic grinning face + spiky blonde hair
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16), skinMat);
    face.scale.set(0.96, 1.05, 0.98);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    addEyesAndBrows(head, skinHex, 0x3b82f6, 0xeab308, eyelids, 0.255, 0.184, 0.08);
    // Wide heroic smile
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.025), makeFabricMat(0xf8fafc, 0.3));
    smile.position.set(0, 0.165, 0.188);
    head.add(smile);
    const blonde = makeFabricMat(0xfde047, 0.55);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      blonde
    );
    hairCap.position.set(0, 0.26, 0);
    head.add(hairCap);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.2, 6), blonde);
      spike.position.set(i * 0.048, 0.43 - Math.abs(i) * 0.015, 0.06 - Math.abs(i) * 0.02);
      spike.rotation.x = 0.65;
      spike.rotation.z = -i * 0.18;
      head.add(spike);
    }
  } else if (heroId === 'vlad') {
    // Pale vampire head, red eyes, pointed ears, goatee & long swept silver-white hair
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.182, 20, 16), skinMat);
    face.scale.set(0.92, 1.08, 0.96);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    addEyesAndBrows(head, skinHex, 0xef4444, 0x94a3b8, eyelids, 0.252, 0.178, 0.22);
    const silverHair = makeFabricMat(0xdbeafe, 0.48);
    // Goatee
    const goatee = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.095, 0.04), silverHair);
    goatee.position.set(0, 0.11, 0.175);
    head.add(goatee);
    // Pointed vampire ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 6), skinMat);
      ear.rotation.z = -s * 1.15;
      ear.position.set(s * 0.21, 0.25, 0);
      head.add(ear);
    }
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      silverHair
    );
    hairTop.position.set(0, 0.26, -0.01);
    head.add(hairTop);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.2), silverHair);
    mane.position.set(0, 0.12, -0.14);
    head.add(mane);
  } else if (heroId === 'longshot') {
    // Pirate face, bushy white mustache & beard, glowing gold cyber eyepatch & tricorn hat!
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.184, 18, 14), skinMat);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    addEyesAndBrows(head, skinHex, 0xfacc15, 0xe5e7eb, eyelids, 0.255, 0.184, 0.18);
    const whiteHair = makeFabricMat(0xf1f5f9, 0.9);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), whiteHair);
    beard.scale.set(1.15, 1.0, 0.95);
    beard.position.set(0, 0.12, 0.12);
    head.add(beard);
    // Gold cyber eyepatch + headset
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.04), makeGlowMat(0xfacc15, 1.3));
    patch.position.set(0.072, 0.255, 0.19);
    head.add(patch);
    const redBand = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.032, 8, 22), makeFabricMat(0xb91c1c, 0.65));
    redBand.rotation.x = Math.PI / 2;
    redBand.position.set(0, 0.34, 0.0);
    head.add(redBand);
    // Tricorn pirate hat with bold gold trim
    const hatMat = makeFabricMat(0x1e293b, 0.65);
    const hatTrim = makeArmorMat(0xf59e0b, 0.28, 0.4);
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.24, 6), hatMat);
    hatCrown.position.set(0, 0.48, -0.02);
    head.add(hatCrown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.07, 3), hatMat);
    brim.rotation.y = Math.PI / 2;
    brim.position.set(0, 0.4, 0.04);
    head.add(brim);
    const goldEdge = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.026, 6, 3), hatTrim);
    goldEdge.rotation.x = Math.PI / 2;
    goldEdge.rotation.z = Math.PI / 2;
    goldEdge.position.set(0, 0.44, 0.04);
    head.add(goldEdge);
  } else if (heroId === 'slimer') {
    // Yellow hazmat hood with translucent greenish glass visor around glowing green face & glasses!
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.46), primaryMat);
    hood.position.set(0, 0.25, -0.04);
    hood.castShadow = true;
    head.add(hood);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.09), darkMetalMat);
    frame.position.set(0, 0.25, 0.17);
    head.add(frame);
    const innerHead = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), makeGlowMat(0x10b981, 0.85));
    innerHead.position.set(0, 0.24, 0.1);
    head.add(innerHead);
    // Round scientist glasses
    for (const s of [-1, 1]) {
      const glassRim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 16), darkMetalMat);
      glassRim.position.set(s * 0.058, 0.275, 0.24);
      head.add(glassRim);
    }
    const domeGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.36, 0.06),
      new THREE.MeshPhysicalMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.15,
      })
    );
    domeGlass.position.set(0, 0.25, 0.23);
    head.add(domeGlass);
  } else if (heroId === 'baron') {
    // Baron Voodoo: dark skin, dreadlocks, glowing translucent green skull mask, black top hat w/ green feathers
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.184, 18, 14), skinMat);
    face.position.set(0, 0.23, 0.02);
    head.add(face);
    // Dreadlocks trailing behind
    const dreadMat = makeFabricMat(0x1f2937, 0.88);
    for (let i = -2; i <= 2; i++) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.22, 6, 8), dreadMat);
      lock.position.set(i * 0.065, 0.18, -0.17);
      lock.rotation.x = 0.45;
      head.add(lock);
    }
    // Glowing green holo skull mask over front face
    const holoMask = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 16, 14, -Math.PI * 0.45, Math.PI * 0.9, 0.2, Math.PI * 0.72),
      new THREE.MeshPhysicalMaterial({
        color: 0x4ade80,
        emissive: 0x22c55e,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.82,
        roughness: 0.15,
      })
    );
    holoMask.position.set(0, 0.23, 0.055);
    head.add(holoMask);
    // Black top hat + skull emblem + bright green feather
    const topHatMat = makeFabricMat(0x0f172a, 0.72);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.036, 18), topHatMat);
    brim.position.set(0, 0.41, 0);
    head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.16, 0.3, 18), topHatMat);
    crown.position.set(0, 0.56, 0);
    head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.055, 18), makeGlowMat(0x4ade80, 1.4));
    band.position.set(0, 0.45, 0);
    head.add(band);
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 6), makeGlowMat(0x4ade80, 1.8));
    feather.rotation.z = -0.45;
    feather.position.set(0.18, 0.64, -0.02);
    head.add(feather);
  } else {
    // Brutus: Dark iron gladiator cage mask with recessed dark eyes & mouth bars
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.34, 14), darkMetalMat);
    mask.position.set(0, 0.23, 0.01);
    head.add(mask);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), darkMetalMat);
    dome.position.set(0, 0.38, 0.01);
    head.add(dome);
    for (const s of [-1, 1]) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.04, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x020617 })
      );
      slit.position.set(s * 0.068, 0.28, 0.17);
      head.add(slit);
    }
    for (let i = -1; i <= 1; i++) {
      const grill = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.09, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x020617 })
      );
      grill.position.set(i * 0.045, 0.16, 0.172);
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

  // Dan wields dual laser blasters!
  if (heroId === 'dan') {
    const offWep = buildWeapon('dan', metalMat, darkMetalMat, glowMat);
    offWep.group.position.set(0, -0.19, 0.3);
    offWep.group.rotation.x = 0.06;
    LA.forearm.add(offWep.group);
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
    weaponPivot,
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
  };
}

/**
 * Full real-time animation state machine for FRAGGO sculpted 3D heroes.
 */
export function animateFraggoHero3D(
  rig: SculptedHeroRig,
  t: number,
  state: HeroAnimState = 'idle',
  speedFactor = 1.0
): void {
  const tt = t + rig.animSeed;
  const freq = rig.heroId === 'brutus' ? 1.8 : rig.heroId === 'dan' ? 3.1 : 2.35;
  const s = Math.sin(tt * freq);
  const c = Math.cos(tt * freq * 0.58);

  if (rig.eyelids.length > 0) {
    const cycle = tt % 3.7;
    const blink = cycle > 3.56 ? Math.sin(((cycle - 3.56) / 0.14) * Math.PI) : 0;
    for (const lid of rig.eyelids) {
      lid.scale.y = 0.04 + blink * 1.1;
    }
  }

  rig.weaponPivot.position.z = 0.3;
  rig.weaponPivot.rotation.set(0.06, 0, 0);
  rig.leftShin.rotation.x = 0;
  rig.rightShin.rotation.x = 0;
  rig.leftForearm.rotation.x = 0;
  rig.rightForearm.rotation.x = 0;

  if (state === 'victory') {
    const hop = Math.abs(Math.sin(t * 4.5)) * 0.22;
    rig.body.position.y = rig.baseY + hop;
    rig.torso.rotation.set(-0.07, Math.sin(t * 2.8) * 0.24, 0);
    rig.rightArm.rotation.set(-2.15 + Math.sin(t * 7.2) * 0.26, 0, 0.15);
    rig.leftArm.rotation.set(-1.55 + Math.cos(t * 6.4) * 0.28, 0, -0.2);
    rig.head.rotation.set(-0.14, Math.sin(t * 2.4) * 0.2, 0);
    rig.leftLeg.rotation.set(Math.sin(t * 4.5) * 0.2, 0, 0.05);
    rig.rightLeg.rotation.set(-Math.sin(t * 4.5) * 0.2, 0, -0.05);
  } else if (state === 'inspect') {
    rig.body.position.y = rig.baseY + Math.sin(tt * 2.0) * 0.025;
    rig.torso.rotation.set(0.04, -0.22 + Math.sin(t * 1.3) * 0.16, 0);
    rig.head.rotation.set(0.16, -0.26 + Math.sin(t * 1.3) * 0.1, 0);
    rig.rightArm.rotation.set(-0.88, -0.26, -0.18);
    rig.rightForearm.rotation.set(-0.35 + Math.sin(t * 1.9) * 0.12, 0.28, 0);
    rig.leftArm.rotation.set(-0.62, 0.3, 0.15);
    rig.weaponPivot.rotation.set(0.18, 0.5 + Math.sin(t * 2.1) * 0.35, -0.25);
    rig.leftLeg.rotation.set(-0.04, 0, 0.06);
    rig.rightLeg.rotation.set(0.06, 0, -0.06);
  } else if (state === 'run') {
    const runT = t * (9.5 * Math.max(0.45, speedFactor));
    const swing = Math.sin(runT);
    rig.body.position.y = rig.baseY + Math.abs(Math.cos(runT)) * 0.11;
    rig.torso.rotation.set(0.16, -swing * 0.12, 0);
    rig.head.rotation.set(-0.1, swing * 0.06, 0);
    rig.leftLeg.rotation.set(swing * 0.65, 0, 0.03);
    rig.rightLeg.rotation.set(-swing * 0.65, 0, -0.03);
    rig.leftShin.rotation.x = Math.max(0, -swing) * 0.55;
    rig.rightShin.rotation.x = Math.max(0, swing) * 0.55;
    rig.rightArm.rotation.set(-0.55 + swing * 0.16, 0, 0);
    rig.leftArm.rotation.set(-0.32 - swing * 0.48, 0, 0);
  } else if (state === 'shoot') {
    const kick = Math.abs(Math.sin(t * 26));
    rig.body.position.y = rig.baseY + 0.02;
    rig.torso.rotation.set(-0.08 * kick, -0.06, 0);
    rig.head.rotation.set(0.02, 0.04, 0);
    rig.rightArm.rotation.set(-0.52 - kick * 0.18, 0, 0);
    rig.leftArm.rotation.set(-0.42 - kick * 0.1, 0, 0);
    rig.weaponPivot.position.z = 0.3 - kick * 0.12;
    rig.leftLeg.rotation.set(-0.1, 0, 0.06);
    rig.rightLeg.rotation.set(0.1, 0, -0.06);
  } else if (state === 'ability') {
    rig.body.position.y = rig.baseY + 0.18 + Math.sin(t * 9) * 0.06;
    rig.torso.rotation.set(-0.16, Math.sin(t * 5) * 0.12, 0);
    rig.head.rotation.set(-0.1, 0, 0);
    rig.rightArm.rotation.set(-1.35, -0.15, 0.25);
    rig.leftArm.rotation.set(-1.35, 0.15, -0.25);
    rig.leftLeg.rotation.set(0.2, 0, 0.08);
    rig.rightLeg.rotation.set(-0.18, 0, -0.08);
  } else if (state === 'hit') {
    rig.body.position.y = rig.baseY + 0.04;
    rig.torso.rotation.set(-0.22, 0.16, 0.08);
    rig.head.rotation.set(-0.16, 0.18, 0);
    rig.rightArm.rotation.set(-0.2, 0, 0.25);
    rig.leftArm.rotation.set(-0.1, 0, -0.22);
  } else {
    rig.body.position.y =
      rig.heroId === 'vlad'
        ? rig.baseY + Math.sin(tt * 2.2) * 0.12
        : rig.baseY + Math.abs(s) * 0.025;
    rig.torso.rotation.set(0.03 + s * 0.025, c * 0.09, 0);
    rig.head.rotation.set(Math.sin(tt * 0.85) * 0.05, Math.sin(tt * 1.1) * 0.18, 0);

    if (rig.heroId === 'dan') {
      rig.rightArm.rotation.set(-0.28 + s * 0.06, 0, 0);
      rig.leftArm.rotation.set(-0.34 - s * 0.06, 0, 0);
    } else if (rig.heroId === 'vlad' || rig.heroId === 'longshot') {
      rig.rightArm.rotation.set(-0.38 + s * 0.03, 0, 0);
      rig.leftArm.rotation.set(-0.16, 0, 0);
    } else {
      rig.rightArm.rotation.set(-0.28 + s * 0.04, 0, 0);
      rig.leftArm.rotation.set(-0.16 - s * 0.03, 0, 0);
    }
    rig.leftLeg.rotation.set(-0.05, 0, 0.055);
    rig.rightLeg.rotation.set(0.06, 0, -0.055);
  }

  // Orbiters (Baron Voodoo spirit wisps)
  if (rig.orbiters) {
    rig.orbiters.rotation.z = tt * (state === 'victory' || state === 'ability' ? 2.8 : 0.9);
    rig.orbiters.position.y = 0.85 + Math.sin(tt * 2.8) * 0.06;
  }

  // Vlad's crimson bat wings flap dynamically!
  if (rig.wingsL && rig.wingsR) {
    const fast = state === 'victory' || state === 'ability' || state === 'run';
    const flap = Math.sin(tt * (fast ? 5.6 : 2.2)) * (fast ? 0.36 : 0.14);
    rig.wingsL.rotation.y = 0.25 + flap;
    rig.wingsR.rotation.y = -0.25 - flap;
  }

  // Baron Voodoo's staff skull floats & rotates
  if (rig.spinnerBarrel && rig.heroId === 'baron') {
    rig.spinnerBarrel.rotation.y += 0.035;
  }
}

export function setHeroHitFlash(rig: SculptedHeroRig, flashing: boolean): void {
  for (let i = 0; i < rig.armorMats.length; i++) {
    rig.armorMats[i].emissive.setHex(flashing ? 0xffffff : 0x000000);
    rig.armorMats[i].emissiveIntensity = flashing ? 0.65 : 0;
  }
}
