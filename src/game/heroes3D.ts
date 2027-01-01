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

  // 1. Hex carbon-fiber weave (tactical undersuit)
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

  // 2. Machined armor seam & micro-grain bump map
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

function makeArmorMat(hex: number, rough = 0.24, metal = 0.3): THREE.MeshPhysicalMaterial {
  const maps = getSharedPbrMaps();
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: rough,
    metalness: metal,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    bumpMap: maps.armorBump,
    bumpScale: 0.012,
  });
}

function makeMetalMat(hex: number, rough = 0.19, metal = 0.94): THREE.MeshPhysicalMaterial {
  const maps = getSharedPbrMaps();
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: rough,
    metalness: metal,
    bumpMap: maps.brushedBump,
    bumpScale: 0.01,
    anisotropy: 0.72,
  });
}

function makeFabricMat(hex: number, rough = 0.74): THREE.MeshStandardMaterial {
  const maps = getSharedPbrMaps();
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: rough,
    metalness: 0.12,
    bumpMap: maps.carbonBump,
    bumpScale: 0.018,
  });
}

function makeSkinMat(hex: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.56,
    metalness: 0.04,
  });
}

function makeGlowMat(hex: number, intensity = 2.0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.1,
    metalness: 0.18,
  });
}

function makeVisorMat(hex: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x0b1224,
    emissive: hex,
    emissiveIntensity: 1.15,
    roughness: 0.05,
    metalness: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
}

function extrudeBevel(shape: THREE.Shape, depth: number, bevel = 0.022): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 12,
  });
  g.center();
  return g;
}

function makeWingShape(len: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(len * 0.45, h * 0.94, len, h);
  s.lineTo(len * 0.82, h * 0.3);
  s.quadraticCurveTo(len * 0.55, h * 0.18, len * 0.68, -h * 0.24);
  s.quadraticCurveTo(len * 0.35, -h * 0.1, 0, -h * 0.38);
  s.closePath();
  return s;
}

function makeCapeShape(topW: number, botW: number, len: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-topW / 2, 0);
  s.lineTo(topW / 2, 0);
  s.quadraticCurveTo(botW * 0.48, -len * 0.55, botW / 2, -len);
  s.quadraticCurveTo(0, -len * 0.86, -botW / 2, -len);
  s.quadraticCurveTo(-botW * 0.48, -len * 0.55, -topW / 2, 0);
  return s;
}

function buildBoot(
  primary: THREE.Material,
  dark: THREE.Material,
  accent: THREE.Material,
  glow: THREE.Material,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const sole = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.105 * scale, 0.185 * scale, 8, 16),
    dark
  );
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.04, 1, 0.52);
  sole.position.set(0, 0.062 * scale, 0.075 * scale);
  sole.castShadow = true;
  g.add(sole);

  const toeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.108 * scale, 18, 14),
    primary
  );
  toeCap.scale.set(1.02, 0.72, 1.18);
  toeCap.position.set(0, 0.092 * scale, 0.155 * scale);
  toeCap.castShadow = true;
  g.add(toeCap);

  const heelStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.12 * scale, 0.032 * scale, 0.04 * scale),
    glow
  );
  heelStrip.position.set(0, 0.075 * scale, -0.075 * scale);
  g.add(heelStrip);

  const ankle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.096 * scale, 0.118 * scale, 0.22 * scale, 18),
    primary
  );
  ankle.position.set(0, 0.19 * scale, -0.01 * scale);
  ankle.castShadow = true;
  g.add(ankle);

  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.104 * scale, 0.018 * scale, 10, 24),
    accent
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.set(0, 0.26 * scale, -0.008 * scale);
  g.add(trim);
  return g;
}

function buildWeapon(
  heroId: FraggoHeroId,
  metal: THREE.Material,
  dark: THREE.Material,
  primary: THREE.Material,
  accent: THREE.Material,
  glow: THREE.Material
): { group: THREE.Group; muzzleZ: number; spinner: THREE.Object3D | null } {
  const g = new THREE.Group();
  let muzzleZ = 0.62;
  let spinner: THREE.Object3D | null = null;

  if (heroId === 'vex' || heroId === 'nyx') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 8, 16), dark);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0, 0.17);
    g.add(body);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.32), primary);
    shroud.position.set(0, 0.03, 0.19);
    g.add(shroud);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.28), metal);
    topRail.position.set(0, 0.088, 0.17);
    g.add(topRail);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.26, 16), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.015, 0.44);
    g.add(barrel);
    const vent = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 8, 18), glow);
    vent.position.set(0, 0.015, 0.54);
    g.add(vent);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.018, 0.22), glow);
    strip.position.set(0, 0.052, 0.21);
    g.add(strip);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.17, 12), accent);
    grip.rotation.x = -0.28;
    grip.position.set(0, -0.095, 0.07);
    g.add(grip);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.075), metal);
    mag.rotation.x = 0.2;
    mag.position.set(0, -0.09, 0.24);
    g.add(mag);
    muzzleZ = 0.58;
  } else if (heroId === 'bastion') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.36, 20), primary);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, -0.05, 0.2);
    g.add(drum);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.48), dark);
    housing.position.set(0, 0.04, 0.2);
    g.add(housing);
    const barrelCluster = new THREE.Group();
    barrelCluster.position.set(0, 0.04, 0.56);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.6, 14), metal);
      brl.rotation.x = Math.PI / 2;
      brl.position.set(Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0);
      barrelCluster.add(brl);
    }
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 10, 24), accent);
    clamp.position.z = 0.16;
    barrelCluster.add(clamp);
    g.add(barrelCluster);
    spinner = barrelCluster;
    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.02, 10, 24), glow);
    muzzleRing.position.set(0, 0.04, 0.86);
    g.add(muzzleRing);
    muzzleZ = 0.9;
  } else if (heroId === 'torque') {
    // Arc-Rivet Carbine with glowing tesla rings
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.48), primary);
    body.position.set(0, 0.02, 0.22);
    g.add(body);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.5, 16), metal);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(0, 0.02, 0.58);
    g.add(rail);
    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.015, 10, 22), glow);
      coil.position.set(0, 0.02, 0.48 + i * 0.12);
      g.add(coil);
    }
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.18, 16), glow);
    canister.position.set(0, -0.1, 0.24);
    g.add(canister);
    muzzleZ = 0.84;
  } else if (heroId === 'kestrel' || heroId === 'orion') {
    const stockShape = new THREE.Shape();
    stockShape.moveTo(-0.34, -0.06);
    stockShape.lineTo(0.28, -0.02);
    stockShape.lineTo(0.28, 0.09);
    stockShape.lineTo(-0.28, 0.07);
    stockShape.closePath();
    const stock = new THREE.Mesh(extrudeBevel(stockShape, 0.075, 0.014), primary);
    stock.rotation.y = Math.PI / 2;
    stock.position.set(0, 0, 0.12);
    g.add(stock);
    const railT = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.98), metal);
    railT.position.set(0, 0.048, 0.74);
    g.add(railT);
    const railB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.92), metal);
    railB.position.set(0, -0.02, 0.71);
    g.add(railB);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 12), glow);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.014, 0.72);
    g.add(core);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.3, 16), dark);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.12, 0.24);
    g.add(scope);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), glow);
    lens.position.set(0, 0.12, 0.392);
    g.add(lens);
    muzzleZ = 1.24;
  } else if (heroId === 'pyrox') {
    const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 8, 16), dark);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(0, 0, 0.25);
    g.add(frame);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), glow);
    core.position.set(0, 0.02, 0.28);
    g.add(core);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.08, 0.28, 18), primary);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.02, 0.56);
    g.add(nozzle);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.018, 10, 20), accent);
    ring.position.set(0, 0.02, 0.68);
    g.add(ring);
    muzzleZ = 0.74;
  } else {
    // Lyra: Bio-emitter healing carbine
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.4, 10, 18), primary);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.01, 0.24);
    g.add(body);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.06, 0.12, 16), accent);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.02, 0.44);
    g.add(collar);
    const emitter = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 12, 24), glow);
    emitter.position.set(0, 0.02, 0.58);
    g.add(emitter);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), glow);
    orb.position.set(0, 0.02, 0.58);
    g.add(orb);
    muzzleZ = 0.68;
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { group: g, muzzleZ, spinner };
}

function addStylizedFace(
  head: THREE.Group,
  skinHex: number,
  eyeColor: number,
  hairHex: number,
  eyelids: THREE.Mesh[],
  style: 'spiky' | 'bob' | 'goggles' | 'hood' | 'crown'
): void {
  const skinMat = makeSkinMat(skinHex);
  const hairMat = makeFabricMat(hairHex, 0.62);
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 });
  const irisMat = makeGlowMat(eyeColor, 1.35);
  const lidMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55 });

  // Slightly sculpted jaw/cheek face plate
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.182, 22, 18), skinMat);
  face.scale.set(0.95, 1.06, 0.98);
  face.position.set(0, 0.23, 0.02);
  face.castShadow = true;
  head.add(face);

  // Subtle nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.215, 0.205);
  head.add(nose);

  // Expressive eyes with iris highlights + animated blinking eyelids
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), scleraMat);
    eye.scale.set(1.0, 0.85, 0.6);
    eye.position.set(s * 0.068, 0.248, 0.182);
    head.add(eye);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), irisMat);
    iris.position.set(s * 0.068, 0.248, 0.203);
    head.add(iris);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.024), hairMat);
    brow.position.set(s * 0.072, 0.292, 0.184);
    brow.rotation.z = -s * 0.14;
    head.add(brow);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.052, 0.03), lidMat);
    lid.position.set(s * 0.068, 0.252, 0.2);
    lid.scale.y = 0.05;
    head.add(lid);
    eyelids.push(lid);
  }

  // Stylized sculpted hair / headgear
  if (style === 'spiky') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.202, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.position.set(0, 0.255, 0.0);
    head.add(cap);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.19, 6), hairMat);
      spike.position.set(i * 0.055, 0.44 - Math.abs(i) * 0.02, 0.02 - Math.abs(i) * 0.025);
      spike.rotation.x = 0.42;
      spike.rotation.z = -i * 0.24;
      head.add(spike);
    }
  } else if (style === 'bob') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.208, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    cap.position.set(0, 0.25, -0.02);
    head.add(cap);
    const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 8, 12), hairMat);
    pony.position.set(0, 0.24, -0.22);
    pony.rotation.x = 0.52;
    head.add(pony);
  } else if (style === 'goggles') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    cap.position.set(0, 0.25, -0.01);
    head.add(cap);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.022, 8, 24), makeMetalMat(0x1e293b));
    strap.rotation.x = Math.PI / 2 - 0.15;
    strap.position.set(0, 0.34, 0.01);
    head.add(strap);
    for (const s of [-1, 1]) {
      const gog = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.055, 16), makeMetalMat(0x475569));
      gog.rotation.x = Math.PI / 2;
      gog.position.set(s * 0.072, 0.355, 0.18);
      head.add(gog);
      const gls = new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), irisMat);
      gls.position.set(s * 0.072, 0.355, 0.21);
      head.add(gls);
    }
  }
}

/**
 * Builds an articulated, stylized AAA PBR 3D hero rig for FRAGGO.
 * Grounded cleanly at y = 0 (bottom-center pivot). Used in BOTH Lobby and Live Match.
 */
export function buildFraggoHero3D(
  heroId: FraggoHeroId,
  teamTint?: 'blue' | 'red'
): SculptedHeroRig {
  const spec = getHeroById(heroId);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Subtle team tint override in 4v4 combat for crisp readability
  const primaryHex = teamTint === 'red' ? 0xe11d48 : teamTint === 'blue' ? spec.primaryNum : spec.primaryNum;
  const emissiveHex = teamTint === 'red' ? 0xfb7185 : teamTint === 'blue' ? 0x38bdf8 : spec.emissiveNum;

  const primaryMat = makeArmorMat(primaryHex, 0.24, 0.32);
  const secondaryMat = makeFabricMat(spec.secondaryNum, 0.72);
  const accentMat = makeArmorMat(spec.accentNum, 0.22, 0.48);
  const metalMat = makeMetalMat(0x64748b, 0.18, 0.94);
  const darkMetalMat = makeMetalMat(0x1e293b, 0.32, 0.8);
  const glowMat = makeGlowMat(emissiveHex, 2.05);
  const visorMat = makeVisorMat(emissiveHex);

  const armorMats = [primaryMat, accentMat];
  const baseArmorColors = [primaryHex, spec.accentNum];

  const bulk =
    heroId === 'bastion'
      ? 1.34
      : heroId === 'pyrox'
      ? 1.15
      : heroId === 'torque'
      ? 1.08
      : heroId === 'lyra' || heroId === 'nyx'
      ? 0.92
      : 1.0;

  // ==================== LEGS (Hip + Knee Articulation) ====================
  const legSpread = 0.2 * bulk;
  const makeLeg = (side: -1 | 1): { leg: THREE.Group; shinGroup: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * legSpread, 0.92, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.116 * bulk, 0.32, 8, 16),
      secondaryMat
    );
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    const armorPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.13 * bulk, 0.24, 0.08 * bulk),
      primaryMat
    );
    armorPlate.position.set(side * 0.055 * bulk, -0.21, 0.04 * bulk);
    leg.add(armorPlate);

    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.44, 0);
    leg.add(shinGroup);

    const kneePad = new THREE.Mesh(
      new THREE.SphereGeometry(0.098 * bulk, 16, 12),
      accentMat
    );
    kneePad.scale.set(1.0, 0.85, 0.78);
    kneePad.position.set(0, 0, 0.088 * bulk);
    kneePad.castShadow = true;
    shinGroup.add(kneePad);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.102 * bulk, 0.28, 8, 16),
      primaryMat
    );
    shin.position.y = -0.22;
    shin.castShadow = true;
    shinGroup.add(shin);

    const boot = buildBoot(primaryMat, darkMetalMat, accentMat, glowMat, bulk);
    boot.position.y = -0.48;
    shinGroup.add(boot);

    return { leg, shinGroup };
  };

  const L = makeLeg(-1);
  const R = makeLeg(1);
  body.add(L.leg, R.leg);

  // ==================== TORSO (Contoured Lathe Cuirass + Armor Details) ====================
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  body.add(torso);

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * bulk, 0.21 * bulk, 0.22, 20),
    secondaryMat
  );
  pelvis.position.y = 0.08;
  pelvis.castShadow = true;
  torso.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.245 * bulk, 0.038 * bulk, 10, 28),
    darkMetalMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.14;
  torso.add(belt);

  // Belt utility pouches for grounded tactical silhouette
  for (const s of [-1, 1]) {
    const pouch = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * bulk, 0.11 * bulk, 0.085 * bulk),
      accentMat
    );
    pouch.position.set(s * 0.22 * bulk, 0.11, 0.12 * bulk);
    pouch.rotation.y = s * 0.65;
    torso.add(pouch);
  }

  const buckle = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.062 * bulk, 0),
    glowMat
  );
  buckle.scale.set(1.25, 0.9, 0.52);
  buckle.position.set(0, 0.14, 0.245 * bulk);
  torso.add(buckle);

  const chestPts = [
    new THREE.Vector2(0.01, 0.12),
    new THREE.Vector2(0.21 * bulk, 0.14),
    new THREE.Vector2(0.275 * bulk, 0.38),
    new THREE.Vector2(0.365 * bulk, 0.62),
    new THREE.Vector2(0.315 * bulk, 0.78),
    new THREE.Vector2(0.14 * bulk, 0.85),
    new THREE.Vector2(0.01, 0.85),
  ];
  const chestGeo = new THREE.LatheGeometry(chestPts, 24);
  chestGeo.scale(1.06, 1.0, 0.72);
  const chest = new THREE.Mesh(chestGeo, primaryMat);
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  const sternum = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16 * bulk, 0.22, 8, 16),
    accentMat
  );
  sternum.scale.set(1.12, 1.0, 0.45);
  sternum.position.set(0, 0.53, 0.23 * bulk);
  sternum.castShadow = true;
  torso.add(sternum);

  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.082 * bulk, 0.018, 10, 24),
    metalMat
  );
  coreRing.position.set(0, 0.55, 0.285 * bulk);
  torso.add(coreRing);

  const coreGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.07 * bulk, 18, 14),
    glowMat
  );
  coreGem.scale.set(1, 1, 0.52);
  coreGem.position.set(0, 0.55, 0.285 * bulk);
  torso.add(coreGem);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.175 * bulk, 0.036, 10, 24),
    darkMetalMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.82;
  torso.add(collar);

  // ==================== HEAD, EXPRESSIVE FACE & BLINKING EYES ====================
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.13, 16), secondaryMat);
  neck.position.y = 0.04;
  head.add(neck);

  const eyelids: THREE.Mesh[] = [];
  const accents: THREE.Object3D[] = [];

  if (heroId === 'vex') {
    addStylizedFace(head, 0xf1c29b, 0xfb923c, 0x1e293b, eyelids, 'spiky');
    const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.1), darkMetalMat);
    chinGuard.position.set(0, 0.145, 0.16);
    head.add(chinGuard);
    const fin = new THREE.Mesh(
      extrudeBevel(
        (() => {
          const s = new THREE.Shape();
          s.moveTo(-0.16, 0);
          s.quadraticCurveTo(0.04, 0.19, 0.2, 0.11);
          s.lineTo(0.14, 0);
          s.closePath();
          return s;
        })(),
        0.035,
        0.008
      ),
      primaryMat
    );
    fin.rotation.y = Math.PI / 2;
    fin.position.set(0, 0.45, -0.04);
    head.add(fin);
  } else if (heroId === 'lyra') {
    addStylizedFace(head, 0xe8b490, 0x34d399, 0x0f766e, eyelids, 'bob');
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 10, 32), glowMat);
    halo.rotation.x = Math.PI / 2 - 0.16;
    halo.position.set(0, 0.51, -0.02);
    head.add(halo);
    accents.push(halo);
  } else if (heroId === 'torque') {
    addStylizedFace(head, 0xd89f74, 0x22d3ee, 0x334155, eyelids, 'goggles');
    const headset = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14), accentMat);
    headset.rotation.z = Math.PI / 2;
    headset.position.set(0.19, 0.23, 0);
    head.add(headset);
  } else {
    // Full armored cyber helmets for Bastion-9, Kestrel, Pyrox, Nyx, Orion
    const skull = new THREE.Mesh(
      new THREE.SphereGeometry(heroId === 'bastion' ? 0.23 : 0.205, 24, 20),
      heroId === 'bastion' ? primaryMat : accentMat
    );
    skull.scale.set(0.97, 1.08, 1.06);
    skull.position.y = 0.235;
    skull.castShadow = true;
    head.add(skull);

    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(
        heroId === 'bastion' ? 0.228 : 0.203,
        20,
        14,
        -Math.PI * 0.36,
        Math.PI * 0.72,
        Math.PI * 0.3,
        Math.PI * 0.25
      ),
      visorMat
    );
    visor.scale.set(0.99, 1.06, 1.1);
    visor.position.set(0, 0.235, 0.014);
    head.add(visor);

    if (heroId === 'bastion') {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.42), accentMat);
      crest.position.set(0, 0.425, -0.02);
      head.add(crest);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.085, 16), darkMetalMat);
        ear.rotation.z = Math.PI / 2;
        ear.position.set(s * 0.225, 0.23, 0);
        head.add(ear);
      }
    } else if (heroId === 'kestrel') {
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
        primaryMat
      );
      hood.position.set(0, 0.24, -0.02);
      hood.scale.set(1.04, 1.08, 1.16);
      head.add(hood);
      const monocle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 10, 20), glowMat);
      monocle.position.set(0.085, 0.24, 0.215);
      head.add(monocle);
    } else if (heroId === 'pyrox') {
      for (const s of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.15, 0.34, 0.02),
          new THREE.Vector3(s * 0.24, 0.46, -0.03),
          new THREE.Vector3(s * 0.2, 0.59, -0.08),
        ]);
        head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.034, 10, false), accentMat));
      }
      const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.1, 12), darkMetalMat);
      mask.rotation.x = Math.PI / 2;
      mask.position.set(0, 0.145, 0.175);
      head.add(mask);
    } else if (heroId === 'nyx') {
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.24, 6), primaryMat);
        ear.position.set(s * 0.13, 0.45, -0.02);
        ear.rotation.z = -s * 0.24;
        head.add(ear);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), glowMat);
        inner.position.set(s * 0.13, 0.45, 0.016);
        inner.rotation.z = -s * 0.24;
        head.add(inner);
      }
    } else if (heroId === 'orion') {
      for (let i = -1; i <= 1; i++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.048, i === 0 ? 0.3 : 0.19, 6), glowMat);
        fin.position.set(i * 0.1, 0.49 - Math.abs(i) * 0.05, -0.02);
        fin.rotation.z = -i * 0.3;
        head.add(fin);
      }
    }
  }

  // ==================== ARMS & FOREARMS (Articulated Shoulder + Elbow) ====================
  const shoulderX = 0.42 * bulk;
  const makeArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * shoulderX, 0.68, 0);

    const pauldronScale = heroId === 'bastion' ? 1.38 : 1.0;
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.165 * bulk * pauldronScale, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      primaryMat
    );
    pauldron.scale.set(1.16, 1.0, 1.05);
    pauldron.rotation.z = -side * 0.36;
    pauldron.position.set(side * 0.02, 0.04, 0);
    pauldron.castShadow = true;
    arm.add(pauldron);

    const pauldronTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.158 * bulk * pauldronScale, 0.018, 8, 22),
      glowMat
    );
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = side * 0.36;
    pauldronTrim.position.set(side * 0.02, -0.01, 0);
    arm.add(pauldronTrim);

    const bicep = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.088 * bulk, 0.24, 8, 16),
      secondaryMat
    );
    bicep.position.set(side * 0.02, -0.22, 0);
    bicep.castShadow = true;
    arm.add(bicep);

    const forearm = new THREE.Group();
    forearm.position.set(side * 0.03, -0.35, 0.02);
    arm.add(forearm);

    const gauntlet = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.094 * bulk, 0.24, 8, 16),
      heroId === 'bastion' ? accentMat : primaryMat
    );
    gauntlet.position.set(0, -0.1, 0.14);
    gauntlet.rotation.x = -0.85;
    gauntlet.castShadow = true;
    forearm.add(gauntlet);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08 * bulk, 16, 12), darkMetalMat);
    hand.position.set(0, -0.19, 0.29);
    forearm.add(hand);

    return { arm, forearm };
  };

  const LA = makeArm(-1);
  const RA = makeArm(1);
  torso.add(LA.arm, RA.arm);

  // ==================== SIGNATURE WEAPONS + MUZZLE FLASH ANCHOR ====================
  const builtWep = buildWeapon(heroId, metalMat, darkMetalMat, primaryMat, accentMat, glowMat);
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

  if (heroId === 'vex' || heroId === 'nyx') {
    const offWep = buildWeapon(heroId, metalMat, darkMetalMat, primaryMat, accentMat, glowMat);
    offWep.group.position.set(0, -0.19, 0.3);
    offWep.group.rotation.x = 0.08;
    LA.forearm.add(offWep.group);
  }

  // ==================== BACKPACKS, SERVO ARMS, CAPES, WINGS & ORBITERS ====================
  let orbiters: THREE.Group | null = null;
  let wingsL: THREE.Group | null = null;
  let wingsR: THREE.Group | null = null;

  if (heroId === 'vex') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.19), darkMetalMat);
    pack.position.set(0, 0.54, -0.25);
    torso.add(pack);
    for (const s of [-1, 1]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.082, 0.25, 16), metalMat);
      nozzle.rotation.x = 0.35;
      nozzle.position.set(s * 0.16, 0.42, -0.32);
      torso.add(nozzle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.22, 12), glowMat);
      flame.rotation.x = Math.PI + 0.35;
      flame.position.set(s * 0.16, 0.25, -0.38);
      torso.add(flame);
      accents.push(flame);
    }
  } else if (heroId === 'bastion') {
    const shieldGen = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.58, 8), darkMetalMat);
    shieldGen.position.set(0, 0.56, -0.38);
    torso.add(shieldGen);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 10, 24), glowMat);
    arc.position.set(0, 0.62, -0.52);
    torso.add(arc);
    accents.push(arc);
  } else if (heroId === 'kestrel') {
    const capeGeo = extrudeBevel(makeCapeShape(0.64, 0.96, 1.38), 0.035, 0.015);
    const cape = new THREE.Mesh(capeGeo, makeFabricMat(spec.secondaryNum, 0.85));
    cape.position.set(0, 0.12, -0.28);
    cape.rotation.x = 0.2;
    cape.castShadow = true;
    torso.add(cape);
    accents.push(cape);
  } else if (heroId === 'torque') {
    // Dual articulated servo backpack arms + spinning holographic blueprint ring!
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.24), darkMetalMat);
    pack.position.set(0, 0.56, -0.28);
    torso.add(pack);
    for (const s of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.2, 0.68, -0.28),
        new THREE.Vector3(s * 0.48, 0.92, -0.18),
        new THREE.Vector3(s * 0.56, 0.88, 0.12),
      ]);
      const servo = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.036, 8, false), accentMat);
      torso.add(servo);
      const emitterTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), glowMat);
      emitterTip.position.set(s * 0.56, 0.88, 0.14);
      torso.add(emitterTip);
      accents.push(emitterTip);
    }
    orbiters = new THREE.Group();
    orbiters.position.set(0, 0.72, -0.44);
    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.02, 8, 36), glowMat);
    orbiters.add(holoRing);
    torso.add(orbiters);
  } else if (heroId === 'pyrox') {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.38, 10, 20), glowMat);
    tank.position.set(0, 0.58, -0.32);
    torso.add(tank);
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 8, 22), darkMetalMat);
    cage.rotation.x = Math.PI / 2;
    cage.position.set(0, 0.58, -0.32);
    torso.add(cage);
    const hose = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.16, 0.48, -0.32),
          new THREE.Vector3(0.45, 0.3, -0.15),
          new THREE.Vector3(0.44, 0.18, 0.2),
        ]),
        16,
        0.03,
        8,
        false
      ),
      accentMat
    );
    torso.add(hose);
  } else if (heroId === 'lyra') {
    orbiters = new THREE.Group();
    orbiters.position.set(0, 0.72, -0.25);
    torso.add(orbiters);
    for (const s of [-1, 1]) {
      const drone = new THREE.Group();
      drone.position.set(s * 0.64, 0.28, 0);
      drone.add(new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 10, 24), glowMat));
      drone.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), accentMat));
      orbiters.add(drone);
    }
  } else if (heroId === 'nyx') {
    const wGeo = extrudeBevel(makeWingShape(0.98, 0.8), 0.038, 0.014);
    wingsL = new THREE.Group();
    wingsL.position.set(-0.18, 0.68, -0.24);
    const mL = new THREE.Mesh(wGeo, glowMat);
    mL.scale.x = -1;
    mL.position.set(-0.48, 0.18, 0);
    wingsL.add(mL);
    torso.add(wingsL);

    wingsR = new THREE.Group();
    wingsR.position.set(0.18, 0.68, -0.24);
    const mR = new THREE.Mesh(wGeo, glowMat);
    mR.position.set(0.48, 0.18, 0);
    wingsR.add(mR);
    torso.add(wingsR);
  } else if (heroId === 'orion') {
    orbiters = new THREE.Group();
    orbiters.position.set(0, 0.74, -0.34);
    torso.add(orbiters);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), glowMat);
      prism.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.54, 0);
      orbiters.add(prism);
    }
  }

  root.scale.setScalar(spec.heightScale);
  const baseY = heroId === 'nyx' ? 0.18 : 0;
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
 * Full real-time animation state machine for FRAGGO sculpted 3D heroes:
 * idle (breathing + blinking), run (stride + knee bend), shoot (recoil + barrel spin),
 * inspect (weapon showcase), ability (power surge), victory (celebration), hit (flinch).
 */
export function animateFraggoHero3D(
  rig: SculptedHeroRig,
  t: number,
  state: HeroAnimState = 'idle',
  speedFactor = 1.0
): void {
  const tt = t + rig.animSeed;
  const freq = rig.heroId === 'bastion' ? 1.85 : rig.heroId === 'vex' ? 3.2 : 2.35;
  const s = Math.sin(tt * freq);
  const c = Math.cos(tt * freq * 0.58);

  // Subtle natural eye blinking (~once every 3.6s)
  if (rig.eyelids.length > 0) {
    const cycle = tt % 3.7;
    const blink = cycle > 3.56 ? Math.sin(((cycle - 3.56) / 0.14) * Math.PI) : 0;
    for (const lid of rig.eyelids) {
      lid.scale.y = 0.04 + blink * 1.1;
    }
  }

  // Defaults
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
    // Cinematic weapon inspection showcase
    rig.body.position.y = rig.baseY + Math.sin(tt * 2.0) * 0.025;
    rig.torso.rotation.set(0.04, -0.22 + Math.sin(t * 1.3) * 0.16, 0);
    rig.head.rotation.set(0.18, -0.28 + Math.sin(t * 1.3) * 0.1, 0);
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
    if (rig.spinnerBarrel) rig.spinnerBarrel.rotation.z += 0.38;
  } else if (state === 'ability') {
    rig.body.position.y = rig.baseY + 0.14 + Math.sin(t * 9) * 0.06;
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
    // Heroic breathing & weapon poise idle
    rig.body.position.y =
      rig.heroId === 'nyx'
        ? rig.baseY + Math.sin(tt * 2.2) * 0.11
        : rig.baseY + Math.abs(s) * 0.024;
    rig.torso.rotation.set(0.03 + s * 0.025, c * 0.09, 0);
    rig.head.rotation.set(Math.sin(tt * 0.85) * 0.05, Math.sin(tt * 1.1) * 0.18, 0);

    if (rig.heroId === 'vex' || rig.heroId === 'nyx') {
      rig.rightArm.rotation.set(-0.24 + s * 0.06, 0, 0);
      rig.leftArm.rotation.set(-0.3 - s * 0.06, 0, 0);
    } else if (rig.heroId === 'kestrel' || rig.heroId === 'orion') {
      rig.rightArm.rotation.set(-0.36 + s * 0.03, 0, 0);
      rig.leftArm.rotation.set(-0.14, 0, 0);
    } else {
      rig.rightArm.rotation.set(-0.28 + s * 0.04, 0, 0);
      rig.leftArm.rotation.set(-0.14 - s * 0.03, 0, 0);
    }
    rig.leftLeg.rotation.set(-0.05, 0, 0.055);
    rig.rightLeg.rotation.set(0.06, 0, -0.055);
  }

  // Orbiters (Lyra drones, Torque holo-blueprint ring, Orion prisms)
  if (rig.orbiters) {
    rig.orbiters.rotation.z = tt * (state === 'victory' || state === 'ability' ? 2.8 : 0.85);
    rig.orbiters.position.y = 0.74 + Math.sin(tt * 2.8) * 0.055;
  }

  // Jet / accent pulse
  if (rig.heroId === 'vex') {
    const jet = 0.85 + Math.sin(t * 22) * 0.25 + (state === 'run' || state === 'ability' ? 0.55 : 0);
    for (const a of rig.accents) a.scale.y = jet;
  }

  // Nyx holo-wings flap smoothly
  if (rig.wingsL && rig.wingsR) {
    const fast = state === 'victory' || state === 'ability' || state === 'run';
    const flap = Math.sin(tt * (fast ? 5.6 : 2.3)) * (fast ? 0.36 : 0.14);
    rig.wingsL.rotation.y = 0.25 + flap;
    rig.wingsR.rotation.y = -0.25 - flap;
  }

  // Idle slow spin for Bastion rotary barrel
  if (rig.spinnerBarrel && state !== 'shoot') {
    rig.spinnerBarrel.rotation.z += state === 'inspect' ? 0.04 : 0.005;
  }
}

export function setHeroHitFlash(rig: SculptedHeroRig, flashing: boolean): void {
  for (let i = 0; i < rig.armorMats.length; i++) {
    rig.armorMats[i].emissive.setHex(flashing ? 0xffffff : 0x000000);
    rig.armorMats[i].emissiveIntensity = flashing ? 0.65 : 0;
  }
}
