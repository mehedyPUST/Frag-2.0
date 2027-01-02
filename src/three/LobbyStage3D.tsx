import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getEquippedSkin, heroById, PlayerProfile } from '../data/fraggoModels';
import { afterDraw, detectSoftwareGl, disposeObjectTree, hexToInt, setupStudioEnvironment } from './glUtils';
import { animateHeroRig, buildHeroRig, HeroRig } from './heroBuilder';

interface LobbyStage3DProps {
  heroId: string;
  squadHeroIds?: string[];
  profile: PlayerProfile;
  showFlankers?: boolean;
  cameraY?: number;
  cameraZ?: number;
  onTapHero?: () => void;
  className?: string;
}

export const LobbyStage3D: React.FC<LobbyStage3DProps> = ({
  heroId,
  squadHeroIds = [],
  profile,
  showFlankers = true,
  cameraY = 2.15,
  cameraZ = 5.4,
  onTapHero,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ heroId, squadHeroIds, profile, showFlankers, cameraY, cameraZ, onTapHero });
  propsRef.current = { heroId, squadHeroIds, profile, showFlankers, cameraY, cameraZ, onTapHero };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSw ? 1 : 2));
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 360);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x1f1938, 0.018);
    const cleanupEnv = setupStudioEnvironment(renderer, scene, 0.65);

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      180,
    );
    camera.position.set(0, propsRef.current.cameraY, propsRef.current.cameraZ);
    camera.lookAt(0, 1.35, 0);

    // Sunset sky dome
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 4;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d')!;
    const sgrad = sctx.createLinearGradient(0, 0, 0, 256);
    sgrad.addColorStop(0, '#0c1440');
    sgrad.addColorStop(0.32, '#2d1c5e');
    sgrad.addColorStop(0.56, '#9c2d6e');
    sgrad.addColorStop(0.75, '#f97316');
    sgrad.addColorStop(0.88, '#facc15');
    sgrad.addColorStop(1, '#1c1836');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 4, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(85, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    scene.add(skyDome);

    // Glowing sunset sun disc behind skyline
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(10.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xfde047, fog: false }),
    );
    sun.position.set(0, 14, -48);
    scene.add(sun);
    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(15.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.35, fog: false }),
    );
    sunHalo.position.set(0, 14, -49);
    scene.add(sunHalo);

    // Lights
    const hemi = new THREE.HemisphereLight(0xffb570, 0x1e293b, 1.05);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(4.5, 8.5, 6);
    if (!isSw) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 25;
      key.shadow.camera.left = -6;
      key.shadow.camera.right = 6;
      key.shadow.camera.top = 6;
      key.shadow.camera.bottom = -6;
      key.shadow.bias = -0.001;
    }
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rim.position.set(-5, 4, -6);
    scene.add(rim);
    const pinkRim = new THREE.PointLight(0xf43f8e, 1.8, 14);
    pinkRim.position.set(3.2, 2.5, -2.5);
    scene.add(pinkRim);

    // Reflective rooftop floor
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(36, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.36,
        metalness: 0.58,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Neon floor rings
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.35, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.02;
    scene.add(outerRing);

    // Center hero pedestal
    const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x162244, roughness: 0.3, metalness: 0.72 });
    const mainPed = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.72, 0.34, 32), pedestalMat);
    mainPed.position.set(0, 0.17, 0);
    mainPed.receiveShadow = true;
    scene.add(mainPed);

    const pedGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pedTrim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.045, 10, 48), pedGlowMat);
    pedTrim.rotation.x = Math.PI / 2;
    pedTrim.position.y = 0.34;
    scene.add(pedTrim);

    // Side pedestals for flanking squad
    const flankPositions: Array<[number, number]> = [
      [-2.45, -1.15],
      [2.45, -1.15],
      [0, -2.9],
    ];
    const sidePeds: THREE.Mesh[] = [];
    for (const [fx, fz] of flankPositions) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.05, 0.22, 24), pedestalMat);
      p.position.set(fx, 0.11, fz);
      scene.add(p);
      sidePeds.push(p);
    }

    // Floating halo behind lead hero
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.03, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.42 }),
    );
    haloRing.position.set(0, 1.75, -1.1);
    scene.add(haloRing);

    // Distant skyline towers
    const skylineGroup = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x101730, roughness: 0.7, metalness: 0.4 });
    const winCyan = new THREE.MeshBasicMaterial({ color: 0x22e5f6 });
    const winPink = new THREE.MeshBasicMaterial({ color: 0xff4da6 });
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 1.4 - Math.PI * 1.2;
      const dist = 28 + (i % 3) * 6;
      const w = 2.8 + (i % 4) * 1.1;
      const h = 8 + ((i * 7) % 18);
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerMat);
      tower.position.set(tx, h / 2 - 1, tz);
      skylineGroup.add(tower);

      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.25, w + 0.12), i % 2 === 0 ? winCyan : winPink);
      band.position.set(tx, h * 0.72, tz);
      skylineGroup.add(band);
    }
    scene.add(skylineGroup);

    // Stylized palm trees flanking the rooftop
    const addPalm = (px: number, pz: number, tilt: number) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, 5.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x3b2a26, roughness: 0.85 }),
      );
      trunk.position.y = 2.6;
      trunk.rotation.z = tilt;
      pg.add(trunk);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 2.2), leafMat);
        frond.position.set(Math.sin(a) * 0.9 - tilt * 2.2, 5.15, Math.cos(a) * 0.9);
        frond.rotation.set(0.38, a, 0);
        pg.add(frond);
      }
      scene.add(pg);
    };
    addPalm(-7.8, -5.8, -0.14);
    addPalm(7.8, -5.8, 0.14);

    // Floating golden motes
    const moteCount = 46;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 10;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 4.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: 0xfde047, size: 0.09, transparent: true, opacity: 0.72 }),
    );
    scene.add(motes);

    // Dynamic hero rigs
    const heroAnchor = new THREE.Group();
    heroAnchor.position.set(0, 0.34, 0);
    scene.add(heroAnchor);

    const flankAnchors = flankPositions.map(([fx, fz]) => {
      const g = new THREE.Group();
      g.position.set(fx, 0.22, fz);
      scene.add(g);
      return g;
    });

    let activeHeroKey = '';
    let mainRig: HeroRig | null = null;
    let flankRigs: HeroRig[] = [];
    let flankKeys = '';

    const syncHeroes = () => {
      const { heroId: hId, squadHeroIds: sq, profile: prof, showFlankers: showF } = propsRef.current;
      const skin = getEquippedSkin(prof, hId);
      const keyStr = `${hId}:${skin.id}`;
      if (keyStr !== activeHeroKey) {
        if (mainRig) {
          heroAnchor.remove(mainRig.root);
          disposeObjectTree(mainRig.root);
        }
        mainRig = buildHeroRig(hId, 'BLUE', skin.tintHex);
        mainRig.teamRing.visible = false;
        mainRig.root.scale.setScalar(1.06);
        heroAnchor.add(mainRig.root);
        activeHeroKey = keyStr;
        const spec = heroById(hId);
        pedGlowMat.color.setHex(hexToInt(spec.accentColor, 0x38bdf8));
      }

      const flankIds = showF ? sq.filter((id) => id !== hId).slice(0, 3) : [];
      const nextFlankKey = flankIds.map((id) => `${id}:${getEquippedSkin(prof, id).id}`).join('|') + `:${showF}`;
      if (nextFlankKey !== flankKeys) {
        flankRigs.forEach((r, idx) => {
          flankAnchors[idx]?.remove(r.root);
          disposeObjectTree(r.root);
        });
        flankRigs = [];
        sidePeds.forEach((p, idx) => {
          p.visible = showF && idx < flankIds.length;
        });
        flankIds.forEach((fid, idx) => {
          const fskin = getEquippedSkin(prof, fid);
          const rig = buildHeroRig(fid, 'BLUE', fskin.tintHex);
          rig.teamRing.visible = false;
          rig.root.scale.setScalar(0.84);
          flankAnchors[idx].add(rig.root);
          flankRigs.push(rig);
        });
        flankKeys = nextFlankKey;
      }
    };

    syncHeroes();
    if (!isSw) {
      renderer.compile(scene, camera);
    }

    // Pointer drag-to-spin with inertia + tap detection
    let yaw = 0.16;
    let velYaw = 0;
    let dragging = false;
    let movedDist = 0;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      movedDist = 0;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      movedDist += Math.abs(dx);
      velYaw = dx * 0.012;
      yaw += velYaw;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (movedDist < 6 && propsRef.current.onTapHero) {
        propsRef.current.onTapHero();
      }
    };

    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onUp);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    let lastMs = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;

      syncHeroes();

      if (!dragging) {
        yaw += velYaw;
        velYaw *= Math.pow(0.04, dt);
        if (Math.abs(velYaw) < 0.001) {
          yaw += dt * 0.12;
        }
      }

      heroAnchor.rotation.y = yaw;
      haloRing.rotation.z = elapsed * 0.25;
      haloRing.rotation.y = Math.sin(elapsed * 0.5) * 0.18;

      if (mainRig) {
        animateHeroRig(mainRig, { time: elapsed, speedRatio: 0, walkPhase: 0, recoil: 0, hitFlash: 0, isLobby: true });
      }
      flankRigs.forEach((r, idx) => {
        flankAnchors[idx].rotation.y = (idx === 0 ? 0.35 : idx === 1 ? -0.35 : 0) + Math.sin(elapsed * 0.4 + idx) * 0.08;
        animateHeroRig(r, { time: elapsed + idx * 1.1, speedRatio: 0, walkPhase: 0, recoil: 0, hitFlash: 0, isLobby: true });
      });

      const posAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let my = posAttr.getY(i) + dt * 0.22;
        if (my > 5.2) my = 0.4;
        posAttr.setY(i, my);
      }
      posAttr.needsUpdate = true;

      camera.position.set(0, propsRef.current.cameraY, propsRef.current.cameraZ);
      camera.lookAt(0, 1.32, 0);

      renderer.render(scene, camera);
      if (isSw) {
        afterDraw(renderer, () => {
          rafId = requestAnimationFrame(loop);
        });
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onUp);
      if (mainRig) disposeObjectTree(mainRig.root);
      flankRigs.forEach((r) => disposeObjectTree(r.root));
      skyTex.dispose();
      cleanupEnv();
      disposeObjectTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className={`w-full h-full relative overflow-hidden ${className}`} />;
};
