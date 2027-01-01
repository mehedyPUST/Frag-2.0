import * as THREE from 'three';

export interface FragFourTextureLib {
  longshotBackL: THREE.CanvasTexture;
  longshotChestL: THREE.CanvasTexture;
  longshotFace: THREE.CanvasTexture;
  drCrowBackSkull: THREE.CanvasTexture;
  drCrowVialLiquid: THREE.CanvasTexture;
  drCrowVapor: THREE.CanvasTexture;
  leatherBrown: THREE.CanvasTexture;
  andrometaFace: THREE.CanvasTexture;
  andrometaBackTri: THREE.CanvasTexture;
  andrometaHair: THREE.CanvasTexture;
  roninKasa: THREE.CanvasTexture;
  roninBackCrest: THREE.CanvasTexture;
  roninMaskPlate: THREE.CanvasTexture;
  roninFabric: THREE.CanvasTexture;
  coatWeaveNormal: THREE.CanvasTexture;
  coatWeaveRough: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTex(
  canvas: HTMLCanvasElement,
  srgb = true,
  aniso = 4,
  repeat?: [number, number]
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

function drawBlockL(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = size * 0.68;
  const h = size;
  const bar = size * 0.25;

  // Dark outline shadow for bold stylized read
  ctx.fillStyle = '#091836';
  ctx.beginPath();
  ctx.moveTo(-w * 0.52 - 6, -h * 0.5 - 6);
  ctx.lineTo(-w * 0.52 + bar + 6, -h * 0.5 - 6);
  ctx.lineTo(-w * 0.52 + bar + 6, h * 0.5 - bar - 6);
  ctx.lineTo(w * 0.52 + 6, h * 0.5 - bar - 6);
  ctx.lineTo(w * 0.52 + 6, h * 0.5 + 6);
  ctx.lineTo(-w * 0.52 - 6, h * 0.5 + 6);
  ctx.closePath();
  ctx.fill();

  // Golden gradient fill
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, '#fef08a');
  g.addColorStop(0.5, '#facc15');
  g.addColorStop(1, '#eab308');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -h * 0.5);
  ctx.lineTo(-w * 0.52 + bar, -h * 0.5);
  ctx.lineTo(-w * 0.52 + bar, h * 0.5 - bar);
  ctx.lineTo(w * 0.52, h * 0.5 - bar);
  ctx.lineTo(w * 0.52, h * 0.5);
  ctx.lineTo(-w * 0.52, h * 0.5);
  ctx.closePath();
  ctx.fill();

  // Crisp inner highlight bevel
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = Math.max(2, size * 0.025);
  ctx.stroke();
  ctx.restore();
}

function buildCoatWeaveMaps(aniso: number): {
  normal: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const s = 256;
  const [nc, nctx] = makeCanvas(s, s);
  const [rc, rctx] = makeCanvas(s, s);
  const nImg = nctx.createImageData(s, s);
  const rImg = rctx.createImageData(s, s);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const idx = (y * s + x) * 4;
      const diagA = Math.sin((x + y) * 0.72) * 0.5 + 0.5;
      const diagB = Math.sin((x - y) * 0.72) * 0.5 + 0.5;
      const weave = diagA * 0.65 + diagB * 0.35;
      const nx = Math.cos((x + y) * 0.72) * 0.24;
      const ny = Math.sin((x - y) * 0.72) * 0.24;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = 242;
      nImg.data[idx + 3] = 255;

      const rv = Math.round(168 + weave * 54);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  return {
    normal: toTex(nc, false, aniso, [3, 3]),
    rough: toTex(rc, false, aniso, [3, 3]),
  };
}

function buildLongshotBackL(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#1e88ff');
  bg.addColorStop(0.55, '#0b5fd1');
  bg.addColorStop(1, '#083f96');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Stylized shoulder seam panel
  ctx.strokeStyle = 'rgba(7, 29, 74, 0.55)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(40, 120);
  ctx.lineTo(256, 155);
  ctx.lineTo(472, 120);
  ctx.stroke();

  // Golden subtle yoke trim
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(40, 108);
  ctx.lineTo(256, 142);
  ctx.lineTo(472, 108);
  ctx.stroke();

  // Bold emblem frame + yellow L
  ctx.fillStyle = 'rgba(9, 24, 54, 0.25)';
  ctx.beginPath();
  ctx.roundRect(136, 175, 240, 240, 32);
  ctx.fill();
  drawBlockL(ctx, 260, 295, 190);

  return toTex(c, true, aniso);
}

function buildLongshotChestL(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1268e8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 236);
  drawBlockL(ctx, 132, 128, 175);
  return toTex(c, true, aniso);
}

function buildLongshotFace(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Warm stylized tan complexion
  const skin = ctx.createRadialGradient(256, 250, 30, 256, 265, 260);
  skin.addColorStop(0, '#f3c39f');
  skin.addColorStop(0.65, '#dfa17b');
  skin.addColorStop(1, '#bd7e5b');
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cheekbone sculpting
  ctx.fillStyle = 'rgba(176, 104, 72, 0.22)';
  ctx.beginPath();
  ctx.ellipse(165, 295, 58, 28, -0.25, 0, Math.PI * 2);
  ctx.ellipse(347, 295, 58, 28, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Sharp confident eyebrows (silver-charcoal)
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(138, 182);
  ctx.lineTo(228, 198);
  ctx.lineTo(225, 212);
  ctx.lineTo(138, 200);
  ctx.closePath();
  ctx.moveTo(374, 182);
  ctx.lineTo(284, 198);
  ctx.lineTo(287, 212);
  ctx.lineTo(374, 200);
  ctx.closePath();
  ctx.fill();

  // Subtle chin cleft + confident smirk
  ctx.strokeStyle = '#7c432b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(205, 344);
  ctx.quadraticCurveTo(260, 355, 314, 338);
  ctx.stroke();

  // Crisp upper lip shadow & lower lip highlight
  ctx.fillStyle = 'rgba(145, 76, 56, 0.35)';
  ctx.beginPath();
  ctx.ellipse(256, 360, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose bridge shading
  ctx.fillStyle = 'rgba(255, 232, 210, 0.38)';
  ctx.beginPath();
  ctx.roundRect(244, 224, 24, 68, 12);
  ctx.fill();

  return toTex(c, true, aniso);
}

function buildDrCrowBackSkull(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#2a223a');
  bg.addColorStop(0.5, '#191426');
  bg.addColorStop(1, '#110d1b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle purple armor border
  ctx.strokeStyle = '#9333ea';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(48, 30);
  ctx.lineTo(464, 30);
  ctx.lineTo(492, 480);
  ctx.lineTo(256, 440);
  ctx.lineTo(20, 480);
  ctx.closePath();
  ctx.stroke();

  // Glowing winged skull emblem matching reference
  ctx.save();
  ctx.translate(256, 250);
  const wg = ctx.createLinearGradient(0, -110, 0, 90);
  wg.addColorStop(0, '#e879f9');
  wg.addColorStop(0.45, '#a855f7');
  wg.addColorStop(1, '#581c87');
  ctx.fillStyle = wg;
  ctx.strokeStyle = '#2e1065';
  ctx.lineWidth = 5;

  // Left & Right sweeping crow wings
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 40, -10);
    ctx.quadraticCurveTo(s * 115, -95, s * 195, -80);
    ctx.lineTo(s * 165, -40);
    ctx.lineTo(s * 190, -18);
    ctx.lineTo(s * 145, 5);
    ctx.lineTo(s * 162, 26);
    ctx.lineTo(s * 112, 32);
    ctx.lineTo(s * 118, 52);
    ctx.lineTo(s * 54, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Stylized skull center
  ctx.beginPath();
  ctx.ellipse(0, -18, 54, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Jaw
  ctx.beginPath();
  ctx.roundRect(-34, 16, 68, 42, 10);
  ctx.fill();
  ctx.stroke();

  // Dark eyes + nasal cavity + teeth
  ctx.fillStyle = '#0c0816';
  ctx.beginPath();
  ctx.ellipse(-20, -16, 14, 17, -0.2, 0, Math.PI * 2);
  ctx.ellipse(20, -16, 14, 17, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-9, 18);
  ctx.lineTo(9, 18);
  ctx.closePath();
  ctx.fill();
  for (const tx of [-18, -6, 6, 18]) {
    ctx.fillRect(tx - 2, 32, 4, 20);
  }
  ctx.restore();

  return toTex(c, true, aniso);
}

function buildDrCrowVialLiquid(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#f0abfc');
  g.addColorStop(0.28, '#d946ef');
  g.addColorStop(0.68, '#9333ea');
  g.addColorStop(1, '#581c87');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Glowing alchemy bubbles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  const bubbles = [
    [48, 70, 12],
    [130, 52, 18],
    [200, 96, 10],
    [82, 150, 16],
    [176, 168, 13],
    [120, 208, 11],
  ];
  for (const [bx, by, br] of bubbles) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  // Vertical neon glass sheen streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(36, 0, 26, 256);
  return toTex(c, true, aniso);
}

function buildDrCrowVapor(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(232, 121, 249, 0.92)');
  g.addColorStop(0.42, 'rgba(168, 85, 247, 0.55)');
  g.addColorStop(0.75, 'rgba(107, 33, 168, 0.18)');
  g.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTex(c, true, aniso);
}

function buildLeatherBrown(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#8c4a27');
  g.addColorStop(0.5, '#6e371b');
  g.addColorStop(1, '#512611');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(245, 200, 150, 0.32)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.setLineDash([]);
  return toTex(c, true, aniso, [1, 1]);
}

function buildAndrometaFace(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const skin = ctx.createRadialGradient(256, 245, 24, 256, 260, 255);
  skin.addColorStop(0, '#ffe4d4');
  skin.addColorStop(0.68, '#f5c2a8');
  skin.addColorStop(1, '#dda083');
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 512);

  // Soft rosy stylized cheek blush
  ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
  ctx.beginPath();
  ctx.ellipse(166, 286, 48, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(346, 286, 48, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive sculpted brows
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(148, 192);
  ctx.quadraticCurveTo(188, 174, 226, 194);
  ctx.moveTo(364, 192);
  ctx.quadraticCurveTo(324, 174, 286, 194);
  ctx.stroke();

  // Stylized big bright confident eyes (blue-cyan iris)
  for (const cx of [190, 322]) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(cx, 232, 34, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, 235, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    const ig = ctx.createRadialGradient(cx, 233, 3, cx, 235, 19);
    ig.addColorStop(0, '#0284c7');
    ig.addColorStop(0.5, '#38bdf8');
    ig.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(cx, 234, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, 234, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 6, 227, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft glossy pink-rose smile
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.moveTo(218, 342);
  ctx.quadraticCurveTo(256, 332, 294, 342);
  ctx.quadraticCurveTo(256, 368, 218, 342);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(256, 349, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  return toTex(c, true, aniso);
}

function buildAndrometaBackTri(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#181826';
  ctx.fillRect(0, 0, 512, 512);

  // Outer white sci-fi armor chevron
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(80, 68);
  ctx.lineTo(432, 68);
  ctx.lineTo(256, 444);
  ctx.closePath();
  ctx.fill();

  // Inner dark charcoal socket
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(126, 98);
  ctx.lineTo(386, 98);
  ctx.lineTo(256, 384);
  ctx.closePath();
  ctx.fill();

  // Hot-pink accent border
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(126, 98);
  ctx.lineTo(386, 98);
  ctx.lineTo(256, 384);
  ctx.closePath();
  ctx.stroke();

  // Glowing cyan energy core triangle
  const cg = ctx.createRadialGradient(256, 180, 12, 256, 200, 120);
  cg.addColorStop(0, '#e0f2fe');
  cg.addColorStop(0.45, '#38bdf8');
  cg.addColorStop(1, '#0284c7');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(172, 130);
  ctx.lineTo(340, 130);
  ctx.lineTo(256, 320);
  ctx.closePath();
  ctx.fill();

  return toTex(c, true, aniso);
}

function buildAndrometaHair(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#f8fafc');
  g.addColorStop(0.65, '#e2e8f0');
  g.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Stylized strand lines + vivid pink highlight streak
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.lineWidth = 4;
  for (let x = 0; x < 256; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 12, 256);
    ctx.stroke();
  }
  const pg = ctx.createLinearGradient(60, 0, 120, 256);
  pg.addColorStop(0, '#f472b6');
  pg.addColorStop(0.5, '#ec4899');
  pg.addColorStop(1, '#db2777');
  ctx.fillStyle = pg;
  ctx.fillRect(156, 0, 44, 256);
  return toTex(c, true, aniso);
}

function buildRoninKasa(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;
  const rg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 256);
  rg.addColorStop(0, '#f3d48c');
  rg.addColorStop(0.45, '#cfa052');
  rg.addColorStop(0.84, '#9c6e2f');
  rg.addColorStop(0.92, '#2d2318');
  rg.addColorStop(1, '#1d160e');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  // Radial woven bamboo ribs
  ctx.strokeStyle = 'rgba(56, 36, 12, 0.42)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 256, cy + Math.sin(a) * 256);
    ctx.stroke();
  }
  // Concentric stitched bamboo rings
  for (const rr of [46, 92, 138, 184, 224]) {
    ctx.strokeStyle = rr === 224 ? '#f59e0b' : 'rgba(68, 42, 16, 0.45)';
    ctx.lineWidth = rr === 224 ? 7 : 4;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Gold apex medallion
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();

  return toTex(c, true, aniso);
}

function buildRoninBackCrest(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#14151a';
  ctx.fillRect(0, 0, 512, 512);

  // Red samurai haori outer frame border
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, 464, 464);

  // Embossed gold demon/phoenix crest matching back turnaround
  ctx.save();
  ctx.translate(256, 228);
  const gg = ctx.createLinearGradient(0, -120, 0, 120);
  gg.addColorStop(0, '#fef08a');
  gg.addColorStop(0.5, '#eab308');
  gg.addColorStop(1, '#b45309');
  ctx.fillStyle = gg;
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 5;

  // Crimson diamond backing
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(0, -128);
  ctx.lineTo(132, 0);
  ctx.lineTo(0, 128);
  ctx.lineTo(-132, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden flared crest wings & horns
  ctx.fillStyle = gg;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 16, -24);
    ctx.lineTo(s * 124, -76);
    ctx.lineTo(s * 96, -22);
    ctx.lineTo(s * 130, 8);
    ctx.lineTo(s * 78, 34);
    ctx.lineTo(s * 96, 68);
    ctx.lineTo(s * 24, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return toTex(c, true, aniso);
}

function buildRoninMaskPlate(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#fde047');
  g.addColorStop(0.5, '#d49a2a');
  g.addColorStop(1, '#784c12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Carved samurai oni mask jaw lines
  ctx.strokeStyle = '#3b2407';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(28, 128);
  ctx.lineTo(128, 174);
  ctx.lineTo(228, 128);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(56, 172);
  ctx.lineTo(128, 212);
  ctx.lineTo(200, 172);
  ctx.stroke();

  // Fierce dark mouth vent slits
  ctx.fillStyle = '#1c1206';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(124 + i * 24, 152, 8, 36);
  }
  return toTex(c, true, aniso);
}

function buildRoninFabric(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c81e2a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
  ctx.lineWidth = 3;
  for (let i = -256; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }
  return toTex(c, true, aniso, [2, 2]);
}

export function createFragFourTextures(maxAniso = 4): FragFourTextureLib {
  const weave = buildCoatWeaveMaps(maxAniso);
  const lib: FragFourTextureLib = {
    longshotBackL: buildLongshotBackL(maxAniso),
    longshotChestL: buildLongshotChestL(maxAniso),
    longshotFace: buildLongshotFace(maxAniso),
    drCrowBackSkull: buildDrCrowBackSkull(maxAniso),
    drCrowVialLiquid: buildDrCrowVialLiquid(maxAniso),
    drCrowVapor: buildDrCrowVapor(maxAniso),
    leatherBrown: buildLeatherBrown(maxAniso),
    andrometaFace: buildAndrometaFace(maxAniso),
    andrometaBackTri: buildAndrometaBackTri(maxAniso),
    andrometaHair: buildAndrometaHair(maxAniso),
    roninKasa: buildRoninKasa(maxAniso),
    roninBackCrest: buildRoninBackCrest(maxAniso),
    roninMaskPlate: buildRoninMaskPlate(maxAniso),
    roninFabric: buildRoninFabric(maxAniso),
    coatWeaveNormal: weave.normal,
    coatWeaveRough: weave.rough,
    dispose: () => {
      lib.longshotBackL.dispose();
      lib.longshotChestL.dispose();
      lib.longshotFace.dispose();
      lib.drCrowBackSkull.dispose();
      lib.drCrowVialLiquid.dispose();
      lib.drCrowVapor.dispose();
      lib.leatherBrown.dispose();
      lib.andrometaFace.dispose();
      lib.andrometaBackTri.dispose();
      lib.andrometaHair.dispose();
      lib.roninKasa.dispose();
      lib.roninBackCrest.dispose();
      lib.roninMaskPlate.dispose();
      lib.roninFabric.dispose();
      lib.coatWeaveNormal.dispose();
      lib.coatWeaveRough.dispose();
    },
  };
  return lib;
}
