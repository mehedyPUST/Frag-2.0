import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GraphicsQuality, LightingPreset } from '../data/fraggoModels';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export interface QualityProfile {
  tier: 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  fogNear: number;
  fogFar: number;
  dustCount: number;
  maxSparks: number;
}

export function resolveQualityProfile(quality: GraphicsQuality, isSoftwareGl: boolean): QualityProfile {
  if (isSoftwareGl) {
    return {
      tier: 'LOW',
      pixelRatio: 1,
      shadows: false,
      shadowMapSize: 512,
      antialias: false,
      fogNear: 52,
      fogFar: 210,
      dustCount: 45,
      maxSparks: 60,
    };
  }
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  let tier: 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA' = 'HIGH';
  if (quality === GraphicsQuality.AUTO) {
    const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    tier = isMobile ? 'MEDIUM' : 'HIGH';
  } else {
    tier = quality;
  }
  switch (tier) {
    case 'LOW':
      return { tier, pixelRatio: Math.min(dpr, 1), shadows: false, shadowMapSize: 512, antialias: false, fogNear: 44, fogFar: 165, dustCount: 35, maxSparks: 50 };
    case 'MEDIUM':
      return { tier, pixelRatio: Math.min(dpr, 1.35), shadows: true, shadowMapSize: 1024, antialias: true, fogNear: 52, fogFar: 210, dustCount: 65, maxSparks: 80 };
    case 'ULTRA':
      return { tier, pixelRatio: Math.min(dpr, 2.0), shadows: true, shadowMapSize: 2048, antialias: true, fogNear: 68, fogFar: 280, dustCount: 140, maxSparks: 160 };
    case 'HIGH':
    default:
      return { tier, pixelRatio: Math.min(dpr, 1.75), shadows: true, shadowMapSize: 1536, antialias: true, fogNear: 60, fogFar: 245, dustCount: 95, maxSparks: 120 };
  }
}

export function createRenderer(container: HTMLElement, quality: GraphicsQuality): {
  renderer: THREE.WebGLRenderer;
  profile: QualityProfile;
  isSoftwareGl: boolean;
} {
  const isSoftwareGl = detectSoftwareGl();
  const profile = resolveQualityProfile(quality, isSoftwareGl);
  const renderer = new THREE.WebGLRenderer({
    antialias: profile.antialias,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);
  return { renderer, profile, isSoftwareGl };
}

export function setupRoomEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTex = pmrem.fromScene(room, 0.04).texture;
  scene.environment = envTex;
  room.dispose();
  pmrem.dispose();
  return envTex;
}

export function afterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void,
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (typeof gl.fenceSync !== 'function') {
    registerTimer(window.setTimeout(cb, 80));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      registerTimer(window.setTimeout(poll, 6));
    } else {
      if (sync) gl.deleteSync(sync);
      registerTimer(window.setTimeout(cb, 80));
    }
  };
  registerTimer(window.setTimeout(poll, 6));
}

export interface LightingConfig {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  sunColor: number;
  sunDir: THREE.Vector3;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  fogColor: number;
  exposure: number;
  nightFactor: number;
}

export function getLightingConfig(preset: LightingPreset): LightingConfig {
  switch (preset) {
    case LightingPreset.DAYLIGHT:
      return {
        skyTop: 0x1e64c8,
        skyMid: 0x5ca9f5,
        skyHorizon: 0xdbeeff,
        sunColor: 0xfff7e0,
        sunDir: new THREE.Vector3(0.42, 0.62, -0.66).normalize(),
        keyColor: 0xfff4df,
        keyIntensity: 2.35,
        hemiSky: 0x99ccff,
        hemiGround: 0x454e5d,
        hemiIntensity: 0.95,
        rimColor: 0xbae6fd,
        rimIntensity: 0.72,
        fogColor: 0xbcd8f2,
        exposure: 1.06,
        nightFactor: 0.0,
      };
    case LightingPreset.NIGHT_OPS:
      return {
        skyTop: 0x030816,
        skyMid: 0x0a1c42,
        skyHorizon: 0x1a3560,
        sunColor: 0xa5d8ff,
        sunDir: new THREE.Vector3(-0.35, 0.45, -0.82).normalize(),
        keyColor: 0x8ec5ff,
        keyIntensity: 1.55,
        hemiSky: 0x2a4f8a,
        hemiGround: 0x161c2e,
        hemiIntensity: 0.75,
        rimColor: 0x38bdf8,
        rimIntensity: 1.35,
        fogColor: 0x112242,
        exposure: 1.18,
        nightFactor: 1.0,
      };
    case LightingPreset.GOLDEN_HOUR:
    default:
      return {
        skyTop: 0x0f2454,
        skyMid: 0x2f5a98,
        skyHorizon: 0xf4a26a,
        sunColor: 0xffd08a,
        sunDir: new THREE.Vector3(0.32, 0.24, -0.92).normalize(),
        keyColor: 0xffcb94,
        keyIntensity: 2.45,
        hemiSky: 0x7cb0f2,
        hemiGround: 0x38324c,
        hemiIntensity: 0.88,
        rimColor: 0x38bdf8,
        rimIntensity: 1.05,
        fogColor: 0x4c618a,
        exposure: 1.14,
        nightFactor: 0.18,
      };
  }
}

export function createSkyDome(preset: LightingPreset): { mesh: THREE.Mesh; uniforms: { uTime: { value: number } } } {
  const cfg = getLightingConfig(preset);
  const uniforms = {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color(cfg.skyTop) },
    uMidColor: { value: new THREE.Color(cfg.skyMid) },
    uHorizonColor: { value: new THREE.Color(cfg.skyHorizon) },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uSunDir: { value: cfg.sunDir.clone() },
    uNight: { value: cfg.nightFactor },
  };
  const geo = new THREE.SphereGeometry(320, 40, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uNight;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.03;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));

        // Sun / Moon disc & Mie atmospheric scattering glow
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 8.0) * (uNight > 0.5 ? 0.22 : 0.42);
        col += uSunColor * pow(sunAmt, 120.0) * (uNight > 0.5 ? 0.65 : 1.15);

        // Volumetric-style drifting cloud layer
        if (d.y > 0.03) {
          vec2 uv = d.xz / (d.y + 0.16) * 1.45 + vec2(uTime * 0.008, uTime * 0.004);
          float c = fbm(uv);
          float cloudMask = smoothstep(0.46, 0.80, c) * smoothstep(0.03, 0.20, d.y) * smoothstep(0.95, 0.35, d.y);
          vec3 cloudLight = mix(uHorizonColor * 1.12, uSunColor * 1.08, pow(sunAmt, 3.0) * 0.65);
          vec3 cloudDark = mix(uMidColor * 0.58, vec3(0.08, 0.14, 0.28), uNight);
          vec3 cloudCol = mix(cloudDark, cloudLight, smoothstep(0.45, 0.82, c + pow(sunAmt, 2.0) * 0.2));
          col = mix(col, cloudCol, cloudMask * (uNight > 0.5 ? 0.48 : 0.72));
        }

        // Subtle stars during night ops
        if (uNight > 0.25 && d.y > 0.08) {
          vec2 sg = floor(d.xz / (d.y + 0.05) * 90.0);
          float st = step(0.994, hash(sg));
          float twinkle = 0.55 + 0.45 * sin(uTime * 2.5 + hash(sg + 3.7) * 20.0);
          col += vec3(0.85, 0.92, 1.0) * st * twinkle * uNight * smoothstep(0.08, 0.45, d.y);
        }

        // Below horizon haze blend
        if (d.y < 0.0) {
          col = mix(uHorizonColor, uTopColor * 0.42, clamp(-d.y * 4.5, 0.0, 1.0));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function createAsphaltTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cRough.width = cBump.width = size;
  cMap.height = cRough.height = cBump.height = size;
  const gMap = cMap.getContext('2d')!;
  const gRough = cRough.getContext('2d')!;
  const gBump = cBump.getContext('2d')!;

  gMap.fillStyle = '#252b36';
  gMap.fillRect(0, 0, size, size);
  gRough.fillStyle = '#c8c8c8';
  gRough.fillRect(0, 0, size, size);
  gBump.fillStyle = '#808080';
  gBump.fillRect(0, 0, size, size);

  // Subtle asphalt mineral grain
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const s = 1 + Math.random() * 2.2;
    const v = 30 + Math.floor(Math.random() * 34);
    gMap.fillStyle = `rgb(${v},${v + 4},${v + 12})`;
    gMap.fillRect(x, y, s, s);
    const bv = 95 + Math.floor(Math.random() * 68);
    gBump.fillStyle = `rgb(${bv},${bv},${bv})`;
    gBump.fillRect(x, y, s, s);
  }

  // Damp reflective puddle patches for cinematic wet-street look
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 38 + Math.random() * 90;
    const grad = gRough.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, 'rgba(32,32,32,0.85)');
    grad.addColorStop(0.6, 'rgba(70,70,70,0.45)');
    grad.addColorStop(1, 'rgba(200,200,200,0)');
    gRough.fillStyle = grad;
    gRough.fillRect(x - r, y - r, r * 2, r * 2);

    const mGrad = gMap.createRadialGradient(x, y, 4, x, y, r);
    mGrad.addColorStop(0, 'rgba(18,22,30,0.52)');
    mGrad.addColorStop(1, 'rgba(37,43,54,0)');
    gMap.fillStyle = mGrad;
    gMap.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine expansion joints & hairline cracks
  gMap.strokeStyle = 'rgba(12,15,20,0.55)';
  gMap.lineWidth = 1.6;
  gBump.strokeStyle = 'rgba(30,30,30,0.75)';
  gBump.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    gMap.beginPath();
    gBump.beginPath();
    gMap.moveTo(cx, cy);
    gBump.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 48;
      cy += (Math.random() - 0.5) * 48;
      gMap.lineTo(cx, cy);
      gBump.lineTo(cx, cy);
    }
    gMap.stroke();
    gBump.stroke();
  }

  const mkTex = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 14);
    tex.anisotropy = maxAniso;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };
  return {
    map: mkTex(cMap, true),
    roughnessMap: mkTex(cRough, false),
    bumpMap: mkTex(cBump, false),
  };
}

export function createConcreteTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = size;
  cMap.height = cBump.height = size;
  const gMap = cMap.getContext('2d')!;
  const gBump = cBump.getContext('2d')!;

  gMap.fillStyle = '#8b95a6';
  gMap.fillRect(0, 0, size, size);
  gBump.fillStyle = '#909090';
  gBump.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 122 + Math.floor(Math.random() * 44);
    gMap.fillStyle = `rgb(${v - 4},${v},${v + 8})`;
    gMap.fillRect(x, y, 2, 2);
    const bv = 100 + Math.floor(Math.random() * 60);
    gBump.fillStyle = `rgb(${bv},${bv},${bv})`;
    gBump.fillRect(x, y, 2, 2);
  }

  gMap.strokeStyle = 'rgba(42,48,60,0.65)';
  gMap.lineWidth = 3;
  gBump.strokeStyle = 'rgba(20,20,20,0.8)';
  gBump.lineWidth = 3;
  for (let k = 0; k <= size; k += 128) {
    gMap.beginPath(); gMap.moveTo(k, 0); gMap.lineTo(k, size); gMap.stroke();
    gMap.beginPath(); gMap.moveTo(0, k); gMap.lineTo(size, k); gMap.stroke();
    gBump.beginPath(); gBump.moveTo(k, 0); gBump.lineTo(k, size); gBump.stroke();
    gBump.beginPath(); gBump.moveTo(0, k); gBump.lineTo(size, k); gBump.stroke();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

export function createBuildingFacadeTexture(
  variant: 0 | 1 | 2,
  nightFactor: number,
  maxAniso: number,
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const cMap = document.createElement('canvas');
  const cEm = document.createElement('canvas');
  cMap.width = cEm.width = w;
  cMap.height = cEm.height = h;
  const g = cMap.getContext('2d')!;
  const ge = cEm.getContext('2d')!;

  const baseColors = ['#334155', '#475569', '#2b394e'];
  g.fillStyle = baseColors[variant];
  g.fillRect(0, 0, w, h);
  ge.fillStyle = '#000000';
  ge.fillRect(0, 0, w, h);

  // Subtle architectural concrete bands
  const cols = variant === 1 ? 6 : 4;
  const rows = variant === 2 ? 12 : 10;
  const padX = 8;
  const padY = 10;
  const winW = (w - padX * (cols + 1)) / cols;
  const winH = (h - padY * (rows + 1)) / rows;

  for (let r = 0; r < rows; r++) {
    // Spandrel horizontal stripe
    g.fillStyle = 'rgba(15, 23, 42, 0.35)';
    g.fillRect(0, r * (winH + padY), w, padY * 0.55);

    for (let c = 0; c < cols; c++) {
      const wx = padX + c * (winW + padX);
      const wy = padY + r * (winH + padY);
      const litChance = nightFactor > 0.5 ? 0.52 : 0.22;
      const isLit = Math.random() < litChance;
      const warm = Math.random() < 0.65;

      const skyRefl = g.createLinearGradient(wx, wy, wx, wy + winH);
      if (isLit) {
        skyRefl.addColorStop(0, warm ? '#fbbf24' : '#38bdf8');
        skyRefl.addColorStop(1, warm ? '#b45309' : '#0284c7');
      } else {
        skyRefl.addColorStop(0, variant === 0 ? '#1e3a5f' : '#172554');
        skyRefl.addColorStop(0.55, '#0f172a');
        skyRefl.addColorStop(1, '#334155');
      }
      g.fillStyle = skyRefl;
      g.fillRect(wx, wy, winW, winH);

      // Window frame reflection highlight
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(wx + 2, wy + 2, winW * 0.28, winH - 4);

      if (isLit) {
        ge.fillStyle = warm ? 'rgba(255,196,108,0.88)' : 'rgba(92,210,255,0.72)';
        ge.fillRect(wx + 2, wy + 2, winW - 4, winH - 4);
      }
    }
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(cEm);
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = maxAniso;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

export function createFabricBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      g.fillStyle = checker ? '#9a9a9a' : '#686868';
      g.fillRect(x, y, 2, 2);
      g.fillRect(x + 2, y + 2, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function createCarbonWeaveTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#181c26';
  g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      g.fillStyle = (x + y) % 16 === 0 ? '#2b3242' : '#10141c';
      g.fillRect(x, y, 4, 8);
      g.fillStyle = (x + y) % 16 === 0 ? '#12161e' : '#31394a';
      g.fillRect(x + 4, y, 4, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 6, 18, 0.78)');
  grad.addColorStop(0.55, 'rgba(2, 6, 18, 0.34)');
  grad.addColorStop(1, 'rgba(2, 6, 18, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose?.();
        std.bumpMap?.dispose?.();
        std.roughnessMap?.dispose?.();
        std.emissiveMap?.dispose?.();
        m.dispose();
      }
    }
  });
}
