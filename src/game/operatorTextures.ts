import * as THREE from 'three';

/**
 * High-resolution procedural PBR texture suite for KESTREL-07 ("VALKYRIE").
 * Generates paired Albedo (SRGB), Normal (Linear, Sobel-derived from height),
 * Roughness (Linear), and Detail Emissive/Alpha maps with zero external files.
 */

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface OperatorTextureLibrary {
  carbon: PbrTextureSet;
  ripstop: PbrTextureSet;
  metal: PbrTextureSet;
  leather: PbrTextureSet;
  ceramic: PbrTextureSet;
  soleTread: { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture };
  face: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; normalMap: THREE.CanvasTexture };
  visorHud: { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture };
  decalChest: THREE.CanvasTexture;
  decalShoulder: THREE.CanvasTexture;
  wristScreen: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  turntableDial: THREE.CanvasTexture;
  dispose: () => void;
}

// Fast deterministic PRNG so every texture is crisp, reproducible, and seamless-friendly
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  maxAniso = 8
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes a tangent-space normal map canvas from a grayscale height canvas
 * using a seamless-wrapping 3x3 Sobel kernel.
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.6, wrap = true): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [out, outCtx] = makeCanvas(w, h);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number): number => {
    const sx = wrap ? (x + w) % w : Math.max(0, Math.min(w - 1, x));
    const sy = wrap ? (y + h) % h : Math.max(0, Math.min(h - 1, y));
    return src[(sy * w + sx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return out;
}

/** 1. 2x2 Twill Carbon Fiber (512x512 seamless) */
function createCarbonFiber(maxAniso: number, track: THREE.Texture[]): PbrTextureSet {
  const S = 512;
  const [col, cCtx] = makeCanvas(S, S);
  const [hgt, hCtx] = makeCanvas(S, S);
  const [rgh, rCtx] = makeCanvas(S, S);

  cCtx.fillStyle = '#12151b';
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#404040';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, S, S);

  const cell = 16; // 32x32 cells of crisp 2x2 twill
  const n = S / cell;
  for (let row = 0; row < n; row++) {
    for (let cx = 0; cx < n; cx++) {
      // 2x2 twill shift pattern
      const phase = (cx + row) % 4;
      const isWarp = phase < 2;
      const px = cx * cell;
      const py = row * cell;

      if (isWarp) {
        const g = cCtx.createLinearGradient(px, py, px, py + cell);
        g.addColorStop(0, '#141820');
        g.addColorStop(0.5, '#2b313d');
        g.addColorStop(1, '#101318');
        cCtx.fillStyle = g;
        cCtx.fillRect(px + 1, py + 0.5, cell - 2, cell - 1);

        // Micro fiber strands
        cCtx.fillStyle = 'rgba(255,255,255,0.06)';
        for (let k = 2; k < cell - 2; k += 3) {
          cCtx.fillRect(px + k, py + 1, 1, cell - 2);
        }

        const hg = hCtx.createLinearGradient(px, py, px, py + cell);
        hg.addColorStop(0, '#505050');
        hg.addColorStop(0.5, '#eaeaea');
        hg.addColorStop(1, '#505050');
        hCtx.fillStyle = hg;
        hCtx.fillRect(px + 1, py + 0.5, cell - 2, cell - 1);

        rCtx.fillStyle = '#484848'; // glossier along crown of fiber
        rCtx.fillRect(px + 1, py + 0.5, cell - 2, cell - 1);
      } else {
        const g = cCtx.createLinearGradient(px, py, px + cell, py);
        g.addColorStop(0, '#0f1217');
        g.addColorStop(0.5, '#20252f');
        g.addColorStop(1, '#0f1217');
        cCtx.fillStyle = g;
        cCtx.fillRect(px + 0.5, py + 1, cell - 1, cell - 2);

        cCtx.fillStyle = 'rgba(255,255,255,0.045)';
        for (let k = 2; k < cell - 2; k += 3) {
          cCtx.fillRect(px + 1, py + k, cell - 2, 1);
        }

        const hg = hCtx.createLinearGradient(px, py, px + cell, py);
        hg.addColorStop(0, '#4a4a4a');
        hg.addColorStop(0.5, '#cfcfcf');
        hg.addColorStop(1, '#4a4a4a');
        hCtx.fillStyle = hg;
        hCtx.fillRect(px + 0.5, py + 1, cell - 1, cell - 2);

        rCtx.fillStyle = '#707070'; // slight perpendicular anisotropy look
        rCtx.fillRect(px + 0.5, py + 1, cell - 1, cell - 2);
      }
    }
  }

  const map = finalizeTexture(col, true, 4, 4, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 2.8, true), false, 4, 4, maxAniso);
  const roughnessMap = finalizeTexture(rgh, false, 4, 4, maxAniso);
  track.push(map, normalMap, roughnessMap);
  return { map, normalMap, roughnessMap };
}

/** 2. Ripstop Ballistic Nylon Fabric (512x512 seamless) */
function createRipstopFabric(maxAniso: number, track: THREE.Texture[]): PbrTextureSet {
  const S = 512;
  const rand = mulberry32(4219);
  const [col, cCtx] = makeCanvas(S, S);
  const [hgt, hCtx] = makeCanvas(S, S);
  const [rgh, rCtx] = makeCanvas(S, S);

  cCtx.fillStyle = '#dcdcdc';
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#747474';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#dadada';
  rCtx.fillRect(0, 0, S, S);

  // Subtle woven grain noise
  for (let i = 0; i < 16000; i++) {
    const x = Math.floor(rand() * S);
    const y = Math.floor(rand() * S);
    const v = 205 + Math.floor(rand() * 35);
    cCtx.fillStyle = `rgb(${v},${v},${v})`;
    cCtx.fillRect(x, y, 2, 1);

    const hv = 100 + Math.floor(rand() * 48);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 2, 2);
  }

  // Classic ripstop reinforcement cross-grid every 16px
  for (let i = 0; i < S; i += 16) {
    cCtx.fillStyle = 'rgba(255,255,255,0.28)';
    cCtx.fillRect(i, 0, 2, S);
    cCtx.fillRect(0, i, S, 2);
    cCtx.fillStyle = 'rgba(0,0,0,0.2)';
    cCtx.fillRect(i + 2, 0, 1, S);
    cCtx.fillRect(0, i + 2, S, 1);

    hCtx.fillStyle = '#d0d0d0';
    hCtx.fillRect(i, 0, 2, S);
    hCtx.fillRect(0, i, S, 2);

    rCtx.fillStyle = '#bcbcbc';
    rCtx.fillRect(i, 0, 2, S);
    rCtx.fillRect(0, i, S, 2);
  }

  // Subtle tactical micro-creases for cloth depth
  hCtx.strokeStyle = 'rgba(40,40,40,0.22)';
  hCtx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const x0 = rand() * S;
    const y0 = rand() * S;
    hCtx.beginPath();
    hCtx.moveTo(x0, y0);
    hCtx.quadraticCurveTo(x0 + (rand() - 0.5) * 90, y0 + (rand() - 0.5) * 90, x0 + (rand() - 0.5) * 140, y0 + (rand() - 0.5) * 140);
    hCtx.stroke();
  }

  const map = finalizeTexture(col, true, 3, 3, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 2.2, true), false, 3, 3, maxAniso);
  const roughnessMap = finalizeTexture(rgh, false, 3, 3, maxAniso);
  track.push(map, normalMap, roughnessMap);
  return { map, normalMap, roughnessMap };
}

/** 3. Brushed Anodized Titanium / Gunmetal (512x512 seamless) */
function createBrushedMetal(maxAniso: number, track: THREE.Texture[]): PbrTextureSet {
  const S = 512;
  const rand = mulberry32(9917);
  const [col, cCtx] = makeCanvas(S, S);
  const [hgt, hCtx] = makeCanvas(S, S);
  const [rgh, rCtx] = makeCanvas(S, S);

  cCtx.fillStyle = '#e5e7eb';
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#525252';
  rCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const shade = 212 + Math.floor((rand() - 0.5) * 32);
    cCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    cCtx.fillRect(0, y, S, 1);

    const hs = 110 + Math.floor(rand() * 38);
    hCtx.fillStyle = `rgb(${hs},${hs},${hs})`;
    hCtx.fillRect(0, y, S, 1);

    const rs = 62 + Math.floor(rand() * 44);
    rCtx.fillStyle = `rgb(${rs},${rs},${rs})`;
    rCtx.fillRect(0, y, S, 1);
  }

  // Subtle handling micro-scratches
  for (let i = 0; i < 65; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const len = 14 + rand() * 55;
    const ang = (rand() - 0.5) * 0.4;
    cCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    cCtx.lineWidth = 0.8 + rand() * 0.9;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    cCtx.stroke();

    hCtx.strokeStyle = 'rgba(30,30,30,0.45)';
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    hCtx.stroke();

    rCtx.strokeStyle = '#303030';
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    rCtx.stroke();
  }

  const map = finalizeTexture(col, true, 2, 2, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 1.8, true), false, 2, 2, maxAniso);
  const roughnessMap = finalizeTexture(rgh, false, 2, 2, maxAniso);
  track.push(map, normalMap, roughnessMap);
  return { map, normalMap, roughnessMap };
}

/** 4. Worn Stitched Tactical Leather (512x512 seamless) */
function createLeather(maxAniso: number, track: THREE.Texture[]): PbrTextureSet {
  const S = 512;
  const rand = mulberry32(31415);
  const [col, cCtx] = makeCanvas(S, S);
  const [hgt, hCtx] = makeCanvas(S, S);
  const [rgh, rCtx] = makeCanvas(S, S);

  cCtx.fillStyle = '#d4c3b4';
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#9f9f9f';
  rCtx.fillRect(0, 0, S, S);

  // Organic pebble leather cells
  for (let i = 0; i < 4200; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 1.8 + rand() * 4.4;
    const dark = rand() * 38;
    cCtx.fillStyle = `rgba(${210 - dark},${192 - dark},${175 - dark},0.35)`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    hCtx.fillStyle = `rgba(${150 + rand() * 70},${150 + rand() * 70},${150 + rand() * 70},0.45)`;
    hCtx.beginPath();
    hCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    hCtx.fill();

    rCtx.fillStyle = `rgba(${120 + rand() * 65},${120 + rand() * 65},${120 + rand() * 65},0.35)`;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Worn edge scuffing & subtle fold creases
  for (let i = 0; i < 24; i++) {
    const y = rand() * S;
    cCtx.strokeStyle = 'rgba(255,235,215,0.16)';
    cCtx.lineWidth = 1.5;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.bezierCurveTo(S * 0.3, y + (rand() - 0.5) * 32, S * 0.7, y + (rand() - 0.5) * 32, S, y);
    cCtx.stroke();
  }

  // Crisp amber-tan border double-stitching
  cCtx.strokeStyle = 'rgba(255, 224, 178, 0.75)';
  cCtx.lineWidth = 2.6;
  cCtx.setLineDash([10, 7]);
  cCtx.strokeRect(20, 20, S - 40, S - 40);
  cCtx.setLineDash([]);

  const map = finalizeTexture(col, true, 1.5, 1.5, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 2.4, true), false, 1.5, 1.5, maxAniso);
  const roughnessMap = finalizeTexture(rgh, false, 1.5, 1.5, maxAniso);
  track.push(map, normalMap, roughnessMap);
  return { map, normalMap, roughnessMap };
}

/** 5. Ceramic Composite Armor Plate with panel seams, edge wear & rivets (512x512) */
function createCeramicArmor(maxAniso: number, track: THREE.Texture[]): PbrTextureSet {
  const S = 512;
  const rand = mulberry32(7733);
  const [col, cCtx] = makeCanvas(S, S);
  const [hgt, hCtx] = makeCanvas(S, S);
  const [rgh, rCtx] = makeCanvas(S, S);

  cCtx.fillStyle = '#f1f3f6';
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#b4b4b4';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, S, S);

  // Subtle matte micro-grain ceramic texture
  for (let i = 0; i < 9000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const v = 228 + Math.floor(rand() * 24);
    cCtx.fillStyle = `rgb(${v},${v},${v})`;
    cCtx.fillRect(x, y, 2, 2);

    const rv = 88 + Math.floor(rand() * 34);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  // Geometric tech panel seam grooves
  const drawSeam = (pts: [number, number][]) => {
    cCtx.strokeStyle = 'rgba(40,48,62,0.52)';
    cCtx.lineWidth = 4;
    cCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? cCtx.moveTo(x, y) : cCtx.lineTo(x, y)));
    cCtx.stroke();

    cCtx.strokeStyle = 'rgba(255,255,255,0.65)';
    cCtx.lineWidth = 1.6;
    cCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? cCtx.moveTo(x + 2, y + 2) : cCtx.lineTo(x + 2, y + 2)));
    cCtx.stroke();

    hCtx.strokeStyle = '#181818';
    hCtx.lineWidth = 5;
    hCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? hCtx.moveTo(x, y) : hCtx.lineTo(x, y)));
    hCtx.stroke();

    rCtx.strokeStyle = '#d0d0d0';
    rCtx.lineWidth = 6;
    rCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? rCtx.moveTo(x, y) : rCtx.lineTo(x, y)));
    rCtx.stroke();
  };

  drawSeam([[28, 28], [484, 28], [484, 484], [28, 484], [28, 28]]);
  drawSeam([[28, 178], [168, 178], [218, 128], [484, 128]]);
  drawSeam([[28, 368], [298, 368], [348, 318], [484, 318]]);

  // Hex socket fasteners at panel corners
  const rivets: [number, number][] = [
    [54, 54], [458, 54], [54, 458], [458, 458],
    [154, 154], [326, 344], [54, 260], [458, 224],
  ];
  for (const [rx, ry] of rivets) {
    cCtx.fillStyle = '#525e70';
    cCtx.beginPath();
    cCtx.arc(rx, ry, 7, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.fillStyle = '#1e2430';
    cCtx.beginPath();
    cCtx.arc(rx, ry, 3.5, 0, Math.PI * 2);
    cCtx.fill();

    hCtx.fillStyle = '#202020';
    hCtx.beginPath();
    hCtx.arc(rx, ry, 8, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.fillStyle = '#ececec';
    hCtx.beginPath();
    hCtx.arc(rx, ry, 5, 0, Math.PI * 2);
    hCtx.fill();
  }

  // Light battle scuffs / edge chipping along seam borders
  for (let i = 0; i < 48; i++) {
    const x = 24 + rand() * 464;
    const y = rand() < 0.5 ? 28 + (rand() - 0.5) * 14 : 178 + (rand() - 0.5) * 14;
    cCtx.fillStyle = 'rgba(70,80,95,0.28)';
    cCtx.fillRect(x, y, 3 + rand() * 9, 1.5 + rand() * 2);
    rCtx.fillStyle = '#b4b4b4';
    rCtx.fillRect(x, y, 4 + rand() * 10, 2);
  }

  const map = finalizeTexture(col, true, 1, 1, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 2.8, true), false, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(rgh, false, 1, 1, maxAniso);
  track.push(map, normalMap, roughnessMap);
  return { map, normalMap, roughnessMap };
}

/** 6. Detailed Realistic Human Face Skin Texture (1024x512, Sphere-mapped facing +Z) */
function createFaceTexture(maxAniso: number, track: THREE.Texture[]): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;
  const rand = mulberry32(2027);
  const [col, cCtx] = makeCanvas(W, H);
  const [rgh, rCtx] = makeCanvas(W, H);
  const [hgt, hCtx] = makeCanvas(W, H);

  // Note: Three.js SphereGeometry places +Z (front face) near U = 0.25 (or we rotate sphere Y by -Math.PI/2 so U = 0.5 faces +Z!)
  // We will rotate the head sphere geometry so U = 0.5, V = 0.5 is dead-center front nose bridge.
  cCtx.fillStyle = '#c89272';
  cCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#929292'; // natural skin satin
  rCtx.fillRect(0, 0, W, H);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, W, H);

  // Subtle subsurface warmth gradients around cheeks, nose, and brow
  const addBlush = (cx: number, cy: number, rx: number, ry: number, color: string, alpha: number) => {
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.scale(rx, ry);
    const g = cCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(200,146,114,0)');
    cCtx.globalAlpha = alpha;
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(0, 0, 1, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  };

  // Forehead lighter cool tone, cheeks warm peach-rose, jaw cooler shadow
  addBlush(512, 165, 110, 68, '#dda98b', 0.45);
  addBlush(438, 286, 56, 40, '#c96f5d', 0.34);
  addBlush(586, 286, 56, 40, '#c96f5d', 0.34);
  addBlush(512, 278, 28, 36, '#d98a73', 0.38); // nose bridge warmth
  addBlush(512, 390, 120, 75, '#8c614c', 0.32); // lower jaw shadow

  // Micro skin pores & natural tonal variation
  for (let i = 0; i < 14000; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const dark = rand() > 0.5;
    cCtx.fillStyle = dark ? 'rgba(130,78,56,0.08)' : 'rgba(255,220,196,0.07)';
    cCtx.fillRect(x, y, 2, 2);
    hCtx.fillStyle = dark ? 'rgba(95,95,95,0.22)' : 'rgba(155,155,155,0.16)';
    hCtx.fillRect(x, y, 1.5, 1.5);
  }

  // Soft natural eye-socket AO shading
  addBlush(462, 224, 42, 26, '#6e4536', 0.46);
  addBlush(562, 224, 42, 26, '#6e4536', 0.46);
  // T-zone slightly oilier (lower roughness) on nose & forehead
  rCtx.fillStyle = 'rgba(72,72,72,0.55)';
  rCtx.beginPath();
  rCtx.ellipse(512, 245, 34, 86, 0, 0, Math.PI * 2);
  rCtx.fill();

  // Sharp expressive eyebrows (drawn with fine individual hairs)
  const drawBrow = (dir: -1 | 1) => {
    const bx = 512 + dir * 50;
    const by = 198;
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const hx = bx - dir * 32 + dir * t * 66;
      const arch = Math.sin(t * Math.PI) * -9 + t * -2;
      cCtx.strokeStyle = i % 3 === 0 ? '#1b1411' : '#2d201a';
      cCtx.lineWidth = 2.6 - t * 1.1;
      cCtx.beginPath();
      cCtx.moveTo(hx, by + arch + 6);
      cCtx.lineTo(hx + dir * 4, by + arch - 7);
      cCtx.stroke();

      hCtx.strokeStyle = '#bcbcbc';
      hCtx.lineWidth = 2;
      hCtx.beginPath();
      hCtx.moveTo(hx, by + arch + 6);
      hCtx.lineTo(hx + dir * 4, by + arch - 7);
      hCtx.stroke();
    }
  };
  drawBrow(-1);
  drawBrow(1);

  // Subtle nose bridge highlight & nostril shadows
  addBlush(512, 262, 11, 36, '#f0cbb1', 0.36);
  addBlush(496, 294, 9, 6, '#5c3526', 0.55);
  addBlush(528, 294, 9, 6, '#5c3526', 0.55);

  // Defined tactical lips with natural cupid's bow
  cCtx.fillStyle = '#9e5c52';
  cCtx.beginPath();
  cCtx.moveTo(476, 332);
  cCtx.quadraticCurveTo(496, 320, 512, 326);
  cCtx.quadraticCurveTo(528, 320, 548, 332);
  cCtx.quadraticCurveTo(512, 344, 476, 332);
  cCtx.fill();

  cCtx.fillStyle = '#b46f64';
  cCtx.beginPath();
  cCtx.moveTo(478, 334);
  cCtx.quadraticCurveTo(512, 353, 546, 334);
  cCtx.quadraticCurveTo(512, 342, 478, 334);
  cCtx.fill();

  // Lip parting crease & glossiness
  cCtx.strokeStyle = '#5a2e29';
  cCtx.lineWidth = 2.6;
  cCtx.beginPath();
  cCtx.moveTo(476, 333);
  cCtx.quadraticCurveTo(512, 339, 548, 333);
  cCtx.stroke();
  rCtx.fillStyle = '#5c5c5c';
  rCtx.beginPath();
  rCtx.ellipse(512, 337, 36, 12, 0, 0, Math.PI * 2);
  rCtx.fill();

  // Distinct character mark: subtle diagonal scar across left cheekbone + fine metallic dermal seam
  cCtx.strokeStyle = '#e3b9a1';
  cCtx.lineWidth = 3.2;
  cCtx.beginPath();
  cCtx.moveTo(444, 246);
  cCtx.lineTo(426, 286);
  cCtx.stroke();
  cCtx.strokeStyle = '#7e4838';
  cCtx.lineWidth = 1.6;
  cCtx.beginPath();
  cCtx.moveTo(442, 246);
  cCtx.lineTo(424, 286);
  cCtx.stroke();

  // Subtle tactical micro-implant line on right temple/cheek
  cCtx.strokeStyle = '#1e293b';
  cCtx.lineWidth = 2.4;
  cCtx.beginPath();
  cCtx.moveTo(596, 258);
  cCtx.lineTo(628, 274);
  cCtx.lineTo(656, 274);
  cCtx.stroke();
  cCtx.fillStyle = '#22e1ff';
  cCtx.beginPath();
  cCtx.arc(596, 258, 3.2, 0, Math.PI * 2);
  cCtx.fill();

  // Subtle lashline rim around sculpted eye sockets (3D eyes sit cleanly in front!)
  for (const dir of [-1, 1]) {
    const ex = 512 + dir * 50;
    cCtx.strokeStyle = '#1d1412';
    cCtx.lineWidth = 4.2;
    cCtx.beginPath();
    cCtx.ellipse(ex, 224, 24, 12, dir * -0.05, Math.PI * 1.05, Math.PI * 1.95);
    cCtx.stroke();
  }

  // Slight sculpted jawline contour & fine stubble dots around chin
  for (let i = 0; i < 650; i++) {
    const angle = (rand() - 0.5) * 1.9;
    const rad = rand() * 58;
    const sx = 512 + Math.sin(angle) * rad * 1.2;
    const sy = 348 + Math.cos(angle) * rad * 0.65;
    cCtx.fillStyle = 'rgba(54,36,28,0.12)';
    cCtx.fillRect(sx, sy, 1.5, 2.2);
  }

  const map = finalizeTexture(col, true, 1, 1, maxAniso);
  const roughnessMap = finalizeTexture(rgh, false, 1, 1, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 1.6, true), false, 1, 1, maxAniso);
  track.push(map, roughnessMap, normalMap);
  return { map, roughnessMap, normalMap };
}

/** 7. Visor Hex Holographic Micro-Pattern */
function createVisorHud(maxAniso: number, track: THREE.Texture[]): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 256;
  const [col, cCtx] = makeCanvas(W, H);
  const [emi, eCtx] = makeCanvas(W, H);

  cCtx.fillStyle = '#0c1f2e';
  cCtx.fillRect(0, 0, W, H);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  // Subtle hex optical grid
  const r = 14;
  const h = Math.sin(Math.PI / 3) * r;
  cCtx.strokeStyle = 'rgba(56,189,248,0.22)';
  cCtx.lineWidth = 1.1;
  eCtx.strokeStyle = 'rgba(34,225,255,0.14)';
  eCtx.lineWidth = 1;
  for (let row = -1; row < 14; row++) {
    for (let cx = -1; cx < 28; cx++) {
      const x = cx * r * 1.5;
      const y = row * h * 2 + (cx % 2 === 0 ? 0 : h);
      for (const target of [cCtx, eCtx]) {
        target.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (i === 0) target.moveTo(px, py);
          else target.lineTo(px, py);
        }
        target.closePath();
        target.stroke();
      }
    }
  }

  // Crisp glowing tactical HUD brackets across visor eyes
  eCtx.strokeStyle = '#3ef0ff';
  eCtx.lineWidth = 3.2;
  // Horizontal optical scanline bar
  eCtx.beginPath();
  eCtx.moveTo(46, 128);
  eCtx.lineTo(208, 128);
  eCtx.moveTo(304, 128);
  eCtx.lineTo(466, 128);
  eCtx.stroke();

  // Dual eye targeting rings
  for (const cx of [172, 340]) {
    eCtx.strokeStyle = '#22e1ff';
    eCtx.lineWidth = 2.8;
    eCtx.beginPath();
    eCtx.arc(cx, 128, 34, -0.8, 0.8);
    eCtx.stroke();
    eCtx.beginPath();
    eCtx.arc(cx, 128, 34, Math.PI - 0.8, Math.PI + 0.8);
    eCtx.stroke();

    eCtx.fillStyle = '#f97316';
    eCtx.beginPath();
    eCtx.arc(cx, 128, 4.5, 0, Math.PI * 2);
    eCtx.fill();
  }

  // Tiny center chevron
  eCtx.strokeStyle = '#fb923c';
  eCtx.lineWidth = 3;
  eCtx.beginPath();
  eCtx.moveTo(240, 120);
  eCtx.lineTo(256, 134);
  eCtx.lineTo(272, 120);
  eCtx.stroke();

  const map = finalizeTexture(col, true, 1, 1, maxAniso);
  const emissiveMap = finalizeTexture(emi, true, 1, 1, maxAniso);
  track.push(map, emissiveMap);
  return { map, emissiveMap };
}

/** 8. Lugged Boot Sole Tread */
function createSoleTread(maxAniso: number, track: THREE.Texture[]): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const S = 256;
  const [col, cCtx] = makeCanvas(S, S);
  const [hgt, hCtx] = makeCanvas(S, S);

  cCtx.fillStyle = '#14161a';
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = '#181818';
  hCtx.fillRect(0, 0, S, S);

  for (let y = 8; y < S; y += 26) {
    for (let x = 8; x < S; x += 28) {
      cCtx.fillStyle = '#252830';
      cCtx.fillRect(x, y, 20, 16);
      hCtx.fillStyle = '#efefef';
      hCtx.fillRect(x, y, 20, 16);
    }
  }

  const map = finalizeTexture(col, true, 1, 2, maxAniso);
  const normalMap = finalizeTexture(heightToNormalCanvas(hgt, 4.0, true), false, 1, 2, maxAniso);
  track.push(map, normalMap);
  return { map, normalMap };
}

/** 9. Crisp Stenciled Chest Plate ID Decal ("KESTREL-07") */
function createChestDecal(maxAniso: number, track: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);

  // Subtle translucent tactical frame
  ctx.strokeStyle = 'rgba(15,23,42,0.75)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 220);

  // Orange hazard diagonal strip on top left
  ctx.fillStyle = '#f26a1b';
  ctx.fillRect(36, 36, 118, 22);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 18px "Barlow Condensed", sans-serif';
  ctx.fillText('VANGUARD', 46, 53);

  // Crisp unit ID stencil
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 108px "Barlow Condensed", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('K-07', 256, 134);

  // Bottom bar + barcode
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 18; i++) {
    const bw = i % 3 === 0 ? 5 : 2;
    ctx.fillRect(42 + i * 9, 190, bw, 26);
  }
  ctx.fillStyle = '#0284c7';
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('UNIT // VALKYRIE', 472, 206);

  const tex = finalizeTexture(c, true, 1, 1, maxAniso);
  track.push(tex);
  return tex;
}

/** 10. Shoulder Chevron Insignia Decal */
function createShoulderDecal(maxAniso: number, track: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Tactical winged chevron emblem
  ctx.fillStyle = '#f26a1b';
  ctx.beginPath();
  ctx.moveTo(128, 38);
  ctx.lineTo(222, 128);
  ctx.lineTo(192, 152);
  ctx.lineTo(128, 88);
  ctx.lineTo(64, 152);
  ctx.lineTo(34, 128);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(128, 108);
  ctx.lineTo(196, 174);
  ctx.lineTo(170, 196);
  ctx.lineTo(128, 154);
  ctx.lineTo(86, 196);
  ctx.lineTo(60, 174);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 32px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('07', 128, 224);

  const tex = finalizeTexture(c, true, 1, 1, maxAniso);
  track.push(tex);
  return tex;
}

/** 11. Forearm Holographic Wrist-Pad UI */
function createWristScreen(maxAniso: number, track: THREE.Texture[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#051524';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#22e1ff';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 148);

  // Mini radar circle
  ctx.strokeStyle = 'rgba(34,225,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(62, 80, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(62, 80, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f26a1b';
  ctx.beginPath();
  ctx.arc(76, 64, 5, 0, Math.PI * 2);
  ctx.fill();

  // Telemetry bars
  ctx.fillStyle = '#22e1ff';
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillText('KESTREL-07', 118, 42);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(118, 60, 108, 12);
  ctx.fillStyle = '#f26a1b';
  ctx.fillRect(118, 84, 78, 12);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(118, 108, 94, 12);

  const tex = finalizeTexture(c, true, 1, 1, maxAniso);
  track.push(tex);
  return tex;
}

/** 12. Soft Ground Contact Shadow */
function createContactShadow(maxAniso: number, track: THREE.Texture[]): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 16, S / 2, S / 2, S * 0.48);
  g.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
  g.addColorStop(0.35, 'rgba(8, 12, 22, 0.42)');
  g.addColorStop(0.68, 'rgba(8, 12, 22, 0.14)');
  g.addColorStop(1, 'rgba(8, 12, 22, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = finalizeTexture(c, true, 1, 1, maxAniso);
  track.push(tex);
  return tex;
}

/** 13. Crisp Studio Turntable Calibration Dial */
function createTurntableDial(maxAniso: number, track: THREE.Texture[]): THREE.CanvasTexture {
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.49);
  grad.addColorStop(0, '#2c323c');
  grad.addColorStop(0.76, '#1f242c');
  grad.addColorStop(0.95, '#171b22');
  grad.addColorStop(1, '#2d3440');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Subtle concentric machining rings
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (const r of [180, 290, 395, 445, 476]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Degree calibration ticks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 9 === 0;
    const r0 = major ? 446 : 458;
    const r1 = 474;
    ctx.strokeStyle = major ? 'rgba(242,106,27,0.85)' : 'rgba(226,232,240,0.28)';
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Crisp cardinal direction markings (front/side/back orientation!)
  ctx.fillStyle = 'rgba(248,250,252,0.72)';
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FRONT · 0°', cx, cy + 418);
  ctx.fillText('BACK · 180°', cx, cy - 418);
  ctx.save();
  ctx.translate(cx + 418, cy);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('RIGHT · 90°', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(cx - 418, cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('LEFT · 270°', 0, 0);
  ctx.restore();

  // Subtle crosshairs
  ctx.strokeStyle = 'rgba(34,225,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 380, cy);
  ctx.lineTo(cx + 380, cy);
  ctx.moveTo(cx, cy - 380);
  ctx.lineTo(cx, cy + 380);
  ctx.stroke();

  const tex = finalizeTexture(c, true, 1, 1, maxAniso);
  track.push(tex);
  return tex;
}

export function createOperatorTextures(maxAniso = 8): OperatorTextureLibrary {
  const track: THREE.Texture[] = [];
  const carbon = createCarbonFiber(maxAniso, track);
  const ripstop = createRipstopFabric(maxAniso, track);
  const metal = createBrushedMetal(maxAniso, track);
  const leather = createLeather(maxAniso, track);
  const ceramic = createCeramicArmor(maxAniso, track);
  const soleTread = createSoleTread(maxAniso, track);
  const face = createFaceTexture(maxAniso, track);
  const visorHud = createVisorHud(maxAniso, track);
  const decalChest = createChestDecal(maxAniso, track);
  const decalShoulder = createShoulderDecal(maxAniso, track);
  const wristScreen = createWristScreen(maxAniso, track);
  const contactShadow = createContactShadow(maxAniso, track);
  const turntableDial = createTurntableDial(maxAniso, track);

  return {
    carbon,
    ripstop,
    metal,
    leather,
    ceramic,
    soleTread,
    face,
    visorHud,
    decalChest,
    decalShoulder,
    wristScreen,
    contactShadow,
    turntableDial,
    dispose: () => {
      for (const t of track) t.dispose();
    },
  };
}
