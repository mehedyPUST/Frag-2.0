import * as THREE from 'three';
import {
  ARENA_HALF_L,
  ARENA_HALF_W,
  ARENA_JUMP_PADS,
  ARENA_OBSTACLES,
  ARENA_RAMPS,
  HERO_SPECS,
  type HeroClassId,
  type Team,
} from './types';
import {
  createArenaFloorTexture,
  createBannerTexture,
  createConcretePanelTexture,
  createContactShadowTexture,
  createEnergyShieldTexture,
  createSeaTexture,
  createSkyDome,
} from './textures';

export interface HeroRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  weapon: THREE.Group;
  muzzlePoint: THREE.Object3D;
  selectRing: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  overchargeAura: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  baseColors: number[];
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
}

export function createSharedAssets(anisotropy: number): SharedAssets {
  return {
    contactShadowTex: createContactShadowTexture(anisotropy),
    shieldBlueTex: createEnergyShieldTexture('#38bdf8', anisotropy),
    shieldRedTex: createEnergyShieldTexture('#fb7185', anisotropy),
    seaTex: createSeaTexture(anisotropy),
    concreteTex: createConcretePanelTexture(anisotropy),
  };
}

/** Composite 10–14 part procedural hero model pivoted cleanly at ground (y = 0) */
export function buildHeroModel(
  heroId: HeroClassId,
  team: Team,
  assets: SharedAssets
): HeroRig {
  const spec = HERO_SPECS[heroId];
  const isBlue = team === 'blue';
  const teamColor = isBlue ? 0x0284c7 : 0xe11d48;
  const teamBright = isBlue ? 0x38bdf8 : 0xfb7185;
  const armorLight = isBlue ? 0xe0f2fe : 0xffe4e6;
  const darkMetal = 0x1e293b;
  const accent = spec.accentNum;

  const scale = heroId === 'aegis' ? 1.12 : heroId === 'viper' ? 0.96 : 1.0;

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(scale);
  root.add(body);

  // Soft grounded contact shadow
  const shadowGeo = new THREE.PlaneGeometry(1.9 * scale, 1.9 * scale);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: assets.contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.03;
  root.add(shadowMesh);

  // Active player selection ring
  const ringGeo = new THREE.RingGeometry(0.88 * scale, 1.08 * scale, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const selectRing = new THREE.Mesh(ringGeo, ringMat);
  selectRing.position.y = 0.05;
  selectRing.visible = false;
  root.add(selectRing);

  // Overcharge aura ring
  const auraGeo = new THREE.RingGeometry(1.12 * scale, 1.28 * scale, 28);
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const overchargeAura = new THREE.Mesh(auraGeo, auraMat);
  overchargeAura.position.y = 0.07;
  overchargeAura.visible = false;
  root.add(overchargeAura);

  // Shared materials (varied roughness & metalness)
  const armorMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.42,
    metalness: 0.18,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: armorLight,
    roughness: 0.58,
    metalness: 0.06,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: darkMetal,
    roughness: 0.28,
    metalness: 0.82,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.34,
    metalness: 0.35,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: teamBright,
    emissive: accent,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.9,
  });

  const hitFlashMaterials = [armorMat, lightMat, accentMat];
  const baseColors = [teamColor, armorLight, accent];

  // Legs (pivoted at hip height 0.86)
  const buildLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.3), armorMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.36, 0.26), metalMat);
    shin.position.y = -0.56;
    shin.castShadow = true;
    leg.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.16, 0.42), lightMat);
    boot.position.set(0, -0.78, -0.06);
    boot.castShadow = true;
    leg.add(boot);

    return leg;
  };
  const legL = buildLeg(-0.22);
  const legR = buildLeg(0.22);
  body.add(legL, legR);

  // Pelvis & Torso
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.42), metalMat);
  pelvis.position.y = 0.9;
  pelvis.castShadow = true;
  body.add(pelvis);

  const chestW = heroId === 'aegis' ? 0.98 : 0.82;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.66, 0.48), lightMat);
  chest.position.y = 1.32;
  chest.castShadow = true;
  body.add(chest);

  // Armored chestplate trim
  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(chestW * 0.86, 0.36, 0.54), armorMat);
  breastplate.position.set(0, 1.38, -0.02);
  breastplate.castShadow = true;
  body.add(breastplate);

  // Emissive chest core badge
  const coreBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 6), visorMat);
  coreBadge.rotation.x = Math.PI / 2;
  coreBadge.position.set(0, 1.4, -0.29);
  body.add(coreBadge);

  // Shoulder pauldrons
  const pauldronSize = heroId === 'aegis' ? 0.38 : 0.28;
  [-1, 1].forEach((side) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pauldronSize, 0.26, 0.42), armorMat);
    p.position.set(side * (chestW * 0.5 + pauldronSize * 0.32), 1.56, 0);
    p.rotation.z = -side * 0.22;
    p.castShadow = true;
    body.add(p);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(pauldronSize * 1.05, 0.07, 0.44), accentMat);
    stripe.position.set(side * (chestW * 0.5 + pauldronSize * 0.32), 1.63, 0);
    stripe.rotation.z = -side * 0.22;
    body.add(stripe);
  });

  // Backpack / Jetpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.5, 0.26), metalMat);
  pack.position.set(0, 1.34, 0.32);
  pack.castShadow = true;
  body.add(pack);
  [-0.16, 0.16].forEach((ox) => {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.28, 8), accentMat);
    thruster.position.set(ox, 1.24, 0.44);
    body.add(thruster);
  });

  // Head + Helmet + Glowing Visor
  const head = new THREE.Group();
  head.position.set(0, 1.82, 0);
  body.add(head);

  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.48), lightMat);
  helm.castShadow = true;
  head.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), visorMat);
  visor.position.set(0, 0.02, -0.24);
  head.add(visor);

  const crest = new THREE.Mesh(
    new THREE.BoxGeometry(heroId === 'viper' ? 0.1 : 0.18, 0.14, 0.48),
    accentMat
  );
  crest.position.set(0, 0.24, 0.02);
  head.add(crest);

  // Arms
  const armL = new THREE.Group();
  armL.position.set(-(chestW * 0.5 + 0.16), 1.5, 0);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.24), metalMat);
  armLMesh.position.set(0, -0.24, -0.06);
  armLMesh.rotation.x = 0.45;
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(chestW * 0.5 + 0.16, 1.48, 0);
  const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.24), metalMat);
  armRMesh.position.set(0, -0.14, -0.2);
  armRMesh.rotation.x = Math.PI * 0.45;
  armRMesh.castShadow = true;
  armR.add(armRMesh);
  body.add(armR);

  // Distinct Class Weapon (facing -Z forward!)
  const weapon = new THREE.Group();
  weapon.position.set(0, -0.1, -0.45);
  armR.add(weapon);

  const muzzlePoint = new THREE.Object3D();
  if (heroId === 'blaze') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.72), metalMat);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.45), accentMat);
    shroud.position.set(0, 0.07, -0.08);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), lightMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.5);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.14), armorMat);
    mag.position.set(0, -0.16, -0.08);
    weapon.add(rec, shroud, barrel, mag);
    muzzlePoint.position.set(0, 0.03, -0.72);
  } else if (heroId === 'aegis') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.68), metalMat);
    [-0.07, 0.07].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 8), lightMat);
      b.rotation.x = Math.PI / 2;
      b.position.set(bx, 0.02, -0.46);
      weapon.add(b);
    });
    const shieldEmit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.22), accentMat);
    shieldEmit.position.set(0, 0.14, -0.15);
    weapon.add(rec, shieldEmit);
    muzzlePoint.position.set(0, 0.02, -0.72);
  } else if (heroId === 'viper') {
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.88), metalMat);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.92), accentMat);
    rail.position.set(0, 0.04, -0.55);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 10), armorMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.16, -0.06);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), visorMat);
    lens.position.set(0, 0.16, -0.235);
    lens.rotation.y = Math.PI;
    weapon.add(rec, rail, scope, lens);
    muzzlePoint.position.set(0, 0.04, -1.04);
  } else {
    // Nova plasma cannon
    const bodyW = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.72, 10), metalMat);
    bodyW.rotation.x = Math.PI / 2;
    bodyW.position.set(0, 0.02, -0.12);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16), visorMat);
    coil.position.set(0, 0.02, -0.32);
    const drum = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.3), accentMat);
    drum.position.set(0, -0.14, -0.02);
    weapon.add(bodyW, coil, drum);
    muzzlePoint.position.set(0, 0.02, -0.56);
  }
  weapon.add(muzzlePoint);

  // Deployable front energy shield barrier (used by Aegis ability)
  const shieldGeo = new THREE.BoxGeometry(3.8, 2.5, 0.18);
  const shieldMat = new THREE.MeshStandardMaterial({
    color: teamBright,
    map: isBlue ? assets.shieldBlueTex : assets.shieldRedTex,
    emissive: teamColor,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    roughness: 0.15,
    metalness: 0.2,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 1.35, -1.9);
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    root,
    body,
    head,
    legL,
    legR,
    armL,
    armR,
    weapon,
    muzzlePoint,
    selectRing,
    shieldMesh,
    overchargeAura,
    hitFlashMaterials,
    baseColors,
  };
}

/** Multi-part octagonal fortified bunker with rotating turret & energy dome */
export function buildBunkerModel(team: Team, assets: SharedAssets): StructureRig {
  const isBlue = team === 'blue';
  const teamColor = isBlue ? 0x0284c7 : 0xe11d48;
  const teamBright = isBlue ? 0x38bdf8 : 0xfb7185;

  const root = new THREE.Group();

  // Contact shadow
  const shadowGeo = new THREE.PlaneGeometry(7.2, 7.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: assets.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  shadow.position.y = 0.03;
  root.add(shadow);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    map: assets.concreteTex,
    roughness: 0.72,
    metalness: 0.06,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.75,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.3,
  });

  // Base plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.05, 1.0, 8), concreteMat);
  plinth.position.y = 0.5;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // Team armored band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 0.55, 8), coreMat);
  band.position.y = 1.25;
  band.castShadow = true;
  root.add(band);

  // Armored body
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.25, 1.2, 8), concreteMat);
  upper.position.y = 2.05;
  upper.castShadow = true;
  root.add(upper);

  // Rotating turret head
  const turret = new THREE.Group();
  turret.position.y = 2.85;
  root.add(turret);

  const domeCap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 0.72, 8), metalMat);
  domeCap.castShadow = true;
  turret.add(domeCap);

  [-0.32, 0.32].forEach((bx) => {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.85, 8), metalMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(bx, 0.05, -1.25);
    gun.castShadow = true;
    turret.add(gun);
  });

  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.16), coreMat);
  lens.position.set(0, 0.1, -1.18);
  turret.add(lens);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.05, -2.25);
  turret.add(muzzlePoint);

  // Health indicator ground ring
  const hpRingGeo = new THREE.RingGeometry(3.25, 3.65, 32);
  hpRingGeo.rotateX(-Math.PI / 2);
  const hpRingMat = new THREE.MeshBasicMaterial({
    color: teamBright,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const hpRing = new THREE.Mesh(hpRingGeo, hpRingMat);
  hpRing.position.y = 0.06;
  root.add(hpRing);

  // Translucent hex shield dome
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({
      color: teamBright,
      map: isBlue ? assets.shieldBlueTex : assets.shieldRedTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.15,
    })
  );
  shieldDome.position.y = 0.1;
  shieldDome.renderOrder = 3;
  root.add(shieldDome);

  return { root, turret, shieldDome, hpRing, hpRingMat, muzzlePoint, coreMat };
}

/** Grand Base Core monument with pylons, floating crystal & orbital rings */
export function buildCoreModel(team: Team, assets: SharedAssets): StructureRig {
  const isBlue = team === 'blue';
  const teamColor = isBlue ? 0x0284c7 : 0xe11d48;
  const teamBright = isBlue ? 0x38bdf8 : 0xfb7185;

  const root = new THREE.Group();

  const shadowGeo = new THREE.PlaneGeometry(10.5, 10.5);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: assets.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  shadow.position.y = 0.03;
  root.add(shadow);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: assets.concreteTex,
    roughness: 0.68,
    metalness: 0.08,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: teamBright,
    emissive: teamColor,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.4,
  });

  // Stepped circular base
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.7, 12), stoneMat);
  base1.position.y = 0.35;
  base1.castShadow = true;
  base1.receiveShadow = true;
  root.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 0.9, 12), metalMat);
  base2.position.y = 1.1;
  base2.castShadow = true;
  root.add(base2);

  // 4 Pylons leaning around crystal
  for (let i = 0; i < 4; i++) {
    const angle = (Math.PI / 2) * i + Math.PI / 4;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 5.2, 0.95), stoneMat);
    pylon.position.set(Math.cos(angle) * 2.8, 2.75, Math.sin(angle) * 2.8);
    pylon.rotation.y = -angle + Math.PI / 2;
    pylon.rotation.x = -0.14;
    pylon.castShadow = true;
    root.add(pylon);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 1.0), coreMat);
    tip.position.set(Math.cos(angle) * 2.5, 5.3, Math.sin(angle) * 2.5);
    tip.rotation.y = -angle + Math.PI / 2;
    root.add(tip);
  }

  // Floating rotating crystal core
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.55, 0), coreMat);
  crystal.position.y = 3.85;
  crystal.scale.set(0.9, 1.45, 0.9);
  crystal.castShadow = true;
  root.add(crystal);

  // Dual orbital rings
  const haloA = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.1, 10, 40), metalMat);
  haloA.position.y = 3.85;
  haloA.rotation.x = Math.PI * 0.36;
  root.add(haloA);

  const haloB = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.08, 10, 40), coreMat);
  haloB.position.y = 3.85;
  haloB.rotation.y = Math.PI * 0.4;
  haloB.rotation.x = -Math.PI * 0.25;
  root.add(haloB);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 4.4, 0);
  root.add(muzzlePoint);

  const hpRingGeo = new THREE.RingGeometry(4.95, 5.45, 40);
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

  return { root, crystal, haloA, haloB, hpRing, hpRingMat, muzzlePoint, coreMat };
}

/** Floating rotating pickup (medkit or overcharge crystal) */
export function buildPickupModel(kind: 'med' | 'overcharge', assets: SharedAssets): THREE.Group {
  const g = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.2, 0.14, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.2,
    })
  );
  pad.position.y = 0.07;
  g.add(pad);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.22, 1.4, 24),
    new THREE.MeshBasicMaterial({
      color: kind === 'med' ? 0x10b981 : 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  const icon = new THREE.Group();
  icon.name = 'pickupIcon';
  icon.position.y = 1.15;
  g.add(icon);

  if (kind === 'med') {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.38), white);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.44), mat);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.44), mat);
    icon.add(box, barV, barH);
  } else {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.5,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mat);
    gem.scale.set(0.85, 1.35, 0.85);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 8, 24), mat);
    halo.rotation.x = Math.PI / 3;
    icon.add(gem, halo);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({
      map: assets.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.35,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  return g;
}

/** Sunlit Mediterranean coastal stadium arena + extended island/sea/trees perimeter */
export function buildArenaEnvironment(
  scene: THREE.Scene,
  assets: SharedAssets,
  maxAnisotropy: number
): { seaMesh: THREE.Mesh; jumpPadRings: THREE.Mesh[] } {
  // Sky dome
  const sky = createSkyDome();
  scene.add(sky);

  // Horizon-matched fog
  scene.fog = new THREE.Fog(0xdbeafe, 95, 250);
  scene.background = new THREE.Color(0xbae6fd);

  // Shimmering ocean far below the coastal island
  const seaMat = new THREE.MeshStandardMaterial({
    map: assets.seaTex,
    color: 0x0ea5e9,
    roughness: 0.22,
    metalness: 0.35,
  });
  const seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), seaMat);
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = -8.5;
  scene.add(seaMesh);

  // Extended terraced limestone island base (so arena feels grounded in a real coastal world)
  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.88,
    metalness: 0.02,
  });
  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(84, 5, 118), cliffMat);
  islandTop.position.y = -2.55;
  islandTop.receiveShadow = true;
  scene.add(islandTop);

  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(72, 92, 8.5, 10), cliffMat);
  islandBase.scale.set(0.88, 1, 1.24);
  islandBase.position.y = -6.2;
  scene.add(islandBase);

  // Grassy coastal terraces outside walls
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d9a5b, roughness: 0.92, metalness: 0.0 });
  [-36, 36].forEach((gx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 114), grassMat);
    strip.position.set(gx, -0.05, 0);
    strip.receiveShadow = true;
    scene.add(strip);
  });

  // Main playable arena floor
  const floorTex = createArenaFloorTexture(maxAnisotropy);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF_W * 2, ARENA_HALF_L * 2),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Obstacle geometry matching ARENA_OBSTACLES 1:1
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    map: assets.concreteTex,
    roughness: 0.7,
    metalness: 0.08,
  });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.2 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45, metalness: 0.2 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.38 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 });

  for (const ob of ARENA_OBSTACLES) {
    const w = ob.maxX - ob.minX;
    const h = ob.maxY - ob.minY;
    const d = ob.maxZ - ob.minZ;
    const cx = (ob.minX + ob.maxX) / 2;
    const cy = (ob.minY + ob.maxY) / 2;
    const cz = (ob.minZ + ob.maxZ) / 2;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concreteMat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Top trim accent
    const trimMat = ob.style === 'platform'
      ? goldTrimMat
      : cz > 4
      ? blueTrimMat
      : cz < -4
      ? redTrimMat
      : goldTrimMat;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.16), trimMat);
    cap.position.set(cx, ob.maxY - 0.08, cz);
    cap.receiveShadow = true;
    scene.add(cap);

    // Dark base plinth line
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.2, d + 0.12), darkMetalMat);
    plinth.position.set(cx, 0.1, cz);
    scene.add(plinth);
  }

  // Ramps up to the elevated mid bridge
  for (const r of ARENA_RAMPS) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(r.length, 0);
    shape.lineTo(r.dirZ === -1 ? 0 : r.length, r.height);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: r.width, bevelEnabled: false });
    // Align extruded ramp with world X (width) and Z (length)
    geo.translate(-r.length / 2, 0, -r.width / 2);
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, concreteMat);
    mesh.position.set(r.x, 0, r.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Painted edge rails
    [-r.width / 2, r.width / 2].forEach((sideX) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.35, Math.hypot(r.length, r.height)),
        r.dirZ === -1 ? blueTrimMat : redTrimMat
      );
      const slopeAngle = Math.atan2(r.height, r.length);
      rail.position.set(r.x + sideX, r.height / 2 + 0.14, r.z);
      rail.rotation.x = r.dirZ === -1 ? slopeAngle : -slopeAngle;
      scene.add(rail);
    });
  }

  // Glowing jump pads
  const jumpPadRings: THREE.Mesh[] = [];
  for (const jp of ARENA_JUMP_PADS) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(jp.radius, jp.radius + 0.25, 0.24, 20),
      darkMetalMat
    );
    base.position.set(jp.x, 0.12, jp.z);
    base.receiveShadow = true;
    scene.add(base);

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.4, jp.radius * 0.8, 24), glowMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(jp.x, 0.26, jp.z);
    scene.add(inner);
    jumpPadRings.push(inner);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(jp.radius * 0.65, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(jp.x, 0.52, jp.z);
    scene.add(halo);
  }

  // Arena perimeter low walls + tall translucent safety glass panels + stadium banners
  const wallH = 3.2;
  const sideWallGeo = new THREE.BoxGeometry(1.4, wallH, ARENA_HALF_L * 2 + 2.8);
  [-ARENA_HALF_W - 0.7, ARENA_HALF_W + 0.7].forEach((wx) => {
    const w = new THREE.Mesh(sideWallGeo, concreteMat);
    w.position.set(wx, wallH / 2, 0);
    w.castShadow = true;
    w.receiveShadow = true;
    scene.add(w);
  });

  const endWallGeo = new THREE.BoxGeometry(ARENA_HALF_W * 2 + 2.8, wallH, 1.4);
  [-ARENA_HALF_L - 0.7, ARENA_HALF_L + 0.7].forEach((wz) => {
    const w = new THREE.Mesh(endWallGeo, concreteMat);
    w.position.set(0, wallH / 2, wz);
    w.castShadow = true;
    w.receiveShadow = true;
    scene.add(w);
    const accentBand = new THREE.Mesh(
      new THREE.BoxGeometry(ARENA_HALF_W * 2 + 2.9, 0.45, 1.55),
      wz > 0 ? blueTrimMat : redTrimMat
    );
    accentBand.position.set(0, wallH - 0.2, wz);
    scene.add(accentBand);
  });

  // Stadium banners along sides
  const bannerBlueMat = new THREE.MeshStandardMaterial({
    map: createBannerTexture('#0284c7', '#38bdf8', maxAnisotropy),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const bannerRedMat = new THREE.MeshStandardMaterial({
    map: createBannerTexture('#e11d48', '#fb7185', maxAnisotropy),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  [-ARENA_HALF_W - 2.6, ARENA_HALF_W + 2.6].forEach((bx) => {
    [-38, -22, -8, 8, 22, 38].forEach((bz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 8), darkMetalMat);
      pole.position.set(bx, 4.75, bz);
      scene.add(pole);

      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 5.2),
        bz > 0 ? bannerBlueMat : bannerRedMat
      );
      banner.position.set(bx > 0 ? bx - 0.4 : bx + 0.4, 6.2, bz);
      banner.rotation.y = Math.PI / 2;
      scene.add(banner);
    });
  });

  // Corner stadium light towers
  [
    [-ARENA_HALF_W - 3.5, -ARENA_HALF_L - 3.5],
    [ARENA_HALF_W + 3.5, -ARENA_HALF_L - 3.5],
    [-ARENA_HALF_W - 3.5, ARENA_HALF_L + 3.5],
    [ARENA_HALF_W + 3.5, ARENA_HALF_L + 3.5],
  ].forEach(([tx, tz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 19, 8), darkMetalMat);
    mast.position.set(tx, 9.5, tz);
    scene.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 1.0), concreteMat);
    head.position.set(tx, 19.2, tz);
    head.lookAt(0, 0, 0);
    scene.add(head);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.85, 0.25),
      new THREE.MeshBasicMaterial({ color: 0xfefce8 })
    );
    lamp.position.set(tx, 19.2, tz);
    lamp.lookAt(0, 0, 0);
    lamp.translateZ(0.45);
    scene.add(lamp);
  });

  // Instanced Mediterranean Cypress trees around the coastal perimeter
  const treePositions: [number, number, number][] = [];
  for (let i = 0; i < 32; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -50 + (Math.floor(i / 2) / 15) * 100;
    const x = side * (35.5 + ((i * 19) % 5) * 1.15);
    const s = 0.85 + ((i * 37) % 10) * 0.04;
    treePositions.push([x, z, s]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.95 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const foliageGeo = new THREE.ConeGeometry(1.4, 5.2, 7);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f7a4d, roughness: 0.88 });
  const foliage = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  treePositions.forEach(([x, z, s], idx) => {
    dummy.position.set(x, 1.1 * s, z);
    dummy.scale.setScalar(s);
    dummy.rotation.y = idx * 1.3;
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, 3.8 * s, z);
    dummy.scale.set(s * 0.95, s * 1.05, s * 0.95);
    dummy.updateMatrix();
    foliage.setMatrixAt(idx, dummy.matrix);

    tint.setHSL(0.36 + ((idx % 5) - 2) * 0.015, 0.44, 0.3 + (idx % 4) * 0.03);
    foliage.setColorAt(idx, tint);
  });
  trunks.computeBoundingSphere();
  foliage.computeBoundingSphere();
  if (foliage.instanceColor) foliage.instanceColor.needsUpdate = true;
  scene.add(trunks, foliage);

  // Distant coastal mountain islands ringing the horizon
  const islandMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.92,
    metalness: 0.0,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.25;
    const dist = 148 + (i % 3) * 28;
    const h = 24 + (i % 4) * 10;
    const r = 24 + (i % 3) * 12;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), islandMat);
    peak.position.set(Math.cos(a) * dist, h * 0.25 - 8.5, Math.sin(a) * dist);
    peak.rotation.y = i * 0.9;
    scene.add(peak);
  }

  return { seaMesh, jumpPadRings };
}
