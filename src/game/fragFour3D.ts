import * as THREE from 'three';
import { createFragFourTextures, type FragFourTextureLib } from './fragFourTextures';
import type { SculptedHeroRig } from './heroes3D';

export type FragFourHeroId = 'longshot' | 'drcrow' | 'andrometa' | 'ronin';

let cachedFragFourTex: FragFourTextureLib | null = null;
function getTex(): FragFourTextureLib {
  if (!cachedFragFourTex) {
    cachedFragFourTex = createFragFourTextures(4);
  }
  return cachedFragFourTex;
}

// ==================== STYLIZED FRAG GEOMETRY HELPERS ====================
function makeLathe(
  profile: [number, number][],
  segs = 22,
  scaleX = 1,
  scaleZ = 1
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segs);
  if (scaleX !== 1 || scaleZ !== 1) geo.scale(scaleX, 1, scaleZ);
  geo.computeVertexNormals();
  return geo;
}

function makePlate(
  points: [number, number][],
  depth: number,
  bevel = 0.01,
  bevelSegs = 2
): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: bevelSegs,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeRoundBox(w: number, h: number, d: number, r = 0.014): THREE.ExtrudeGeometry {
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

function phys(
  color: number,
  opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.42,
    metalness: 0.12,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    ...opts,
  });
}

function glowMat(color: number, intensity = 1.9): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 0.85,
  });
}

function makeMuzzleFlash(hex: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.42, 7),
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  m.rotation.x = Math.PI / 2;
  m.visible = false;
  return m;
}

function registerArmor(
  mat: THREE.MeshPhysicalMaterial,
  armorMats: THREE.MeshPhysicalMaterial[],
  baseArmorColors: number[],
  baseArmorEmissives: { color: number; intensity: number }[]
): THREE.MeshPhysicalMaterial {
  armorMats.push(mat);
  baseArmorColors.push(mat.color.getHex());
  baseArmorEmissives.push({ color: mat.emissive.getHex(), intensity: mat.emissiveIntensity });
  return mat;
}

function makeStylizedGlove(
  side: -1 | 1,
  mat: THREE.MeshPhysicalMaterial,
  trimMat: THREE.MeshPhysicalMaterial,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(makeRoundBox(0.088 * scale, 0.085 * scale, 0.056 * scale, 0.016), mat);
  palm.position.y = -0.04 * scale;
  g.add(palm);
  const knuckle = new THREE.Mesh(makeRoundBox(0.092 * scale, 0.026 * scale, 0.062 * scale, 0.008), trimMat);
  knuckle.position.set(0, -0.028 * scale, 0.006 * scale);
  g.add(knuckle);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012 * scale, 0.042 * scale, 4, 8),
      mat
    );
    f.position.set((-0.032 + i * 0.021) * scale, -0.092 * scale, 0.012 * scale);
    f.rotation.x = 0.25;
    g.add(f);
  }
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.013 * scale, 0.036 * scale, 4, 8),
    mat
  );
  thumb.position.set(-side * 0.048 * scale, -0.052 * scale, 0.028 * scale);
  thumb.rotation.z = side * 0.52;
  g.add(thumb);
  return g;
}

function makeChunkyBoot(
  mainMat: THREE.MeshPhysicalMaterial,
  accentMat: THREE.MeshPhysicalMaterial,
  soleMat: THREE.MeshPhysicalMaterial,
  trimMat: THREE.MeshPhysicalMaterial,
  scaleX = 1,
  scaleZ = 1
): THREE.Group {
  const boot = new THREE.Group();
  // Sole bottom exactly at local y = -0.12 -> grounded flush at world y = 0.000
  const sole = new THREE.Mesh(
    makeRoundBox(0.165 * scaleX, 0.048, 0.285 * scaleZ, 0.014),
    soleMat
  );
  sole.position.set(0, -0.096, 0.052 * scaleZ);
  boot.add(sole);

  const upper = new THREE.Mesh(
    makeRoundBox(0.148 * scaleX, 0.088, 0.245 * scaleZ, 0.024),
    mainMat
  );
  upper.position.set(0, -0.04, 0.036 * scaleZ);
  boot.add(upper);

  const toeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.072 * scaleX, 16, 12),
    accentMat
  );
  toeCap.scale.set(1.0, 0.58, 1.35 * scaleZ);
  toeCap.position.set(0, -0.054, 0.132 * scaleZ);
  boot.add(toeCap);

  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082 * scaleX, 0.078 * scaleX, 0.08, 16),
    trimMat
  );
  cuff.position.set(0, 0.025, -0.004);
  boot.add(cuff);

  const heel = new THREE.Mesh(
    makeRoundBox(0.136 * scaleX, 0.068, 0.075 * scaleZ, 0.016),
    accentMat
  );
  heel.position.set(0, -0.048, -0.072 * scaleZ);
  boot.add(heel);

  return boot;
}

// ==================== 1. LONGSHOT (BLUE & GOLD RAIL SNIPER) ====================
function buildLongshotRig(team?: 'blue' | 'red'): SculptedHeroRig {
  const tex = getTex();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMats: THREE.MeshPhysicalMaterial[] = [];
  const baseArmorColors: number[] = [];
  const baseArmorEmissives: { color: number; intensity: number }[] = [];
  const accents: THREE.Object3D[] = [];
  const eyelids: THREE.Mesh[] = [];

  const blueCoat = registerArmor(
    phys(0x136bf0, {
      normalMap: tex.coatWeaveNormal,
      roughnessMap: tex.coatWeaveRough,
      roughness: 0.56,
      metalness: 0.08,
      sheen: 0.42,
      sheenColor: new THREE.Color(0x60a5fa),
      clearcoat: 0.18,
    }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const brightWhite = registerArmor(
    phys(0xf1f5f9, { roughness: 0.34, metalness: 0.1, clearcoat: 0.45 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const goldTrim = registerArmor(
    phys(0xfacc15, { roughness: 0.28, metalness: 0.38, clearcoat: 0.65 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const navyPants = phys(0x1c2538, {
    normalMap: tex.coatWeaveNormal,
    roughness: 0.72,
    metalness: 0.08,
  });
  const darkMetal = phys(0x1e293b, { roughness: 0.26, metalness: 0.85, clearcoat: 0.3 });
  const skinMat = phys(0xffffff, {
    map: tex.longshotFace,
    roughness: 0.52,
    metalness: 0.0,
    clearcoat: 0.08,
  });
  const plainSkin = phys(0xe3a884, { roughness: 0.54, metalness: 0.0 });
  const hairMat = phys(0xdce6f2, { roughness: 0.38, metalness: 0.12, sheen: 0.5 });
  const cyanGlow = glowMat(team === 'red' ? 0xfb7185 : 0x0ea5e9, 2.2);
  accents.push();

  // ---- Pelvis & Belt ----
  const pelvis = new THREE.Mesh(
    makeLathe([[0.16, -0.11], [0.22, -0.02], [0.21, 0.09], [0.18, 0.14]], 20, 1.08, 0.78),
    navyPants
  );
  pelvis.position.y = 0.94;
  body.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.068, 22), darkMetal);
  belt.scale.set(1.1, 1, 0.82);
  belt.position.y = 1.05;
  body.add(belt);
  const buckle = new THREE.Mesh(makeRoundBox(0.11, 0.082, 0.036, 0.01), goldTrim);
  buckle.position.set(0, 1.05, 0.175);
  body.add(buckle);

  // Side utility pouches
  for (const sx of [-1, 1]) {
    const pouch = new THREE.Mesh(makeRoundBox(0.085, 0.105, 0.068, 0.016), blueCoat);
    pouch.position.set(sx * 0.21, 1.01, 0.04);
    body.add(pouch);
    const flap = new THREE.Mesh(makeRoundBox(0.088, 0.032, 0.072, 0.008), goldTrim);
    flap.position.set(sx * 0.21, 1.045, 0.042);
    body.add(flap);
  }

  // ---- Torso + Trench Jacket ----
  const torso = new THREE.Group();
  torso.position.y = 1.06;
  body.add(torso);

  // Inner dark charcoal tactical zip undershirt
  const innerChest = new THREE.Mesh(
    makeLathe([[0.185, 0], [0.22, 0.18], [0.255, 0.4], [0.23, 0.56], [0.11, 0.62]], 22, 1.08, 0.74),
    darkMetal
  );
  torso.add(innerChest);

  // Blue outer jacket side halves framing crisp white lapels
  for (const sx of [-1, 1]) {
    const panel = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.19, 0],
          [0.24, 0.54],
          [0.06, 0.58],
          [0.02, 0.25],
        ],
        0.13,
        0.018
      ),
      blueCoat
    );
    panel.position.set(sx * 0.138, 0.29, 0.035);
    panel.scale.x = sx;
    torso.add(panel);

    // Crisp wide white inner lapel stripe
    const lapel = new THREE.Mesh(
      makePlate(
        [
          [-0.035, 0],
          [0.035, 0],
          [0.058, 0.46],
          [-0.015, 0.54],
        ],
        0.045,
        0.01
      ),
      brightWhite
    );
    lapel.position.set(sx * 0.095, 0.31, 0.165);
    lapel.rotation.z = -sx * 0.08;
    torso.add(lapel);
  }

  // Yellow "L" chest emblem plaque (left chest)
  const chestBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.11, 0.11),
    new THREE.MeshStandardMaterial({ map: tex.longshotChestL, roughness: 0.35 })
  );
  chestBadge.position.set(0.155, 0.41, 0.188);
  torso.add(chestBadge);

  // Back blue jacket panel with iconic bold golden "L"
  const backPanel = new THREE.Mesh(
    makeRoundBox(0.46, 0.54, 0.085, 0.026),
    blueCoat
  );
  backPanel.position.set(0, 0.31, -0.145);
  torso.add(backPanel);

  const backL = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.36),
    new THREE.MeshStandardMaterial({ map: tex.longshotBackL, roughness: 0.42 })
  );
  backL.rotation.y = Math.PI;
  backL.position.set(0, 0.32, -0.194);
  torso.add(backL);

  // Dramatic popped high trench collar (blue outer, gold trim, white lining)
  const collarOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.165, 0.165, 20, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    blueCoat
  );
  collarOuter.rotation.y = Math.PI;
  collarOuter.material = blueCoat.clone();
  collarOuter.material.side = THREE.DoubleSide;
  collarOuter.position.set(0, 0.615, -0.02);
  torso.add(collarOuter);

  const collarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.018, 10, 24, Math.PI * 1.56),
    goldTrim
  );
  collarRim.rotation.x = Math.PI / 2;
  collarRim.rotation.z = -Math.PI * 1.28;
  collarRim.position.set(0, 0.695, -0.02);
  torso.add(collarRim);

  // Sweeping blue & gold flared trench coat tails (back + sides)
  const backTail = new THREE.Mesh(
    makePlate(
      [
        [-0.23, 0],
        [0.23, 0],
        [0.37, -0.68],
        [-0.37, -0.68],
      ],
      0.04,
      0.012
    ),
    blueCoat
  );
  backTail.position.set(0, -0.32, -0.21);
  backTail.rotation.x = 0.22;
  torso.add(backTail);

  const tailTrim = new THREE.Mesh(makeRoundBox(0.75, 0.048, 0.056, 0.012), goldTrim);
  tailTrim.position.set(0, -0.65, -0.28);
  tailTrim.rotation.x = 0.22;
  torso.add(tailTrim);

  for (const sx of [-1, 1]) {
    const wingTail = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.14, 0],
          [0.24, -0.62],
          [0.02, -0.58],
        ],
        0.036,
        0.01
      ),
      blueCoat
    );
    wingTail.position.set(sx * 0.24, -0.3, -0.1);
    wingTail.rotation.y = sx * 0.92;
    wingTail.rotation.z = -sx * 0.16;
    torso.add(wingTail);

    const wingEdge = new THREE.Mesh(makeRoundBox(0.24, 0.038, 0.048, 0.008), goldTrim);
    wingEdge.position.set(sx * 0.31, -0.59, -0.16);
    wingEdge.rotation.y = sx * 0.92;
    torso.add(wingEdge);
  }

  // ---- Head, Slick Silver Hair & Cyan Sniper Visor ----
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.12, 14), plainSkin);
  neck.position.y = 0.05;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 20), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  cranium.rotation.y = -Math.PI / 2;
  cranium.position.y = 0.19;
  head.add(cranium);

  // Strong hero jawline
  const jaw = new THREE.Mesh(makeRoundBox(0.195, 0.11, 0.155, 0.036), plainSkin);
  jaw.position.set(0, 0.125, 0.03);
  head.add(jaw);

  // Stylized ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), plainSkin);
    ear.scale.set(0.45, 1, 0.72);
    ear.position.set(sx * 0.132, 0.185, -0.005);
    head.add(ear);
  }

  // Slicked-back silver-white pompadour hair
  const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.148, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairBase.scale.set(0.95, 1.02, 1.06);
  hairBase.position.set(0, 0.22, -0.015);
  hairBase.rotation.x = -0.18;
  head.add(hairBase);

  const pomp = new THREE.Mesh(makeRoundBox(0.21, 0.085, 0.24, 0.032), hairMat);
  pomp.position.set(0, 0.328, 0.02);
  pomp.rotation.x = -0.2;
  head.add(pomp);

  for (const sx of [-1, 1]) {
    const sweep = new THREE.Mesh(makeRoundBox(0.055, 0.09, 0.2, 0.018), hairMat);
    sweep.position.set(sx * 0.115, 0.265, -0.01);
    sweep.rotation.y = sx * 0.2;
    head.add(sweep);
  }

  // Iconic sleek futuristic blue/cyan sniper goggles
  const gogglesFrame = new THREE.Mesh(makeRoundBox(0.245, 0.078, 0.068, 0.016), brightWhite);
  gogglesFrame.position.set(0, 0.21, 0.128);
  head.add(gogglesFrame);
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(makeRoundBox(0.096, 0.052, 0.024, 0.01), cyanGlow);
    lens.position.set(sx * 0.058, 0.21, 0.158);
    head.add(lens);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.15), darkMetal);
    arm.position.set(sx * 0.132, 0.215, 0.062);
    head.add(arm);
  }

  // ---- Arms ----
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.295, 0.505, 0);
    torso.add(arm);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), blueCoat);
    pauldron.scale.set(1.06, 0.88, 1.02);
    pauldron.position.y = 0.015;
    arm.add(pauldron);
    const pauldronTrim = new THREE.Mesh(makeRoundBox(0.11, 0.032, 0.125, 0.008), goldTrim);
    pauldronTrim.position.set(side * 0.055, 0.025, 0);
    pauldronTrim.rotation.z = -side * 0.5;
    arm.add(pauldronTrim);

    const upper = new THREE.Mesh(
      makeLathe([[0.066, -0.29], [0.078, -0.14], [0.088, 0]], 16),
      blueCoat
    );
    arm.add(upper);

    const elbowBand = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.072, 0.052, 16), goldTrim);
    elbowBand.position.y = -0.28;
    arm.add(elbowBand);

    const forearm = new THREE.Group();
    forearm.position.y = -0.3;
    arm.add(forearm);

    const lower = new THREE.Mesh(
      makeLathe([[0.056, -0.28], [0.068, -0.14], [0.074, 0]], 16),
      blueCoat
    );
    forearm.add(lower);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.068, 0.068, 16), goldTrim);
    cuff.position.y = -0.22;
    forearm.add(cuff);
    const whiteStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.074, 0.026, 16), brightWhite);
    whiteStripe.position.y = -0.17;
    forearm.add(whiteStripe);

    const glove = makeStylizedGlove(side, darkMetal, blueCoat, 1.0);
    glove.position.y = -0.285;
    forearm.add(glove);

    return { arm, forearm };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  // ---- Legs & Chunky Blue/White/Gold Sneakers ----
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.135, 0.93, 0);
    body.add(leg);

    const thigh = new THREE.Mesh(
      makeLathe([[0.088, -0.44], [0.115, -0.22], [0.125, -0.02], [0.105, 0.04]], 18, 0.96, 1.04),
      navyPants
    );
    leg.add(thigh);

    const kneePad = new THREE.Mesh(makeRoundBox(0.112, 0.13, 0.068, 0.02), blueCoat);
    kneePad.position.set(0, -0.42, 0.088);
    leg.add(kneePad);
    const kneeAccent = new THREE.Mesh(makeRoundBox(0.072, 0.045, 0.022, 0.008), goldTrim);
    kneeAccent.position.set(0, -0.42, 0.124);
    leg.add(kneeAccent);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    leg.add(shin);

    const calf = new THREE.Mesh(
      makeLathe([[0.074, -0.37], [0.095, -0.18], [0.092, 0]], 18),
      navyPants
    );
    shin.add(calf);

    const greave = new THREE.Mesh(makeRoundBox(0.106, 0.25, 0.075, 0.02), blueCoat);
    greave.position.set(0, -0.18, 0.07);
    shin.add(greave);
    const greaveLine = new THREE.Mesh(makeRoundBox(0.042, 0.19, 0.024, 0.008), brightWhite);
    greaveLine.position.set(0, -0.18, 0.108);
    shin.add(greaveLine);

    const boot = makeChunkyBoot(blueCoat, goldTrim, brightWhite, brightWhite, 1.08, 1.1);
    boot.position.y = -0.37;
    shin.add(boot);

    return { leg, shin };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  // ---- Iconic White / Yellow / Gunmetal Rail Sniper Rifle ----
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.3, 0.07);
  rArm.forearm.add(weaponPivot);

  const gun = new THREE.Group();
  weaponPivot.add(gun);

  const stock = new THREE.Mesh(makeRoundBox(0.09, 0.15, 0.34, 0.018), darkMetal);
  stock.position.set(0, 0.01, -0.16);
  gun.add(stock);
  const bodyWhite = new THREE.Mesh(makeRoundBox(0.108, 0.155, 0.56, 0.02), brightWhite);
  bodyWhite.position.set(0, 0.04, 0.2);
  gun.add(bodyWhite);
  const shroudYellow = new THREE.Mesh(makeRoundBox(0.114, 0.118, 0.42, 0.016), goldTrim);
  shroudYellow.position.set(0, 0.055, 0.58);
  gun.add(shroudYellow);
  const noseWhite = new THREE.Mesh(makeRoundBox(0.092, 0.11, 0.24, 0.014), brightWhite);
  noseWhite.position.set(0, 0.045, 0.86);
  gun.add(noseWhite);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.56, 14), darkMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.045, 1.18);
  gun.add(barrel);
  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 16), darkMetal);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, 0.045, 1.38);
  gun.add(suppressor);

  // Big Sniper Optic Scope
  const scopeMount = new THREE.Mesh(makeRoundBox(0.05, 0.08, 0.22, 0.008), darkMetal);
  scopeMount.position.set(0, 0.14, 0.24);
  gun.add(scopeMount);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.36, 16), darkMetal);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.195, 0.28);
  gun.add(scopeTube);
  const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.042, 0.12, 16), darkMetal);
  scopeBell.rotation.x = Math.PI / 2;
  scopeBell.position.set(0, 0.195, 0.48);
  gun.add(scopeBell);
  const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), cyanGlow);
  scopeLens.position.set(0, 0.195, 0.542);
  gun.add(scopeLens);

  const grip = new THREE.Mesh(makeRoundBox(0.058, 0.16, 0.072, 0.014), blueCoat);
  grip.position.set(0, -0.1, 0.06);
  grip.rotation.x = 0.28;
  gun.add(grip);
  const mag = new THREE.Mesh(makeRoundBox(0.064, 0.18, 0.105, 0.012), darkMetal);
  mag.position.set(0, -0.11, 0.3);
  gun.add(mag);
  const accentStrip = new THREE.Mesh(makeRoundBox(0.118, 0.022, 0.4, 0.005), cyanGlow);
  accentStrip.position.set(0, 0.005, 0.54);
  gun.add(accentStrip);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.045, 1.54);
  weaponPivot.add(muzzleNode);
  const muzzleFlash = makeMuzzleFlash(0x38bdf8);
  muzzleNode.add(muzzleFlash);

  const hScale = 1.04;
  root.scale.setScalar(hScale);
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
    heroId: 'longshot',
    orbiters: null,
    wingsL: null,
    wingsR: null,
    spinnerBarrel: null,
    armorMats,
    baseArmorColors,
    baseArmorEmissives,
    baseY: 0,
    baseHeight: 2.08 * hScale,
    animSeed: 0.4,
    lastShotSide: 0,
  };
}

// ==================== 2. DR. CROW (PURPLE PLAGUE SCIENTIST) ====================
function buildDrCrowRig(team?: 'blue' | 'red'): SculptedHeroRig {
  const tex = getTex();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMats: THREE.MeshPhysicalMaterial[] = [];
  const baseArmorColors: number[] = [];
  const baseArmorEmissives: { color: number; intensity: number }[] = [];
  const accents: THREE.Object3D[] = [];
  const eyelids: THREE.Mesh[] = [];

  const charcoal = registerArmor(
    phys(0x1f192d, {
      normalMap: tex.coatWeaveNormal,
      roughnessMap: tex.coatWeaveRough,
      roughness: 0.62,
      metalness: 0.14,
      sheen: 0.55,
      sheenColor: new THREE.Color(0x9333ea),
      clearcoat: 0.18,
    }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const violetTrim = registerArmor(
    phys(0x9333ea, {
      roughness: 0.34,
      metalness: 0.25,
      clearcoat: 0.58,
      emissive: new THREE.Color(0x581c87),
      emissiveIntensity: 0.22,
    }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const magentaPlate = registerArmor(
    phys(0xc026d3, { roughness: 0.3, metalness: 0.3, clearcoat: 0.68 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const leatherBrown = phys(0xffffff, {
    map: tex.leatherBrown,
    roughness: 0.58,
    metalness: 0.08,
  });
  const maskCeramic = phys(0xeef2f7, {
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  });
  const hatBlack = phys(0x161221, { roughness: 0.56, metalness: 0.12, sheen: 0.45 });
  const brass = phys(0xd4a04a, { roughness: 0.26, metalness: 0.88, clearcoat: 0.4 });
  const purpleGlow = glowMat(team === 'red' ? 0xfb7185 : 0xe879f9, 2.5);

  // ---- Pelvis & Brown Leather Utility Belt ----
  const pelvis = new THREE.Mesh(
    makeLathe([[0.16, -0.1], [0.22, 0], [0.21, 0.11], [0.18, 0.15]], 20, 1.06, 0.78),
    charcoal
  );
  pelvis.position.y = 0.94;
  body.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.22, 0.082, 22), leatherBrown);
  belt.scale.set(1.09, 1, 0.84);
  belt.position.y = 1.06;
  body.add(belt);
  const buckle = new THREE.Mesh(makeRoundBox(0.11, 0.092, 0.036, 0.01), brass);
  buckle.position.set(0, 1.06, 0.19);
  body.add(buckle);

  for (const [px, pz, ry] of [
    [-0.16, 0.15, -0.4],
    [0.16, 0.15, 0.4],
    [-0.22, -0.02, -1.4],
    [0.22, -0.02, 1.4],
  ]) {
    const pouch = new THREE.Mesh(makeRoundBox(0.088, 0.11, 0.068, 0.016), leatherBrown);
    pouch.position.set(px, 1.04, pz);
    pouch.rotation.y = ry;
    body.add(pouch);
    const snap = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), brass);
    snap.position.set(px * 1.08, 1.055, pz * 1.15);
    body.add(snap);
  }

  // ---- Torso + Flared Plague-Doctor Trench Coat ----
  const torso = new THREE.Group();
  torso.position.y = 1.06;
  body.add(torso);

  const chest = new THREE.Mesh(
    makeLathe([[0.18, 0], [0.225, 0.22], [0.265, 0.44], [0.22, 0.58], [0.11, 0.63]], 22, 1.06, 0.78),
    charcoal
  );
  torso.add(chest);

  // Iconic bright purple vertical front chest seam & lapels
  const centerStripe = new THREE.Mesh(makeRoundBox(0.055, 0.54, 0.04, 0.008), violetTrim);
  centerStripe.position.set(0, 0.3, 0.19);
  torso.add(centerStripe);

  for (const sx of [-1, 1]) {
    const lapel = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.15, 0.1],
          [0.18, 0.5],
          [0.03, 0.56],
        ],
        0.048,
        0.012
      ),
      violetTrim
    );
    lapel.scale.x = sx;
    lapel.position.set(sx * 0.115, 0.36, 0.145);
    lapel.rotation.y = -sx * 0.25;
    torso.add(lapel);
  }

  // Dramatic tall winged plague collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.175, 0.22, 22, 1, true, Math.PI * 0.2, Math.PI * 1.6),
    charcoal
  );
  collar.rotation.y = Math.PI;
  const collarMat = charcoal.clone();
  collarMat.side = THREE.DoubleSide;
  collar.material = collarMat;
  collar.position.set(0, 0.61, -0.02);
  torso.add(collar);

  const collarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.02, 10, 26, Math.PI * 1.6),
    violetTrim
  );
  collarRim.rotation.x = Math.PI / 2;
  collarRim.rotation.z = -Math.PI * 1.3;
  collarRim.position.set(0, 0.72, -0.02);
  torso.add(collarRim);

  // Back coat plate with iconic winged skull emblem
  const backPlate = new THREE.Mesh(makeRoundBox(0.46, 0.56, 0.088, 0.026), charcoal);
  backPlate.position.set(0, 0.31, -0.155);
  torso.add(backPlate);

  const backSkull = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.44),
    new THREE.MeshStandardMaterial({ map: tex.drCrowBackSkull, roughness: 0.48 })
  );
  backSkull.rotation.y = Math.PI;
  backSkull.position.set(0, 0.32, -0.205);
  torso.add(backSkull);

  // Dramatic split flared coat tails with bright purple trim
  for (const sx of [-1, 1]) {
    const tail = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.24, 0],
          [0.36, -0.78],
          [0.06, -0.72],
        ],
        0.045,
        0.014
      ),
      charcoal
    );
    tail.scale.x = sx;
    tail.position.set(sx * 0.16, -0.34, -0.18);
    tail.rotation.x = 0.22;
    tail.rotation.y = sx * 0.26;
    torso.add(tail);

    const trimEdge = new THREE.Mesh(makeRoundBox(0.32, 0.052, 0.058, 0.012), violetTrim);
    trimEdge.position.set(sx * 0.22, -0.72, -0.26);
    trimEdge.rotation.y = sx * 0.26;
    torso.add(trimEdge);

    // Inner front flared skirt panels
    const sideSkirt = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.18, 0],
          [0.27, -0.66],
          [0.02, -0.62],
        ],
        0.038,
        0.01
      ),
      violetTrim
    );
    sideSkirt.scale.x = sx;
    sideSkirt.position.set(sx * 0.23, -0.32, 0.01);
    sideSkirt.rotation.y = sx * 1.15;
    torso.add(sideSkirt);
  }

  // ---- Head: Wide-Brimmed Hat & Ceramic Crow Beak Mask ----
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.02);
  torso.add(head);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), charcoal);
  hood.scale.set(0.96, 1.04, 1.02);
  hood.position.set(0, 0.2, -0.015);
  head.add(hood);

  // Glossy white plague-doctor faceplate + curved crow beak
  const maskFace = new THREE.Mesh(new THREE.SphereGeometry(0.132, 22, 18), maskCeramic);
  maskFace.scale.set(0.88, 1.06, 0.85);
  maskFace.position.set(0, 0.185, 0.052);
  head.add(maskFace);

  // Sculpted tapered curved beak pointing forward (+Z)
  const beak = new THREE.Mesh(
    makeLathe([[0.008, 0.21], [0.024, 0.16], [0.048, 0.09], [0.072, 0.0]], 18, 0.88, 1.0),
    maskCeramic
  );
  beak.rotation.x = Math.PI * 0.56;
  beak.position.set(0, 0.152, 0.125);
  head.add(beak);

  // Deep dark eye sockets + eerie violet pinpoints
  for (const sx of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 10, 18), hatBlack);
    rim.position.set(sx * 0.054, 0.215, 0.145);
    rim.rotation.y = sx * 0.28;
    head.add(rim);
    const socket = new THREE.Mesh(new THREE.CircleGeometry(0.033, 16), new THREE.MeshBasicMaterial({ color: 0x090512 }));
    socket.position.set(sx * 0.054, 0.215, 0.146);
    socket.rotation.y = sx * 0.28;
    head.add(socket);
    const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), purpleGlow);
    eyeGlow.position.set(sx * 0.052, 0.215, 0.152);
    head.add(eyeGlow);
  }

  // Iconic wide-brimmed plague doctor hat
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.39, 0.032, 32), hatBlack);
  hatBrim.position.set(0, 0.32, 0);
  head.add(hatBrim);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.165, 24), hatBlack);
  hatCrown.position.set(0, 0.405, 0);
  head.add(hatCrown);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.036, 24), violetTrim);
  hatBand.position.set(0, 0.348, 0);
  head.add(hatBand);

  // ---- Arms ----
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.295, 0.505, 0);
    torso.add(arm);

    const pauldron = new THREE.Mesh(makeRoundBox(0.18, 0.14, 0.2, 0.032), violetTrim);
    pauldron.position.set(side * 0.03, 0.04, 0);
    pauldron.rotation.z = -side * 0.28;
    arm.add(pauldron);
    const pAccent = new THREE.Mesh(makeRoundBox(0.15, 0.055, 0.16, 0.016), magentaPlate);
    pAccent.position.set(side * 0.045, 0.075, 0);
    pAccent.rotation.z = -side * 0.28;
    arm.add(pAccent);

    const upper = new THREE.Mesh(
      makeLathe([[0.068, -0.29], [0.08, -0.14], [0.088, 0]], 16),
      charcoal
    );
    arm.add(upper);

    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.075, 0.044, 16), violetTrim);
    strap.position.y = -0.23;
    arm.add(strap);

    const forearm = new THREE.Group();
    forearm.position.y = -0.3;
    arm.add(forearm);

    const lower = new THREE.Mesh(
      makeLathe([[0.058, -0.28], [0.07, -0.14], [0.076, 0]], 16),
      charcoal
    );
    forearm.add(lower);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.062, 16), violetTrim);
    cuff.position.y = -0.22;
    forearm.add(cuff);

    const glove = makeStylizedGlove(side, hatBlack, violetTrim, 1.0);
    glove.position.y = -0.285;
    forearm.add(glove);

    return { arm, forearm };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  // ---- Iconic Glowing Purple Potion Vial in Left Hand + Rising Vapor ----
  const offWeaponPivot = new THREE.Group();
  offWeaponPivot.position.set(-0.02, -0.28, 0.1);
  lArm.forearm.add(offWeaponPivot);

  const vialGroup = new THREE.Group();
  vialGroup.rotation.x = 0.25;
  offWeaponPivot.add(vialGroup);

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.054, 0.19, 16),
    new THREE.MeshStandardMaterial({
      map: tex.drCrowVialLiquid,
      emissive: new THREE.Color(0xd946ef),
      emissiveMap: tex.drCrowVialLiquid,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    })
  );
  liquid.position.y = 0.05;
  vialGroup.add(liquid);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 0.22, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xf5d0fe,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  glass.position.y = 0.055;
  glass.renderOrder = 2;
  vialGroup.add(glass);

  const vialCap = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.064, 0.04, 16), hatBlack);
  vialCap.position.y = 0.17;
  vialGroup.add(vialCap);
  const vialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 16), hatBlack);
  vialBase.position.y = -0.05;
  vialGroup.add(vialBase);

  // Subtle floating purple vapor puffs orbiting above the beaker (driven by rig.orbiters)
  const vaporGroup = new THREE.Group();
  vaporGroup.position.set(0, 0.24, 0);
  vialGroup.add(vaporGroup);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex.drCrowVapor,
        transparent: true,
        opacity: 0.72 - i * 0.12,
        depthWrite: false,
      })
    );
    puff.scale.setScalar(0.16 + i * 0.06);
    puff.position.set((Math.sin(i * 1.9) * 0.04), i * 0.08, Math.cos(i * 2.1) * 0.03);
    vaporGroup.add(puff);
  }

  // ---- Right Hand Compact Alchemical Sidearm Launcher ----
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.3, 0.07);
  rArm.forearm.add(weaponPivot);

  const pistol = new THREE.Group();
  weaponPivot.add(pistol);
  const pBody = new THREE.Mesh(makeRoundBox(0.09, 0.115, 0.42, 0.018), hatBlack);
  pBody.position.set(0, 0.04, 0.18);
  pistol.add(pBody);
  const pTrim = new THREE.Mesh(makeRoundBox(0.098, 0.052, 0.28, 0.012), violetTrim);
  pTrim.position.set(0, 0.08, 0.19);
  pistol.add(pTrim);
  const pCore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 12), purpleGlow);
  pCore.rotation.x = Math.PI / 2;
  pCore.position.set(0, 0.04, 0.34);
  pistol.add(pCore);
  const pGrip = new THREE.Mesh(makeRoundBox(0.056, 0.145, 0.068, 0.012), leatherBrown);
  pGrip.position.set(0, -0.07, 0.06);
  pGrip.rotation.x = 0.26;
  pistol.add(pGrip);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.04, 0.48);
  weaponPivot.add(muzzleNode);
  const muzzleFlash = makeMuzzleFlash(0xe879f9);
  muzzleNode.add(muzzleFlash);

  // ---- Legs & Armored Boots ----
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.132, 0.93, 0);
    body.add(leg);

    const thigh = new THREE.Mesh(
      makeLathe([[0.086, -0.44], [0.112, -0.22], [0.122, 0]], 18),
      charcoal
    );
    leg.add(thigh);
    const knee = new THREE.Mesh(makeRoundBox(0.11, 0.125, 0.065, 0.02), hatBlack);
    knee.position.set(0, -0.42, 0.086);
    leg.add(knee);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    leg.add(shin);

    const calf = new THREE.Mesh(
      makeLathe([[0.072, -0.37], [0.092, -0.18], [0.088, 0]], 18),
      charcoal
    );
    shin.add(calf);
    const shinStrap = new THREE.Mesh(makeRoundBox(0.104, 0.22, 0.062, 0.016), violetTrim);
    shinStrap.position.set(0, -0.19, 0.068);
    shin.add(shinStrap);

    const boot = makeChunkyBoot(hatBlack, violetTrim, violetTrim, charcoal, 1.0, 1.06);
    boot.position.y = -0.37;
    shin.add(boot);

    return { leg, shin };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  const hScale = 1.05;
  root.scale.setScalar(hScale);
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
    offWeaponPivot,
    accents,
    heroId: 'drcrow',
    orbiters: vaporGroup,
    wingsL: null,
    wingsR: null,
    spinnerBarrel: null,
    armorMats,
    baseArmorColors,
    baseArmorEmissives,
    baseY: 0,
    baseHeight: 2.12 * hScale,
    animSeed: 1.7,
    lastShotSide: 0,
  };
}

// ==================== 3. ANDROMETA (WHITE / PINK / CYAN SCI-FI WARRIOR) ====================
function buildAndrometaRig(team?: 'blue' | 'red'): SculptedHeroRig {
  const tex = getTex();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMats: THREE.MeshPhysicalMaterial[] = [];
  const baseArmorColors: number[] = [];
  const baseArmorEmissives: { color: number; intensity: number }[] = [];
  const accents: THREE.Object3D[] = [];
  const eyelids: THREE.Mesh[] = [];

  const pearlWhite = registerArmor(
    phys(0xf8fafc, { roughness: 0.24, metalness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.14 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const obsidian = registerArmor(
    phys(0x1a1a28, { roughness: 0.42, metalness: 0.35, clearcoat: 0.42 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const hotPink = registerArmor(
    phys(0xf43f8e, {
      roughness: 0.26,
      metalness: 0.2,
      clearcoat: 0.78,
      emissive: new THREE.Color(0xbe185d),
      emissiveIntensity: 0.2,
    }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const cyanGlow = glowMat(team === 'red' ? 0xfb7185 : 0x38bdf8, 2.3);
  const skinMat = phys(0xffffff, {
    map: tex.andrometaFace,
    roughness: 0.48,
    metalness: 0.0,
    clearcoat: 0.1,
  });
  const plainSkin = phys(0xf5c8b0, { roughness: 0.5, metalness: 0.0 });
  const hairMat = phys(0xffffff, {
    map: tex.andrometaHair,
    roughness: 0.34,
    metalness: 0.1,
    sheen: 0.65,
  });
  const pinkHair = phys(0xec4899, { roughness: 0.34, metalness: 0.1, sheen: 0.6 });

  // ---- Sculpted Feminine Pelvis & Hip Armor ----
  const pelvis = new THREE.Mesh(
    makeLathe([[0.125, -0.11], [0.215, -0.02], [0.225, 0.06], [0.16, 0.15]], 24, 1.05, 0.82),
    obsidian
  );
  pelvis.position.y = 0.96;
  body.add(pelvis);

  const hipBelt = new THREE.Mesh(makeRoundBox(0.26, 0.08, 0.19, 0.026), pearlWhite);
  hipBelt.position.set(0, 1.0, 0.03);
  body.add(hipBelt);
  for (const sx of [-1, 1]) {
    const hipPlate = new THREE.Mesh(makeRoundBox(0.088, 0.18, 0.14, 0.024), hotPink);
    hipPlate.position.set(sx * 0.21, 0.94, 0.0);
    hipPlate.rotation.z = sx * 0.14;
    body.add(hipPlate);
  }

  // ---- Sleek Hourglass Torso & Back Triangular Core ----
  const torso = new THREE.Group();
  torso.position.y = 1.08;
  body.add(torso);

  const coreSuit = new THREE.Mesh(
    makeLathe(
      [
        [0.135, 0.0],
        [0.122, 0.12],
        [0.162, 0.28],
        [0.195, 0.42],
        [0.17, 0.54],
        [0.085, 0.6],
      ],
      24,
      1.05,
      0.78
    ),
    obsidian
  );
  torso.add(coreSuit);

  // Glossy pearl-white sculpted breastplate armor
  const chestPlate = new THREE.Mesh(
    makePlate(
      [
        [-0.14, -0.14],
        [0.14, -0.14],
        [0.2, 0.12],
        [0.12, 0.18],
        [-0.12, 0.18],
        [-0.2, 0.12],
      ],
      0.14,
      0.026
    ),
    pearlWhite
  );
  chestPlate.position.set(0, 0.36, 0.085);
  torso.add(chestPlate);

  // Glowing cyan front chest core node
  const frontCore = new THREE.Mesh(makeRoundBox(0.085, 0.068, 0.032, 0.012), cyanGlow);
  frontCore.position.set(0, 0.32, 0.175);
  torso.add(frontCore);

  // Sleek white stomach chevron
  const absWhite = new THREE.Mesh(
    makePlate(
      [
        [-0.08, 0.12],
        [0.08, 0.12],
        [0.045, -0.12],
        [-0.045, -0.12],
      ],
      0.06,
      0.016
    ),
    pearlWhite
  );
  absWhite.position.set(0, 0.12, 0.115);
  torso.add(absWhite);

  // Iconic back plate featuring glowing cyan inverted triangle
  const backArmor = new THREE.Mesh(makeRoundBox(0.32, 0.36, 0.075, 0.022), pearlWhite);
  backArmor.position.set(0, 0.36, -0.115);
  torso.add(backArmor);
  const backTri = new THREE.Mesh(
    new THREE.PlaneGeometry(0.27, 0.27),
    new THREE.MeshStandardMaterial({
      map: tex.andrometaBackTri,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap: tex.andrometaBackTri,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );
  backTri.rotation.y = Math.PI;
  backTri.position.set(0, 0.36, -0.158);
  torso.add(backTri);

  // Pink curved side waist ribs
  for (const sx of [-1, 1]) {
    const rib = new THREE.Mesh(makeRoundBox(0.048, 0.22, 0.1, 0.014), hotPink);
    rib.position.set(sx * 0.155, 0.24, 0.03);
    rib.rotation.z = -sx * 0.22;
    torso.add(rib);
  }

  // ---- Head: Expressive Stylized Female Face, White/Pink Bob & Cyan Visor ----
  const head = new THREE.Group();
  head.position.set(0, 0.59, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.07, 0.12, 16), plainSkin);
  neck.position.y = 0.045;
  head.add(neck);
  const choker = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.07, 0.036, 16), obsidian);
  choker.position.y = 0.018;
  head.add(choker);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.132, 26, 22), skinMat);
  face.scale.set(0.9, 1.05, 0.94);
  face.rotation.y = -Math.PI / 2;
  face.position.y = 0.185;
  head.add(face);

  // Sleek cyan translucent visor glasses
  const visorLens = new THREE.Mesh(
    makeRoundBox(0.215, 0.064, 0.032, 0.014),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.55,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  visorLens.position.set(0, 0.2, 0.122);
  head.add(visorLens);

  // Asymmetrical glossy white bob haircut + pink front streak
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18), hairMat);
  hairCap.scale.set(0.98, 1.02, 1.04);
  hairCap.position.set(0, 0.215, -0.024);
  head.add(hairCap);

  const sideBobL = new THREE.Mesh(makeRoundBox(0.072, 0.2, 0.16, 0.026), pearlWhite);
  sideBobL.position.set(-0.115, 0.175, 0.015);
  sideBobL.rotation.z = 0.15;
  head.add(sideBobL);

  const sideBobR = new THREE.Mesh(makeRoundBox(0.078, 0.22, 0.17, 0.026), pearlWhite);
  sideBobR.position.set(0.115, 0.185, 0.025);
  sideBobR.rotation.z = -0.18;
  head.add(sideBobR);

  // Vivid pink sweeping fringe streak
  const pinkStreak = new THREE.Mesh(makeRoundBox(0.075, 0.16, 0.072, 0.02), pinkHair);
  pinkStreak.position.set(0.068, 0.258, 0.095);
  pinkStreak.rotation.z = -0.42;
  pinkStreak.rotation.x = 0.18;
  head.add(pinkStreak);

  // ---- Slender Sci-Fi Arms ----
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.235, 0.49, 0);
    torso.add(arm);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.096, 18, 14), hotPink);
    pauldron.scale.set(1.0, 0.9, 1.08);
    pauldron.position.set(side * 0.015, 0.01, 0);
    arm.add(pauldron);
    const pauldronRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 8, 18), pearlWhite);
    pauldronRing.rotation.y = Math.PI / 2;
    pauldronRing.position.set(side * 0.025, 0.005, 0);
    arm.add(pauldronRing);

    const upper = new THREE.Mesh(
      makeLathe([[0.052, -0.27], [0.062, -0.14], [0.068, 0]], 16),
      obsidian
    );
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.28;
    arm.add(forearm);

    const lower = new THREE.Mesh(
      makeLathe([[0.044, -0.26], [0.056, -0.12], [0.058, 0]], 16),
      pearlWhite
    );
    forearm.add(lower);

    const elbowTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.048, 16), hotPink);
    elbowTrim.position.y = -0.02;
    forearm.add(elbowTrim);

    const glove = makeStylizedGlove(side, obsidian, hotPink, 0.84);
    glove.position.y = -0.265;
    forearm.add(glove);

    return { arm, forearm };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  // ---- Iconic Athletic Sculpted Legs & White/Pink Sci-Fi Boots ----
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.125, 0.95, 0);
    body.add(leg);

    const thigh = new THREE.Mesh(
      makeLathe([[0.072, -0.46], [0.108, -0.24], [0.128, -0.04], [0.102, 0.04]], 20, 0.94, 1.06),
      pearlWhite
    );
    leg.add(thigh);

    const thighStripe = new THREE.Mesh(makeRoundBox(0.048, 0.34, 0.14, 0.016), obsidian);
    thighStripe.position.set(-side * 0.068, -0.22, 0);
    leg.add(thighStripe);

    const thighPink = new THREE.Mesh(makeRoundBox(0.04, 0.18, 0.095, 0.014), hotPink);
    thighPink.position.set(side * 0.085, -0.16, 0.01);
    leg.add(thighPink);

    const knee = new THREE.Mesh(makeRoundBox(0.094, 0.115, 0.062, 0.02), obsidian);
    knee.position.set(0, -0.44, 0.076);
    leg.add(knee);

    const shin = new THREE.Group();
    shin.position.y = -0.46;
    leg.add(shin);

    const calf = new THREE.Mesh(
      makeLathe([[0.058, -0.37], [0.084, -0.16], [0.076, 0]], 18),
      pearlWhite
    );
    shin.add(calf);

    const calfAccent = new THREE.Mesh(makeRoundBox(0.065, 0.24, 0.048, 0.014), hotPink);
    calfAccent.position.set(side * 0.045, -0.16, -0.055);
    shin.add(calfAccent);

    const boot = makeChunkyBoot(pearlWhite, hotPink, obsidian, hotPink, 0.96, 1.02);
    boot.position.y = -0.37;
    shin.add(boot);

    return { leg, shin };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  // ---- Iconic Sleek White / Pink / Cyan Sci-Fi Plasma Pistol ----
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.28, 0.07);
  rArm.forearm.add(weaponPivot);

  const gun = new THREE.Group();
  weaponPivot.add(gun);

  const gBody = new THREE.Mesh(makeRoundBox(0.086, 0.14, 0.46, 0.02), pearlWhite);
  gBody.position.set(0, 0.05, 0.19);
  gun.add(gBody);
  const gCore = new THREE.Mesh(makeRoundBox(0.094, 0.064, 0.34, 0.012), hotPink);
  gCore.position.set(0, 0.08, 0.2);
  gun.add(gCore);
  const gUnder = new THREE.Mesh(makeRoundBox(0.072, 0.068, 0.38, 0.014), obsidian);
  gUnder.position.set(0, -0.015, 0.22);
  gun.add(gUnder);
  const gEmitter = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.14, 14), cyanGlow);
  gEmitter.rotation.x = Math.PI / 2;
  gEmitter.position.set(0, 0.055, 0.46);
  gun.add(gEmitter);
  const gGrip = new THREE.Mesh(makeRoundBox(0.052, 0.14, 0.065, 0.012), obsidian);
  gGrip.position.set(0, -0.075, 0.05);
  gGrip.rotation.x = 0.24;
  gun.add(gGrip);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.055, 0.56);
  weaponPivot.add(muzzleNode);
  const muzzleFlash = makeMuzzleFlash(0xf43f8e);
  muzzleNode.add(muzzleFlash);

  const hScale = 1.01;
  root.scale.setScalar(hScale);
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
    heroId: 'andrometa',
    orbiters: null,
    wingsL: null,
    wingsR: null,
    spinnerBarrel: null,
    armorMats,
    baseArmorColors,
    baseArmorEmissives,
    baseY: 0,
    baseHeight: 2.02 * hScale,
    animSeed: 2.9,
    lastShotSide: 0,
  };
}

// ==================== 4. RONIN (CRIMSON / GOLD / BLACK ARMORED SAMURAI) ====================
function buildRoninRig(team?: 'blue' | 'red'): SculptedHeroRig {
  const tex = getTex();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMats: THREE.MeshPhysicalMaterial[] = [];
  const baseArmorColors: number[] = [];
  const baseArmorEmissives: { color: number; intensity: number }[] = [];
  const accents: THREE.Object3D[] = [];
  const eyelids: THREE.Mesh[] = [];

  const crimson = registerArmor(
    phys(0xdc2626, {
      map: tex.roninFabric,
      roughness: 0.44,
      metalness: 0.16,
      sheen: 0.48,
      sheenColor: new THREE.Color(0xfca5a5),
      clearcoat: 0.34,
    }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const blackArmor = registerArmor(
    phys(0x16171d, { roughness: 0.36, metalness: 0.42, clearcoat: 0.5 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const goldArmor = registerArmor(
    phys(0xeab308, { roughness: 0.22, metalness: 0.88, clearcoat: 0.65 }),
    armorMats,
    baseArmorColors,
    baseArmorEmissives
  );
  const creamTrim = phys(0xf8fafc, { roughness: 0.42, metalness: 0.08 });
  const redGlow = glowMat(team === 'blue' ? 0xf87171 : 0xef4444, 2.8);
  const steelBlade = phys(0xe2e8f0, {
    roughness: 0.12,
    metalness: 0.96,
    anisotropy: 0.8,
    clearcoat: 0.5,
  });

  // ---- Pelvis & Waist Sash + Layered Samurai Tassets ----
  const pelvis = new THREE.Mesh(
    makeLathe([[0.155, -0.1], [0.22, 0], [0.21, 0.1], [0.18, 0.14]], 20, 1.08, 0.78),
    blackArmor
  );
  pelvis.position.y = 0.94;
  body.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.22, 0.088, 22), blackArmor);
  belt.scale.set(1.08, 1, 0.84);
  belt.position.y = 1.05;
  body.add(belt);
  const beltBuckle = new THREE.Mesh(makeRoundBox(0.115, 0.095, 0.04, 0.012), goldArmor);
  beltBuckle.position.set(0, 1.05, 0.19);
  body.add(beltBuckle);

  // Diagonal Katana scabbard strapped at left hip
  const scabbard = new THREE.Mesh(makeRoundBox(0.036, 0.062, 0.86, 0.012), blackArmor);
  scabbard.position.set(-0.26, 0.92, -0.06);
  scabbard.rotation.x = 0.52;
  scabbard.rotation.y = 0.22;
  body.add(scabbard);
  const scabbardCap = new THREE.Mesh(makeRoundBox(0.042, 0.068, 0.08, 0.01), goldArmor);
  scabbardCap.position.set(-0.34, 0.72, -0.4);
  scabbardCap.rotation.x = 0.52;
  body.add(scabbardCap);

  // ---- Torso + Red/White/Black Armored Haori ----
  const torso = new THREE.Group();
  torso.position.y = 1.06;
  body.add(torso);

  const chestCore = new THREE.Mesh(
    makeLathe([[0.18, 0], [0.225, 0.2], [0.26, 0.42], [0.225, 0.58], [0.11, 0.62]], 22, 1.08, 0.76),
    blackArmor
  );
  torso.add(chestCore);

  // Red front samurai tunic vest + crisp white diagonal collar bands
  const frontRed = new THREE.Mesh(makeRoundBox(0.32, 0.5, 0.08, 0.022), crimson);
  frontRed.position.set(0, 0.3, 0.14);
  torso.add(frontRed);

  for (const sx of [-1, 1]) {
    const whiteBand = new THREE.Mesh(makeRoundBox(0.068, 0.54, 0.044, 0.01), creamTrim);
    whiteBand.position.set(sx * 0.12, 0.31, 0.17);
    whiteBand.rotation.z = -sx * 0.16;
    torso.add(whiteBand);
  }

  // Thick iconic crimson cowl scarf around neck
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.072, 14, 24), crimson);
  scarf.rotation.x = Math.PI / 2;
  scarf.scale.set(1.08, 0.92, 1.0);
  scarf.position.set(0, 0.57, 0.0);
  torso.add(scarf);

  // Back black haori panel with embossed gold crest
  const backPanel = new THREE.Mesh(makeRoundBox(0.46, 0.54, 0.085, 0.024), blackArmor);
  backPanel.position.set(0, 0.31, -0.145);
  torso.add(backPanel);
  const backCrest = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.4),
    new THREE.MeshStandardMaterial({ map: tex.roninBackCrest, roughness: 0.34, metalness: 0.4 })
  );
  backCrest.rotation.y = Math.PI;
  backCrest.position.set(0, 0.32, -0.194);
  torso.add(backCrest);

  // Flared crimson/black/gold armored haori tails & front tassets
  for (const sx of [-1, 1]) {
    const backFlap = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.24, 0],
          [0.34, -0.74],
          [0.06, -0.68],
        ],
        0.04,
        0.012
      ),
      blackArmor
    );
    backFlap.scale.x = sx;
    backFlap.position.set(sx * 0.14, -0.34, -0.18);
    backFlap.rotation.x = 0.2;
    torso.add(backFlap);

    const flapRed = new THREE.Mesh(makeRoundBox(0.28, 0.052, 0.054, 0.01), crimson);
    flapRed.position.set(sx * 0.18, -0.68, -0.25);
    torso.add(flapRed);

    const frontTasset = new THREE.Mesh(
      makePlate(
        [
          [0, 0],
          [0.14, 0],
          [0.18, -0.44],
          [0.02, -0.4],
        ],
        0.036,
        0.01
      ),
      crimson
    );
    frontTasset.scale.x = sx;
    frontTasset.position.set(sx * 0.14, -0.22, 0.17);
    frontTasset.rotation.x = -0.14;
    torso.add(frontTasset);

    const tassetGold = new THREE.Mesh(makeRoundBox(0.14, 0.032, 0.046, 0.008), goldArmor);
    tassetGold.position.set(sx * 0.15, -0.41, 0.19);
    torso.add(tassetGold);
  }

  // ---- Head: Wide Conical Kasa Hat, Gold Oni Half-Mask & Flowing Red Ribbon ----
  const head = new THREE.Group();
  head.position.set(0, 0.63, 0.01);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.138, 22, 18), blackArmor);
  cranium.scale.set(0.94, 1.04, 0.96);
  cranium.position.y = 0.19;
  head.add(cranium);

  // Gold samurai half-mask (menpo)
  const mask = new THREE.Mesh(
    makeRoundBox(0.195, 0.13, 0.12, 0.032),
    phys(0xffffff, {
      map: tex.roninMaskPlate,
      roughness: 0.24,
      metalness: 0.85,
      clearcoat: 0.65,
    })
  );
  mask.position.set(0, 0.145, 0.095);
  head.add(mask);

  // Glowing fierce red samurai eyes
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(makeRoundBox(0.056, 0.022, 0.02, 0.005), redGlow);
    eye.position.set(sx * 0.052, 0.215, 0.132);
    eye.rotation.z = -sx * 0.18;
    head.add(eye);
  }

  // Iconic wide conical bamboo kasa hat
  const kasaGeo = new THREE.ConeGeometry(0.46, 0.195, 36);
  const kasaMat = phys(0xffffff, {
    map: tex.roninKasa,
    roughness: 0.65,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const kasa = new THREE.Mesh(kasaGeo, kasaMat);
  kasa.position.set(0, 0.355, 0);
  head.add(kasa);

  const kasaRim = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.016, 10, 36), blackArmor);
  kasaRim.rotation.x = Math.PI / 2;
  kasaRim.position.set(0, 0.262, 0);
  head.add(kasaRim);
  const kasaPeak = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 0.045, 16), goldArmor);
  kasaPeak.position.set(0, 0.445, 0);
  head.add(kasaPeak);

  // Flowing curved red headband ribbon sweeping back-right
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.26, -0.14),
    new THREE.Vector3(0.24, 0.24, -0.28),
    new THREE.Vector3(0.39, 0.16, -0.44),
    new THREE.Vector3(0.52, 0.06, -0.58),
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 18, 0.028, 6, false);
  const ribbon = new THREE.Mesh(ribbonGeo, crimson);
  head.add(ribbon);
  accents.push(ribbon);

  // ---- Arms with Layered Gold/Crimson Samurai Pauldrons ----
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.295, 0.505, 0);
    torso.add(arm);

    // Tiered sode samurai shoulder armor
    const sodeTop = new THREE.Mesh(makeRoundBox(0.185, 0.095, 0.22, 0.02), goldArmor);
    sodeTop.position.set(side * 0.035, 0.05, 0);
    sodeTop.rotation.z = -side * 0.34;
    arm.add(sodeTop);
    const sodeMid = new THREE.Mesh(makeRoundBox(0.195, 0.095, 0.21, 0.018), crimson);
    sodeMid.position.set(side * 0.055, -0.02, 0);
    sodeMid.rotation.z = -side * 0.28;
    arm.add(sodeMid);

    const upper = new THREE.Mesh(
      makeLathe([[0.068, -0.29], [0.08, -0.14], [0.088, 0]], 16),
      blackArmor
    );
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.3;
    arm.add(forearm);

    const lower = new THREE.Mesh(
      makeLathe([[0.058, -0.28], [0.07, -0.14], [0.076, 0]], 16),
      crimson
    );
    forearm.add(lower);

    const bracer = new THREE.Mesh(makeRoundBox(0.102, 0.21, 0.105, 0.02), crimson);
    bracer.position.set(side * 0.008, -0.16, 0);
    forearm.add(bracer);
    const bracerGold = new THREE.Mesh(makeRoundBox(0.108, 0.038, 0.112, 0.008), goldArmor);
    bracerGold.position.set(side * 0.008, -0.23, 0);
    forearm.add(bracerGold);

    const glove = makeStylizedGlove(side, blackArmor, goldArmor, 1.0);
    glove.position.y = -0.285;
    forearm.add(glove);

    return { arm, forearm };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  // ---- Legs & Red/Black/Gold Samurai Greaves ----
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.135, 0.93, 0);
    body.add(leg);

    const thigh = new THREE.Mesh(
      makeLathe([[0.086, -0.44], [0.114, -0.22], [0.126, 0]], 18),
      blackArmor
    );
    leg.add(thigh);

    const knee = new THREE.Mesh(makeRoundBox(0.116, 0.13, 0.068, 0.02), crimson);
    knee.position.set(0, -0.42, 0.088);
    leg.add(knee);
    const kneeGold = new THREE.Mesh(makeRoundBox(0.082, 0.038, 0.024, 0.008), goldArmor);
    kneeGold.position.set(0, -0.37, 0.12);
    leg.add(kneeGold);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    leg.add(shin);

    const calf = new THREE.Mesh(
      makeLathe([[0.074, -0.37], [0.094, -0.18], [0.09, 0]], 18),
      blackArmor
    );
    shin.add(calf);

    const greave = new THREE.Mesh(makeRoundBox(0.108, 0.28, 0.078, 0.018), crimson);
    greave.position.set(0, -0.17, 0.07);
    shin.add(greave);
    const greaveEdge = new THREE.Mesh(makeRoundBox(0.114, 0.036, 0.082, 0.008), goldArmor);
    greaveEdge.position.set(0, -0.05, 0.072);
    shin.add(greaveEdge);

    const boot = makeChunkyBoot(crimson, goldArmor, blackArmor, goldArmor, 1.04, 1.08);
    boot.position.y = -0.37;
    shin.add(boot);

    return { leg, shin };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  // ---- Iconic Cyber-Steel Katana ----
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.29, 0.06);
  rArm.forearm.add(weaponPivot);

  const katana = new THREE.Group();
  weaponPivot.add(katana);

  const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.34, 12), blackArmor);
  tsuka.rotation.x = Math.PI / 2;
  tsuka.position.set(0, 0.01, -0.06);
  katana.add(tsuka);
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 12), goldArmor);
  pommel.rotation.x = Math.PI / 2;
  pommel.position.set(0, 0.01, -0.23);
  katana.add(pommel);
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.016, 18), goldArmor);
  tsuba.rotation.x = Math.PI / 2;
  tsuba.position.set(0, 0.01, 0.12);
  katana.add(tsuba);

  const blade = new THREE.Mesh(
    makePlate(
      [
        [0, -0.022],
        [1.12, -0.012],
        [1.24, 0.012],
        [1.06, 0.032],
        [0, 0.024],
      ],
      0.014,
      0.004
    ),
    steelBlade
  );
  blade.rotation.y = -Math.PI / 2;
  blade.position.set(0, 0.018, 0.72);
  katana.add(blade);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0, 0.02, 1.32);
  weaponPivot.add(muzzleNode);
  const muzzleFlash = makeMuzzleFlash(0xef4444);
  muzzleNode.add(muzzleFlash);

  const hScale = 1.04;
  root.scale.setScalar(hScale);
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
    heroId: 'ronin',
    orbiters: null,
    wingsL: null,
    wingsR: null,
    spinnerBarrel: null,
    armorMats,
    baseArmorColors,
    baseArmorEmissives,
    baseY: 0,
    baseHeight: 2.1 * hScale,
    animSeed: 4.1,
    lastShotSide: 0,
  };
}

export function isFragFourHero(id: string): id is FragFourHeroId {
  return id === 'longshot' || id === 'drcrow' || id === 'andrometa' || id === 'ronin';
}

export function buildFragFourHero3D(
  id: FragFourHeroId,
  team?: 'blue' | 'red'
): SculptedHeroRig {
  switch (id) {
    case 'longshot':
      return buildLongshotRig(team);
    case 'drcrow':
      return buildDrCrowRig(team);
    case 'andrometa':
      return buildAndrometaRig(team);
    case 'ronin':
      return buildRoninRig(team);
  }
}
