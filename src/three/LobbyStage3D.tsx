import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GraphicsQuality, LightingPreset, getEquippedSkin, heroById, PlayerProfile } from '../data/fraggoModels';
import {
  afterDraw,
  createAsphaltTextures,
  createBuildingFacadeTexture,
  createCarbonWeaveTexture,
  createContactShadowTexture,
  createRenderer,
  createSkyDome,
  disposeObject3D,
  getLightingConfig,
  setupRoomEnvironment,
} from './glUtils';
import { subscribeCustomModels } from './gltfCharacterLoader';
import { HeroRig, buildHeroRig, updateHeroRig } from './heroRigBuilder';

interface LobbyStage3DProps {
  selectedHeroId: string;
  squadIds: string[];
  profile: PlayerProfile;
  inspectorMode?: boolean;
  inspectTrigger?: number;
  resetFocusTrigger?: number;
  graphicsQuality?: GraphicsQuality;
  lightingPreset?: LightingPreset;
  onFocusChange?: (focusedHeroId: string | null) => void;
}

// Reusable scratch colors/vectors to prevent GC allocations inside tick loop
const _targetAccent = new THREE.Color();
const _curAccent = new THREE.Color(0x38bdf8);
const _warmWhite = new THREE.Color(0xfff4d6);
const _camTargetPos = new THREE.Vector3(0, 2.02, 5.95);
const _camTargetLook = new THREE.Vector3(0, 1.18, 0);
const _curCamLook = new THREE.Vector3(0, 1.18, 0);
const _rigWorldPos = new THREE.Vector3();
const _rigWorldQuat = new THREE.Quaternion();
const _rigForward = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

export const LobbyStage3D: React.FC<LobbyStage3DProps> = ({
  selectedHeroId,
  squadIds,
  profile,
  inspectorMode = false,
  inspectTrigger = 0,
  resetFocusTrigger = 0,
  graphicsQuality = GraphicsQuality.AUTO,
  lightingPreset = LightingPreset.GOLDEN_HOUR,
  onFocusChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    selectedHeroId,
    squadIds,
    profile,
    inspectorMode,
    lightingPreset,
    onFocusChange,
  });
  stateRef.current = { selectedHeroId, squadIds, profile, inspectorMode, lightingPreset, onFocusChange };

  const rebuildHeroesRef = useRef<(() => void) | null>(null);
  const triggerInspectRef = useRef<(() => void) | null>(null);
  const resetFocusRef = useRef<(() => void) | null>(null);
  const lastHeroIdRef = useRef<string>(selectedHeroId);

  useEffect(() => {
    rebuildHeroesRef.current?.();
    lastHeroIdRef.current = selectedHeroId;
  }, [selectedHeroId, squadIds.join(','), JSON.stringify(profile.equippedSkins), inspectorMode]);

  useEffect(() => {
    if (inspectTrigger > 0) {
      triggerInspectRef.current?.();
    }
  }, [inspectTrigger]);

  useEffect(() => {
    if (resetFocusTrigger > 0) {
      resetFocusRef.current?.();
    }
  }, [resetFocusTrigger]);

  useEffect(() => {
    const unsub = subscribeCustomModels(() => rebuildHeroesRef.current?.());
    return unsub;
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, profile: qProf, isSoftwareGl } = createRenderer(container, graphicsQuality);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const lCfg = getLightingConfig(stateRef.current.lightingPreset);
    renderer.toneMappingExposure = lCfg.exposure;
    scene.fog = new THREE.Fog(lCfg.fogColor, 34, 185);
    const envTex = setupRoomEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      stateRef.current.inspectorMode ? 36 : 40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      420,
    );

    // Custom GLSL atmospheric sky dome
    const sky = createSkyDome(stateRef.current.lightingPreset);
    scene.add(sky.mesh);

    // 3-point warm/cool cinematic lighting rig + hero-tinted pedestal bounce light
    const keyLight = new THREE.DirectionalLight(lCfg.keyColor, lCfg.keyIntensity);
    keyLight.position.set(8, 13, 10);
    if (qProf.shadows) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(qProf.shadowMapSize, qProf.shadowMapSize);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 36;
      const d = 8.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(lCfg.hemiSky, lCfg.hemiGround, lCfg.hemiIntensity);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(lCfg.rimColor, lCfg.rimIntensity);
    rimLight.position.set(-7, 6.5, -9);
    scene.add(rimLight);

    const heroAccentLight = new THREE.PointLight(0x38bdf8, 4.2, 11, 1.8);
    heroAccentLight.position.set(0, 1.6, 2.2);
    scene.add(heroAccentLight);

    // Shared procedural PBR textures
    const asphalt = createAsphaltTextures(maxAniso);
    asphalt.map.repeat.set(4.5, 4.5);
    asphalt.roughnessMap.repeat.set(4.5, 4.5);
    asphalt.bumpMap.repeat.set(4.5, 4.5);
    const carbonTex = createCarbonWeaveTexture(maxAniso);
    carbonTex.repeat.set(4, 4);

    // Main futuristic Solaris Hangar landing pad deck
    const deckMat = new THREE.MeshStandardMaterial({
      map: asphalt.map,
      roughnessMap: asphalt.roughnessMap,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.02,
      roughness: 0.68,
      metalness: 0.28,
    });
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(19, 20.5, 0.9, 48), deckMat);
    deck.position.y = -0.45;
    deck.receiveShadow = true;
    scene.add(deck);

    // Outer metallic deck curb ring with chamfered step
    const curbRing = new THREE.Mesh(
      new THREE.TorusGeometry(13.8, 0.26, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.85 }),
    );
    curbRing.rotation.x = Math.PI / 2;
    curbRing.position.y = 0.08;
    scene.add(curbRing);

    // Segmented runway/helipad chevron arcs around pedestal
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.16,
      metalness: 0.2,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd426,
      emissive: 0xd97706,
      emissiveIntensity: 0.52,
      roughness: 0.24,
      metalness: 0.92,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: carbonTex,
      roughness: 0.42,
      metalness: 0.82,
    });
    const armorTrimMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.28,
      metalness: 0.88,
    });

    // Recessed floor tech strips radiating from pedestal
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 4.2), i % 2 === 0 ? accentGlowMat : armorTrimMat);
      strip.position.set(Math.sin(a) * 5.6, 0.015, Math.cos(a) * 5.6);
      strip.rotation.y = a;
      scene.add(strip);
    }

    // Main circular tiered hero showcase pedestal
    const pedLower = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.38, 0.14, 48), steelMat);
    pedLower.position.y = 0.07;
    pedLower.receiveShadow = true;
    scene.add(pedLower);

    const pedTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.88, 0.12, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f1c33, roughness: 0.26, metalness: 0.86 }),
    );
    pedTop.position.y = 0.18;
    pedTop.receiveShadow = true;
    scene.add(pedTop);

    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.036, 12, 56), goldMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.24;
    scene.add(goldRing);

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.026, 10, 64), accentGlowMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.06;
    scene.add(haloRing);

    const floorScanRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.15, 0.022, 8, 72),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.62,
      }),
    );
    floorScanRing.rotation.x = Math.PI / 2;
    floorScanRing.position.y = 0.03;
    scene.add(floorScanRing);

    // Expanding burst ring played on hero switch
    const burstRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const burstRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.92, 48), burstRingMat);
    burstRing.rotation.x = -Math.PI / 2;
    burstRing.position.y = 0.26;
    scene.add(burstRing);

    // Subtle overhead volumetric-style spotlight cone (purely additive, zero post-process cost)
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfff0cc,
      transparent: true,
      opacity: 0.048,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const spotCone = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 3.6, 8.5, 32, 1, true), coneMat);
    spotCone.position.set(0, 4.45, 0);
    scene.add(spotCone);

    // Futuristic Hangar Gantry Arches & Pylons (framing hero cleanly in background)
    const hangarGroup = new THREE.Group();
    scene.add(hangarGroup);
    const makeArchPylon = (side: number) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 2.2), steelMat);
      base.position.set(0, 0.55, 0);
      g.add(base);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.92, 8.2, 1.35), steelMat);
      leg.position.set(-side * 0.65, 4.6, 0);
      leg.rotation.z = side * 0.16;
      leg.castShadow = qProf.shadows;
      g.add(leg);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.26, 6.2, 0.35), armorTrimMat);
      brace.position.set(-side * 0.08, 3.5, 0.68);
      brace.rotation.z = side * 0.16;
      g.add(brace);

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 6.8, 0.12), accentGlowMat);
      led.position.set(-side * 0.92, 4.4, 0.64);
      led.rotation.z = side * 0.16;
      g.add(led);

      // Overhead spot pod angled at hero
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.65, 12), armorTrimMat);
      pod.position.set(-side * 1.45, 8.25, 0.9);
      pod.rotation.set(0.55, 0, side * 0.45);
      g.add(pod);

      g.position.set(side * 6.8, 0, -5.8);
      g.rotation.y = -side * 0.24;
      return g;
    };
    hangarGroup.add(makeArchPylon(-1));
    hangarGroup.add(makeArchPylon(1));

    // Overhead bridge beam spanning both pylons
    const gantryBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.72, 1.15), steelMat);
    gantryBeam.position.set(0, 8.55, -5.0);
    hangarGroup.add(gantryBeam);
    const gantryLed = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.1, 0.14), accentGlowMat);
    gantryLed.position.set(0, 8.2, -4.42);
    hangarGroup.add(gantryLed);

    // Tactical crates & barrier props flanking perimeter (grounded bottom-center)
    const addCrate = (x: number, z: number, rotY: number, scale = 1) => {
      const cg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.15 * scale, 0.78 * scale, 0.85 * scale),
        new THREE.MeshStandardMaterial({ color: 0x2a3447, roughness: 0.58, metalness: 0.45 }),
      );
      body.position.y = 0.39 * scale;
      body.castShadow = qProf.shadows;
      body.receiveShadow = true;
      cg.add(body);
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.2 * scale, 0.12 * scale, 0.9 * scale),
        armorTrimMat,
      );
      lid.position.y = 0.8 * scale;
      cg.add(lid);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.95 * scale, 0.08 * scale, 0.88 * scale), goldMat);
      stripe.position.y = 0.42 * scale;
      cg.add(stripe);
      cg.position.set(x, 0, z);
      cg.rotation.y = rotY;
      hangarGroup.add(cg);
    };
    addCrate(-5.2, -2.4, 0.38, 1.0);
    addCrate(-4.1, -3.5, -0.25, 0.75);
    addCrate(5.1, -2.6, -0.42, 0.95);
    addCrate(4.3, -3.9, 0.22, 0.72);

    // Distant rotating tactical radar dish on west gantry
    const radarTower = new THREE.Group();
    const rtMast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 4.6, 10), armorTrimMat);
    rtMast.position.y = 2.3;
    radarTower.add(rtMast);
    const radarHead = new THREE.Group();
    radarHead.position.y = 4.7;
    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 0.28, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 }),
    );
    dish.rotation.x = Math.PI * 0.36;
    radarHead.add(dish);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff334b }),
    );
    beacon.position.y = 0.95;
    radarHead.add(beacon);
    radarTower.add(radarHead);
    radarTower.position.set(-10.5, 0, -10.5);
    hangarGroup.add(radarTower);

    // Side pedestals for flanking squad mates (hidden in inspector mode)
    const sideOffsets: [number, number, number][] = [
      [-2.95, 0, -1.75],
      [2.95, 0, -1.75],
      [0, 0, -3.3],
    ];
    const sidePedGroup = new THREE.Group();
    scene.add(sidePedGroup);
    for (const [sx, sy, sz] of sideOffsets) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 1.12, 0.16, 32), steelMat);
      sp.position.set(sx, sy + 0.08, sz);
      sp.receiveShadow = true;
      sidePedGroup.add(sp);
      const sr = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.024, 8, 36), accentGlowMat);
      sr.rotation.x = Math.PI / 2;
      sr.position.set(sx, sy + 0.17, sz);
      sidePedGroup.add(sr);
    }

    // Coastal skyline backdrop towers with rooftop warning beacons
    const cityGroup = new THREE.Group();
    scene.add(cityGroup);
    const facades = [
      createBuildingFacadeTexture(0, lCfg.nightFactor, maxAniso),
      createBuildingFacadeTexture(1, lCfg.nightFactor, maxAniso),
      createBuildingFacadeTexture(2, lCfg.nightFactor, maxAniso),
    ];
    const beaconMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (i % 2) * 0.08;
      const dist = 38 + (i % 4) * 14;
      const bw = 5.5 + (i % 3) * 3.5;
      const bd = 5.5 + ((i + 1) % 3) * 3.2;
      const bh = 18 + ((i * 7) % 28);
      const fac = facades[i % 3];
      const bMat = new THREE.MeshStandardMaterial({
        map: fac.map,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: fac.emissiveMap,
        emissiveIntensity: lCfg.nightFactor > 0.5 ? 0.95 : 0.42,
        roughness: 0.4,
        metalness: 0.6,
      });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      tower.position.set(tx, bh * 0.5 - 12, tz);
      cityGroup.add(tower);

      if (i % 3 === 0) {
        const rb = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 8, 8),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff4d6d : 0x38bdf8 }),
        );
        rb.position.set(tx, bh - 11.4, tz);
        cityGroup.add(rb);
        beaconMeshes.push(rb);
      }
    }

    // Contact shadow grounding disc
    const contactTex = createContactShadowTexture();
    const makeShadowDisc = (radius: number) => {
      const d = new THREE.Mesh(
        new THREE.PlaneGeometry(radius, radius),
        new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.68, depthWrite: false }),
      );
      d.rotation.x = -Math.PI / 2;
      d.position.y = 0.25;
      return d;
    };

    // Drifting atmosphere motes
    const moteCount = qProf.dustCount;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 18;
      motePositions[i * 3 + 1] = 0.4 + Math.random() * 6.5;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const motesMat = new THREE.PointsMaterial({
      color: 0xffe49e,
      size: 0.068,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, motesMat);
    scene.add(motes);

    // Dynamic hero showcase container
    const leadGroup = new THREE.Group();
    leadGroup.position.set(0, 0.24, 0);
    scene.add(leadGroup);
    leadGroup.add(makeShadowDisc(2.25));

    const squadGroup = new THREE.Group();
    scene.add(squadGroup);

    let leadRig: HeroRig | null = null;
    let squadRigs: HeroRig[] = [];

    // Dynamic animation & click-to-focus camera state
    let selectPop = 0;
    let burstTimer = 0;
    let inspectTimer = 0;
    let inspectBlend = 0;
    let focusedKey: string | null = null;
    let yaw = 0.2;
    let yawVel = 0;
    let dragging = false;
    let movedDist = 0;
    let lastX = 0;

    const setFocus = (key: string | null, heroId: string | null) => {
      if (focusedKey === key) return;
      focusedKey = key;
      stateRef.current.onFocusChange?.(heroId);
    };

    resetFocusRef.current = () => setFocus(null, null);

    triggerInspectRef.current = () => {
      inspectTimer = 2.9;
      if (leadRig) {
        setFocus('lead', stateRef.current.selectedHeroId);
      }
    };

    const rebuildHeroes = () => {
      const { selectedHeroId: selId, squadIds: sqIds, profile: prof, inspectorMode: insp } = stateRef.current;
      sidePedGroup.visible = !insp;
      squadGroup.visible = !insp;
      hangarGroup.visible = true;

      if (leadRig) {
        leadGroup.remove(leadRig.root);
        disposeObject3D(leadRig.root);
        leadRig = null;
      }
      for (const r of squadRigs) {
        squadGroup.remove(r.root);
        disposeObject3D(r.root);
      }
      squadRigs = [];

      const leadSpec = heroById(selId);
      const leadSkin = getEquippedSkin(prof, leadSpec.id);
      _targetAccent.setHex(leadSpec.accentColor);
      leadRig = buildHeroRig(leadSpec, leadSkin.tintHex, false);
      leadRig.root.rotation.y = Math.PI; // face forward toward camera (+Z)
      leadRig.root.userData.focusKey = 'lead';
      leadRig.root.userData.focusHeroId = leadSpec.id;
      leadGroup.add(leadRig.root);

      // Play smooth entrance flourish and reset focus to show full stage on hero switch
      setFocus(null, null);
      selectPop = 1.0;
      burstTimer = 0.65;
      inspectTimer = 0;
      yaw = 0.16;
      yawVel = 0.055;

      if (!insp) {
        const flanks = sqIds.filter((id) => id !== selId).slice(0, 3);
        flanks.forEach((id, idx) => {
          const spec = heroById(id);
          const skin = getEquippedSkin(prof, id);
          const rig = buildHeroRig(spec, skin.tintHex, false);
          const [sx, sy, sz] = sideOffsets[idx];
          rig.root.position.set(sx, sy + 0.16, sz);
          rig.root.scale.multiplyScalar(0.91);
          rig.root.rotation.y = Math.PI + (idx === 0 ? 0.28 : idx === 1 ? -0.28 : 0);
          rig.root.userData.focusKey = `squad_${idx}`;
          rig.root.userData.focusHeroId = spec.id;
          squadGroup.add(rig.root);
          squadRigs.push(rig);
        });
      }
    };
    rebuildHeroesRef.current = rebuildHeroes;
    rebuildHeroes();

    const findClickedCharacter = (clientX: number, clientY: number): { key: string; heroId: string } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);

      const targets: THREE.Object3D[] = [];
      if (leadRig) targets.push(leadRig.root);
      if (squadGroup.visible) {
        for (const r of squadRigs) targets.push(r.root);
      }
      const hits = _raycaster.intersectObjects(targets, true);
      if (hits.length === 0) return null;
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj) {
        if (typeof obj.userData?.focusKey === 'string') {
          return { key: obj.userData.focusKey, heroId: String(obj.userData.focusHeroId ?? '') };
        }
        obj = obj.parent;
      }
      return null;
    };

    // Pointer drag-to-spin with smooth inertia + exact click-to-focus (no-op if already focused)
    const onDown = (e: PointerEvent) => {
      dragging = true;
      movedDist = 0;
      lastX = e.clientX;
      yawVel = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      movedDist += Math.abs(dx);
      if (!focusedKey || focusedKey === 'lead') {
        yaw += dx * 0.011;
        yawVel = dx * 0.011;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (dragging && movedDist < 6 && !stateRef.current.inspectorMode) {
        const hit = findClickedCharacter(e.clientX, e.clientY);
        if (hit) {
          // Already focused on this character? Do nothing so the player can inspect them steadily.
          if (hit.key === focusedKey) {
            dragging = false;
            return;
          }
          // Move main camera close up to the clicked character on its pedestal
          setFocus(hit.key, hit.heroId);
        } else if (focusedKey !== null) {
          // Tapping empty hangar space returns smoothly to wide showcase view
          setFocus(null, null);
        }
      }
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let timeoutId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    const scheduleNext = (cb: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        afterDraw(renderer, cb, (id) => { timeoutId = id; });
      } else {
        frameId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      elapsed += dt;
      sky.uniforms.uTime.value = elapsed;

      // Smoothly tint pedestal glow & hero light to active hero accent color
      _curAccent.lerp(_targetAccent, Math.min(1, dt * 6.5));
      accentGlowMat.color.copy(_curAccent);
      accentGlowMat.emissive.copy(_curAccent);
      heroAccentLight.color.copy(_curAccent);
      burstRingMat.color.copy(_curAccent);
      coneMat.color.copy(_curAccent).lerp(_warmWhite, 0.55);

      // Entrance pop & ring burst decay
      selectPop = Math.max(0, selectPop - dt * 2.8);
      if (burstTimer > 0) {
        burstTimer = Math.max(0, burstTimer - dt);
        const prog = 1 - burstTimer / 0.65;
        const sc = 1 + prog * 2.3;
        burstRing.scale.set(sc, sc, 1);
        burstRingMat.opacity = (1 - prog) * 0.72;
      } else {
        burstRingMat.opacity = 0;
      }

      // Weapon inspect blend
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      inspectBlend = THREE.MathUtils.damp(inspectBlend, inspectTimer > 0 ? 1 : 0, 7, dt);

      if (!dragging) {
        yaw += yawVel;
        yawVel *= Math.exp(-dt * 5.0);
        if (Math.abs(yawVel) < 0.0004 && stateRef.current.inspectorMode) {
          yaw += dt * 0.22;
        }
      }
      leadGroup.rotation.y = yaw;
      leadGroup.position.y = 0.24 + (1 - Math.cos(selectPop * Math.PI * 0.5)) * 0.28;
      const entryScale = 1 - selectPop * 0.08;
      leadGroup.scale.setScalar(entryScale);

      // Environmental idle motion
      haloRing.rotation.z = elapsed * 0.28;
      floorScanRing.rotation.z = -elapsed * 0.14;
      haloRing.position.y = 0.06 + Math.sin(elapsed * 1.4) * 0.025;
      radarHead.rotation.y = elapsed * 0.65;
      motes.rotation.y = elapsed * 0.028;
      beacon.visible = Math.sin(elapsed * 3.8) > -0.25;
      beaconMeshes.forEach((bm, idx) => {
        bm.visible = Math.sin(elapsed * 2.4 + idx * 1.3) > -0.15;
      });

      // Animate central hero & flanking squad with natural lobby stance
      if (leadRig) {
        updateHeroRig(leadRig, {
          dt, time: elapsed, speed: 0, walkPhase: 0, crouch: 0, sprinting: false,
          airborne: false, landSquash: 0, aiming: false, recoil: 0, muzzleFlash: 0,
          reloading: 0, weaponSwitch: 0, hurtFlash: 0, deathProgress: 0,
          inspect: inspectBlend, selectPop, lobbyIdle: true,
        });
      }
      squadRigs.forEach((r, idx) => {
        updateHeroRig(r, {
          dt, time: elapsed + idx * 1.3, speed: 0, walkPhase: 0, crouch: 0, sprinting: false,
          airborne: false, landSquash: 0, aiming: false, recoil: 0, muzzleFlash: 0,
          reloading: 0, weaponSwitch: 0, hurtFlash: 0, deathProgress: 0,
          lobbyIdle: true,
        });
      });

      // Smooth cinematic camera framing (glides close to focused character on their desk/pedestal)
      const insp = stateRef.current.inspectorMode;
      let targetRig: HeroRig | null = null;
      if (!insp && focusedKey) {
        if (focusedKey === 'lead' && leadRig) targetRig = leadRig;
        else if (focusedKey.startsWith('squad_')) {
          const idx = Number(focusedKey.slice(6));
          if (Number.isInteger(idx) && squadRigs[idx]) targetRig = squadRigs[idx];
        }
      }

      if (targetRig) {
        targetRig.root.getWorldPosition(_rigWorldPos);
        if (focusedKey === 'lead') {
          // Keep lead camera straight-on so dragging spins the hero cleanly under a steady close camera
          _camTargetPos.set(0, _rigWorldPos.y + 1.44, 3.25);
          _camTargetLook.set(0, _rigWorldPos.y + 0.85, 0);
        } else {
          // Compute world forward direction (-Z in rig local space) for flanking squadmates
          targetRig.root.getWorldQuaternion(_rigWorldQuat);
          _rigForward.set(0, 0, -1).applyQuaternion(_rigWorldQuat).setY(0).normalize();
          const dist = focusedKey === 'squad_2' ? 2.65 : 3.05;
          _camTargetPos.set(
            _rigWorldPos.x + _rigForward.x * dist,
            _rigWorldPos.y + 1.34,
            _rigWorldPos.z + _rigForward.z * dist,
          );
          _camTargetLook.set(_rigWorldPos.x, _rigWorldPos.y + 0.8, _rigWorldPos.z);
        }
      } else {
        const swayX = Math.sin(elapsed * 0.34) * (insp ? 0.08 : 0.28);
        _camTargetPos.set(swayX, insp ? 1.52 : 2.02, insp ? 4.15 : 5.95);
        _camTargetLook.set(0, insp ? 1.15 : 1.18, 0);
      }

      const dampSpeed = targetRig ? 5.2 : 3.8;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, dampSpeed, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, dampSpeed, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, dampSpeed, dt);
      _curCamLook.x = THREE.MathUtils.damp(_curCamLook.x, _camTargetLook.x, dampSpeed + 1, dt);
      _curCamLook.y = THREE.MathUtils.damp(_curCamLook.y, _camTargetLook.y, dampSpeed + 1, dt);
      _curCamLook.z = THREE.MathUtils.damp(_curCamLook.z, _camTargetLook.z, dampSpeed + 1, dt);
      camera.lookAt(_curCamLook);

      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [graphicsQuality, lightingPreset]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
    />
  );
};
