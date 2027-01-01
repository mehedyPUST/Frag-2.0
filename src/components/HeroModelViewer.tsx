import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Rotate3D } from 'lucide-react';
import type { HeroSpec } from '../game/types';
import { createContactShadowTexture } from '../game/textures';

interface HeroModelViewerProps {
  spec: HeroSpec;
  level?: number;
  className?: string;
  showControls?: boolean;
  showWeapon?: boolean;
  compact?: boolean;
  onSpinHint?: boolean;
  skinFilter?: string;
}

type AnglePreset = 'auto' | 'front' | 'side' | 'back';

const RARITY_HEX: Record<HeroSpec['rarity'], number> = {
  common: 0x38bdf8,
  rare: 0xfb923c,
  epic: 0xc084fc,
  legendary: 0xfacc15,
};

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

function buildHexDeckTexture(accentHex: string): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.48);
  grad.addColorStop(0, `${accentHex}f2`);
  grad.addColorStop(0.46, '#0b1938');
  grad.addColorStop(0.84, '#172e5c');
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 9;
  ctx.setLineDash([28, 16]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Real Image Cutout Turntable Viewer (ZERO geometric/boxy character models!).
 * Rotates smoothly between the character sheet's extracted FRONT, SIDE, BACK, and
 * mirrored SIDE transparent PNGs on a glowing metallic FRAGGO arena pedestal,
 * with a floating real weapon PNG cutout and rising rarity sparkles.
 */
export function HeroModelViewer({
  spec,
  className = '',
  showControls = true,
  showWeapon = true,
  compact = false,
  onSpinHint = true,
  skinFilter = 'none',
}: HeroModelViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [anglePreset, setAnglePreset] = useState<AnglePreset>('auto');
  const [hasDragged, setHasDragged] = useState(false);

  const specRef = useRef<HeroSpec>(spec);
  const presetRef = useRef<AnglePreset>('auto');
  const showWeaponRef = useRef<boolean>(showWeapon);
  const targetYawRef = useRef(0.18);
  const currentYawRef = useRef(0.18);
  const velYawRef = useRef(0);
  const popSpringRef = useRef(0.75);
  const swapHeroRef = useRef<((next: HeroSpec) => void) | null>(null);

  useEffect(() => {
    showWeaponRef.current = showWeapon;
  }, [showWeapon]);

  useEffect(() => {
    presetRef.current = anglePreset;
    if (anglePreset === 'front') targetYawRef.current = 0;
    else if (anglePreset === 'side') targetYawRef.current = Math.PI * 0.5;
    else if (anglePreset === 'back') targetYawRef.current = Math.PI;
  }, [anglePreset]);

  useEffect(() => {
    specRef.current = spec;
    popSpringRef.current = 0.72;
    targetYawRef.current =
      presetRef.current === 'back' ? Math.PI : presetRef.current === 'side' ? Math.PI * 0.5 : 0.12;
    if (swapHeroRef.current) swapHeroRef.current(spec);
  }, [spec]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(120, container.clientWidth || 320);
    const height = Math.max(140, container.clientHeight || 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 1.85, compact ? 5.6 : 5.4);
    camera.lookAt(0, 1.25, 0);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0b1a3a, 1.3);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7e2, 2.2);
    keyLight.position.set(4.0, 6.2, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(RARITY_HEX[specRef.current.rarity], 2.0);
    rimLight.position.set(-1.5, 4.0, -5.0);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // ==================== GLOWING FRAGGO PEDESTAL ====================
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f44,
      roughness: 0.25,
      metalness: 0.85,
    });
    const brushedRimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.2,
      metalness: 0.9,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: RARITY_HEX[specRef.current.rarity],
      emissive: RARITY_HEX[specRef.current.rarity],
      emissiveIntensity: 1.15,
      roughness: 0.14,
      metalness: 0.45,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      map: buildHexDeckTexture(specRef.current.accentHex),
      roughness: 0.28,
      metalness: 0.35,
    });

    const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.72, 0.22, 32), darkMetalMat);
    plinthBase.position.y = -0.22;
    stageGroup.add(plinthBase);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.54, 0.14, 32), brushedRimMat);
    collar.position.y = -0.07;
    stageGroup.add(collar);

    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.052, 12, 48), accentGlowMat);
    trimRing.rotation.x = Math.PI / 2;
    stageGroup.add(trimRing);

    const deckDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.38, 0.06, 36), deckMat);
    deckDisc.position.y = -0.025;
    stageGroup.add(deckDisc);

    const holoRingMat = new THREE.MeshBasicMaterial({
      color: RARITY_HEX[specRef.current.rarity],
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const holoRing = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.58, 48), holoRingMat);
    holoRing.rotation.x = -Math.PI / 2;
    holoRing.position.y = 0.08;
    stageGroup.add(holoRing);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.85),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(maxAniso),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    stageGroup.add(contactShadow);

    // Rising rarity sparkles
    const moteCount = 44;
    const motePos = new Float32Array(moteCount * 3);
    const moteSpeed = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.8 + Math.random() * 0.9;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = Math.random() * 3.0;
      motePos[i * 3 + 2] = Math.sin(a) * r;
      moteSpeed[i] = 0.35 + Math.random() * 0.5;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: RARITY_HEX[specRef.current.rarity],
      size: 0.08,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // ==================== REAL CHARACTER CUTOUT DISPLAY ====================
    const loader = new THREE.TextureLoader();
    const loadTex = (url: string): THREE.Texture => {
      const t = loader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.max(1, maxAniso);
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      return t;
    };

    const cutoutPivot = new THREE.Group();
    scene.add(cutoutPivot);

    const planeGeo = new THREE.PlaneGeometry(1, 1);
    planeGeo.translate(0, 0.5, 0);

    const heroMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    });
    const heroMesh = new THREE.Mesh(planeGeo, heroMat);
    cutoutPivot.add(heroMesh);

    const backEchoMat = new THREE.MeshBasicMaterial({
      color: 0x050b1f,
      transparent: true,
      alphaTest: 0.16,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const backEchoMesh = new THREE.Mesh(planeGeo, backEchoMat);
    backEchoMesh.position.z = -0.09;
    cutoutPivot.add(backEchoMesh);

    // Floating real weapon PNG cutout
    const weaponGeo = new THREE.PlaneGeometry(1, 1);
    const weaponMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    });
    const weaponMesh = new THREE.Mesh(weaponGeo, weaponMat);
    weaponMesh.position.set(1.25, 1.55, 0.35);
    scene.add(weaponMesh);

    let views: {
      front: THREE.Texture;
      side: THREE.Texture;
      back: THREE.Texture;
      isSingleArt: boolean;
      gun?: THREE.Texture;
    } | null = null;
    let currentKey: 'front' | 'back' | 'sideR' | 'sideL' = 'front';

    const disposeViews = () => {
      if (!views) return;
      const set = new Set<THREE.Texture>([views.front, views.side, views.back]);
      if (views.gun) set.add(views.gun);
      set.forEach((t) => t.dispose());
      views = null;
    };

    const applyView = (key: 'front' | 'back' | 'sideR' | 'sideL', force = false) => {
      if (!views) return;
      if (!force && currentKey === key) return;
      currentKey = key;
      const tex =
        key === 'back' ? views.back : key === 'sideR' || key === 'sideL' ? views.side : views.front;
      const flipX = !views.isSingleArt && key === 'sideL';
      heroMat.map = tex;
      heroMat.needsUpdate = true;
      backEchoMat.map = tex;
      backEchoMat.needsUpdate = true;

      const baseH = specRef.current.id === 'vlad' ? 2.65 : specRef.current.id === 'brute' ? 2.45 : 2.38;
      const img = tex.image as { width?: number; height?: number } | undefined;
      const aspect = img && img.width && img.height ? img.width / img.height : 0.68;
      heroMesh.scale.set(baseH * aspect * (flipX ? -1 : 1), baseH, 1);
      backEchoMesh.scale.set(baseH * aspect * (flipX ? -1 : 1), baseH, 1);
    };

    const swapHero = (next: HeroSpec) => {
      disposeViews();
      const hasMulti = Boolean(next.assets.front && next.assets.back && next.assets.side);
      if (hasMulti) {
        views = {
          front: loadTex(next.assets.front!),
          side: loadTex(next.assets.side!),
          back: loadTex(next.assets.back!),
          isSingleArt: false,
          gun: next.assets.gun ? loadTex(next.assets.gun) : undefined,
        };
      } else {
        const art = loadTex(next.assets.art);
        views = {
          front: art,
          side: art,
          back: art,
          isSingleArt: true,
        };
      }

      if (views.gun) {
        weaponMat.map = views.gun;
        weaponMat.needsUpdate = true;
        weaponMesh.visible = showWeaponRef.current;
      } else {
        weaponMesh.visible = false;
      }

      applyView('front', true);

      const rHex = RARITY_HEX[next.rarity];
      rimLight.color.setHex(rHex);
      accentGlowMat.color.setHex(rHex);
      accentGlowMat.emissive.setHex(rHex);
      holoRingMat.color.setHex(rHex);
      moteMat.color.setHex(rHex);

      if (deckMat.map) deckMat.map.dispose();
      deckMat.map = buildHexDeckTexture(next.accentHex);
      deckMat.needsUpdate = true;
    };
    swapHeroRef.current = swapHero;
    swapHero(specRef.current);

    // ==================== 360° DRAG-TO-SPIN ====================
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      velYawRef.current = 0;
      setHasDragged(true);
      setAnglePreset('auto');
      try {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      const deltaYaw = dx * 0.016;
      targetYawRef.current += deltaYaw;
      velYawRef.current = deltaYaw * 16;
    };

    const onPointerUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const nw = Math.max(120, container.clientWidth || 320);
      const nh = Math.max(140, container.clientHeight || 360);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // ==================== ANIMATION LOOP ====================
    let frameId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const scheduleNext = (first = false) => {
      if (disposed) return;
      if (first || !isSoftwareGl) {
        frameId = requestAnimationFrame(tick);
      } else {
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
            timeoutId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(() => {
              if (!disposed) tick();
            }, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 6);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (!dragging) {
        if (Math.abs(velYawRef.current) > 0.01) {
          targetYawRef.current += velYawRef.current * dt;
          velYawRef.current *= Math.pow(0.08, dt);
        } else if (presetRef.current === 'auto') {
          targetYawRef.current += dt * (isSoftwareGl ? 0.55 : 0.72);
        }
      }

      currentYawRef.current = THREE.MathUtils.damp(currentYawRef.current, targetYawRef.current, 10, dt);

      // Wrap yaw to [-PI, PI] to pick the real extracted sheet cutout angle
      const norm = Math.atan2(Math.sin(currentYawRef.current), Math.cos(currentYawRef.current));
      if (views?.isSingleArt) {
        applyView('front');
        // Gentle sway on single-art locked heroes so they still feel alive
        cutoutPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.2;
      } else {
        let nextKey: 'front' | 'back' | 'sideR' | 'sideL';
        if (Math.abs(norm) < 0.62) nextKey = 'front';
        else if (Math.abs(norm) > Math.PI - 0.62) nextKey = 'back';
        else nextKey = norm >= 0 ? 'sideR' : 'sideL';
        applyView(nextKey);
        cutoutPivot.rotation.y = Math.sin(norm * 2) * 0.14;
      }

      // Keep aspect ratio synced once image loads asynchronously
      if (views) {
        const tex =
          currentKey === 'back'
            ? views.back
            : currentKey === 'sideR' || currentKey === 'sideL'
            ? views.side
            : views.front;
        const img = tex.image as { width?: number; height?: number } | undefined;
        if (img && img.width && img.height) {
          const baseH =
            specRef.current.id === 'vlad' ? 2.65 : specRef.current.id === 'brute' ? 2.45 : 2.38;
          const flipX = !views.isSingleArt && currentKey === 'sideL';
          const aspect = img.width / img.height;
          heroMesh.scale.set(baseH * aspect * (flipX ? -1 : 1), baseH, 1);
          backEchoMesh.scale.set(baseH * aspect * (flipX ? -1 : 1), baseH, 1);
        }
        if (views.gun && weaponMesh.visible) {
          const gImg = views.gun.image as { width?: number; height?: number } | undefined;
          const gAspect = gImg && gImg.width && gImg.height ? gImg.width / gImg.height : 1.4;
          weaponMesh.scale.set(0.95 * gAspect, 0.95, 1);
          weaponMesh.position.y = 1.6 + Math.sin(elapsed * 2.6) * 0.1;
          weaponMesh.rotation.z = 0.08 + Math.sin(elapsed * 1.9) * 0.06;
        }
      }

      popSpringRef.current = THREE.MathUtils.damp(popSpringRef.current, 1.0, 12, dt);
      const breathe = 1 + Math.sin(elapsed * 2.6) * 0.018;
      const sq = popSpringRef.current * breathe;
      cutoutPivot.scale.set(1 / Math.sqrt(Math.max(0.5, popSpringRef.current)), sq, 1);
      cutoutPivot.position.y = Math.sin(elapsed * 2.4) * 0.035;

      stageGroup.rotation.y = currentYawRef.current * 0.6;
      holoRing.rotation.z = elapsed * 0.5;
      holoRing.position.y = 0.08 + Math.sin(elapsed * 2.4) * 0.035;

      const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let my = posAttr.getY(i) + moteSpeed[i] * dt;
        if (my > 3.0) my = 0.05;
        posAttr.setY(i, my);
      }
      posAttr.needsUpdate = true;
      motes.rotation.y = elapsed * 0.22;

      renderer.render(scene, camera);
      scheduleNext(false);
    };

    scheduleNext(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      disposeViews();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else if (m.material) m.material.dispose();
      });
      renderer.dispose();
      if (dom.parentElement === container) container.removeChild(dom);
    };
  }, [compact]);

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${className}`}>
      <div
        ref={mountRef}
        className="w-full h-full min-h-[240px] transition-[filter] duration-200"
        style={{ filter: skinFilter === 'none' ? undefined : skinFilter }}
      />

      {onSpinHint && !hasDragged && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-white/20 text-[10px] font-display font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap">
          <Rotate3D className="w-3 h-3" />
          <span>Drag to Spin 360°</span>
        </div>
      )}

      {showControls && (
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-slate-950/85 border-2 border-slate-950 rounded-xl p-1 shadow-[0_3px_0_rgba(15,23,42,0.85)]">
          {(
            [
              { id: 'auto', label: '360°' },
              { id: 'front', label: 'Front' },
              { id: 'side', label: 'Side' },
              { id: 'back', label: 'Back' },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setAnglePreset(b.id)}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold uppercase tracking-wide cursor-pointer transition-colors ${
                anglePreset === b.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
