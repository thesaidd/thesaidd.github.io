// Bütün dokular kodla çizilir; oyunda hiç resim dosyası yoktur.
import * as THREE from '../vendor/three.module.min.js';

// ---- Tekrarlanabilir rastgele sayı -------------------------------------------------
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Döşenebilir gürültü alanları (bir kez hesaplanır, her dokuda kullanılır) -------
const NS = 256;
function noiseField(cells, octaves, seed) {
  const out = new Float32Array(NS * NS);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const c = cells << o, r = rng(seed + o * 97);
    const grid = new Float32Array(c * c);
    for (let i = 0; i < grid.length; i++) grid[i] = r();
    for (let y = 0; y < NS; y++) {
      const fy = (y / NS) * c, y0 = Math.floor(fy), ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % c;
      for (let x = 0; x < NS; x++) {
        const fx = (x / NS) * c, x0 = Math.floor(fx), tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c;
        const a = grid[y0 * c + x0], b = grid[y0 * c + x1];
        const d = grid[y1 * c + x0], e = grid[y1 * c + x1];
        out[y * NS + x] += amp * (a + (b - a) * sx + (d + (e - d) * sx - (a + (b - a) * sx)) * sy);
      }
    }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}
let N_BIG, N_MID, N_FINE;
const sample = (f, u, v) => f[((v * NS) & (NS - 1)) * NS + ((u * NS) & (NS - 1))];

let SIZE = 512, ANISO = 4;

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Çizimin üstüne yaş, leke ve pütür ekler; sonra normal haritasını çıkarır.
function finish(c, o = {}) {
  const { grain = 0.14, stain = 0.35, stainColor = [38, 26, 14], normal = 1.6, wrap = true, vShade = 0, height = null } = o;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const w = c.width, h = c.height;
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const H = normal ? new Float32Array(w * h) : null;
  let hd = null;
  if (height) hd = height.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  for (let y = 0, i = 0, k = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++, i += 4, k++) {
      const u = x / w;
      const n1 = sample(N_FINE, u * 3, v * 3), n2 = sample(N_BIG, u, v), n3 = sample(N_MID, u * 1.0, v * 1.0);
      let m = 1 + (n1 - 0.5) * grain * 2 + (n3 - 0.5) * grain;
      let s = Math.max(0, (n2 * 0.65 + n3 * 0.35) - 0.5) * 3.2 * stain;
      if (vShade) s += vShade * (Math.pow(Math.max(0, v - 0.82) / 0.18, 1.5) * 0.5 + Math.pow(Math.max(0, 0.16 - v) / 0.16, 1.5) * 0.45) * (0.6 + n3 * 0.8);
      if (s > 0.92) s = 0.92;
      d[i] = (d[i] * (1 - s) + stainColor[0] * s) * m;
      d[i + 1] = (d[i + 1] * (1 - s) + stainColor[1] * s) * m;
      d[i + 2] = (d[i + 2] * (1 - s) + stainColor[2] * s) * m;
      if (H) {
        const lum = hd ? hd[i] : (d[i] * 0.4 + d[i + 1] * 0.4 + d[i + 2] * 0.2);
        H[k] = lum / 255 + n1 * 0.10;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const map = tex(c, true, wrap);
  let normalMap = null;
  if (H) {
    const nc = canvas(w, h), nx = nc.getContext('2d'), ni = nx.createImageData(w, h), nd = ni.data;
    const str = normal * (w / 512) * 2.2;
    for (let y = 0, i = 0; y < h; y++) {
      const yu = ((y - 1 + h) % h) * w, yd = ((y + 1) % h) * w, y0 = y * w;
      for (let x = 0; x < w; x++, i += 4) {
        const xl = (x - 1 + w) % w, xr = (x + 1) % w;
        const dx = (H[y0 + xl] - H[y0 + xr]) * str, dy = (H[yd + x] - H[yu + x]) * str;
        const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        nd[i] = (dx * l * 0.5 + 0.5) * 255; nd[i + 1] = (dy * l * 0.5 + 0.5) * 255; nd[i + 2] = (l * 0.5 + 0.5) * 255; nd[i + 3] = 255;
      }
    }
    nx.putImageData(ni, 0, 0);
    normalMap = tex(nc, false, wrap);
  }
  return { map, normalMap };
}
function tex(c, srgb, wrap) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISO;
  return t;
}
export const plainTexture = (c, wrap = false) => tex(c, true, wrap);

// ---- Desen parçaları ----------------------------------------------------------------
function tulip(x, cx, cy, s, col, col2) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.fillStyle = col;
  for (const m of [-1, 1]) {
    x.beginPath(); x.moveTo(0, 26);
    x.bezierCurveTo(m * 20, 22, m * 20, -6, m * 13, -30);
    x.bezierCurveTo(m * 8, -14, m * 2, -8, 0, 4); x.fill();
  }
  x.fillStyle = col2;
  x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(9, 6, 7, -18, 0, -36); x.bezierCurveTo(-7, -18, -9, 6, 0, 20); x.fill();
  x.strokeStyle = col; x.lineWidth = 2.6;
  x.beginPath(); x.moveTo(0, 26); x.bezierCurveTo(4, 44, -5, 56, 0, 74); x.stroke();
  for (const m of [-1, 1]) {
    x.beginPath(); x.moveTo(0, 62); x.bezierCurveTo(m * 18, 56, m * 26, 34, m * 24, 16);
    x.bezierCurveTo(m * 14, 30, m * 6, 44, 0, 62); x.fill();
  }
  x.restore();
}
function woodGrain(x, px, py, w, h, base, r, vertical) {
  x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip();
  x.fillStyle = base; x.fillRect(px, py, w, h);
  const len = vertical ? h : w, wid = vertical ? w : h, n = Math.max(6, wid / 3.2 | 0);
  for (let i = 0; i < n; i++) {
    const p = r() * wid, a = 0.05 + r() * 0.16;
    x.strokeStyle = r() < 0.55 ? `rgba(0,0,0,${a * 1.5})` : `rgba(255,210,150,${a * 0.55})`;
    x.lineWidth = 0.6 + r() * 1.8;
    const k = (r() - 0.5) * wid * 0.25, k2 = (r() - 0.5) * wid * 0.25;
    x.beginPath();
    if (vertical) { x.moveTo(px + p, py); x.bezierCurveTo(px + p + k, py + len * 0.33, px + p + k2, py + len * 0.66, px + p, py + len); }
    else { x.moveTo(px, py + p); x.bezierCurveTo(px + len * 0.33, py + p + k, px + len * 0.66, py + p + k2, px + len, py + p); }
    x.stroke();
  }
  if (r() < 0.5) {
    const kx = px + w * (0.2 + r() * 0.6), ky = py + h * (0.2 + r() * 0.6);
    for (let q = 5; q > 0; q--) { x.strokeStyle = `rgba(0,0,0,${0.12})`; x.lineWidth = 1; x.beginPath(); x.ellipse(kx, ky, q * (vertical ? 1.5 : 3), q * (vertical ? 3 : 1.5), 0, 0, 7); x.stroke(); }
  }
  x.restore();
}
function panelling(x, S, y0, y1, color, r, count = 4) {
  // Alt duvar lambrisi: dikmeler, göbekli panolar, üst profil
  const w = S / count;
  for (let i = 0; i < count; i++) {
    woodGrain(x, i * w, y0, w, y1 - y0, color, r, true);
    const m = w * 0.14, py = y0 + (y1 - y0) * 0.2, ph = (y1 - y0) * 0.58;
    const g = x.createLinearGradient(0, py, 0, py + ph);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.06, 'rgba(0,0,0,.18)'); g.addColorStop(0.94, 'rgba(255,220,170,.03)'); g.addColorStop(1, 'rgba(255,220,170,.22)');
    x.fillStyle = g; x.fillRect(i * w + m, py, w - m * 2, ph);
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = S / 200; x.strokeRect(i * w + m, py, w - m * 2, ph);
    x.strokeStyle = 'rgba(255,225,180,.10)'; x.strokeRect(i * w + m + S / 90, py + S / 90, w - m * 2 - S / 45, ph - S / 45);
  }
  const g = x.createLinearGradient(0, y0 - S * 0.012, 0, y0 + S * 0.028);
  g.addColorStop(0, 'rgba(255,225,180,.35)'); g.addColorStop(0.4, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
  x.fillStyle = color; x.fillRect(0, y0 - S * 0.012, S, S * 0.03); x.fillStyle = g; x.fillRect(0, y0 - S * 0.012, S, S * 0.04);
  x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, y1 - S * 0.05, S, S * 0.006);
}

// Duvar dokusu: tam kat yüksekliği tek döşemeye sığar (2,8 m × 2,8 m)
function wall({ base, stripe, motif, motif2, kind = 'tulip', wains = 'wood', wainsColor = '#3a2618', stain = 0.5, seed = 1 }) {
  const S = SIZE, c = canvas(S), x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  const wy = wains ? S * 0.64 : S, k = S / 512;
  if (stripe) { x.fillStyle = stripe; for (let i = 0; i < 8; i++) x.fillRect(i * S / 8, 0, S / 16, S); }
  if (kind === 'tulip' || kind === 'flower' || kind === 'star') {
    for (let row = -1; row < 5; row++) for (let col = 0; col < 8; col++) {
      const cx = (col + 0.5) * S / 8 - S / 32, cy = row * S / 5 + (col % 2 ? S / 10 : 0) + S * 0.06;
      if (kind === 'tulip') tulip(x, cx, cy, 0.62 * k, motif, motif2);
      else if (kind === 'flower') {
        for (let p = 0; p < 5; p++) { const a = p * 1.2566 + row; x.fillStyle = motif; x.beginPath(); x.ellipse(cx + Math.cos(a) * 8 * k, cy + Math.sin(a) * 8 * k, 6.5 * k, 4.4 * k, a, 0, 7); x.fill(); }
        x.fillStyle = motif2; x.beginPath(); x.arc(cx, cy, 4 * k, 0, 7); x.fill();
        x.strokeStyle = motif2; x.lineWidth = 1.4 * k; x.beginPath(); x.moveTo(cx, cy + 14 * k); x.quadraticCurveTo(cx + 9 * k, cy + 28 * k, cx, cy + 42 * k); x.stroke();
      } else {
        x.fillStyle = motif; x.save(); x.translate(cx, cy);
        for (let q = 0; q < 2; q++) { x.rotate(Math.PI / 4 * q); x.fillRect(-8 * k, -8 * k, 16 * k, 16 * k); } x.restore();
        x.fillStyle = motif2; x.beginPath(); x.arc(cx, cy, 4 * k, 0, 7); x.fill();
      }
    }
  }
  // Duvar kâğıdı ek yerleri ve kabarmalar
  x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 1.2 * k;
  for (const sx of [0.5, 255.5, 383.5]) { x.beginPath(); x.moveTo(sx * k, 0); x.lineTo(sx * k, wy); x.stroke(); }
  for (let i = 0; i < 3; i++) {
    const tx = r() * S, ty = r() * S * 0.4, tw = (18 + r() * 34) * k, th = (30 + r() * 70) * k;
    x.fillStyle = 'rgba(120,108,88,.55)'; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + tw, ty + th * 0.1); x.lineTo(tx + tw * 0.7, ty + th); x.lineTo(tx + tw * 0.2, ty + th * 0.7); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.stroke();
  }
  if (wains === 'wood') panelling(x, S, wy, S, wainsColor, r);
  if (wains === 'tile') tileGrid(x, 0, wy - S * 0.28, S, S - wy + S * 0.28, 12, wainsColor, 'rgba(20,24,22,.9)', r);
  // Tavan pervazı ve süpürgelik
  const g = x.createLinearGradient(0, 0, 0, S * 0.05);
  g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.5, 'rgba(200,180,150,.25)'); g.addColorStop(0.9, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S * 0.05);
  return finish(c, { stain, vShade: 1, normal: 1.3, grain: 0.12 });
}
function tileGrid(x, px, py, w, h, n, color, grout, r) {
  const s = w / n; x.fillStyle = grout; x.fillRect(px, py, w, h);
  for (let yy = py; yy < py + h - 1; yy += s) for (let i = 0; i < n; i++) {
    const sh = r() * 0.18; x.fillStyle = color; x.fillRect(px + i * s + 1, yy + 1, s - 2, s - 2);
    x.fillStyle = `rgba(0,0,0,${sh})`; x.fillRect(px + i * s + 1, yy + 1, s - 2, s - 2);
    x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(px + i * s + 1, yy + 1, s - 2, 1.5);
  }
}
// Karosiman: eski İstanbul evlerinin desenli çimento karoları
function karosiman(a, b, c3, d, seed) {
  const S = SIZE, c = canvas(S), x = c.getContext('2d'), n = 5, s = S / n, r = rng(seed);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    x.save(); x.translate((i + 0.5) * s, (j + 0.5) * s); const h = s / 2;
    x.fillStyle = a; x.fillRect(-h, -h, s, s);
    x.fillStyle = b;
    for (let q = 0; q < 4; q++) { x.save(); x.rotate(q * Math.PI / 2); x.beginPath(); x.moveTo(-h, -h); x.lineTo(-h + h * 0.62, -h); x.arc(-h, -h, h * 0.62, 0, Math.PI / 2); x.fill(); x.restore(); }
    x.fillStyle = c3; for (let q = 0; q < 2; q++) { x.save(); x.rotate(q * Math.PI / 4); x.fillRect(-h * 0.46, -h * 0.46, h * 0.92, h * 0.92); x.restore(); }
    x.fillStyle = a; x.beginPath(); x.arc(0, 0, h * 0.34, 0, 7); x.fill();
    x.fillStyle = d; for (let q = 0; q < 4; q++) { x.save(); x.rotate(q * Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(h * 0.16, -h * 0.16, 0, -h * 0.32); x.quadraticCurveTo(-h * 0.16, -h * 0.16, 0, 0); x.fill(); x.restore(); }
    x.fillStyle = `rgba(0,0,0,${r() * 0.22})`; x.fillRect(-h, -h, s, s);
    x.strokeStyle = 'rgba(8,8,6,.85)'; x.lineWidth = S / 300; x.strokeRect(-h, -h, s, s);
    if (r() < 0.16) { x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = S / 420; x.beginPath(); x.moveTo(-h, (r() - 0.5) * s); x.lineTo((r() - 0.5) * h, (r() - 0.5) * h); x.lineTo(h, (r() - 0.5) * s); x.stroke(); }
    x.restore();
  }
  return finish(c, { stain: 0.45, normal: 0.9, grain: 0.1 });
}
function planks(color, seed, rows = 7, dark = 0.5) {
  const S = SIZE, c = canvas(S), x = c.getContext('2d'), r = rng(seed), h = S / rows;
  for (let j = 0; j < rows; j++) {
    const off = r() * S, L = S * 0.5;
    for (let i = -1; i < 3; i++) {
      woodGrain(x, Math.round(off + i * L - S * 0.5), Math.round(j * h), L, h, color, r, false);
      x.fillStyle = `rgba(0,0,0,${r() * dark * 0.6})`; x.fillRect(off + i * L - S * 0.5, j * h, L, h);
      x.fillStyle = 'rgba(0,0,0,.85)'; x.fillRect(off + i * L - S * 0.5, j * h, S / 256, h);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(off + i * L - S * 0.5 + 8, j * h + h * 0.25, S / 300, 0, 7); x.arc(off + i * L - S * 0.5 + 8, j * h + h * 0.75, S / 300, 0, 7); x.fill();
    }
    x.fillStyle = 'rgba(0,0,0,.9)'; x.fillRect(0, j * h, S, S / 200);
  }
  return finish(c, { stain: 0.35, normal: 1.5, grain: 0.14 });
}
function stone(a, seed) {
  const S = SIZE, c = canvas(S), x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = '#0d0c0a'; x.fillRect(0, 0, S, S);
  const rows = 8, h = S / rows;
  for (let j = 0; j < rows; j++) {
    let px = -(r() * S * 0.15); const first = px;
    while (px < S) {
      const w = S * (0.13 + r() * 0.16), g = 0.55 + r() * 0.5, m = S / 130;
      const draw = (ox) => {
        x.fillStyle = `rgb(${a[0] * g},${a[1] * g},${a[2] * g})`; x.beginPath(); x.roundRect(ox + m, j * h + m, w - m * 2, h - m * 2, S / 40); x.fill();
        x.strokeStyle = 'rgba(255,240,210,.10)'; x.lineWidth = S / 170; x.beginPath(); x.moveTo(ox + m * 3, j * h + m * 1.6); x.lineTo(ox + w - m * 3, j * h + m * 1.6); x.stroke();
      };
      draw(px); if (px < 0) draw(px + S); if (px + w > S) draw(px - S);
      px += w;
    }
  }
  return finish(c, { stain: 0.55, stainColor: [12, 16, 12], normal: 2.4, grain: 0.3, vShade: 0.7 });
}
function plaster(color, seed, cracks = 5, stain = 0.5) {
  const S = SIZE, c = canvas(S), x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = color; x.fillRect(0, 0, S, S);
  for (let i = 0; i < cracks; i++) {
    let px = r() * S, py = r() * S, a = r() * 7; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = S / 400; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 22; k++) { a += (r() - 0.5) * 1.1; px += Math.cos(a) * S / 36; py += Math.sin(a) * S / 36; x.lineTo(px, py); } x.stroke();
  }
  return finish(c, { stain, normal: 1.2, grain: 0.16 });
}
function kilim(seed, cols) {
  const c = canvas(SIZE / 2, SIZE), x = c.getContext('2d'), W = c.width, H = c.height, r = rng(seed), u = W / 32;
  x.fillStyle = cols[0]; x.fillRect(0, 0, W, H);
  const step = (cx, cy, n, col) => { x.fillStyle = col; for (let i = -n; i <= n; i++) { const w = (n - Math.abs(i)) * 2 + 1; x.fillRect((cx - w / 2) * u, (cy + i - 0.5) * u, w * u, u + 0.6); } };
  for (let i = 0; i < 4; i++) { const cy = 8 + i * 16; step(16, cy, 9, cols[1]); step(16, cy, 7, cols[2]); step(16, cy, 5, cols[3]); step(16, cy, 2, cols[1]); for (const sx of [4, 28]) { step(sx, cy + 8, 5, cols[3]); step(sx, cy + 8, 3, cols[1]); step(sx, cy + 8, 1, cols[2]); } }
  for (const ex of [0, 29]) { x.fillStyle = cols[4]; x.fillRect(ex * u, 0, 3 * u, H); for (let j = 0; j < 64; j += 2) { x.fillStyle = cols[(j / 2) % 2 ? 1 : 2]; x.fillRect((ex + 1 + (j % 4 ? 0.5 : -0.5)) * u, j * u, u, u * 1.4); } }
  for (const ey of [0, 61]) { x.fillStyle = cols[4]; x.fillRect(0, ey * u, W, 3 * u); for (let i = 0; i < 32; i += 2) { x.fillStyle = cols[1]; x.fillRect(i * u, (ey + 1) * u, u, u); } }
  x.fillStyle = 'rgba(0,0,0,.13)'; for (let j = 0; j < H; j += 3) x.fillRect(0, j, W, 1);
  return finish(c, { stain: 0.45, normal: 0.8, grain: 0.22, wrap: false });
}
function fabric(seed) {
  const S = SIZE / 2, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 3) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(i, 0, 1, S); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, i, S, 1); }
  return finish(c, { stain: 0.3, normal: 0.8, grain: 0.2 });
}
function neutral(seed, grain, stain, normal) {
  const S = SIZE / 2, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, S, S);
  return finish(c, { stain, normal, grain, stainColor: [70, 45, 28] });
}
function furnitureWood(seed) {
  const S = SIZE / 2, c = canvas(S), x = c.getContext('2d'), r = rng(seed); woodGrain(x, 0, 0, S, S, '#b9a692', r, true);
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.12})`; x.fillRect(r() * S, 0, 2 + r() * 9, S); }
  return finish(c, { stain: 0.3, normal: 0.9, grain: 0.12, stainColor: [40, 26, 16] });
}
function door(seed, base) {
  const W = SIZE / 2, H = SIZE, c = canvas(W, H), x = c.getContext('2d'), r = rng(seed);
  woodGrain(x, 0, 0, W, H, base, r, true);
  const pan = (px, py, pw, ph) => {
    woodGrain(x, px, py, pw, ph, base, r, true);
    x.lineWidth = W / 40; x.strokeStyle = 'rgba(0,0,0,.55)'; x.strokeRect(px, py, pw, ph);
    x.lineWidth = W / 90; x.strokeStyle = 'rgba(255,225,180,.16)'; x.strokeRect(px + W / 34, py + W / 34, pw - W / 17, ph - W / 17);
    const g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(0.15, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,220,170,.06)'); x.fillStyle = g; x.fillRect(px, py, pw, ph);
  };
  pan(W * 0.13, H * 0.06, W * 0.31, H * 0.38); pan(W * 0.56, H * 0.06, W * 0.31, H * 0.38);
  pan(W * 0.13, H * 0.52, W * 0.31, H * 0.41); pan(W * 0.56, H * 0.52, W * 0.31, H * 0.41);
  for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(190,160,120,${0.08 + r() * 0.16})`; x.lineWidth = 1 + r(); const sx = W * (0.3 + r() * 0.4), sy = H * (0.5 + r() * 0.2); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 20, sy + 40 + r() * 90); x.stroke(); }
  return finish(c, { stain: 0.4, normal: 1.4, grain: 0.12, wrap: false });
}
function rust(seed) {
  const S = SIZE / 2, c = canvas(S), x = c.getContext('2d'), r = rng(seed); x.fillStyle = '#8a8880'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${90 + r() * 60},${40 + r() * 24},16,${r() * 0.35})`; x.beginPath(); x.ellipse(r() * S, r() * S, r() * S / 8, r() * S / 5, 0, 0, 7); x.fill(); }
  return finish(c, { stain: 0.5, normal: 1.3, grain: 0.3, stainColor: [64, 28, 10] });
}

// ---- Tek seferlik çizimler (tablolar, notlar, pencereler, yüz) ----------------------
function dirty(x, w, h, r, n = 300, a = 0.1) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(20,12,6,${r() * a})`; const s = r() * w / 14; x.fillRect(r() * w, r() * h, s, s * r()); } }
export function portrait(seed, kind) {
  const c = canvas(256, 320), x = c.getContext('2d'), r = rng(seed);
  const g = x.createRadialGradient(128, 130, 20, 128, 160, 220); g.addColorStop(0, '#6a5a3e'); g.addColorStop(1, '#1c150d'); x.fillStyle = g; x.fillRect(0, 0, 256, 320);
  const person = (cx, cy, s, girl) => {
    x.fillStyle = girl ? '#b9ad93' : '#15110d'; x.beginPath(); x.moveTo(cx - 58 * s, 330); x.bezierCurveTo(cx - 62 * s, cy + 70 * s, cx - 30 * s, cy + 52 * s, cx, cy + 50 * s); x.bezierCurveTo(cx + 30 * s, cy + 52 * s, cx + 62 * s, cy + 70 * s, cx + 58 * s, 330); x.fill();
    x.fillStyle = '#9c8464'; x.beginPath(); x.ellipse(cx, cy, 27 * s, 36 * s, 0, 0, 7); x.fill();
    x.fillStyle = '#0f0b08'; x.beginPath(); x.ellipse(cx, cy - 20 * s, 31 * s, 25 * s, 0, 0, 7); x.fill();
    if (girl) { x.beginPath(); x.ellipse(cx - 27 * s, cy + 18 * s, 10 * s, 42 * s, 0.1, 0, 7); x.ellipse(cx + 27 * s, cy + 18 * s, 10 * s, 42 * s, -0.1, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(cx - 10 * s, cy + 2 * s, 3 * s, 0, 7); x.arc(cx + 10 * s, cy + 2 * s, 3 * s, 0, 7); x.fill();
    return [cx, cy, s];
  };
  const scratch = ([cx, cy, s]) => { for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(${200 + r() * 40},${190 + r() * 40},170,${0.35 + r() * 0.5})`; x.lineWidth = 0.6 + r() * 1.8; x.beginPath(); x.moveTo(cx + (r() - 0.5) * 62 * s, cy + (r() - 0.5) * 76 * s); x.lineTo(cx + (r() - 0.5) * 62 * s, cy + (r() - 0.5) * 76 * s); x.stroke(); } };
  if (kind === 'family') { person(80, 120, 1.05); person(176, 130, 1.0); scratch(person(128, 196, 0.8, true)); }
  else if (kind === 'girl') scratch(person(128, 140, 1.25, true));
  else if (kind === 'girlclean') person(128, 140, 1.25, true);
  else if (kind === 'man') person(128, 130, 1.25);
  else if (kind === 'house') {
    x.fillStyle = '#272a24'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#8c8a70'; x.beginPath(); x.arc(190, 60, 20, 0, 7); x.fill();
    x.fillStyle = '#0c0b09'; x.fillRect(60, 120, 136, 140); x.beginPath(); x.moveTo(46, 124); x.lineTo(128, 64); x.lineTo(210, 124); x.fill(); x.fillRect(0, 258, 256, 70);
    for (const [wx, wy] of [[78, 140], [118, 140], [158, 140], [78, 196], [158, 196]]) { x.fillStyle = wx === 118 ? '#c9a24a' : '#1b1a16'; x.fillRect(wx, wy, 20, 30); }
  } else if (kind === 'dark') { x.fillStyle = '#080706'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#171310'; x.beginPath(); x.ellipse(128, 170, 30, 150, 0, 0, 7); x.fill(); x.fillStyle = '#c8bfa8'; x.beginPath(); x.ellipse(128, 70, 13, 20, 0, 0, 7); x.fill(); x.fillStyle = '#000'; x.fillRect(122, 64, 4, 7); x.fillRect(131, 64, 4, 7); x.fillRect(125, 77, 6, 11); }
  dirty(x, 256, 320, r); return tex(c, true, false);
}
// Elif'in resmi: uçan balonlar. Renk sırası = piyano ezgisi
export const NOTE_COLORS = [
  { n: 'Do', c: '#c8372d', t: 'kırmızı' }, { n: 'Re', c: '#e07b22', t: 'turuncu' }, { n: 'Mi', c: '#e5c62f', t: 'sarı' }, { n: 'Fa', c: '#4a9a45', t: 'yeşil' },
  { n: 'Sol', c: '#3a86d6', t: 'mavi' }, { n: 'La', c: '#7c4bb3', t: 'mor' }, { n: 'Si', c: '#e48db0', t: 'pembe' },
];
export function drawingCanvas(melody) {
  const c = canvas(640, 460), x = c.getContext('2d'), r = rng(77);
  x.fillStyle = '#d9cfb4'; x.fillRect(0, 0, 640, 460);
  const crayon = (fn, col, w = 5) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; for (let i = 0; i < 2; i++) { x.beginPath(); fn((r() - 0.5) * 3, (r() - 0.5) * 3); x.stroke(); } };
  const scrib = (cx, cy, rx, ry, col) => { x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.clip(); x.strokeStyle = col; x.lineWidth = 7; x.beginPath(); for (let i = -rx; i < rx * 2; i += 6) { x.moveTo(cx + i + (r() - 0.5) * 4, cy - ry); x.lineTo(cx + i - rx * 0.7, cy + ry); } x.stroke(); x.restore(); };
  // ev
  crayon((a, b) => { x.rect(40 + a, 300 + b, 110, 90); x.moveTo(30 + a, 302); x.lineTo(95, 240 + b); x.lineTo(160 + a, 302); x.rect(82, 340, 26, 50); }, '#4b3a2a');
  crayon((a, b) => { x.moveTo(0, 392 + b); x.bezierCurveTo(200, 380, 400, 404, 640, 390 + a); }, '#4c7a3a', 6);
  // kız
  crayon((a) => { x.arc(330 + a, 300, 17, 0, 7); x.moveTo(330, 318); x.lineTo(308, 372); x.lineTo(354, 372); x.lineTo(330, 318); x.moveTo(320, 372); x.lineTo(318, 392); x.moveTo(340, 372); x.lineTo(342, 392); x.moveTo(330, 330); x.lineTo(338, 290); }, '#3c2c20', 4);
  // arkadaki uzun şey
  x.fillStyle = 'rgba(18,14,12,.88)'; x.beginPath(); x.ellipse(566, 270, 17, 124, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(566, 140, 15, 21, 0, 0, 7); x.fill();
  x.fillStyle = '#d9cfb4'; x.beginPath(); x.arc(560, 137, 3, 0, 7); x.arc(572, 137, 3, 0, 7); x.fill();
  crayon((a) => { x.moveTo(555, 200); x.lineTo(470 + a, 330); x.moveTo(577, 200); x.lineTo(612, 350 + a); }, '#16110e', 5);
  // balonlar, soldan sağa
  melody.forEach((m, i) => { const bx = 92 + i * 104, by = 88 + (i % 2) * 34; crayon((a) => { x.moveTo(bx, by + 42); x.bezierCurveTo(bx + 10, by + 110, 340, 220, 338 + a, 290); }, 'rgba(60,44,32,.55)', 1.6); scrib(bx, by, 32, 40, NOTE_COLORS[m].c); crayon((a, b) => x.ellipse(bx + a, by + b, 32, 40, 0, 0, 7), NOTE_COLORS[m].c, 4); x.fillStyle = '#3c2c20'; x.font = '30px Caveat, cursive'; x.textAlign = 'center'; });
  x.fillStyle = '#3c2c20'; x.font = '500 34px Caveat, cursive'; x.textAlign = 'left'; x.fillText('Balonlarım şarkı söylüyor  —  Elif', 130, 438);
  dirty(x, 640, 460, r, 160, 0.06);
  return c;
}
export function embroideryCanvas(time) {
  const c = canvas(460, 360), x = c.getContext('2d'), r = rng(5); x.fillStyle = '#cfc4a6'; x.fillRect(0, 0, 460, 360);
  x.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 460; i += 4) x.fillRect(i, 0, 1, 360); for (let i = 0; i < 360; i += 4) x.fillRect(0, i, 460, 1);
  const st = (px, py, col) => { x.strokeStyle = col; x.lineWidth = 1.8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 6, py + 6); x.moveTo(px + 6, py); x.lineTo(px, py + 6); x.stroke(); };
  for (let i = 20; i < 436; i += 8) { const col = (i / 8 | 0) % 3 ? '#8e2f2a' : '#2c5aa0'; st(i, 18, col); st(i, 334, col); } for (let j = 18; j < 340; j += 8) { st(20, j, '#8e2f2a'); st(432, j, '#8e2f2a'); }
  const flower = (fx, fy) => { for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [-1, -1]]) st(fx + a * 8, fy + b * 8, '#8e2f2a'); st(fx, fy, '#d0a437'); for (let k = 2; k < 6; k++) st(fx, fy + k * 8, '#3f6b3a'); };
  for (const fx of [60, 110, 344, 394]) flower(fx, 76);
  x.fillStyle = '#7c2723'; x.textAlign = 'center'; x.font = '600 62px Spectral, serif'; x.fillText('Elif', 230, 108); x.fillStyle = '#2c4f86'; x.font = '400 30px Spectral, serif'; x.fillText('Hoş geldin kızım', 230, 170); x.fillText('14 Mart 1968', 230, 216); x.font = '600 46px Spectral, serif'; x.fillText('saat ' + time, 230, 276);
  dirty(x, 460, 360, r, 120, 0.07); return c;
}
export function nightWindow(lit) {
  const c = canvas(256, 384), x = c.getContext('2d'), r = rng(41); const g = x.createLinearGradient(0, 0, 0, 384);
  if (lit) { g.addColorStop(0, '#a9b9d8'); g.addColorStop(1, '#5d6b8c'); } else { g.addColorStop(0, '#1a2638'); g.addColorStop(0.6, '#26374c'); g.addColorStop(1, '#10161f'); }
  x.fillStyle = g; x.fillRect(0, 0, 256, 384);
  const branch = (bx, by, a, l, w) => { if (l < 8) return; const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; x.strokeStyle = lit ? '#0c0f16' : '#070a10'; x.lineWidth = w; x.beginPath(); x.moveTo(bx, by); x.lineTo(ex, ey); x.stroke(); branch(ex, ey, a - 0.25 - r() * 0.4, l * 0.75, w * 0.66); branch(ex, ey, a + 0.2 + r() * 0.4, l * 0.72, w * 0.66); };
  branch(200, 390, -1.7, 92, 13); branch(40, 400, -1.3, 62, 8);
  x.fillStyle = lit ? '#10131b' : '#070a0f'; x.beginPath(); x.moveTo(0, 384); for (let i = 0; i <= 256; i += 16) x.lineTo(i, 330 + r() * 26); x.lineTo(256, 384); x.fill();
  for (let i = 0; i < 120; i++) { x.strokeStyle = `rgba(190,210,240,${r() * 0.16})`; x.lineWidth = 1; const px = r() * 256, py = r() * 384; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 4, py + 10 + r() * 46); x.stroke(); }
  return tex(c, true, false);
}
// O'nun yüzü
export function faceTexture() {
  const c = canvas(768), x = c.getContext('2d'), r = rng(13); x.scale(1.5, 1.5); const blot = (px, py, q, col, a, sx = 1, sy = 1) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.55, `rgba(${col},${a * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); x.save(); x.translate(px, py); x.scale(sx, sy); x.fillStyle = g; x.fillRect(-q, -q, q * 2, q * 2); x.restore(); };
  const g = x.createRadialGradient(256, 200, 30, 256, 256, 290); g.addColorStop(0, '#b5ad9e'); g.addColorStop(0.5, '#8a8172'); g.addColorStop(0.82, '#463f36'); g.addColorStop(1, '#15110e'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) blot(r() * 512, r() * 512, 16 + r() * 54, ['70,44,48', '52,58,50', '96,78,60', '34,28,30', '168,160,146'][r() * 5 | 0], 0.07 + r() * 0.13, 0.6 + r(), 0.6 + r());
  // alın kemiği, şakak ve çökük yanaklar
  for (const m of [-1, 1]) { blot(256 + m * 128, 330, 92, '14,9,8', 0.85, 0.62, 1.35); blot(256 + m * 172, 196, 70, '16,11,10', 0.7, 0.7, 1.5); blot(256 + m * 62, 150, 52, '30,22,18', 0.5, 1.3, 0.5); blot(256 + m * 84, 284, 34, '196,188,172', 0.4, 1.3, 0.6); } blot(256, 236, 24, '200,192,176', 0.35, 0.6, 2.2); blot(256, 110, 70, '196,188,172', 0.22, 1.4, 0.7); blot(256, 500, 120, '10,7,6', 0.9, 1.4, 0.6);
  // deri çizgileri: göz ve ağız çevresinde gerilmiş
  const rays = (cx, cy, n, r0, r1, sy, al) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, q0 = r0 * (0.9 + r() * 0.3), q1 = q0 + (r1 - r0) * (0.3 + r() * 0.7), k = (r() - 0.5) * 0.22; x.strokeStyle = `rgba(${r() < 0.72 ? '20,12,10' : '196,186,168'},${al * (0.4 + r() * 0.6)})`; x.lineWidth = 0.5 + r() * 1.3; x.beginPath(); x.moveTo(cx + Math.cos(a) * q0, cy + Math.sin(a) * q0 * sy); x.quadraticCurveTo(cx + Math.cos(a + k) * (q0 + q1) / 2, cy + Math.sin(a + k) * (q0 + q1) / 2 * sy, cx + Math.cos(a + k * 1.5) * q1, cy + Math.sin(a + k * 1.5) * q1 * sy); x.stroke(); } };
  rays(194, 212, 120, 38, 92, 1.15, 0.4); rays(318, 212, 120, 38, 92, 1.15, 0.4); rays(256, 392, 190, 48, 130, 1.6, 0.42);
  // göz çukurları
  for (const m of [-1, 1]) { blot(256 + m * 62, 212, 86, '6,3,3', 0.96, 0.92, 1.12); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(2,1,1,${0.3 + r() * 0.5})`; x.beginPath(); x.ellipse(256 + m * 62 + (r() - 0.5) * 20, 213 + (r() - 0.5) * 26, 20 + r() * 15, 28 + r() * 20, (r() - 0.5) * 0.8, 0, 7); x.fill(); } for (let i = 0; i < 9; i++) { let px = 256 + m * 62 + (r() - 0.5) * 50, py = 248 + r() * 12; x.strokeStyle = `rgba(10,4,4,${0.35 + r() * 0.5})`; x.lineWidth = 1 + r() * 4; x.beginPath(); x.moveTo(px, py); const n = 3 + r() * 7 | 0; for (let k = 0; k < n; k++) { px += (r() - 0.5) * 7; py += 12 + r() * 14; x.lineTo(px, py); } x.stroke(); } }
  // burun: yalnız iki yarık
  blot(256, 284, 22, '12,7,6', 0.85, 1.1, 0.7); x.fillStyle = '#050202'; for (const m of [-1, 1]) { x.beginPath(); x.ellipse(256 + m * 8, 281, 3.4, 10, m * -0.35, 0, 7); x.fill(); }
  // ağız: çenesi yerinden çıkmış
  const mouth = (k) => { x.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.283, w = 50 + Math.sin(a * 3 + 1) * 4, h = 92 + Math.sin(a * 2) * 6, j = (r() - 0.5) * 7; x[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * (w * k + j), 396 + Math.sin(a) * (h * k + j)); } x.closePath(); }; blot(256, 396, 110, '10,4,4', 0.95, 0.72, 1.25); x.fillStyle = 'rgba(46,14,14,.8)'; mouth(1.06); x.fill(); x.fillStyle = '#020000'; mouth(0.95); x.fill();
  const tooth = (px, py, dir, len, w) => { const q = x.createLinearGradient(0, py, 0, py + dir * len); q.addColorStop(0, 'rgba(70,52,38,.9)'); q.addColorStop(0.5, 'rgba(158,142,112,.95)'); q.addColorStop(1, 'rgba(120,104,78,.9)'); x.fillStyle = q; x.beginPath(); x.moveTo(px - w, py); x.quadraticCurveTo(px - w * 0.8 + (r() - 0.5) * 3, py + dir * len * 0.6, px + (r() - 0.5) * 4, py + dir * len); x.quadraticCurveTo(px + w * 0.9, py + dir * len * 0.5, px + w, py); x.fill(); };
  for (let i = 0; i < 13; i++) { const k = (i - 6) / 6.6, px = 256 + k * 44; if (r() < 0.12) continue; tooth(px, 396 - Math.sqrt(Math.max(0, 1 - k * k)) * 84 - 1, 1, 15 + r() * 22, 2 + r() * 1.8); } for (let i = 0; i < 11; i++) { const k = (i - 5) / 5.6, px = 256 + k * 40; if (r() < 0.2) continue; tooth(px, 396 + Math.sqrt(Math.max(0, 1 - k * k)) * 84, -1, 10 + r() * 17, 2 + r() * 1.6); }
  for (let i = 0; i < 9; i++) { const m = i % 2 ? 1 : -1, px = 256 + m * (26 + r() * 20), h = Math.sqrt(Math.max(0.05, 1 - ((px - 256) / 52) ** 2)) * 90; x.strokeStyle = `rgba(${92 + r() * 40},${66 + r() * 24},${56 + r() * 20},.9)`; x.lineWidth = 0.8 + r() * 2.4; x.beginPath(); x.moveTo(px, 396 - h); x.quadraticCurveTo(px - m * r() * 16, 396, px + (r() - 0.5) * 8, 396 + h); x.stroke(); }
  // damarlar
  for (let i = 0; i < 40; i++) { let px = 256 + (r() - 0.5) * 330, py = 60 + r() * 380, a = r() * 7; x.strokeStyle = `rgba(${r() < 0.5 ? '34,24,40' : '40,18,16'},${0.25 + r() * 0.3})`; x.lineWidth = 0.5 + r() * 1.1; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 1.3; px += Math.cos(a) * 9; py += Math.sin(a) * 9; x.lineTo(px, py); } x.stroke(); }
  const im = x.getImageData(0, 0, 768, 768), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9; } x.putImageData(im, 0, 0); return c;
}
// Saç telleri: saydam şerit dokusu
export function hairTexture() { const c = canvas(128, 256), x = c.getContext('2d'), r = rng(5); for (let i = 0; i < 74; i++) { const px = 8 + r() * 112, v = 10 + r() * 34; x.strokeStyle = `rgba(${v},${v * 0.92},${v * 0.86},1)`; x.lineWidth = 0.8 + r() * 2.2; x.beginPath(); x.moveTo(64 + (px - 64) * 0.9, 0); x.bezierCurveTo(px + (r() - 0.5) * 16, 90, px + (r() - 0.5) * 22, 170, px + (r() - 0.5) * 34, 150 + r() * 106); x.stroke(); } return c; }
// Gecelik: çürümüş, eteği çamurlu kumaş
export function gownTexture() { const c = canvas(512), x = c.getContext('2d'), r = rng(21), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#6d675a'); g.addColorStop(0.55, '#57503f'); g.addColorStop(0.85, '#2c241a'); g.addColorStop(1, '#120d09'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 130; i++) { const px = r() * 512, py = r() * 512, q = 10 + r() * 60, b = x.createRadialGradient(px, py, 0, px, py, q), col = r() < 0.7 ? '24,16,10' : '120,112,96'; b.addColorStop(0, `rgba(${col},${0.1 + r() * 0.25})`); b.addColorStop(1, `rgba(${col},0)`); x.fillStyle = b; x.fillRect(px - q, py - q, q * 2, q * 2); } for (let i = 0; i < 260; i++) { const px = r() * 512, py = r() * 400; x.strokeStyle = `rgba(${r() < 0.6 ? '18,12,8' : '140,130,112'},${0.08 + r() * 0.22})`; x.lineWidth = 0.6 + r() * 3; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (r() - 0.5) * 20, py + 60, px + (r() - 0.5) * 30, py + 60 + r() * 200); x.stroke(); } return c; }
function writing(lines, o = {}) {
  const c = canvas(o.w || 512, o.h || 256), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.fillStyle = o.color || '#c9bda0'; x.font = o.font || '500 52px Caveat, cursive';
  const lh = o.lh || 58; lines.forEach((l, i) => x.fillText(l, c.width / 2, (c.height - lh * (lines.length - 1)) / 2 + i * lh + 16)); return tex(c, true, false);
}
export const wallWriting = writing;
export function softDot() { const c = canvas(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return tex(c, true, false); }
export function shadowDot() { const c = canvas(64), x = c.getContext('2d'), im = x.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let i = 0; i < 64; i++) { const dx = Math.min(i, 63 - i) / 14, dy = Math.min(y, 63 - y) / 14; im.data[(y * 64 + i) * 4 + 3] = 185 * Math.min(1, dx) * Math.min(1, dy); } x.putImageData(im, 0, 0); return tex(c, true, false); }
export function beamCookie() { const S = 256, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#e9e4d6'); g.addColorStop(0.5, '#a8a293'); g.addColorStop(0.72, '#5b574d'); g.addColorStop(0.9, '#1d1b18'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.strokeStyle = 'rgba(0,0,0,.07)'; x.lineWidth = 7; for (const q of [34, 58, 84, 104]) { x.beginPath(); x.arc(S / 2 + 3, S / 2 - 2, q, 0, 7); x.stroke(); } return tex(c, true, false); }

// ---- Hepsini üret -------------------------------------------------------------------
export async function makeTextures(size, aniso, progress) {
  SIZE = size; ANISO = aniso;
  N_BIG = noiseField(4, 4, 11); N_MID = noiseField(12, 3, 23); N_FINE = noiseField(64, 2, 37);
  const jobs = {
    w_hol: () => wall({ base: '#4a5a4c', stripe: 'rgba(20,30,24,.25)', motif: 'rgba(132,122,80,.5)', motif2: 'rgba(168,150,98,.5)', seed: 2 }),
    w_salon: () => wall({ base: '#6a2f2c', stripe: 'rgba(30,8,8,.25)', motif: 'rgba(160,110,66,.5)', motif2: 'rgba(190,140,80,.5)', seed: 3 }),
    w_mutfak: () => wall({ base: '#8a8c78', kind: null, wains: 'tile', wainsColor: '#a9b5ad', seed: 4 }),
    w_yemek: () => wall({ base: '#33475a', stripe: 'rgba(10,16,26,.3)', motif: 'rgba(140,140,120,.42)', motif2: 'rgba(180,170,130,.45)', seed: 5 }),
    w_calisma: () => wall({ base: '#5b4a2e', stripe: 'rgba(30,20,8,.28)', motif: 'rgba(30,22,12,.5)', motif2: 'rgba(150,120,66,.5)', kind: 'star', seed: 6 }),
    w_yatak: () => wall({ base: '#7b6a72', stripe: 'rgba(50,34,44,.22)', motif: 'rgba(160,118,126,.5)', motif2: 'rgba(90,96,70,.6)', kind: 'flower', wainsColor: '#54463c', seed: 7 }),
    w_cocuk: () => wall({ base: '#9a8f63', stripe: 'rgba(90,80,40,.2)', motif: 'rgba(200,190,160,.5)', motif2: 'rgba(140,72,58,.6)', kind: 'flower', wainsColor: '#6c6a58', seed: 8 }),
    w_banyo: () => wall({ base: '#7c8a86', kind: null, wains: 'tile', wainsColor: '#8fa9a6', seed: 9, stain: 0.7 }),
    w_siva: () => plaster('#7c7462', 10, 7, 0.7),
    w_tas: () => stone([112, 104, 90], 12),
    f_karo: () => karosiman('#b8ab8c', '#2f4a50', '#7a3226', '#2b2a26', 14),
    f_karo2: () => karosiman('#a9a793', '#4c4b43', '#8b7b55', '#2f2d28', 15),
    f_parke: () => planks('#6b4a2e', 16), f_koyu: () => planks('#4a3526', 17, 6), f_beton: () => plaster('#55524a', 18, 9, 0.7),
    c_tavan: () => plaster('#8d8673', 19, 4, 0.8), c_ahsap: () => planks('#352819', 20, 5),
    wood: () => furnitureWood(21), fabric: () => fabric(22), metal: () => rust(23), paint: () => neutral(24, 0.1, 0.25, 0.5),
    door: () => door(25, '#50351f'), doorWhite: () => door(26, '#6f6a58'),
    kilim1: () => kilim(27, ['#5a1f1c', '#c9b07a', '#1f3350', '#8d2f26', '#20201c']), kilim2: () => kilim(28, ['#1d2c42', '#c2a876', '#7a2a22', '#3d5a4c', '#2b1a14']),
  };
  const out = {}, keys = Object.keys(jobs);
  for (let i = 0; i < keys.length; i++) {
    out[keys[i]] = jobs[keys[i]]();
    if (i % 2 === 0) { progress((i + 1) / keys.length); await new Promise(r => setTimeout(r)); }
  }
  return out;
}
