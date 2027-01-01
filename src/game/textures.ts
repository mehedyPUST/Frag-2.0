import * as THREE from 'three';

function applyTextureDefaults(tex: THREE.CanvasTexture, anisotropy: number, isColor = true) {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Sunlit travertine/concrete arena court texture with Blue vs Red lane zones & crisp sport markings */
export function createArenaFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base sunlit stone-concrete court
  ctx.fillStyle = '#ece8df';
  ctx.fillRect(0, 0, w, h);

  // Subtle tile grid
  const tile = 64;
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      const shade = ((x / tile + y / tile) % 2 === 0) ? 236 : 231;
      const jitter = ((x * 37 + y * 17) % 7) - 3;
      const v = shade + jitter;
      ctx.fillStyle = `rgb(${v + 2}, ${v - 2}, ${v - 11})`;
      ctx.fillRect(x, y, tile, tile);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
    }
  }

  // Painted half-zone tints (top half = Red z<0, bottom half = Blue z>0)
  ctx.fillStyle = 'rgba(225, 29, 72, 0.11)';
  ctx.fillRect(48, 48, w - 96, h / 2 - 72);
  ctx.fillStyle = 'rgba(2, 132, 199, 0.11)';
  ctx.fillRect(48, h / 2 + 24, w - 96, h / 2 - 72);

  // Base goal zones
  ctx.fillStyle = 'rgba(225, 29, 72, 0.24)';
  ctx.fillRect(w * 0.16, 48, w * 0.68, 220);
  ctx.fillStyle = 'rgba(2, 132, 199, 0.24)';
  ctx.fillRect(w * 0.16, h - 268, w * 0.68, 220);

  // Center lane runners
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(w * 0.43, 268, w * 0.14, h - 536);

  // Outer court border line
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Midfield line & circle
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(36, h / 2);
  ctx.lineTo(w - 36, h / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 155, 0, Math.PI * 2);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 115, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Subtle surface grain speckle
  ctx.fillStyle = 'rgba(15, 23, 42, 0.035)';
  for (let i = 0; i < 6000; i++) {
    const gx = (i * 197.3) % w;
    const gy = (i * 353.7) % h;
    ctx.fillRect(gx, gy, 2, 2);
  }

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

/** Architectural beveled concrete panel texture for cover blocks & walls */
export function createConcretePanelTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, size, size);

  // Subtle gradient bevel
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.5, '#e2e8f0');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillRect(6, 6, size - 12, size - 12);

  // Panel seams
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Sport accent stripe
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, size - 22, size, 12);

  // Subtle speckle noise
  ctx.fillStyle = 'rgba(15, 23, 42, 0.04)';
  for (let i = 0; i < 1200; i++) {
    const x = (i * 73.1) % size;
    const y = (i * 129.7) % size;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return applyTextureDefaults(tex, anisotropy, true);
}

/** Soft radial contact shadow decal placed beneath actors & props */
export function createContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

/** Hex energy pattern for bunker shields & Aegis barrier */
export function createEnergyShieldTexture(hexColor: string, anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = `${hexColor}2a`;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = `${hexColor}aa`;
  ctx.lineWidth = 2;
  const r = 20;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  for (let row = -1; row < size / dy + 2; row++) {
    for (let col = -1; col < size / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return applyTextureDefaults(tex, anisotropy, true);
}

/** Striped coastal team banner texture */
export function createBannerTexture(primary: string, accent: string, anisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.25);
  ctx.lineTo(w, h * 0.12);
  ctx.lineTo(w, h * 0.3);
  ctx.lineTo(0, h * 0.43);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.52);
  ctx.lineTo(w * 0.72, h * 0.68);
  ctx.lineTo(w * 0.5, h * 0.84);
  ctx.lineTo(w * 0.28, h * 0.68);
  ctx.closePath();
  ctx.fill();

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

/** Crisp Mediterranean sunlit gradient sky dome shader */
export function createSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(260, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0284c7) },
      midColor: { value: new THREE.Color(0x7dd3fc) },
      horizonColor: { value: new THREE.Color(0xf0f9ff) },
      sunDir: { value: new THREE.Vector3(0.55, 0.52, 0.65).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.28, 0.92, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.82) * pow(sunAmt, 36.0) * 0.45;
        col += vec3(1.0, 0.98, 0.92) * smoothstep(0.996, 0.9992, sunAmt) * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.renderOrder = -1;
  return dome;
}

/** Sunlit ocean shimmer texture for the sea below the coastal arena island */
export function createSeaTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.25)' : 'rgba(2, 132, 199, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, 22 + (i % 14), 5 + (i % 4), 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return applyTextureDefaults(tex, anisotropy, true);
}
