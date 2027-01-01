import * as THREE from 'three';

function applyTextureDefaults(tex: THREE.CanvasTexture, anisotropy: number, isColor = true) {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp canvas jersey/back decal texture (e.g. "10" for Dan, "7" for Long Shot, "51" for Slimer) */
export function createBackNumberTexture(
  bgHex: string,
  text: string,
  textHex: string,
  ringHex?: string
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  if (ringHex) {
    ctx.strokeStyle = ringHex;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 58, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = textHex;
  ctx.font = '900 132px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, size / 2, size / 2 + 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Ultra-crisp FC Mobile / FRAG championship stadium turf & court floor texture (2048x1536 high-res) */
export function createArenaFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich sunlit manicured stadium turf stripes (FC Mobile ultra aesthetic!)
  const stripeCount = 18;
  const stripeH = h / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22b366' : '#189352';
    ctx.fillRect(0, i * stripeH, w, stripeH);
    // Subtle cross-mow sheen bands
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.035)';
    for (let x = 0; x < w; x += 256) {
      if (((x / 256) + i) % 2 === 0) ctx.fillRect(x, i * stripeH, 256, stripeH);
    }
  }

  const midY = h / 2;

  // Glossy painted sport zones (Red z<0, Blue z>0)
  const redGrad = ctx.createLinearGradient(0, 0, 0, midY);
  redGrad.addColorStop(0, 'rgba(225, 29, 72, 0.58)');
  redGrad.addColorStop(0.5, 'rgba(225, 29, 72, 0.22)');
  redGrad.addColorStop(1, 'rgba(225, 29, 72, 0.02)');
  ctx.fillStyle = redGrad;
  ctx.fillRect(50, 50, w - 100, midY - 50);

  const blueGrad = ctx.createLinearGradient(0, h, 0, midY);
  blueGrad.addColorStop(0, 'rgba(2, 132, 199, 0.6)');
  blueGrad.addColorStop(0.5, 'rgba(2, 132, 199, 0.22)');
  blueGrad.addColorStop(1, 'rgba(2, 132, 199, 0.02)');
  ctx.fillStyle = blueGrad;
  ctx.fillRect(50, midY, w - 100, midY - 50);

  // Center championship runway
  const laneGrad = ctx.createLinearGradient(w * 0.42, 0, w * 0.58, 0);
  laneGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  laneGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  laneGrad.addColorStop(1, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = laneGrad;
  ctx.fillRect(w * 0.42, 290, w * 0.16, h - 580);

  // Crisp grass blade micro-texture
  for (let i = 0; i < 28000; i++) {
    const gx = (i * 251.7) % w;
    const gy = (i * 443.3) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(6,78,59,0.07)';
    ctx.fillRect(gx, gy, 2, 5);
  }

  // Painted Goal/Core penalty boxes + semi-circle arcs
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 12;
  ctx.strokeRect(w * 0.18, 56, w * 0.64, 270);
  ctx.strokeRect(w * 0.18, h - 326, w * 0.64, 270);
  ctx.beginPath();
  ctx.arc(w / 2, 326, 130, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h - 326, 130, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Diagonal lane chevrons
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 11;
  for (const lx of [w * 0.22, w * 0.78]) {
    for (let y = 490; y <= h - 490; y += 200) {
      const dir = y < midY ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(lx - 60, y - dir * 24);
      ctx.lineTo(lx, y + dir * 26);
      ctx.lineTo(lx + 60, y - dir * 24);
      ctx.stroke();
    }
  }

  // Crisp outer stadium boundary
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 20;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  // Midfield line & bold FRAG bullseye emblem
  ctx.beginPath();
  ctx.moveTo(44, midY);
  ctx.lineTo(w - 44, midY);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 16;
  ctx.stroke();

  const rings = [
    { r: 245, c: '#facc15', lw: 20 },
    { r: 194, c: '#ffffff', lw: 14 },
    { r: 132, c: '#f97316', lw: 18 },
    { r: 62, c: '#ffffff', lw: 12 },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(w / 2, midY, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = ring.c;
    ctx.lineWidth = ring.lw;
    ctx.stroke();
  }

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

/** High-detail bump map for grass blade micro-relief & painted lines */
export function createTurfBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 18000; i++) {
    const x = (i * 193.1) % size;
    const y = (i * 317.7) % size;
    const v = 96 + ((i * 37) % 64);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 12);
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Roughness map for FC Mobile stadium court sheen */
export function createArenaRoughnessTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(0, 0, w, h);

  const stripeH = h / 18;
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#707070' : '#b2b2b2';
    ctx.fillRect(0, i * stripeH, w, stripeH);
  }
  // Glossy painted runway
  ctx.fillStyle = '#484848';
  ctx.fillRect(w * 0.42, 110, w * 0.16, h - 220);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Architectural beveled stadium concrete/alloy panel texture */
export function createConcretePanelTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.5, '#e6ecf5');
  grad.addColorStop(1, '#c8d4e3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed seam grooves
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, size - 6, size - 6);
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Dynamic diagonal sport stripe
  ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(size * 0.45, size);
  ctx.lineTo(size, size * 0.45);
  ctx.lineTo(size, 0);
  ctx.closePath();
  ctx.fill();

  // Corner bolt dots
  ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
  [
    [16, 16],
    [size - 16, 16],
    [16, size - 16],
    [size - 16, size - 16],
  ].forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return applyTextureDefaults(tex, anisotropy, true);
}

/** LED stadium ribbon scoreboard texture */
export function createLedRibbonTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.28, '#38bdf8');
  grad.addColorStop(0.5, '#facc15');
  grad.addColorStop(0.72, '#f97316');
  grad.addColorStop(1, '#e11d48');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle LED dot grid feel
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.font = '900 46px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FRAGGO  ★  SOLARIS STADIUM  ★  LIVE MATCH', w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return applyTextureDefaults(tex, anisotropy, true);
}

export function createContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.68)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

export function createEnergyShieldTexture(hexColor: string, anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = `${hexColor}30`;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = `${hexColor}dd`;
  ctx.lineWidth = 2.8;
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
  ctx.moveTo(0, h * 0.22);
  ctx.lineTo(w, h * 0.1);
  ctx.lineTo(w, h * 0.3);
  ctx.lineTo(0, h * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.68, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.68, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.68, 8, 0, Math.PI * 2);
  ctx.fill();
  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

export function createSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(280, 40, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x024b8a) },
      midColor: { value: new THREE.Color(0x28b2fa) },
      horizonColor: { value: new THREE.Color(0xe6f7ff) },
      sunDir: { value: new THREE.Vector3(0.55, 0.5, 0.62).normalize() },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.24, 0.88, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.8) * pow(sunAmt, 20.0) * 0.6;
        col += vec3(1.0, 0.99, 0.92) * smoothstep(0.994, 0.9985, sunAmt) * 1.25;
        // Soft sunlit horizon cloud bands
        float band = sin(dir.x * 9.0 + dir.z * 6.0) * cos(dir.z * 11.0 - dir.x * 4.0);
        float cloud = smoothstep(0.18, 0.68, band) * smoothstep(0.04, 0.16, h) * smoothstep(0.45, 0.15, h);
        col = mix(col, vec3(1.0, 0.99, 1.0), cloud * 0.28);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.renderOrder = -1;
  return dome;
}

export function createSeaTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 72; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.34)' : 'rgba(3, 105, 161, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + (i % 16), 5 + (i % 4), 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return applyTextureDefaults(tex, anisotropy, true);
}
