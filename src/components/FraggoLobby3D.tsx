import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FRAGGO_HEROES, getHeroById, type FraggoHeroId } from '../game/roster';
import { animateFraggoHero3D, buildFraggoHero3D, type SculptedHeroRig } from '../game/heroes3D';

export type LobbyCameraPreset = 'hero' | 'closeup' | 'side' | 'back' | 'inspect';
export type LobbyPoseMode = 'idle' | 'victory' | 'defeat' | 'shoot' | 'ability' | 'inspect';

interface FraggoLobby3DProps {
  heroId: FraggoHeroId;
  heroLevels?: Record<FraggoHeroId, number>;
  viewMode: 'home' | 'heroes' | 'dim';
  cameraPreset: LobbyCameraPreset;
  poseMode: LobbyPoseMode;
  isLocked?: boolean;
  onUserOrbit?: () => void;
  onHeroTap?: () => void;
  onSelectHeroFromStage?: (id: FraggoHeroId) => void;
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

/** Hex-grid royal-blue futuristic arena floor texture matching the reference lobby */
function createHexFloorTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Rich royal-blue to navy base
  ctx.fillStyle = '#073184';
  ctx.fillRect(0, 0, size, size);

  const r = 34;
  const h = Math.sin(Math.PI / 3) * r;
  ctx.lineWidth = 2.6;
  for (let row = -1; row < 12; row++) {
    for (let col = -1; col < 12; col++) {
      const cx = col * r * 1.5;
      const cy = row * h * 2 + (col % 2 === 0 ? 0 : h);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + Math.cos(a) * (r - 2);
        const py = cy + Math.sin(a) * (r - 2);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      // Subtle alternating facet sheen
      const shade = ((row * 7 + col * 13) & 3) === 0 ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.16)';
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.strokeStyle = 'rgba(2, 24, 72, 0.55)';
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 9);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAniso);

  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#686868';
  rctx.fillRect(0, 0, 256, 256);
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, roughnessMap };
}

/** Crisp white circular pedestal top with subtle concentric blue tech rings */
function createPedestalTopTexture(rimHex: string, maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.5);
  grad.addColorStop(0, '#1748a5');
  grad.addColorStop(0.62, '#0f3688');
  grad.addColorStop(0.84, '#f1f5f9');
  grad.addColorStop(0.95, '#ffffff');
  grad.addColorStop(1, rimHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 188, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rimHex;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/** Reference-style bold black trapezoid level plaque with crisp white border */
function createLevelBadgeTexture(level: number, isCenter: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Outer dark outline trapezoid
  ctx.beginPath();
  ctx.moveTo(42, 16);
  ctx.lineTo(w - 42, 16);
  ctx.lineTo(w - 14, h - 14);
  ctx.lineTo(14, h - 14);
  ctx.closePath();
  ctx.fillStyle = '#090e1c';
  ctx.fill();
  ctx.lineWidth = isCenter ? 14 : 12;
  ctx.strokeStyle = isCenter ? '#ffffff' : '#e2e8f0';
  ctx.stroke();

  // Inner sharp black fill
  ctx.beginPath();
  ctx.moveTo(48, 24);
  ctx.lineTo(w - 48, 24);
  ctx.lineTo(w - 24, h - 22);
  ctx.lineTo(24, h - 22);
  ctx.closePath();
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  // Bold white level number
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 92px "Barlow Condensed", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(level), w / 2, h / 2 + 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadow(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
  g.addColorStop(0, 'rgba(2, 10, 34, 0.78)');
  g.addColorStop(0.55, 'rgba(2, 12, 42, 0.36)');
  g.addColorStop(1, 'rgba(2, 12, 42, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/** Soft glowing halo plane placed under each pedestal */
function createGlowPoolTexture(hex: string): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 126);
  g.addColorStop(0, `${hex}cc`);
  g.addColorStop(0.52, `${hex}55`);
  g.addColorStop(1, `${hex}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Exact 5-hero horizontal V-formation slots matching the reference screenshot */
const FORMATION_SLOTS = [
  { x: -3.65, z: -2.05, y: 0.02, scale: 0.9, rotY: 0.22, pedR: 0.72, rimColor: '#f8fafc', rimNum: 0xbae6fd, glowHex: '#38bdf8' },
  { x: -1.9, z: -1.02, y: 0.0, scale: 0.96, rotY: 0.14, pedR: 0.78, rimColor: '#f8fafc', rimNum: 0x7dd3fc, glowHex: '#0ea5e9' },
  { x: 0.0, z: 0.75, y: -0.02, scale: 1.15, rotY: 0.0, pedR: 0.95, rimColor: '#fb923c', rimNum: 0xf59e0b, glowHex: '#f59e0b' },
  { x: 1.9, z: -1.02, y: 0.0, scale: 0.96, rotY: -0.14, pedR: 0.78, rimColor: '#4ade80', rimNum: 0x22c55e, glowHex: '#22c55e' },
  { x: 3.65, z: -2.05, y: 0.02, scale: 0.9, rotY: -0.22, pedR: 0.72, rimColor: '#34d399', rimNum: 0x10b981, glowHex: '#10b981' },
];

interface StageMember {
  slotIndex: number;
  heroId: FraggoHeroId;
  group: THREE.Group;
  pedestalGroup: THREE.Group;
  rig: SculptedHeroRig;
  badgeMesh: THREE.Mesh;
  badgeMat: THREE.MeshBasicMaterial;
  rimMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshBasicMaterial;
  hitbox: THREE.Mesh;
  baseScale: number;
  currentLevel: number;
  currentYOffset: number;
}

function getFormationOrder(selectedId: FraggoHeroId): FraggoHeroId[] {
  const others = FRAGGO_HEROES.map((h) => h.id).filter((id) => id !== selectedId);
  // Put selected hero strictly at index 2 (front-center prominent pedestal!)
  // Because Longshot, Dr. Crow, Andrometa, and Ronin lead FRAGGO_HEROES, all 4 stand side by side on stage!
  return [others[0], others[1], selectedId, others[2], others[3]];
}

export function FraggoLobby3D({
  heroId,
  heroLevels,
  viewMode,
  cameraPreset,
  poseMode,
  isLocked = false,
  onUserOrbit,
  onHeroTap,
  onSelectHeroFromStage,
}: FraggoLobby3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const heroIdRef = useRef<FraggoHeroId>(heroId);
  const heroLevelsRef = useRef<Record<FraggoHeroId, number> | undefined>(heroLevels);
  const viewModeRef = useRef(viewMode);
  const presetRef = useRef<LobbyCameraPreset>(cameraPreset);
  const poseRef = useRef<LobbyPoseMode>(poseMode);
  const lockedRef = useRef(isLocked);
  const onOrbitRef = useRef(onUserOrbit);
  const onHeroTapRef = useRef(onHeroTap);
  const onSelectRef = useRef(onSelectHeroFromStage);

  const targetYawRef = useRef(0.0);
  const currentYawRef = useRef(0.0);
  const targetPitchRef = useRef(0.14);
  const currentPitchRef = useRef(0.14);
  const targetDistRef = useRef(9.2);
  const currentDistRef = useRef(9.2);
  const velYawRef = useRef(0);
  const manualOrbitRef = useRef(false);
  const centerPulseRef = useRef(0);
  const rebuildFormationRef = useRef<((id: FraggoHeroId) => void) | null>(null);
  const updateBadgesRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    heroLevelsRef.current = heroLevels;
    updateBadgesRef.current?.();
  }, [heroLevels]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    manualOrbitRef.current = false;
    if (viewMode === 'heroes') {
      targetYawRef.current = 0.24;
      targetPitchRef.current = 0.08;
      targetDistRef.current = 4.25;
    } else {
      targetYawRef.current = 0.0;
      targetPitchRef.current = 0.14;
      targetDistRef.current = 9.2;
    }
  }, [viewMode]);

  useEffect(() => {
    presetRef.current = cameraPreset;
    if (viewModeRef.current !== 'heroes') return;
    manualOrbitRef.current = false;
    if (cameraPreset === 'hero') {
      targetYawRef.current = 0.24;
      targetPitchRef.current = 0.09;
      targetDistRef.current = 4.25;
    } else if (cameraPreset === 'closeup') {
      targetYawRef.current = 0.12;
      targetPitchRef.current = 0.06;
      targetDistRef.current = 2.7;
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
    onSelectRef.current = onSelectHeroFromStage;
  }, [onSelectHeroFromStage]);

  useEffect(() => {
    if (heroIdRef.current !== heroId) {
      heroIdRef.current = heroId;
      centerPulseRef.current = 1.0;
      rebuildFormationRef.current?.(heroId);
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
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0641a6);
    scene.fog = new THREE.FogExp2(0x073d9e, 0.018);

    // Smooth vibrant royal-blue gradient arena dome matching the reference screenshot
    const domeGeo = new THREE.SphereGeometry(85, 32, 24);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x041a4a) },
        upperBlue: { value: new THREE.Color(0x0748b4) },
        horizonGlow: { value: new THREE.Color(0x1e88ff) },
        bottomColor: { value: new THREE.Color(0x032266) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 upperBlue;
        uniform vec3 horizonGlow;
        uniform vec3 bottomColor;
        varying vec3 vPos;
        void main() {
          vec3 d = normalize(vPos);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
          // Vibrant central radial spotlight behind the 5 heroes
          float centerGlow = pow(max(0.0, dot(normalize(vec3(d.x * 0.72, d.y + 0.05, d.z)), vec3(0.0, 0.0, -1.0))), 2.6);
          vec3 col = mix(bottomColor, horizonGlow, smoothstep(0.32, 0.52, h));
          col = mix(col, upperBlue, smoothstep(0.52, 0.76, h));
          col = mix(col, topColor, smoothstep(0.76, 1.0, h));
          col += vec3(0.11, 0.36, 0.72) * centerGlow * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(domeGeo, domeMat));

    // Studio IBL environment for crisp metal/armor reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 160);
    camera.position.set(0, 2.55, 9.2);

    // ==================== VIBRANT ARENA LIGHTING ====================
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0b3a91, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 2.05);
    keyLight.position.set(4.5, 10.5, 8.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    fillLight.position.set(-7.5, 4.5, 5.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.45);
    rimLight.position.set(0, 5.5, -7.5);
    scene.add(rimLight);

    // Warm subtle center hero accent spot
    const centerSpot = new THREE.PointLight(0xfef08a, 2.2, 9, 1.8);
    centerSpot.position.set(0, 3.0, 2.5);
    scene.add(centerSpot);

    // ==================== HEX-GRID FUTURISTIC BLUE ARENA FLOOR ====================
    const floorTex = createHexFloorTexture(maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      roughnessMap: floorTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.34,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(42, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.22;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle glowing arena center ring on the floor behind the formation
    const arenaRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arenaRingOuter = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.85, 72), arenaRingMat);
    arenaRingOuter.rotation.x = -Math.PI / 2;
    arenaRingOuter.position.set(0, -0.205, -0.9);
    scene.add(arenaRingOuter);

    const arenaRingInner = new THREE.Mesh(
      new THREE.RingGeometry(2.05, 2.22, 64),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    arenaRingInner.rotation.x = -Math.PI / 2;
    arenaRingInner.position.set(0, -0.2, 0.75);
    scene.add(arenaRingInner);

    // Soft bright horizon glow disc directly behind the 5 heroes for depth
    const horizonPool = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshBasicMaterial({
        map: createGlowPoolTexture('#38bdf8'),
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      })
    );
    horizonPool.position.set(0, 2.2, -5.8);
    scene.add(horizonPool);

    // Subtle rising arena particles (light, clean, atmospheric)
    const sparkCount = 48;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkSpeed = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos[i * 3] = (Math.random() - 0.5) * 14;
      sparkPos[i * 3 + 1] = Math.random() * 6.0;
      sparkPos[i * 3 + 2] = -4.5 + Math.random() * 5.0;
      sparkSpeed[i] = 0.2 + Math.random() * 0.45;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.08,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    scene.add(new THREE.Points(sparkGeo, sparkMat));

    const shadowTex = createContactShadow(maxAniso);

    // ==================== 5-HERO PEDESTAL FORMATION ====================
    const formationGroup = new THREE.Group();
    scene.add(formationGroup);

    const members: StageMember[] = [];
    const hitboxes: THREE.Mesh[] = [];

    const disposeMember = (m: StageMember) => {
      formationGroup.remove(m.group);
      m.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mt) => {
            if ((mt as THREE.MeshBasicMaterial).map && (mt as THREE.MeshBasicMaterial).map !== shadowTex) {
              if (mt === m.badgeMat || mt === m.topMat || mt === m.glowMat) {
                (mt as THREE.MeshBasicMaterial).map?.dispose();
              }
            }
            mt.dispose();
          });
        } else if (mesh.material) {
          if (mesh.material === m.badgeMat || mesh.material === m.topMat || mesh.material === m.glowMat) {
            (mesh.material as THREE.MeshBasicMaterial).map?.dispose();
          }
          mesh.material.dispose();
        }
      });
    };

    const buildStagePedestalAndHero = (slotIdx: number, id: FraggoHeroId): StageMember => {
      const slot = FORMATION_SLOTS[slotIdx];
      const isCenter = slotIdx === 2;
      const spec = getHeroById(id);
      const lvl = heroLevelsRef.current?.[id] ?? 1;

      const group = new THREE.Group();
      group.position.set(slot.x, slot.y, slot.z);

      const pedestalGroup = new THREE.Group();
      group.add(pedestalGroup);

      const r = slot.pedR;

      // Soft floor glow pool under pedestal
      const glowMat = new THREE.MeshBasicMaterial({
        map: createGlowPoolTexture(isCenter ? '#f59e0b' : slot.glowHex),
        transparent: true,
        opacity: isCenter ? 0.72 : 0.48,
        depthWrite: false,
      });
      const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.15, r * 3.15), glowMat);
      glowPlane.rotation.x = -Math.PI / 2;
      glowPlane.position.y = -0.195;
      pedestalGroup.add(glowPlane);

      // Dark navy lower ring base
      const lowerBase = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 1.03, r * 1.08, 0.14, 42),
        new THREE.MeshStandardMaterial({
          color: 0x0b1530,
          roughness: 0.35,
          metalness: 0.72,
        })
      );
      lowerBase.position.y = -0.13;
      lowerBase.receiveShadow = true;
      pedestalGroup.add(lowerBase);

      // Glowing side accent ring (golden-amber for center, bright white/green for flanks)
      const rimMat = new THREE.MeshStandardMaterial({
        color: slot.rimNum,
        emissive: slot.rimNum,
        emissiveIntensity: isCenter ? 1.45 : 1.0,
        roughness: 0.2,
        metalness: 0.3,
      });
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.99, isCenter ? 0.045 : 0.036, 12, 48),
        rimMat
      );
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.y = -0.02;
      pedestalGroup.add(glowRing);

      // Thick crisp white outer rim collar matching reference pedestals
      const whiteCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.08, 42),
        new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.25,
          metalness: 0.15,
        })
      );
      whiteCollar.position.y = -0.06;
      whiteCollar.receiveShadow = true;
      pedestalGroup.add(whiteCollar);

      // Pedestal top deck
      const topMat = new THREE.MeshStandardMaterial({
        map: createPedestalTopTexture(slot.rimColor, maxAniso),
        roughness: 0.24,
        metalness: 0.32,
      });
      const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.96, 0.035, 42), topMat);
      topDeck.position.y = -0.015;
      topDeck.receiveShadow = true;
      pedestalGroup.add(topDeck);

      // Grounded contact shadow under hero boots
      const cShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(r * 1.65, r * 1.65),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.68,
          depthWrite: false,
        })
      );
      cShadow.rotation.x = -Math.PI / 2;
      cShadow.position.y = 0.008;
      pedestalGroup.add(cShadow);

      // Bold black trapezoid level badge mounted on front edge of pedestal
      const badgeMat = new THREE.MeshBasicMaterial({
        map: createLevelBadgeTexture(lvl, isCenter),
        transparent: true,
      });
      const badgeMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(isCenter ? 0.56 : 0.48, isCenter ? 0.35 : 0.3),
        badgeMat
      );
      badgeMesh.position.set(0, -0.06, r * 1.04);
      badgeMesh.rotation.x = -0.22;
      pedestalGroup.add(badgeMesh);

      // Sculpted 3D Hero standing flush on pedestal top
      const rig = buildFraggoHero3D(id);
      // Slight bulk calibration so Titan never overlaps neighboring heroes
      const heroScaleBoost = id === 'titan' ? 0.92 : id === 'drake' ? 0.98 : 1.02;
      const finalScale = slot.scale * heroScaleBoost;
      rig.root.scale.setScalar(finalScale);
      rig.root.rotation.y = slot.rotY;
      rig.root.position.y = 0.0;
      rig.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = true;
        }
      });
      group.add(rig.root);

      // Invisible simplified raycast hitbox for effortless hero tapping
      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.98, r * 0.98, 2.75, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.25;
      hitbox.userData.heroId = id;
      hitbox.userData.slotIndex = slotIdx;
      group.add(hitbox);

      // Slight hero-specific emissive highlight on center pedestal rim
      if (isCenter && spec) {
        centerSpot.color.setHex(0xfff0b3);
      }

      formationGroup.add(group);
      return {
        slotIndex: slotIdx,
        heroId: id,
        group,
        pedestalGroup,
        rig,
        badgeMesh,
        badgeMat,
        rimMat,
        topMat,
        glowMat,
        hitbox,
        baseScale: finalScale,
        currentLevel: lvl,
        currentYOffset: 0,
      };
    };

    const rebuildFormation = (selectedId: FraggoHeroId) => {
      while (members.length > 0) {
        const old = members.pop()!;
        disposeMember(old);
      }
      hitboxes.length = 0;

      const order = getFormationOrder(selectedId);
      order.forEach((hid, idx) => {
        const m = buildStagePedestalAndHero(idx, hid);
        members.push(m);
        hitboxes.push(m.hitbox);
      });
    };

    const updateBadges = () => {
      for (const m of members) {
        const lvl = heroLevelsRef.current?.[m.heroId] ?? 1;
        if (lvl !== m.currentLevel) {
          m.currentLevel = lvl;
          m.badgeMat.map?.dispose();
          m.badgeMat.map = createLevelBadgeTexture(lvl, m.slotIndex === 2);
          m.badgeMat.needsUpdate = true;
        }
      }
    };

    rebuildFormationRef.current = rebuildFormation;
    updateBadgesRef.current = updateBadges;
    rebuildFormation(heroIdRef.current);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    // ==================== INTERACTION: CLICK ANY HERO + 360° ORBIT IN INSPECTOR ====================
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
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
      if (viewModeRef.current === 'heroes') {
        manualOrbitRef.current = true;
        onOrbitRef.current?.();
      }
      try {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      parallaxX = nx * 0.24;
      parallaxY = -ny * 0.1;

      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      movedPx += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      if (viewModeRef.current === 'heroes') {
        const dYaw = -dx * 0.013;
        targetYawRef.current += dYaw;
        targetPitchRef.current = THREE.MathUtils.clamp(targetPitchRef.current + dy * 0.006, -0.04, 0.52);
        velYawRef.current = dYaw * 14;
      } else {
        // Subtle gentle sway pan on home stage
        targetYawRef.current = THREE.MathUtils.clamp(targetYawRef.current - dx * 0.0022, -0.35, 0.35);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragging && movedPx < 8 && viewModeRef.current === 'home') {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitboxes, false);
        if (hits.length > 0) {
          const picked = hits[0].object.userData.heroId as FraggoHeroId | undefined;
          const slotIdx = hits[0].object.userData.slotIndex as number | undefined;
          if (picked && slotIdx !== undefined) {
            if (slotIdx === 2) {
              onHeroTapRef.current?.();
            } else {
              onSelectRef.current?.(picked);
            }
          }
        }
      } else if (dragging && movedPx < 6 && viewModeRef.current === 'heroes') {
        onHeroTapRef.current?.();
      }
      dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (viewModeRef.current !== 'heroes') return;
      targetDistRef.current = THREE.MathUtils.clamp(targetDistRef.current + e.deltaY * 0.0028, 2.5, 6.4);
    };

    const dom = renderer.domElement;
    dom.style.touchAction = 'none';
    dom.style.cursor = 'pointer';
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
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // ==================== ANIMATION LOOP ====================
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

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

      const isHeroesTab = viewModeRef.current === 'heroes';

      if (!dragging) {
        if (isHeroesTab && Math.abs(velYawRef.current) > 0.008) {
          targetYawRef.current += velYawRef.current * dt;
          velYawRef.current *= Math.pow(0.08, dt);
        } else if (!isHeroesTab) {
          targetYawRef.current = THREE.MathUtils.damp(targetYawRef.current, 0.0, 3.5, dt);
        }
      }

      // Dynamically fit all 5 heroes cleanly on narrow or ultra-wide viewports
      const aspect = width / height;
      const curAspect = camera.aspect || aspect;
      const homeDist = curAspect < 1.35 ? 11.2 : curAspect < 1.65 ? 9.9 : 9.1;
      if (!isHeroesTab) {
        targetDistRef.current = homeDist;
        targetPitchRef.current = 0.145;
      }

      currentYawRef.current = THREE.MathUtils.damp(currentYawRef.current, targetYawRef.current, 8, dt);
      currentPitchRef.current = THREE.MathUtils.damp(currentPitchRef.current, targetPitchRef.current, 8, dt);
      currentDistRef.current = THREE.MathUtils.damp(currentDistRef.current, targetDistRef.current, 8, dt);

      const yaw = currentYawRef.current + (dragging ? 0 : parallaxX * (isHeroesTab ? 0.25 : 0.09));
      const pitch = currentPitchRef.current + (dragging ? 0 : parallaxY * (isHeroesTab ? 0.16 : 0.08));
      const dist = currentDistRef.current;

      const focusZ = isHeroesTab ? 0.75 : -0.3;
      const offsetX = isHeroesTab && window.innerWidth >= 900 ? 0.65 : 0;
      const lookY = isHeroesTab
        ? presetRef.current === 'closeup'
          ? 1.68
          : presetRef.current === 'inspect'
          ? 1.38
          : 1.24
        : 1.1;

      camera.position.set(
        offsetX + Math.sin(yaw) * Math.cos(pitch) * dist,
        lookY + Math.sin(pitch) * dist * (isHeroesTab ? 0.85 : 0.78),
        focusZ + Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(offsetX, lookY - (isHeroesTab ? 0.05 : 0.12), focusZ);

      // Selection pop spring on center hero
      centerPulseRef.current = Math.max(0, centerPulseRef.current - dt * 2.2);

      // Animate all 5 heroes with unique staggered idle breathing & weapon motion
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        const isCenter = m.slotIndex === 2;
        const memberPose: LobbyPoseMode = isCenter ? poseRef.current : 'idle';
        animateFraggoHero3D(m.rig, elapsed + i * 1.15, memberPose, 1.0, dt);

        if (isCenter) {
          const pop = 1 + Math.sin(centerPulseRef.current * Math.PI) * 0.07;
          m.rig.root.scale.setScalar(m.baseScale * pop);
          m.rimMat.emissiveIntensity = lockedRef.current ? 0.55 : 1.45 + Math.sin(elapsed * 2.4) * 0.25;
          m.glowMat.opacity = 0.68 + Math.sin(elapsed * 2.4) * 0.08;
        }

        // Hide side pedestals smoothly when inspecting a hero solo
        m.group.visible = !isHeroesTab || isCenter;
        if (m.rig.muzzleFlash) {
          m.rig.muzzleFlash.visible = isCenter && poseRef.current === 'shoot' && Math.sin(elapsed * 24) > 0.35;
        }
      }

      // Gently animate floor glow rings & atmospheric particles
      arenaRingOuter.rotation.z = elapsed * 0.08;
      arenaRingInner.rotation.z = -elapsed * 0.14;

      const posAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        let sy = posAttr.getY(i) + sparkSpeed[i] * dt;
        if (sy > 6.2) sy = 0.0;
        posAttr.setY(i, sy);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);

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
      while (members.length > 0) disposeMember(members.pop()!);
      shadowTex.dispose();
      floorTex.map.dispose();
      floorTex.roughnessMap.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((mt) => mt.dispose());
        else if (mesh.material) mesh.material.dispose();
      });
      renderer.dispose();
      if (dom.parentElement === container) container.removeChild(dom);
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 w-full h-full bg-[#0641a6]" />;
}
