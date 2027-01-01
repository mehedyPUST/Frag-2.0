import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { getHeroById, RARITY_COLORS, type FraggoHeroId } from '../game/roster';
import { animateFraggoHero3D, buildFraggoHero3D, type SculptedHeroRig } from '../game/heroes3D';
import { createSkyDome } from '../game/textures';

export type LobbyCameraPreset = 'hero' | 'closeup' | 'side' | 'back' | 'inspect';
export type LobbyPoseMode = 'idle' | 'victory' | 'defeat' | 'shoot' | 'ability' | 'inspect';

interface FraggoLobby3DProps {
  heroId: FraggoHeroId;
  viewMode: 'home' | 'heroes' | 'dim';
  cameraPreset: LobbyCameraPreset;
  poseMode: LobbyPoseMode;
  isLocked?: boolean;
  onUserOrbit?: () => void;
  onHeroTap?: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createPedestalTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  grad.addColorStop(0, `${accentHex}ee`);
  grad.addColorStop(0.28, '#1e3a8a');
  grad.addColorStop(0.68, '#0f172a');
  grad.addColorStop(0.92, '#e2e8f0');
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 4;
  for (const r of [150, 250, 355, 448]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.setLineDash([44, 22]);
  ctx.beginPath();
  ctx.arc(cx, cy, 305, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160);
    ctx.lineTo(cx + Math.cos(a) * 442, cy + Math.sin(a) * 442);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createFloorGridTexture(maxAniso: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(0, 0, size, size);

  // Clean sunlit esports deck tiles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  for (let y = 0; y < size; y += 128) {
    for (let x = 0; x < size; x += 128) {
      if (((x + y) / 128) % 2 === 0) ctx.fillRect(x + 4, y + 4, 120, 120);
    }
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let x = 0; x <= size; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(147, 197, 253, 0.34)';
  for (let x = 0; x <= size; x += step) {
    for (let y = 0; y <= size; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAniso);

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bx = b.getContext('2d')!;
  bx.fillStyle = '#888';
  bx.fillRect(0, 0, 256, 256);
  bx.strokeStyle = '#333';
  bx.lineWidth = 4;
  bx.strokeRect(4, 4, 120, 120);
  bx.strokeRect(132, 4, 120, 120);
  bx.strokeRect(4, 132, 120, 120);
  bx.strokeRect(132, 132, 120, 120);
  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(16, 16);
  bump.colorSpace = THREE.NoColorSpace;

  return { map, bump };
}

function createContactShadow(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  g.addColorStop(0, 'rgba(0,0,0,0.82)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function drawHoloDisplay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  accentHex: string,
  heroName: string,
  heroClass: string,
  kind: 'radar' | 'specs'
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(4, 16, 40, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  if (kind === 'radar') {
    const cx = w / 2;
    const cy = h * 0.54;
    const r = Math.min(w, h) * 0.34;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    for (const f of [0.35, 0.68, 1.0]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
      ctx.stroke();
    }
    const a = t * 1.9;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    for (let i = 0; i < 4; i++) {
      const ba = i * 1.7 + 0.4;
      const br = r * (0.28 + (i % 3) * 0.25);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SECTOR RADAR', 20, 34);
  } else {
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(heroName.toUpperCase(), 20, 42);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(heroClass.toUpperCase(), 20, 66);
    for (let i = 0; i < 6; i++) {
      const bw = (w - 48) * (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.1)));
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(20, 92 + i * 24, w - 40, 12);
      ctx.fillStyle = i % 2 === 0 ? accentHex : '#facc15';
      ctx.fillRect(20, 92 + i * 24, bw, 12);
    }
  }
}

const _targetAccent = new THREE.Color();
const _targetGlow = new THREE.Color();

export function FraggoLobby3D({
  heroId,
  viewMode,
  cameraPreset,
  poseMode,
  isLocked = false,
  onUserOrbit,
  onHeroTap,
}: FraggoLobby3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const heroIdRef = useRef<FraggoHeroId>(heroId);
  const viewModeRef = useRef(viewMode);
  const presetRef = useRef<LobbyCameraPreset>(cameraPreset);
  const poseRef = useRef<LobbyPoseMode>(poseMode);
  const lockedRef = useRef(isLocked);
  const onOrbitRef = useRef(onUserOrbit);
  const onHeroTapRef = useRef(onHeroTap);

  const targetYawRef = useRef(0.28);
  const currentYawRef = useRef(0.28);
  const targetPitchRef = useRef(0.13);
  const currentPitchRef = useRef(0.13);
  const targetDistRef = useRef(4.85);
  const currentDistRef = useRef(4.85);
  const velYawRef = useRef(0);
  const popSpringRef = useRef(0.72);
  const beamSweepRef = useRef(0);
  const manualOrbitRef = useRef(false);
  const swapHeroFnRef = useRef<((id: FraggoHeroId) => void) | null>(null);

  useEffect(() => {
    viewModeRef.current = viewMode;
    manualOrbitRef.current = false;
    if (viewMode === 'heroes') {
      targetDistRef.current = 4.3;
      targetPitchRef.current = 0.09;
    } else {
      targetDistRef.current = 4.95;
      targetPitchRef.current = 0.13;
    }
  }, [viewMode]);

  useEffect(() => {
    presetRef.current = cameraPreset;
    manualOrbitRef.current = false;
    if (cameraPreset === 'hero') {
      targetYawRef.current = 0.28;
      targetPitchRef.current = 0.12;
      targetDistRef.current = viewModeRef.current === 'heroes' ? 4.3 : 4.95;
    } else if (cameraPreset === 'closeup') {
      targetYawRef.current = 0.14;
      targetPitchRef.current = 0.06;
      targetDistRef.current = 2.75;
    } else if (cameraPreset === 'inspect') {
      targetYawRef.current = -0.35;
      targetPitchRef.current = 0.08;
      targetDistRef.current = 3.1;
    } else if (cameraPreset === 'side') {
      targetYawRef.current = Math.PI * 0.48;
      targetPitchRef.current = 0.1;
      targetDistRef.current = 4.1;
    } else if (cameraPreset === 'back') {
      targetYawRef.current = Math.PI;
      targetPitchRef.current = 0.14;
      targetDistRef.current = 4.35;
    }
  }, [cameraPreset]);

  useEffect(() => {
    poseRef.current = poseMode;
  }, [poseMode]);

  useEffect(() => {
    lockedRef.current = isLocked;
  }, [isLocked]);

  useEffect(() => {
    onOrbitRef.current = onUserOrbit;
  }, [onUserOrbit]);

  useEffect(() => {
    onHeroTapRef.current = onHeroTap;
  }, [onHeroTap]);

  useEffect(() => {
    if (heroIdRef.current !== heroId) {
      heroIdRef.current = heroId;
      popSpringRef.current = 0.72;
      beamSweepRef.current = 1.0;
      manualOrbitRef.current = false;
      targetYawRef.current = 0.28;
      swapHeroFnRef.current?.(heroId);
    }
  }, [heroId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(240, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x38bdf8);
    scene.fog = new THREE.FogExp2(0x7dd3fc, 0.016);
    const sky = createSkyDome();
    sky.scale.setScalar(0.45);
    scene.add(sky);

    // Studio IBL environment map for authentic PBR armor & visor reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 180);
    camera.position.set(1.2, 2.0, 4.95);

    // Real GPU Post-Processing (controlled Bloom for emissive cores, holo screens & weapons)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.35, 0.94);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // ==================== BRIGHT SUNLIT ESPORTS 3-POINT + RIM LIGHTING ====================
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, 1.38);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.85);
    keyLight.position.set(4.8, 9.0, 5.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -1;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 1.35);
    fillLight.position.set(-5.8, 3.8, 3.8);
    scene.add(fillLight);

    const initialSpec = getHeroById(heroIdRef.current);
    const rimLight = new THREE.DirectionalLight(initialSpec.emissiveNum, 2.4);
    rimLight.position.set(-2.2, 4.6, -5.8);
    scene.add(rimLight);

    const heroSpot = new THREE.PointLight(initialSpec.emissiveNum, 6.5, 14, 1.7);
    heroSpot.position.set(0, 1.7, -2.1);
    scene.add(heroSpot);

    const frontBounce = new THREE.PointLight(0xffffff, 2.2, 10, 1.8);
    frontBounce.position.set(0, 0.45, 2.6);
    scene.add(frontBounce);

    // ==================== BRIGHT CHAMPIONSHIP SHOWCASE STAGE ====================
    const floorTex = createFloorGridTexture(maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bump,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(46, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.34;
    floor.receiveShadow = true;
    scene.add(floor);

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f40,
      roughness: 0.28,
      metalness: 0.88,
    });
    const brushedMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.2,
      metalness: 0.94,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: initialSpec.emissiveNum,
      emissive: initialSpec.emissiveNum,
      emissiveIntensity: 1.9,
      roughness: 0.14,
      metalness: 0.35,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      map: createPedestalTexture(initialSpec.emissiveHex, maxAniso),
      roughness: 0.22,
      metalness: 0.48,
    });

    // Illuminated runway strips converging to the hero turntable
    for (const s of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 10), accentGlowMat);
      strip.position.set(s * 1.15, -0.325, 6.2);
      scene.add(strip);
    }

    // Rotating main turntable pedestal
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const outerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.15, 0.24, 42), titaniumMat);
    outerBase.position.y = -0.22;
    outerBase.receiveShadow = true;
    stageGroup.add(outerBase);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.14, 42), brushedMat);
    collar.position.y = -0.07;
    stageGroup.add(collar);

    const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.048, 12, 64), accentGlowMat);
    rimTorus.rotation.x = Math.PI / 2;
    rimTorus.position.y = 0.0;
    stageGroup.add(rimTorus);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.46, 0.04, 48), deckMat);
    deck.position.y = -0.015;
    deck.receiveShadow = true;
    stageGroup.add(deck);

    // Floating holographic floor ring
    const holoMat = new THREE.MeshBasicMaterial({
      color: initialSpec.emissiveNum,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const holoFloorRing = new THREE.Mesh(new THREE.RingGeometry(1.66, 1.78, 64), holoMat);
    holoFloorRing.rotation.x = -Math.PI / 2;
    holoFloorRing.position.y = 0.04;
    stageGroup.add(holoFloorRing);

    // Switch teleport beam sweep ring
    const sweepMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sweepRing = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.28, 36, 1, true), sweepMat);
    sweepRing.position.y = 0.0;
    scene.add(sweepRing);

    // Grounded contact shadow directly beneath hero feet
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 2.15),
      new THREE.MeshBasicMaterial({
        map: createContactShadow(maxAniso),
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.016;
    scene.add(contactShadow);

    // Vaulted futuristic hangar steel arch ribs spanning overhead
    for (let i = 0; i < 4; i++) {
      const z = -2.5 - i * 4.6;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(11.5 - i * 0.3, 0.42, 10, 48, Math.PI),
        titaniumMat
      );
      arch.position.set(0, -0.4, z);
      scene.add(arch);

      const archLight = new THREE.Mesh(
        new THREE.TorusGeometry(11.12 - i * 0.3, 0.075, 8, 48, Math.PI),
        accentGlowMat
      );
      archLight.position.set(0, -0.4, z + 0.32);
      scene.add(archLight);
    }

    // Elevated left & right metallic balcony catwalks
    for (const s of [-1, 1]) {
      const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 18), titaniumMat);
      walkway.position.set(s * 9.2, 3.3, -6);
      scene.add(walkway);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 18), accentGlowMat);
      rail.position.set(s * 7.85, 3.9, -6);
      scene.add(rail);
      for (let z = -12; z <= 0; z += 4) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.65, 10), brushedMat);
        post.position.set(s * 8.1, 1.48, z);
        scene.add(post);
      }
    }

    // Angled outer amphitheater pylons via InstancedMesh
    const pylonCount = 14;
    const pylonGeo = new THREE.BoxGeometry(0.68, 12.0, 0.92);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x0c1f45,
      roughness: 0.34,
      metalness: 0.74,
    });
    const pylons = new THREE.InstancedMesh(pylonGeo, pylonMat, pylonCount);
    const stripGeo = new THREE.BoxGeometry(0.14, 10.2, 0.96);
    const strips = new THREE.InstancedMesh(stripGeo, accentGlowMat, pylonCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pylonCount; i++) {
      const a = Math.PI * 0.78 + (i / (pylonCount - 1)) * Math.PI * 1.44;
      const r = 14.2;
      dummy.position.set(Math.cos(a) * r, 5.4, Math.sin(a) * r);
      dummy.rotation.set(0.12, -a + Math.PI / 2, 0);
      dummy.updateMatrix();
      pylons.setMatrixAt(i, dummy.matrix);
      strips.setMatrixAt(i, dummy.matrix);
    }
    pylons.computeBoundingSphere();
    strips.computeBoundingSphere();
    scene.add(pylons, strips);

    // Distant futuristic station skyline towers visible through the rear hangar bay
    const towerCount = 24;
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x091632,
      roughness: 0.4,
      metalness: 0.65,
    });
    const towers = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
    const beaconGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const beacons = new THREE.InstancedMesh(beaconGeo, accentGlowMat, towerCount);
    for (let i = 0; i < towerCount; i++) {
      const x = -34 + (i / (towerCount - 1)) * 68;
      const z = -28 - (i % 5) * 6;
      const h = 10 + ((i * 13) % 19);
      dummy.position.set(x, h / 2 - 4, z);
      dummy.scale.set(2.4 + (i % 3) * 1.2, h, 2.4 + (i % 2) * 1.4);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, h - 3.8, z);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      beacons.setMatrixAt(i, dummy.matrix);
    }
    towers.computeBoundingSphere();
    beacons.computeBoundingSphere();
    scene.add(towers, beacons);

    // Dual Live Animated Holographic Command Console Kiosks
    const createHoloKiosk = (x: number, z: number, rotY: number) => {
      const g = new THREE.Group();
      g.position.set(x, -0.34, z);
      g.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.55), titaniumMat);
      base.position.y = 0.5;
      g.add(base);
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 1.55),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        })
      );
      screen.position.set(0, 1.9, 0.08);
      g.add(screen);
      scene.add(g);
      return { ctx, tex, w: canvas.width, h: canvas.height };
    };
    const kioskL = createHoloKiosk(-3.75, -1.9, 0.52);
    const kioskR = createHoloKiosk(3.75, -1.9, -0.52);

    // Floating orbital holo-globe high behind the hero
    const globeGroup = new THREE.Group();
    globeGroup.position.set(0, 4.9, -6.5);
    const globeWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.65, 2),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      })
    );
    globeGroup.add(globeWire);
    scene.add(globeGroup);

    // Overhead counter-rotating holographic arena rings
    const overheadRingA = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.055, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.44 })
    );
    overheadRingA.position.set(0, 6.2, -3.5);
    overheadRingA.rotation.x = Math.PI / 2 + 0.14;
    scene.add(overheadRingA);

    const overheadRingB = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.04, 8, 96), holoMat);
    overheadRingB.position.set(0, 7.6, -4.5);
    overheadRingB.rotation.x = Math.PI / 2 - 0.1;
    scene.add(overheadRingB);

    // Soft additive volumetric spotlight beam over hero
    const beamMat = new THREE.MeshBasicMaterial({
      color: initialSpec.emissiveNum,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(new THREE.ConeGeometry(4.4, 12.2, 32, 1, true), beamMat);
    beamMesh.position.set(0, 5.7, -0.35);
    scene.add(beamMesh);

    // Floating atmospheric plasma sparks
    const sparkCount = 110;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkSpeed = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.4 + Math.random() * 9.5;
      sparkPos[i * 3] = Math.cos(a) * r;
      sparkPos[i * 3 + 1] = Math.random() * 7.8;
      sparkPos[i * 3 + 2] = Math.sin(a) * r - 1.5;
      sparkSpeed[i] = 0.25 + Math.random() * 0.65;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.085,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparks);

    // ==================== ACTIVE 3D SCULPTED HERO ====================
    const heroAnchor = new THREE.Group();
    scene.add(heroAnchor);

    let activeRig: SculptedHeroRig | null = null;
    const disposeRig = (rig: SculptedHeroRig) => {
      heroAnchor.remove(rig.root);
      rig.root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else if (m.material) m.material.dispose();
      });
    };

    const swapHero = (id: FraggoHeroId) => {
      if (activeRig) disposeRig(activeRig);
      activeRig = buildFraggoHero3D(id);
      heroAnchor.add(activeRig.root);

      const sp = getHeroById(id);
      _targetGlow.setHex(sp.emissiveNum);
      _targetAccent.set(RARITY_COLORS[sp.rarity].hex);
      if (deckMat.map) deckMat.map.dispose();
      deckMat.map = createPedestalTexture(sp.emissiveHex, maxAniso);
      deckMat.needsUpdate = true;
    };
    swapHeroFnRef.current = swapHero;
    swapHero(heroIdRef.current);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    // ==================== DRAG 360° ORBIT + CLICK INSPECT + SCROLL ZOOM ====================
    let dragging = false;
    let movedPx = 0;
    let lastX = 0;
    let lastY = 0;
    let parallaxX = 0;
    let parallaxY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      movedPx = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      velYawRef.current = 0;
      manualOrbitRef.current = true;
      onOrbitRef.current?.();
      try {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      parallaxX = nx * 0.25;
      parallaxY = -ny * 0.14;
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      movedPx += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      const dYaw = -dx * 0.013;
      targetYawRef.current += dYaw;
      targetPitchRef.current = THREE.MathUtils.clamp(targetPitchRef.current + dy * 0.007, -0.05, 0.56);
      velYawRef.current = dYaw * 14;
    };

    const onPointerUp = () => {
      if (dragging && movedPx < 6) {
        onHeroTapRef.current?.();
      }
      dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (viewModeRef.current === 'dim') return;
      targetDistRef.current = THREE.MathUtils.clamp(targetDistRef.current + e.deltaY * 0.0028, 2.45, 6.4);
    };

    const dom = renderer.domElement;
    dom.style.touchAction = 'none';
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const nw = Math.max(240, container.clientWidth || window.innerWidth);
      const nh = Math.max(240, container.clientHeight || window.innerHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (composer) composer.setSize(nw, nh);
      if (bloomPass) bloomPass.resolution.set(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // ==================== ANIMATION LOOP ====================
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let holoAcc = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (!dragging) {
        if (Math.abs(velYawRef.current) > 0.008) {
          targetYawRef.current += velYawRef.current * dt;
          velYawRef.current *= Math.pow(0.08, dt);
        } else if (viewModeRef.current === 'heroes' && !manualOrbitRef.current && presetRef.current === 'hero') {
          targetYawRef.current = 0.25 + Math.sin(elapsed * 0.45) * 0.28;
        }
      }

      currentYawRef.current = THREE.MathUtils.damp(currentYawRef.current, targetYawRef.current, 8, dt);
      currentPitchRef.current = THREE.MathUtils.damp(currentPitchRef.current, targetPitchRef.current, 8, dt);
      currentDistRef.current = THREE.MathUtils.damp(currentDistRef.current, targetDistRef.current, 8, dt);

      const yaw = currentYawRef.current + (dragging ? 0 : parallaxX * 0.35);
      const pitch = currentPitchRef.current + (dragging ? 0 : parallaxY * 0.22);
      const dist = currentDistRef.current;

      const offsetX = viewModeRef.current === 'heroes' && window.innerWidth >= 900 ? 0.65 : 0;
      const lookY = presetRef.current === 'closeup' ? 1.56 : presetRef.current === 'inspect' ? 1.32 : 1.15;

      camera.position.set(
        offsetX + Math.sin(yaw) * Math.cos(pitch) * dist,
        lookY + Math.sin(pitch) * dist * 0.85,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(offsetX, lookY - 0.05, 0);

      if (activeRig) {
        animateFraggoHero3D(activeRig, elapsed, poseRef.current, 1.0, dt);
        const shootPreview = poseRef.current === 'shoot';
        const flashPhase = Math.sin(elapsed * 24) > 0.35;
        if (activeRig.muzzleFlashL && activeRig.heroId === 'dan') {
          activeRig.muzzleFlash.visible = shootPreview && flashPhase;
          activeRig.muzzleFlashL.visible = shootPreview && !flashPhase;
        } else {
          activeRig.muzzleFlash.visible = shootPreview && flashPhase;
        }
      }

      // Hero switch spring + vertical holo scan beam / ability burst pulse
      popSpringRef.current = THREE.MathUtils.damp(popSpringRef.current, 1.0, 11, dt);
      const sq = popSpringRef.current;
      heroAnchor.scale.set(1 / Math.sqrt(Math.max(0.55, sq)), sq, 1 / Math.sqrt(Math.max(0.55, sq)));

      if (beamSweepRef.current > 0.01) {
        beamSweepRef.current = Math.max(0, beamSweepRef.current - dt * 1.9);
        const prog = 1 - beamSweepRef.current;
        sweepRing.position.y = prog * 2.75;
        sweepMat.color.copy(_targetGlow);
        sweepMat.opacity = beamSweepRef.current * 0.85;
        sweepRing.visible = true;
      } else if (poseRef.current === 'ability') {
        const pulse = (elapsed * 1.6) % 1;
        sweepRing.position.y = 0.25 + pulse * 2.2;
        sweepRing.scale.setScalar(1 + pulse * 0.55);
        sweepMat.color.copy(_targetGlow);
        sweepMat.opacity = (1 - pulse) * 0.8;
        sweepRing.visible = true;
      } else {
        sweepRing.scale.setScalar(1);
        sweepRing.visible = false;
      }

      // Transition dynamic hangar lights & glows to active hero palette
      accentGlowMat.color.lerp(_targetGlow, Math.min(1, dt * 6));
      accentGlowMat.emissive.lerp(_targetGlow, Math.min(1, dt * 6));
      holoMat.color.lerp(_targetGlow, Math.min(1, dt * 6));
      rimLight.color.lerp(_targetGlow, Math.min(1, dt * 6));
      heroSpot.color.lerp(_targetGlow, Math.min(1, dt * 6));
      beamMat.color.lerp(_targetGlow, Math.min(1, dt * 6));
      sparkMat.color.lerp(_targetAccent, Math.min(1, dt * 5));

      rimLight.intensity = lockedRef.current ? 1.15 : 2.8;
      keyLight.intensity = lockedRef.current ? 1.35 : 2.65;

      // Animate station structures & orbital holo-globe
      stageGroup.rotation.y += dt * 0.14;
      holoFloorRing.position.y = 0.04 + Math.sin(elapsed * 2.0) * 0.03;
      overheadRingA.rotation.z = elapsed * 0.18;
      overheadRingB.rotation.z = -elapsed * 0.12;
      globeGroup.rotation.y = elapsed * 0.25;
      globeGroup.rotation.x = Math.sin(elapsed * 0.4) * 0.14;

      // Throttle live holo kiosk canvas redraws to ~15 FPS (silky & light on GPU)
      holoAcc += dt;
      if (holoAcc > 0.065) {
        holoAcc = 0;
        const sp = getHeroById(heroIdRef.current);
        drawHoloDisplay(kioskL.ctx, kioskL.w, kioskL.h, elapsed, sp.emissiveHex, sp.name, sp.heroClass, 'radar');
        kioskL.tex.needsUpdate = true;
        drawHoloDisplay(kioskR.ctx, kioskR.w, kioskR.h, elapsed, sp.emissiveHex, sp.name, sp.heroClass, 'specs');
        kioskR.tex.needsUpdate = true;
      }

      const posAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        let sy = posAttr.getY(i) + sparkSpeed[i] * dt;
        if (sy > 7.8) sy = 0.1;
        posAttr.setY(i, sy);
      }
      posAttr.needsUpdate = true;

      if (composer) composer.render();
      else renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (activeRig) disposeRig(activeRig);
      kioskL.tex.dispose();
      kioskR.tex.dispose();
      if (composer) composer.dispose();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else if (m.material) m.material.dispose();
      });
      renderer.dispose();
      if (dom.parentElement === container) container.removeChild(dom);
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 w-full h-full" />;
}
