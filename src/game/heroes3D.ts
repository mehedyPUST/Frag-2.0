import * as THREE from 'three';
import { getHeroById, type FraggoHeroId } from './roster';
import { createOperatorTextures, type OperatorTextureLibrary } from './operatorTextures';
import { buildFragFourHero3D, isFragFourHero } from './fragFour3D';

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
  baseArmorEmissives: { color: number; intensity: number }[];
  baseY: number;
  baseHeight: number;
  animSeed: number;
  lastShotSide: number;
}

// ==================== SHARED HIGH-RES PROCEDURAL PBR TEXTURES ====================
let cachedOpTextures: OperatorTextureLibrary | null = null;
let cachedSkullPlateTex: THREE.CanvasTexture | null = null;

function getSharedTextures(): OperatorTextureLibrary {
  if (!cachedOpTextures) {
    cachedOpTextures = createOperatorTextures(4);
  }
  return cachedOpTextures;
}

function getSkullPlateTex(): THREE.CanvasTexture {
  if (cachedSkullPlateTex) return cachedSkullPlateTex;
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.fillStyle = '#991b1b';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = '#3f0808';
  sCtx.lineWidth = 10;
  sCtx.strokeRect(12, 12, 232, 232);
  // Subtle ceramic grain + rivets
  sCtx.fillStyle = '#cbd5e1';
  for (const [rx, ry] of [[28, 28], [228, 28], [28, 228], [228, 228]]) {
    sCtx.beginPath();
    sCtx.arc(rx, ry, 7, 0, Math.PI * 2);
    sCtx.fill();
  }
  // Stylized tactical skull emblem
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
  cachedSkullPlateTex = new THREE.CanvasTexture(sCanvas);
  cachedSkullPlateTex.colorSpace = THREE.SRGBColorSpace;
  return cachedSkullPlateTex;
}

// ==================== AAA SCULPTING HELPERS ====================
function makeSculptedLimb(
  profile: [number, number][],
  segments = 20,
  scaleX = 1,
  scaleZ = 1
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  if (scaleX !== 1 || scaleZ !== 1) geo.scale(scaleX, 1, scaleZ);
  geo.computeVertexNormals();
  return geo;
}

function makeBeveledPlate(
  points: [number, number][],
  depth: number,
  bevelSize = 0.008,
  bevelThickness = 0.008,
  bevelSegments = 2
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeRoundedBox(w: number, h: number, d: number, r = 0.01): THREE.ExtrudeGeometry {
  const hw = Math.max(0.002, w / 2 - r);
  const hh = Math.max(0.002, h / 2 - r);
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh - r);
  s.lineTo(hw, -hh - r);
  s.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  s.lineTo(hw + r, hh);
  s.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  s.lineTo(-hw, hh + r);
  s.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  s.lineTo(-hw - r, -hh);
  s.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.002, d - r * 0.6),
    bevelEnabled: true,
    bevelThickness: r * 0.3,
    bevelSize: r * 0.3,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeGlow(color: number, intensity = 2.0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.14,
    metalness: 0.1,
  });
}

function makePbrSet(
  tex: OperatorTextureLibrary,
  opts: {
    ceramicColor: number;
    ceramicAltColor: number;
    fabricColor: number;
    accentColor: number;
    leatherColor?: number;
    metalColor?: number;
    emissiveColor: number;
    skinColor: number;
  }
) {
  return {
    ceramic: new THREE.MeshPhysicalMaterial({
      color: opts.ceramicColor,
      map: tex.ceramic.map,
      normalMap: tex.ceramic.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tex.ceramic.roughnessMap,
      roughness: 0.38,
      metalness: 0.22,
      clearcoat: 0.56,
      clearcoatRoughness: 0.24,
    }),
    ceramicAlt: new THREE.MeshPhysicalMaterial({
      color: opts.ceramicAltColor,
      map: tex.ceramic.map,
      normalMap: tex.ceramic.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: tex.ceramic.roughnessMap,
      roughness: 0.42,
      metalness: 0.42,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
    }),
    fabric: new THREE.MeshPhysicalMaterial({
      color: opts.fabricColor,
      map: tex.ripstop.map,
      normalMap: tex.ripstop.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: tex.ripstop.roughnessMap,
      roughness: 0.88,
      metalness: 0.05,
      sheen: 0.42,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color(0x94a3b8),
    }),
    carbon: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex.carbon.map,
      normalMap: tex.carbon.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: tex.carbon.roughnessMap,
      roughness: 0.36,
      metalness: 0.25,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    }),
    metal: new THREE.MeshPhysicalMaterial({
      color: opts.metalColor ?? 0x4e5868,
      map: tex.metal.map,
      normalMap: tex.metal.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: tex.metal.roughnessMap,
      roughness: 0.24,
      metalness: 0.9,
      anisotropy: 0.6,
      clearcoat: 0.25,
    }),
    darkMetal: new THREE.MeshPhysicalMaterial({
      color: 0x1b2029,
      map: tex.metal.map,
      normalMap: tex.metal.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.36,
      metalness: 0.82,
    }),
    leather: new THREE.MeshPhysicalMaterial({
      color: opts.leatherColor ?? 0x523624,
      map: tex.leather.map,
      normalMap: tex.leather.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: tex.leather.roughnessMap,
      roughness: 0.7,
      metalness: 0.05,
      clearcoat: 0.16,
    }),
    accent: new THREE.MeshPhysicalMaterial({
      color: opts.accentColor,
      roughness: 0.32,
      metalness: 0.28,
      clearcoat: 0.58,
      clearcoatRoughness: 0.24,
    }),
    sole: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.soleTread.map,
      normalMap: tex.soleTread.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 0.9,
      metalness: 0.04,
    }),
    skin: new THREE.MeshPhysicalMaterial({
      color: opts.skinColor,
      roughness: 0.58,
      metalness: 0.02,
      clearcoat: 0.08,
      sheen: 0.24,
      sheenColor: new THREE.Color(0xf5c4a8),
    }),
    polymer: new THREE.MeshPhysicalMaterial({
      color: 0x1a1e26,
      roughness: 0.68,
      metalness: 0.08,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.06,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    emissive: makeGlow(opts.emissiveColor, 2.2),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xd4a84f,
      roughness: 0.24,
      metalness: 0.92,
    }),
    visor: new THREE.MeshPhysicalMaterial({
      color: 0x102a3d,
      map: tex.visorHud.map,
      emissive: new THREE.Color(opts.emissiveColor),
      emissiveMap: tex.visorHud.emissiveMap,
      emissiveIntensity: 1.45,
      roughness: 0.08,
      metalness: 0.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };
}

type HeroMats = ReturnType<typeof makePbrSet>;

// ==================== DETAILED EYES WITH BLINK EYELIDS ====================
function addDetailedEyes(
  head: THREE.Group,
  irisColor: number,
  spacing = 0.054,
  y = 0.115,
  z = 0.148,
  scale = 1.0,
  emissiveIris = false
): THREE.Mesh[] {
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f2ef, roughness: 0.12, clearcoat: 1.0 });
  const irisMat = emissiveIris
    ? new THREE.MeshBasicMaterial({ color: irisColor })
    : new THREE.MeshPhysicalMaterial({ color: irisColor, roughness: 0.08, clearcoat: 1.0 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x05070a });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });
  const eyelids: THREE.Mesh[] = [];

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.025 * scale, 14, 12), scleraMat);
    sclera.scale.set(1.15, 0.85, 0.55);
    sclera.position.set(side * spacing, y, z);
    head.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0155 * scale, 14), irisMat);
    iris.position.set(side * spacing, y, z + 0.0145 * scale);
    head.add(iris);

    if (!emissiveIris) {
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.008 * scale, 10), pupilMat);
      pupil.position.set(side * spacing, y, z + 0.0155 * scale);
      head.add(pupil);
    }

    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.0036 * scale, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(side * spacing - 0.005 * scale, y + 0.006 * scale, z + 0.0165 * scale);
    head.add(glint);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.056 * scale, 0.036 * scale, 0.02 * scale), lidMat);
    lid.position.set(side * spacing, y + 0.015 * scale, z + 0.011 * scale);
    lid.scale.y = 0.08;
    head.add(lid);
    eyelids.push(lid);
  }
  return eyelids;
}

// ==================== DETAILED ARTICULATED 5-FINGER GLOVED HAND ====================
function buildTacticalGlove(side: -1 | 1, mats: HeroMats, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(makeRoundedBox(0.052, 0.095, 0.082, 0.014), mats.leather);
  palm.position.set(0, -0.048, 0.006);
  g.add(palm);

  const knuckle = new THREE.Mesh(makeRoundedBox(0.024, 0.032, 0.074, 0.006), mats.carbon);
  knuckle.position.set(side * 0.022, -0.062, 0.006);
  g.add(knuckle);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.056), mats.accent);
  trim.position.set(side * 0.031, -0.042, 0.006);
  g.add(trim);

  const fSpecs = [
    { z: 0.03, len: 0.042, r: 0.011 },
    { z: 0.01, len: 0.048, r: 0.0115 },
    { z: -0.01, len: 0.044, r: 0.0108 },
    { z: -0.029, len: 0.036, r: 0.0096 },
  ];
  for (const f of fSpecs) {
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len, 5, 8), mats.polymer);
    seg.position.set(-side * 0.008, -0.102, f.z);
    seg.rotation.z = side * -0.24;
    g.add(seg);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.044, 5, 8), mats.leather);
  thumb.position.set(-side * 0.014, -0.07, 0.052);
  thumb.rotation.set(0.45, 0, side * -0.22);
  g.add(thumb);

  g.scale.setScalar(scale);
  return g;
}

// ==================== HIGH-DETAIL LUGGED COMBAT BOOT (BOTTOM AT local -0.12) ====================
function buildCombatBoot(mats: HeroMats, radiusScale = 1.0): THREE.Group {
  const boot = new THREE.Group();
  const s = radiusScale;

  const soleShape = makeBeveledPlate(
    [
      [-0.068 * s, -0.125 * s],
      [0.068 * s, -0.125 * s],
      [0.074 * s, 0.075 * s],
      [0.058 * s, 0.175 * s],
      [-0.058 * s, 0.175 * s],
      [-0.074 * s, 0.075 * s],
    ],
    0.03,
    0.005,
    0.005,
    2
  );
  soleShape.rotateX(Math.PI / 2);
  const sole = new THREE.Mesh(soleShape, mats.sole);
  sole.position.set(0, -0.10, 0.052 * s);
  boot.add(sole);

  const upper = new THREE.Mesh(makeRoundedBox(0.118 * s, 0.095, 0.24 * s, 0.025), mats.leather);
  upper.position.set(0, -0.048, 0.056 * s);
  boot.add(upper);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.ceramic);
  toe.scale.set(0.95, 0.72, 1.24);
  toe.position.set(0, -0.076, 0.145 * s);
  boot.add(toe);

  const welt = new THREE.Mesh(new THREE.BoxGeometry(0.122 * s, 0.012, 0.245 * s), mats.accent);
  welt.position.set(0, -0.082, 0.052 * s);
  boot.add(welt);

  const shaft = new THREE.Mesh(
    makeSculptedLimb([[0.075 * s, 0.0], [0.068 * s, 0.09], [0.076 * s, 0.17]], 16, 0.94, 1.12),
    mats.leather
  );
  shaft.position.set(0, -0.03, 0);
  boot.add(shaft);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.076 * s, 0.016, 8, 18), mats.carbon);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(0.95, 1.12, 1);
  collar.position.set(0, 0.135, -0.002);
  boot.add(collar);

  const counter = new THREE.Mesh(makeRoundedBox(0.106 * s, 0.105, 0.046, 0.012), mats.ceramicAlt);
  counter.position.set(0, -0.032, -0.066 * s);
  boot.add(counter);

  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.076 * s, 0.009, 0.009), mats.darkMetal);
    lace.position.set(0, 0.002 + i * 0.032, (0.108 - i * 0.022) * s);
    boot.add(lace);
  }
  return boot;
}

// ==================== MUZZLE FLASH ====================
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

// ==================== AAA MODULAR WEAPONS ====================
function buildWeaponForHero(heroId: FraggoHeroId, mats: HeroMats, accentColor: number): {
  group: THREE.Group;
  muzzleLocal: THREE.Vector3;
  spinner: THREE.Object3D | null;
} {
  const g = new THREE.Group();
  const glow = makeGlow(accentColor, 2.3);
  let muzzleLocal = new THREE.Vector3(0, 0.045, 0.98);
  let spinner: THREE.Object3D | null = null;

  const addPicatinny = (zStart: number, count: number, yPos: number, spacing = 0.026) => {
    const toothGeo = new THREE.BoxGeometry(0.032, 0.01, 0.014);
    const rail = new THREE.InstancedMesh(toothGeo, mats.metal, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, yPos, zStart + i * spacing);
      dummy.updateMatrix();
      rail.setMatrixAt(i, dummy.matrix);
    }
    rail.instanceMatrix.needsUpdate = true;
    rail.computeBoundingSphere();
    g.add(rail);
  };

  if (heroId === 'ranger') {
    // MK-IX "TALON" Tactical Carbine (yellow/charcoal ceramic + carbon shroud + brass mag + optic)
    const upperGeo = makeBeveledPlate(
      [[-0.22, -0.025], [0.22, -0.025], [0.25, 0.005], [0.25, 0.06], [-0.20, 0.06], [-0.22, 0.03]],
      0.068,
      0.008,
      0.008
    );
    upperGeo.rotateY(Math.PI / 2);
    const upper = new THREE.Mesh(upperGeo, mats.ceramic);
    upper.position.set(0, 0.045, 0.22);
    g.add(upper);

    const lower = new THREE.Mesh(makeRoundedBox(0.072, 0.08, 0.36, 0.009), mats.darkMetal);
    lower.position.set(0, -0.008, 0.2);
    g.add(lower);

    const shroud = new THREE.Mesh(makeRoundedBox(0.076, 0.088, 0.34, 0.012), mats.carbon);
    shroud.position.set(0, 0.04, 0.52);
    g.add(shroud);
    for (const s of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.24), mats.accent);
      strip.position.set(s * 0.042, 0.045, 0.52);
      g.add(strip);
    }

    addPicatinny(0.08, 18, 0.092, 0.028);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.36, 14), mats.metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.045, 0.72);
    g.add(barrel);

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 16), mats.darkMetal);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.045, 0.88);
    g.add(suppressor);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.022, 14), mats.accent);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 0.045, 0.985);
    g.add(cap);

    // Holographic sight + lens + reticle
    const optic = new THREE.Mesh(makeRoundedBox(0.064, 0.068, 0.11, 0.008), mats.ceramicAlt);
    optic.position.set(0, 0.125, 0.24);
    g.add(optic);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.044), mats.glass);
    lens.position.set(0, 0.125, 0.296);
    g.add(lens);
    const ret = new THREE.Mesh(new THREE.RingGeometry(0.007, 0.012, 14), glow);
    ret.position.set(0, 0.125, 0.242);
    g.add(ret);

    // Side PEQ laser box
    const peq = new THREE.Mesh(makeRoundedBox(0.042, 0.036, 0.11, 0.006), mats.polymer);
    peq.position.set(0.056, 0.045, 0.58);
    g.add(peq);

    // Windowed mag with brass rounds
    const mag = new THREE.Mesh(makeRoundedBox(0.046, 0.2, 0.088, 0.007), mats.ceramic);
    mag.position.set(0, -0.12, 0.3);
    mag.rotation.x = 0.22;
    g.add(mag);
    for (let i = 0; i < 3; i++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.062, 8), mats.brass);
      round.rotation.x = Math.PI / 2;
      round.position.set(0.025, -0.14 + i * 0.028, 0.3);
      g.add(round);
    }

    // Adjustable stock + buttpad
    const stock = new THREE.Mesh(makeRoundedBox(0.058, 0.11, 0.24, 0.01), mats.ceramicAlt);
    stock.position.set(0, 0.016, -0.12);
    g.add(stock);
    const pad = new THREE.Mesh(makeRoundedBox(0.062, 0.135, 0.036, 0.008), mats.darkMetal);
    pad.position.set(0, 0.012, -0.248);
    g.add(pad);

    muzzleLocal = new THREE.Vector3(0, 0.045, 1.02);
  } else if (heroId === 'titan') {
    // Heavy Siege Rotary Cannon (chamfered crimson armor + spinning 3-barrel cluster + drum)
    const body = new THREE.Mesh(makeRoundedBox(0.24, 0.24, 0.72, 0.024), mats.darkMetal);
    body.position.set(0, 0.04, 0.32);
    g.add(body);
    const shell = new THREE.Mesh(makeRoundedBox(0.275, 0.145, 0.5, 0.02), mats.ceramic);
    shell.position.set(0, 0.09, 0.34);
    g.add(shell);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 18, Math.PI), mats.metal);
    handle.position.set(0, 0.17, 0.36);
    g.add(handle);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.22, 18), mats.metal);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.075, 0.38);
    g.add(drum);
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(0, 0.04, 0.8);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.48, 12), mats.metal);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0);
      barrelGroup.add(b);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.38, 10), makeGlow(0xf97316, 2.5));
    core.rotation.x = Math.PI / 2;
    barrelGroup.add(core);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 8, 18), mats.ceramic);
    clamp.position.z = 0.16;
    barrelGroup.add(clamp);
    g.add(barrelGroup);
    spinner = barrelGroup;
    muzzleLocal = new THREE.Vector3(0, 0.04, 1.08);
  } else if (heroId === 'vex') {
    // Eclipse Precision Rail Sniper Rifle
    const body = new THREE.Mesh(makeRoundedBox(0.088, 0.12, 0.68, 0.012), mats.darkMetal);
    body.position.set(0, 0.04, 0.26);
    g.add(body);
    const stock = new THREE.Mesh(makeRoundedBox(0.072, 0.115, 0.32, 0.01), mats.carbon);
    stock.position.set(0, 0.012, -0.2);
    g.add(stock);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.92, 12), mats.metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.055, 0.94);
    g.add(barrel);
    const shroud = new THREE.Mesh(makeRoundedBox(0.1, 0.055, 0.56, 0.01), mats.ceramicAlt);
    shroud.position.set(0, 0.082, 0.58);
    g.add(shroud);
    addPicatinny(0.12, 14, 0.112, 0.032);
    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 14), mats.darkMetal);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.055, 1.4);
    g.add(suppressor);
    const railGlow = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.54), glow);
    railGlow.position.set(0.052, 0.068, 0.62);
    g.add(railGlow);
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.38, 16), mats.darkMetal);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.165, 0.28);
    g.add(scopeTube);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 14), glow);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.165, 0.475);
    g.add(lens);
    muzzleLocal = new THREE.Vector3(0, 0.055, 1.54);
  } else if (heroId === 'luna') {
    // Sleek Pearl-White & Cyan Pulse Med-Blaster
    const body = new THREE.Mesh(makeRoundedBox(0.11, 0.135, 0.46, 0.036), mats.ceramic);
    body.position.set(0, 0.05, 0.26);
    g.add(body);
    const grip = new THREE.Mesh(makeRoundedBox(0.056, 0.16, 0.08, 0.01), mats.accent);
    grip.position.set(0, -0.068, 0.12);
    grip.rotation.x = -0.25;
    g.add(grip);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 16), glow);
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0, 0.088, 0.34);
    g.add(canister);
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 8, 18), mats.metal);
    cage.position.set(0, 0.088, 0.34);
    g.add(cage);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.056, 0.22, 14), mats.accent);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.05, 0.57);
    g.add(nozzle);
    muzzleLocal = new THREE.Vector3(0, 0.05, 0.72);
  } else if (heroId === 'bolt') {
    // High-Voltage Volt Plasma Carbine
    const housing = new THREE.Mesh(makeRoundedBox(0.155, 0.2, 0.72, 0.024), mats.ceramicAlt);
    housing.position.set(0, 0.05, 0.32);
    g.add(housing);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 16), glow);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.06, 0.52);
    g.add(core);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.36, 16), mats.metal);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(0, 0.06, 0.76);
    g.add(shroud);
    addPicatinny(0.14, 12, 0.16, 0.03);
    const cellMag = new THREE.Mesh(makeRoundedBox(0.086, 0.2, 0.13, 0.012), mats.carbon);
    cellMag.position.set(0, -0.13, 0.24);
    cellMag.rotation.x = 0.2;
    g.add(cellMag);
    muzzleLocal = new THREE.Vector3(0, 0.06, 0.98);
  } else {
    // Drake Void Tech Carbine
    const body = new THREE.Mesh(makeRoundedBox(0.11, 0.15, 0.6, 0.016), mats.darkMetal);
    body.position.set(0, 0.04, 0.26);
    g.add(body);
    for (const s of [-1, 1]) {
      const sideRail = new THREE.Mesh(makeRoundedBox(0.024, 0.052, 0.48, 0.005), mats.ceramicAlt);
      sideRail.position.set(s * 0.064, 0.05, 0.38);
      g.add(sideRail);
    }
    addPicatinny(0.12, 14, 0.124, 0.032);
    const energyStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, 0.42), glow);
    energyStrip.position.set(0, 0.122, 0.38);
    g.add(energyStrip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.44, 14), mats.metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, 0.72);
    g.add(barrel);
    const stock = new THREE.Mesh(makeRoundedBox(0.086, 0.115, 0.26, 0.012), mats.carbon);
    stock.position.set(0, 0.02, -0.15);
    g.add(stock);
    muzzleLocal = new THREE.Vector3(0, 0.05, 0.96);
  }

  return { group: g, muzzleLocal, spinner };
}

// ==================== SHARED TACTICAL RIG DETAILS (BELT, PACK, POUCHES) ====================
function addTacticalBeltAndPouches(body: THREE.Group, mats: HeroMats, hipScale = 1.0) {
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215 * hipScale, 0.222 * hipScale, 0.075, 24), mats.leather);
  belt.scale.set(1.06, 1, 0.78);
  belt.position.y = 1.02;
  body.add(belt);

  const buckle = new THREE.Mesh(makeRoundedBox(0.076, 0.056, 0.028, 0.006), mats.metal);
  buckle.position.set(0, 1.02, 0.175 * hipScale);
  body.add(buckle);

  const release = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.024), mats.accent);
  release.position.set(0, 1.02, 0.176 * hipScale);
  body.add(release);

  // Utility med pouch on left hip
  const med = new THREE.Mesh(makeRoundedBox(0.088, 0.105, 0.068, 0.012), mats.ceramicAlt);
  med.position.set(-0.225 * hipScale, 1.0, 0.04);
  med.rotation.y = 0.36;
  body.add(med);

  // Twin smoke/flash canisters on rear right hip
  for (let i = 0; i < 2; i++) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.125, 14), mats.metal);
    can.position.set((0.18 - i * 0.062) * hipScale, 1.0, -0.155 * hipScale);
    body.add(can);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 14), mats.accent);
    band.position.set((0.18 - i * 0.062) * hipScale, 1.025, -0.155 * hipScale);
    body.add(band);
  }
}

function addReconBackpack(torso: THREE.Group, mats: HeroMats, scale = 1.0, includeAntenna = true) {
  const pack = new THREE.Group();
  pack.position.set(0, 0.32, -0.21 * scale);

  const shell = new THREE.Mesh(makeRoundedBox(0.28, 0.33, 0.11, 0.024), mats.carbon);
  pack.add(shell);

  const cap = new THREE.Mesh(makeRoundedBox(0.23, 0.22, 0.042, 0.014), mats.ceramic);
  cap.position.set(0, 0.025, -0.056);
  pack.add(cap);

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.01, 10, 24), mats.emissive);
  coreRing.position.set(0, 0.03, -0.08);
  pack.add(coreRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 16), mats.darkMetal);
  hub.rotation.x = Math.PI / 2;
  hub.position.set(0, 0.03, -0.074);
  pack.add(hub);

  for (const s of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.26, 14), mats.metal);
    tank.position.set(s * 0.16, -0.015, -0.01);
    pack.add(tank);
    const tCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.038, 0.036, 14), mats.accent);
    tCap.position.set(s * 0.16, 0.125, -0.01);
    pack.add(tCap);
  }

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.26, 14), mats.leather);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, -0.175, -0.02);
  pack.add(bedroll);

  if (includeAntenna) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.11, 0.16, -0.02),
      new THREE.Vector3(0.125, 0.3, -0.035),
      new THREE.Vector3(0.135, 0.44, -0.06),
    ]);
    pack.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.005, 6, false), mats.polymer));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), mats.accent);
    tip.position.set(0.135, 0.44, -0.06);
    pack.add(tip);
  }

  pack.scale.setScalar(scale);
  torso.add(pack);
}

// ==================== MAIN BUILDER: ALL 6 AAA FRAGGO HEROES ====================
export function buildFraggoHero3D(heroId: FraggoHeroId, team: 'blue' | 'red' = 'blue'): SculptedHeroRig {
  if (isFragFourHero(heroId)) {
    return buildFragFourHero3D(heroId, team);
  }
  const spec = getHeroById(heroId);
  const tex = getSharedTextures();

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Group();
  torso.position.y = 1.02;
  body.add(torso);

  const head = new THREE.Group();
  head.position.y = 0.62;
  torso.add(head);

  const isTitan = heroId === 'titan';
  const isFemale = heroId === 'vex' || heroId === 'luna';
  const shoulderW = isTitan ? 0.48 : isFemale ? 0.285 : 0.325;
  const hipW = isTitan ? 0.21 : isFemale ? 0.138 : 0.15;

  // Color palette strictly preserving each hero's signature FRAGGO identity!
  let skinHex = 0xd9a07b;
  let ceramicHex = spec.primaryNum;
  let ceramicAltHex = spec.secondaryNum;
  let fabricHex = 0x1d232e;
  let accentHex = spec.accentNum;
  let leatherHex = 0x4f3422;
  let metalHex = 0x4b5566;

  if (heroId === 'ranger') {
    skinHex = 0x9b6443;
    ceramicHex = 0xfacc15;
    ceramicAltHex = 0x262c38;
    fabricHex = 0x1d232e;
    accentHex = 0xf97316;
    leatherHex = 0x523624;
  } else if (heroId === 'titan') {
    skinHex = 0xd4a49a;
    ceramicHex = 0xb91c1c;
    ceramicAltHex = 0x272c35;
    fabricHex = 0x1a1e26;
    accentHex = 0xef4444;
    leatherHex = 0x3b261d;
  } else if (heroId === 'vex') {
    skinHex = 0xc9c1db;
    ceramicHex = 0x241e38;
    ceramicAltHex = 0x581c87;
    fabricHex = 0x161426;
    accentHex = 0xc084fc;
    leatherHex = 0x2d1f3a;
  } else if (heroId === 'luna') {
    skinHex = 0xf2d1c1;
    ceramicHex = 0xf1f5f9;
    ceramicAltHex = 0x0891b2;
    fabricHex = 0x334155;
    accentHex = 0x22d3ee;
    leatherHex = 0x475569;
    metalHex = 0x94a3b8;
  } else if (heroId === 'bolt') {
    skinHex = 0xf3d4c4;
    ceramicHex = 0xedf2f8;
    ceramicAltHex = 0x1d4ed8;
    fabricHex = 0x0f172a;
    accentHex = 0x38bdf8;
    leatherHex = 0x1e293b;
    metalHex = 0x64748b;
  } else {
    // drake
    skinHex = 0x3b1e54;
    ceramicHex = 0x1f222b;
    ceramicAltHex = 0x6b21a8;
    fabricHex = 0x14161e;
    accentHex = 0xa855f7;
    leatherHex = 0x281e30;
  }

  const mats = makePbrSet(tex, {
    ceramicColor: ceramicHex,
    ceramicAltColor: ceramicAltHex,
    fabricColor: fabricHex,
    accentColor: accentHex,
    leatherColor: leatherHex,
    metalColor: metalHex,
    emissiveColor: spec.emissiveNum,
    skinColor: skinHex,
  });

  // Register armor materials so hit-flash works properly in arena combat
  const armorMats = [mats.ceramic, mats.ceramicAlt, mats.carbon];
  const baseArmorColors = armorMats.map((m) => m.color.getHex());
  const baseArmorEmissives = armorMats.map((m) => ({
    color: m.emissive.getHex(),
    intensity: m.emissiveIntensity,
  }));

  const accents: THREE.Object3D[] = [];
  let eyelids: THREE.Mesh[] = [];
  let orbiters: THREE.Group | null = null;
  let wingsL: THREE.Group | null = null;
  let wingsR: THREE.Group | null = null;

  // Sculpted pelvis grounded smoothly at y = 0.96
  const pelvisScale = isTitan ? 1.25 : isFemale ? 0.94 : 1.02;
  const pelvis = new THREE.Mesh(
    makeSculptedLimb([[0.15, -0.09], [0.185, -0.02], [0.195, 0.06], [0.17, 0.14]], 22, 1.15 * pelvisScale, 0.78 * pelvisScale),
    mats.fabric
  );
  pelvis.position.y = 0.97;
  body.add(pelvis);

  const codpiece = new THREE.Mesh(
    makeBeveledPlate([[-0.075, 0.065], [0.075, 0.065], [0.05, -0.08], [-0.05, -0.08]], 0.036, 0.008, 0.008),
    mats.carbon
  );
  codpiece.position.set(0, 0.92, 0.135 * pelvisScale);
  codpiece.rotation.x = 0.12;
  body.add(codpiece);

  addTacticalBeltAndPouches(body, mats, pelvisScale);

  // ==================== SHARED ATHLETIC TORSO BASE ====================
  const torsoRadiusScale = isTitan ? 1.32 : isFemale ? 0.92 : 1.04;
  const innerTorso = new THREE.Mesh(
    makeSculptedLimb(
      [
        [0.16, 0.0],
        [0.17, 0.1],
        [0.20, 0.24],
        [0.23, 0.38],
        [0.215, 0.48],
        [0.13, 0.54],
        [0.08, 0.58],
      ],
      24,
      1.16 * torsoRadiusScale,
      0.74 * torsoRadiusScale
    ),
    mats.fabric
  );
  torso.add(innerTorso);

  // Ribbed carbon-fiber neck collar & throat armor
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.095, 18), mats.carbon);
  collar.position.set(0, 0.545, 0);
  torso.add(collar);

  // ==================== UNIQUE PER-HERO ARMOR, HEAD, HELMET & GEAR ====================
  if (heroId === 'ranger') {
    // Layered yellow & carbon tactical plate carrier (inspired by KESTREL-07!)
    const frontCarrier = new THREE.Mesh(
      makeBeveledPlate(
        [[-0.17, 0.13], [0.17, 0.13], [0.205, 0.27], [0.19, 0.42], [0.11, 0.5], [-0.11, 0.5], [-0.19, 0.42], [-0.205, 0.27]],
        0.056, 0.012, 0.012, 2
      ),
      mats.ceramic
    );
    frontCarrier.position.set(0, 0.31, 0.145);
    torso.add(frontCarrier);

    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(
        makeBeveledPlate([[0.015, 0.01], [0.16, 0], [0.175, 0.1], [0.12, 0.15], [0.015, 0.12]], 0.028, 0.008, 0.008),
        mats.ceramicAlt
      );
      pec.scale.x = s;
      pec.position.set(s * 0.095, 0.36, 0.185);
      pec.rotation.y = s * 0.22;
      torso.add(pec);
      const strap = new THREE.Mesh(makeRoundedBox(0.075, 0.04, 0.28, 0.008), mats.leather);
      strap.position.set(s * 0.14, 0.5, 0);
      strap.rotation.z = s * -0.18;
      torso.add(strap);
    }

    // Chest K-07 stencil decal + cyan core badge
    const chestDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.08),
      new THREE.MeshStandardMaterial({ map: tex.decalChest, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    chestDecal.position.set(0, 0.355, 0.205);
    torso.add(chestDecal);

    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), makeGlow(0x22d3ee, 2.2));
    pendant.scale.set(0.7, 1.3, 0.45);
    pendant.position.set(0, 0.46, 0.195);
    torso.add(pendant);
    accents.push(pendant);

    for (let i = -1; i <= 1; i++) {
      const pouch = new THREE.Mesh(makeRoundedBox(0.085, 0.13, 0.052, 0.008), mats.carbon);
      pouch.position.set(i * 0.1, 0.18, 0.188);
      pouch.rotation.y = i * 0.16;
      torso.add(pouch);
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 0.036), mats.accent);
      tab.position.set(i * 0.1, 0.248, 0.188);
      torso.add(tab);
    }

    // Chest comms brick + antenna
    const radio = new THREE.Mesh(makeRoundedBox(0.064, 0.105, 0.04, 0.006), mats.darkMetal);
    radio.position.set(-0.14, 0.4, 0.2);
    torso.add(radio);
    const rAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0055, 0.2, 8), mats.polymer);
    rAnt.position.set(-0.155, 0.54, 0.19);
    torso.add(rAnt);

    addReconBackpack(torso, mats, 1.0, true);

    // Sculpted athletic head + amber tactical visor shades + dreadlock crest + comms earpieces
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 20), mats.skin);
    skull.scale.set(0.92, 1.08, 0.96);
    skull.position.y = 0.1;
    head.add(skull);
    const jaw = new THREE.Mesh(makeRoundedBox(0.19, 0.11, 0.18, 0.03), mats.skin);
    jaw.position.set(0, 0.0, 0.06);
    head.add(jaw);

    // Tactical open-top visor helmet rim + comms ear cups
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.024, 10, 26), mats.ceramicAlt);
    rim.rotation.x = Math.PI * 0.46;
    rim.position.set(0, 0.14, -0.01);
    head.add(rim);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.038, 16), mats.ceramicAlt);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.168, 0.105, -0.005);
      head.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 6, 16), mats.accent);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 0.19, 0.105, -0.005);
      head.add(ring);
    }

    // Wrap-around amber holographic tactical visor
    const visorGeo = new THREE.CylinderGeometry(0.178, 0.168, 0.088, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72);
    const visor = new THREE.Mesh(visorGeo, new THREE.MeshPhysicalMaterial({
      color: 0xb45309,
      emissive: 0x78350f,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.82,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    }));
    visor.position.set(0, 0.115, 0.012);
    head.add(visor);
    const vTrim = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.008, 8, 24, Math.PI * 0.72), mats.ceramic);
    vTrim.geometry.rotateX(Math.PI / 2);
    vTrim.geometry.rotateY(-Math.PI * 0.14);
    vTrim.position.set(0, 0.16, 0.012);
    head.add(vTrim);

    // Swept dreadlock crest
    const hairMat = new THREE.MeshPhysicalMaterial({ color: 0x2c1d15, roughness: 0.65, sheen: 0.45 });
    for (let i = 0; i < 9; i++) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.2 + (i % 3) * 0.045, 6, 10), hairMat);
      lock.position.set((i - 4) * 0.032 - 0.015, 0.28 + (i % 2) * 0.025, 0.02 + (i % 3) * 0.035);
      lock.rotation.set(0.75 + (i % 2) * 0.16, 0, -0.32 - (i - 4) * 0.07);
      head.add(lock);
    }
  } else if (heroId === 'titan') {
    // Heavy crimson skull-plate juggernaut
    const skullPlateMat = new THREE.MeshPhysicalMaterial({
      map: getSkullPlateTex(),
      normalMap: tex.ceramic.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.34,
      metalness: 0.55,
      clearcoat: 0.58,
    });
    const absArmor = new THREE.Mesh(makeRoundedBox(0.4, 0.36, 0.14, 0.024), skullPlateMat);
    absArmor.position.set(0, 0.24, 0.24);
    torso.add(absArmor);

    const harness = new THREE.Mesh(makeRoundedBox(0.62, 0.28, 0.39, 0.032), mats.ceramicAlt);
    harness.position.set(0, 0.45, 0);
    torso.add(harness);

    const beltCore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.085, 18), mats.emissive);
    beltCore.rotation.x = Math.PI / 2;
    beltCore.position.set(0, 0.05, 0.29);
    torso.add(beltCore);
    accents.push(beltCore);

    for (const s of [-1, 1]) {
      const tube = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 18, Math.PI * 0.9), mats.metal);
      tube.position.set(s * 0.09, 0.58, 0.02);
      tube.rotation.y = s * 0.38;
      torso.add(tube);
    }
    addReconBackpack(torso, mats, 1.25, false);

    // Stern juggernaut head + cybernetic mohawk + lower jaw mandible guard
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 22, 18), mats.skin);
    skull.scale.set(0.96, 1.08, 1.0);
    skull.position.y = 0.1;
    head.add(skull);
    const chin = new THREE.Mesh(makeRoundedBox(0.22, 0.12, 0.19, 0.024), mats.ceramicAlt);
    chin.position.set(0, -0.01, 0.08);
    head.add(chin);
    eyelids = addDetailedEyes(head, 0xfacc15, 0.068, 0.11, 0.165, 0.95, true);

    for (let i = 0; i < 6; i++) {
      const fin = new THREE.Mesh(makeRoundedBox(0.078, 0.14 - i * 0.012, 0.11, 0.014), i % 2 === 0 ? mats.ceramicAlt : mats.ceramic);
      fin.position.set(0, 0.31 - i * 0.02, 0.1 - i * 0.062);
      fin.rotation.x = -0.22 - i * 0.15;
      head.add(fin);
    }
  } else if (heroId === 'vex') {
    // Sleek stealth armored bodysuit + beveled violet plates
    const chestPlate = new THREE.Mesh(
      makeBeveledPlate([[-0.15, 0.1], [0.15, 0.1], [0.17, 0.34], [0.1, 0.45], [-0.1, 0.45], [-0.17, 0.34]], 0.045, 0.012, 0.012),
      mats.carbon
    );
    chestPlate.position.set(0, 0.3, 0.125);
    torso.add(chestPlate);

    const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.22, 18), mats.ceramicAlt);
    corset.scale.set(1.08, 1, 0.82);
    corset.position.y = 0.12;
    torso.add(corset);

    const node = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), makeGlow(0xd946ef, 2.4));
    node.position.set(-0.27, 0.52, 0.04);
    torso.add(node);
    accents.push(node);

    addReconBackpack(torso, mats, 0.88, true);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.178, 22, 18), mats.skin);
    skull.scale.set(0.9, 1.06, 0.94);
    skull.position.y = 0.1;
    head.add(skull);
    eyelids = addDetailedEyes(head, 0x22d3ee, 0.064, 0.105, 0.152, 1.0, true);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 8), mats.skin);
      ear.position.set(s * 0.19, 0.115, -0.01);
      ear.rotation.z = -s * 1.15;
      head.add(ear);
    }

    // Retracted holographic visor across upper brow
    const visorGeo = new THREE.CylinderGeometry(0.175, 0.165, 0.062, 22, 1, true, -Math.PI * 0.34, Math.PI * 0.68);
    const visor = new THREE.Mesh(visorGeo, mats.visor);
    visor.position.set(0, 0.148, 0.015);
    visor.rotation.x = -0.35;
    head.add(visor);

    const hairMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.1, clearcoat: 0.4 });
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.188, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
    hairCap.position.y = 0.12;
    head.add(hairCap);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), hairMat);
    bun.position.set(0, 0.29, -0.09);
    head.add(bun);
    const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.18, 6, 10), hairMat);
    bang.position.set(0.072, 0.14, 0.145);
    bang.rotation.set(0.2, 0.1, -0.45);
    head.add(bang);
  } else if (heroId === 'luna') {
    // Crisp pearl-white & cyan orbital medic carrier
    const vest = new THREE.Mesh(
      makeBeveledPlate([[-0.155, 0.1], [0.155, 0.1], [0.175, 0.36], [0.1, 0.46], [-0.1, 0.46], [-0.175, 0.36]], 0.052, 0.014, 0.014),
      mats.ceramic
    );
    vest.position.set(0, 0.3, 0.12);
    torso.add(vest);

    const trim = new THREE.Mesh(makeRoundedBox(0.22, 0.3, 0.04, 0.012), mats.ceramicAlt);
    trim.position.set(0, 0.3, 0.15);
    torso.add(trim);

    const medHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), makeGlow(0x22d3ee, 2.3));
    medHeart.position.set(0, 0.46, 0.175);
    torso.add(medHeart);
    accents.push(medHeart);

    addReconBackpack(torso, mats, 0.9, false);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.178, 22, 18), mats.skin);
    skull.scale.set(0.92, 1.05, 0.94);
    skull.position.y = 0.1;
    head.add(skull);
    eyelids = addDetailedEyes(head, 0x06b6d4, 0.064, 0.105, 0.152, 1.02);

    const hairMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.32, sheen: 0.4 });
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.188, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairCap.position.y = 0.12;
    head.add(hairCap);
    const ponytail = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.28, 6, 12), hairMat);
    ponytail.position.set(0, 0.16, -0.22);
    ponytail.rotation.x = 0.6;
    head.add(ponytail);

    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), mats.ceramic);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.182, 0.11, 0);
      head.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 18), mats.emissive);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 0.205, 0.11, 0);
      head.add(ring);
    }

    // Orbiting Healing Drone
    orbiters = new THREE.Group();
    orbiters.position.set(0, 1.56, 0);
    const drone = new THREE.Group();
    drone.position.set(-0.62, 0.22, -0.1);
    const dShell = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), mats.ceramic);
    dShell.scale.set(1.15, 0.72, 1.15);
    drone.add(dShell);
    const dEye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), makeGlow(0x22d3ee, 2.5));
    dEye.position.z = 0.128;
    drone.add(dEye);
    const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 6, 22), makeGlow(0x67e8f9, 1.9));
    dRing.rotation.x = Math.PI / 2;
    drone.add(dRing);
    orbiters.add(drone);
    body.add(orbiters);
    accents.push(dEye, dRing);
  } else if (heroId === 'bolt') {
    // High-contrast pearl & electric-blue armor + arc reactor + 6 energy wings
    const vest = new THREE.Mesh(
      makeBeveledPlate([[-0.165, 0.14], [0.165, 0.14], [0.2, 0.34], [0.12, 0.48], [-0.12, 0.48], [-0.2, 0.34]], 0.055, 0.012, 0.012),
      mats.ceramicAlt
    );
    vest.position.set(0, 0.31, 0.135);
    torso.add(vest);

    const arcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 18), makeGlow(0x38bdf8, 2.5));
    arcCore.rotation.x = Math.PI / 2;
    arcCore.position.set(0, 0.36, 0.18);
    torso.add(arcCore);
    accents.push(arcCore);

    addReconBackpack(torso, mats, 0.96, false);

    // 6 articulated beveled energy wing fins
    wingsL = new THREE.Group();
    wingsL.position.set(-0.15, 0.42, -0.22);
    wingsR = new THREE.Group();
    wingsR.position.set(0.15, 0.42, -0.22);
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(makeRoundedBox(0.052, 0.62 - i * 0.08, 0.11, 0.012), mats.ceramicAlt);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.56 - i * 0.08, 0.03), mats.emissive);
        strip.position.z = 0.058;
        fin.add(strip);
        fin.position.set(side * (0.2 + i * 0.08), 0.16 - i * 0.16, -0.04);
        fin.rotation.z = side * (-0.52 - i * 0.38);
        fin.rotation.y = side * -0.18;
        if (side < 0) wingsL.add(fin);
        else wingsR.add(fin);
      }
    }
    torso.add(wingsL, wingsR);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 18), mats.skin);
    skull.scale.set(0.92, 1.05, 0.94);
    skull.position.y = 0.1;
    head.add(skull);
    eyelids = addDetailedEyes(head, 0x38bdf8, 0.064, 0.105, 0.152, 1.0, true);

    const hairMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.22, emissive: 0x0ea5e9, emissiveIntensity: 0.35, clearcoat: 0.5 });
    for (let i = 0; i < 10; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.25 + (i % 3) * 0.06, 6), hairMat);
      const ang = (i / 10) * Math.PI * 2;
      spike.position.set(Math.sin(ang) * 0.11, 0.25 + (i % 2) * 0.045, Math.cos(ang) * 0.08);
      spike.rotation.z = -Math.sin(ang) * 0.62;
      spike.rotation.x = Math.cos(ang) * 0.45 - 0.18;
      head.add(spike);
    }
  } else {
    // DRAKE — obsidian & violet shadow tech engineer
    const frontArmor = new THREE.Mesh(
      makeBeveledPlate([[-0.17, 0.12], [0.17, 0.12], [0.2, 0.38], [0.12, 0.48], [-0.12, 0.48], [-0.2, 0.38]], 0.056, 0.012, 0.012),
      mats.carbon
    );
    frontArmor.position.set(0, 0.31, 0.14);
    torso.add(frontArmor);

    const triGeo = new THREE.ConeGeometry(0.072, 0.115, 3);
    triGeo.rotateZ(Math.PI);
    triGeo.scale(1, 1, 0.35);
    const triCore = new THREE.Mesh(triGeo, makeGlow(0xe879f9, 2.7));
    triCore.position.set(0, 0.35, 0.185);
    torso.add(triCore);
    accents.push(triCore);

    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(makeRoundedBox(0.06, 0.48, 0.045, 0.008), mats.darkMetal);
      strap.position.set(s * 0.145, 0.31, 0.145);
      torso.add(strap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 18), mats.ceramicAlt);
      ring.position.set(s * 0.145, 0.42, 0.168);
      torso.add(ring);
    }

    addReconBackpack(torso, mats, 1.06, true);

    const innerHead = new THREE.Mesh(new THREE.SphereGeometry(0.168, 18, 16), mats.skin);
    innerHead.position.y = 0.09;
    head.add(innerHead);

    const hoodOuter = new THREE.Mesh(new THREE.SphereGeometry(0.228, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.72), mats.carbon);
    hoodOuter.scale.set(1.0, 1.15, 1.12);
    hoodOuter.position.set(0, 0.11, -0.02);
    head.add(hoodOuter);

    const hoodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 10, 24), mats.ceramicAlt);
    hoodTrim.position.set(0, 0.09, 0.132);
    hoodTrim.rotation.x = -0.14;
    head.add(hoodTrim);

    const mask = new THREE.Mesh(makeRoundedBox(0.195, 0.115, 0.11, 0.02), mats.darkMetal);
    mask.position.set(0, 0.01, 0.135);
    head.add(mask);

    eyelids = addDetailedEyes(head, 0xe879f9, 0.06, 0.125, 0.155, 0.92, true);
  }

  // ==================== SCULPTED LEGS, KNEE GUARDS, HOLSTER & BOOTS (FLUSH y=0) ====================
  const legRadius = isTitan ? 1.24 : isFemale ? 0.9 : 1.0;

  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * hipW, 0.94, 0);
    body.add(leg);

    // Sculpted thigh
    const thigh = new THREE.Mesh(
      makeSculptedLimb([[0.088 * legRadius, -0.44], [0.106 * legRadius, -0.3], [0.12 * legRadius, -0.15], [0.114 * legRadius, 0.0]], 18, 0.96, 1.06),
      mats.fabric
    );
    leg.add(thigh);

    // Leather drop-leg straps
    for (const ty of [-0.15, -0.27]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.11 * legRadius, 0.012, 8, 20), mats.leather);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = ty;
      leg.add(strap);
    }

    // Thigh armor plate / holster
    const tPlate = new THREE.Mesh(makeRoundedBox(0.04, 0.175, 0.125, 0.012), side > 0 ? mats.leather : mats.ceramic);
    tPlate.position.set(side * 0.116 * legRadius, -0.21, 0.012);
    leg.add(tPlate);

    const shin = new THREE.Group();
    shin.position.y = -0.44; // world y = 0.50
    leg.add(shin);

    // Sculpted calf
    const calf = new THREE.Mesh(
      makeSculptedLimb([[0.068 * legRadius, -0.38], [0.08 * legRadius, -0.26], [0.095 * legRadius, -0.14], [0.086 * legRadius, 0.0]], 18, 0.95, 1.08),
      mats.fabric
    );
    shin.add(calf);

    // Twin-shell hinged knee guard with bolts
    const kneeShell = new THREE.Mesh(makeRoundedBox(0.12 * legRadius, 0.125, 0.064, 0.018), mats.ceramic);
    kneeShell.position.set(0, 0.005, 0.078 * legRadius);
    shin.add(kneeShell);
    const kneeCap = new THREE.Mesh(makeRoundedBox(0.086 * legRadius, 0.07, 0.024, 0.009), mats.carbon);
    kneeCap.position.set(0, 0.008, 0.106 * legRadius);
    shin.add(kneeCap);

    // Carbon shin greave
    const greave = new THREE.Mesh(makeRoundedBox(0.096 * legRadius, 0.19, 0.036, 0.012), mats.carbon);
    greave.position.set(0, -0.19, 0.076 * legRadius);
    greave.rotation.x = 0.05;
    shin.add(greave);

    // Lugged combat boot mounted at ankle local y = -0.38 -> world y = 0.12 -> sole bottom strictly at y = 0.000!
    const boot = buildCombatBoot(mats, legRadius);
    boot.position.y = -0.38;
    shin.add(boot);

    return { leg, shin };
  };

  const lLeg = buildLeg(-1);
  const rLeg = buildLeg(1);

  // ==================== SCULPTED ARMS, ASYMMETRICAL PAULDRONS & GLOVED HANDS ====================
  const armRadius = isTitan ? 1.3 : isFemale ? 0.86 : 1.0;

  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * shoulderW, 0.48, 0);
    torso.add(arm);

    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.095 * armRadius, 16, 14), mats.fabric);
    arm.add(delt);

    // Asymmetrical chamfered hard-surface pauldrons
    const pauldronGeo = makeBeveledPlate(
      side < 0
        ? [[-0.09, 0.065], [0.09, 0.065], [0.11, -0.06], [0.065, -0.12], [-0.065, -0.12], [-0.11, -0.06]]
        : [[-0.082, 0.058], [0.082, 0.058], [0.092, -0.052], [0, -0.092], [-0.092, -0.052]],
      0.038, 0.01, 0.01
    );
    pauldronGeo.rotateY(Math.PI / 2);
    const pauldron = new THREE.Mesh(pauldronGeo, side < 0 ? mats.ceramic : mats.carbon);
    pauldron.position.set(side * 0.082 * armRadius, 0.01, 0);
    pauldron.rotation.z = side * 0.2;
    arm.add(pauldron);

    if (side < 0 && heroId === 'ranger') {
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, 0.12),
        new THREE.MeshStandardMaterial({ map: tex.decalShoulder, transparent: true, roughness: 0.48, polygonOffset: true, polygonOffsetFactor: -1 })
      );
      decal.position.set(-0.112 * armRadius, -0.01, 0);
      decal.rotation.y = -Math.PI / 2;
      arm.add(decal);
    }

    const upper = new THREE.Mesh(
      makeSculptedLimb([[0.068 * armRadius, -0.34], [0.076 * armRadius, -0.22], [0.082 * armRadius, -0.1], [0.078 * armRadius, 0]], 16),
      heroId === 'titan' ? mats.skin : mats.fabric
    );
    arm.add(upper);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.082 * armRadius, 0.078 * armRadius, 0.036, 16), mats.leather);
    band.position.y = -0.19;
    arm.add(band);

    const forearm = new THREE.Group();
    forearm.position.y = -0.34;
    arm.add(forearm);

    const elbowCap = new THREE.Mesh(makeRoundedBox(0.092 * armRadius, 0.094, 0.052, 0.014), mats.metal);
    elbowCap.position.set(side * 0.012, -0.005, -0.05 * armRadius);
    forearm.add(elbowCap);

    const lower = new THREE.Mesh(
      makeSculptedLimb([[0.052 * armRadius, -0.3], [0.062 * armRadius, -0.18], [0.07 * armRadius, -0.07], [0.066 * armRadius, 0]], 16),
      heroId === 'titan' ? mats.skin : mats.fabric
    );
    forearm.add(lower);

    const gauntlet = new THREE.Mesh(makeRoundedBox(0.096 * armRadius, 0.19, 0.096 * armRadius, 0.02), isTitan ? mats.ceramic : mats.carbon);
    gauntlet.position.set(side * 0.008, -0.185, 0);
    forearm.add(gauntlet);

    if (side < 0 && heroId === 'ranger') {
      const padBase = new THREE.Mesh(makeRoundedBox(0.024, 0.11, 0.078, 0.006), mats.darkMetal);
      padBase.position.set(-0.058 * armRadius, -0.18, 0.01);
      forearm.add(padBase);
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.064, 0.096),
        new THREE.MeshStandardMaterial({ map: tex.wristScreen, emissive: new THREE.Color(0x22e1ff), emissiveMap: tex.wristScreen, emissiveIntensity: 1.2 })
      );
      scr.rotation.y = -Math.PI / 2;
      scr.position.set(-0.072 * armRadius, -0.18, 0.01);
      forearm.add(scr);
    }

    const glove = buildTacticalGlove(side, mats, armRadius * 0.96);
    glove.position.y = -0.3;
    forearm.add(glove);

    return { arm, forearm };
  };

  const lArm = buildArm(-1);
  const rArm = buildArm(1);

  // ==================== WEAPON MOUNT & MUZZLE FLASH ====================
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.32, 0.06);
  rArm.forearm.add(weaponPivot);

  const builtWep = buildWeaponForHero(heroId, mats, spec.accentNum);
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
    leftArm: lArm.arm,
    rightArm: rArm.arm,
    leftForearm: lArm.forearm,
    rightForearm: rArm.forearm,
    leftLeg: lLeg.leg,
    rightLeg: rLeg.leg,
    leftShin: lLeg.shin,
    rightShin: rLeg.shin,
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
    baseArmorColors,
    baseArmorEmissives,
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
      m.emissiveIntensity = f * 0.85;
    } else {
      m.emissive.setHex(rig.baseArmorEmissives[i].color);
      m.emissiveIntensity = rig.baseArmorEmissives[i].intensity;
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

  const blinkWave = Math.sin(ph * 0.9) * Math.sin(ph * 0.37);
  const blink = blinkWave > 0.96 ? 1 : 0.08;
  for (const lid of rig.eyelids) lid.scale.y = blink;

  if (rig.orbiters) {
    if (rig.heroId === 'drcrow') {
      // Dr. Crow bubbling purple potion vapor drift above vial
      rig.orbiters.rotation.y = t * 1.4;
      rig.orbiters.position.y = 0.24 + Math.sin(t * 3.2) * 0.025;
      rig.orbiters.children.forEach((child, idx) => {
        const cyc = (t * 0.8 + idx * 0.25) % 1;
        child.position.y = cyc * 0.28;
        child.position.x = Math.sin(t * 2.4 + idx * 1.8) * 0.045;
        child.scale.setScalar(0.14 + cyc * 0.14);
        const sm = (child as THREE.Sprite).material;
        if (sm) sm.opacity = (1 - cyc) * 0.78;
      });
    } else {
      rig.orbiters.rotation.y = t * 1.15;
      rig.orbiters.position.y = 1.54 + Math.sin(t * 2.8) * 0.1;
    }
  }

  // Subtle ribbon flutter on Ronin's headband
  if (rig.heroId === 'ronin' && rig.accents.length > 0) {
    const ribbon = rig.accents[0];
    ribbon.rotation.z = Math.sin(t * 3.4) * 0.07;
    ribbon.rotation.y = Math.cos(t * 2.6) * 0.09;
  }

  if (rig.wingsL && rig.wingsR) {
    const flare = state === 'ability' ? 0.32 : state === 'shoot' ? 0.18 : 0.06;
    const flap = Math.sin(t * 3.8) * 0.05;
    rig.wingsL.rotation.y = 0.15 + flare + flap;
    rig.wingsR.rotation.y = -0.15 - flare - flap;
  }

  if (rig.spinnerBarrel && (state === 'shoot' || state === 'ability')) {
    rig.spinnerBarrel.rotation.z += dt * 16;
  }

  let bodyY = rig.baseY + breath * 0.02;
  let bodyRotX = 0;
  let bodyRotY = 0;
  let torsoRotX = 0;
  let torsoRotY = 0;
  let headRotX = 0;
  let headRotY = 0;
  let lArmX = -0.22;
  let lArmZ = -0.12;
  let rArmX = -0.88;
  let rArmZ = 0.08;
  let lForeX = -0.32;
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
    lArmZ = -0.38;
    rArmX = -0.95;
    rArmZ = 0.28;
  } else if (state === 'shoot') {
    const kick = Math.abs(Math.sin(t * 24));
    torsoRotX = -0.05 * kick;
    rArmX = -1.18 - kick * 0.18;
    rForeX = -0.22 - kick * 0.1;
    lArmX = -0.58;
    lArmZ = 0.24;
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
    lArmZ = -0.42;
    rArmX = -1.35;
    rArmZ = 0.42;
    lForeX = -0.25;
    rForeX = -0.25;
  } else if (state === 'hit') {
    torsoRotX = -0.26;
    headRotX = -0.18;
    lArmZ = -0.32;
    rArmZ = 0.32;
  } else if (state === 'victory') {
    const bounce = Math.abs(Math.sin(t * 5.2));
    bodyY = rig.baseY + bounce * 0.12;
    torsoRotY = Math.sin(t * 2.5) * 0.2;
    rArmX = -2.35;
    rArmZ = 0.32;
    rForeX = -0.2;
    lArmX = -0.45;
    lArmZ = -0.32;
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
    torsoRotY = Math.sin(ph * 0.7) * 0.08;
    headRotY = -torsoRotY * 0.6;
    if (rig.heroId === 'drcrow') {
      // Hold glowing purple potion vial forward cleanly like the reference sheet
      lArmX = -0.85 + breath * 0.03;
      lArmZ = -0.22;
      lForeX = -0.88;
      rArmX = -0.22 + breath * 0.02;
      rForeX = -0.28;
    } else if (rig.heroId === 'andrometa') {
      // Confident sci-fi pistol raised pose + hand on hip
      rArmX = -1.42 + breath * 0.03;
      rArmZ = 0.24;
      rForeX = -0.58;
      lArmX = -0.18;
      lArmZ = -0.42;
      lForeX = -1.05;
    } else if (rig.heroId === 'ronin') {
      // Cool samurai katana low-guard diagonal pose
      rArmX = -0.45 + breath * 0.02;
      rArmZ = 0.22;
      rForeX = -0.68;
      lArmX = -0.35;
      lArmZ = -0.26;
      lForeX = -0.45;
    } else if (rig.heroId === 'longshot') {
      // Iconic two-handed across-chest sniper showcase stance
      rArmX = -0.78 + breath * 0.02;
      rArmZ = 0.12;
      rForeX = -0.46;
      lArmX = -0.68;
      lArmZ = 0.36;
      lForeX = -0.72;
    } else {
      rArmX = -0.62 + breath * 0.03;
      lArmX = -0.16 - breath * 0.02;
    }
    lLegX = -0.04;
    rLegX = 0.04;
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
