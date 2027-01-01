// Çarpışma, görüş hattı ve yol bulma (kat başına 25 cm'lik ızgara).
import { ROOMS, STAIRS, stairAt, WAYPOINTS } from './layout.js';

export class Physics {
  constructor() { this.col = [[], [], []]; this.doors = new Map(); this.C = 0.25; this.grids = []; }
  add(l, x0, z0, x1, z1, o = {}) { const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), tall: o.tall !== false, door: o.door || null, side: o.side || 0, on: true }; this.col[l].push(c); return c; }
  active(c, px, pz, l) {
    if (!c.on) return false;
    // Merdiven altındaki bodrum duvarı, üstündeki basamakları kullananı engellemez
    if (c.side && stairAt(l, px, pz)) return false;
    return true;
  }
  move(l, x, z, nx, nz, r) {
    const list = this.col[l];
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const c of list) {
        if (nx + r <= c.x0 || nx - r >= c.x1 || nz + r <= c.z0 || nz - r >= c.z1) continue;
        if (!this.active(c, x, z, l)) continue;
        const qx = Math.max(c.x0, Math.min(nx, c.x1)), qz = Math.max(c.z0, Math.min(nz, c.z1)); let dx = nx - qx, dz = nz - qz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue; hit = true;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; nx += dx * k; nz += dz * k; }
        else { const a = nx - c.x0 + r, b = c.x1 - nx + r, e = nz - c.z0 + r, f = c.z1 - nz + r, m = Math.min(a, b, e, f); if (m === a) nx -= a; else if (m === b) nx += b; else if (m === e) nz -= e; else nz += f; }
      }
      if (!hit) break;
    }
    return [nx, nz];
  }
  // Kat geçişi: merdivenin üst ağzından geçilince kat değişir
  layerAfter(l, px, pz, x, z) {
    for (const s of STAIRS) {
      if (x < s.x0 || x > s.x1) continue;
      if (s.lo === l && pz > s.zt && z <= s.zt) return s.hi;
      if (s.hi === l && pz <= s.zt && z > s.zt) return s.lo;
    }
    return l;
  }
  segClear(l, ax, az, bx, bz, tallOnly = true, ignoreDoors = false) {
    const dx = bx - ax, dz = bz - az;
    for (const c of this.col[l]) {
      if (!c.on || (tallOnly && !c.tall) || (ignoreDoors && c.door)) continue;
      if (c.side && stairAt(l, ax, az) && stairAt(l, bx, bz)) continue;
      let t0 = 0, t1 = 1;
      if (Math.abs(dx) < 1e-7) { if (ax < c.x0 || ax > c.x1) continue; } else { let a = (c.x0 - ax) / dx, b = (c.x1 - ax) / dx; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-7) { if (az < c.z0 || az > c.z1) continue; } else { let a = (c.z0 - az) / dz, b = (c.z1 - az) / dz; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) continue; }
      return false;
    }
    return true;
  }
  sees(la, ax, az, lb, bx, bz) {
    if (la === lb) return this.segClear(la, ax, az, bx, bz);
    const near = (l, x, z) => x > 8 && x < 11 && z > 4 && z < 12.5;
    return Math.abs(la - lb) === 1 && near(la, ax, az) && near(lb, bx, bz) && Math.hypot(ax - bx, az - bz) < 4.5 && !(Math.min(la, lb) === 0 && this.doors.get('bodrum')?.open === false);
  }
  buildNav() {
    const C = this.C, R = 0.23;
    for (let l = 0; l < 3; l++) {
      let x1 = 0, z1 = 0; for (const r of ROOMS) if (r.l === l) { x1 = Math.max(x1, r.r[2]); z1 = Math.max(z1, r.r[3]); }
      const w = Math.ceil(x1 / C), h = Math.ceil(z1 / C), cell = new Uint8Array(w * h), cost = new Float32Array(w * h), door = new Array(w * h).fill(null);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = (i + 0.5) * C, z = (j + 0.5) * C, k = j * w + i, st = stairAt(l, x, z);
        const inRoom = ROOMS.some(r => r.l === l && x >= r.r[0] && x <= r.r[2] && z >= r.r[1] && z <= r.r[3]);
        const hole = (l === 2) && x > 9 && x < 11 && z > 6 && z < 11; if ((!inRoom && !st) || hole) continue;
        let min = 9;
        for (const c of this.col[l]) { if (c.side && st) continue; const dx = Math.max(c.x0 - x, 0, x - c.x1), dz = Math.max(c.z0 - z, 0, z - c.z1), d = Math.hypot(dx, dz); if (c.door) { if (d < 0.1) door[k] = c.door; } else if (d < min) min = d; }
        if (min < R) continue; cell[k] = 1; cost[k] = min < 0.42 ? 1.4 : min < 0.6 ? 0.4 : 0;
      }
      this.grids[l] = { w, h, cell, cost, door };
    }
    this.off = [0]; for (let l = 0; l < 3; l++) this.off.push(this.off[l] + this.grids[l].w * this.grids[l].h);
    const n = this.off[3]; this.g = new Float32Array(n); this.from = new Int32Array(n); this.stamp = new Int32Array(n); this.tick = 0;
    this.way = WAYPOINTS.map(([l, x, z]) => ({ l, x, z }));
  }
  nearest(l, x, z) {
    const g = this.grids[l], C = this.C, ci = Math.floor(x / C), cj = Math.floor(z / C); let best = -1, bd = 1e9;
    for (let r = 0; r < 9 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= g.w || j >= g.h || !g.cell[j * g.w + i]) continue; const d = Math.hypot((i + 0.5) * C - x, (j + 0.5) * C - z); if (d < bd) { bd = d; best = j * g.w + i; } }
    return best < 0 ? -1 : this.off[l] + best;
  }
  passable(id) { if (!id) return true; const d = this.doors.get(id); return !d || d.open || (!d.locked && !d.bolted); }
  path(l0, x0, z0, l1, x1, z1, free = false) {
    const s = this.nearest(l0, x0, z0), e = this.nearest(l1, x1, z1); if (s < 0 || e < 0) return null;
    const C = this.C, tick = ++this.tick, { g, from, stamp, off } = this, heap = [], el = l1, eg = this.grids[el], ei = (e - off[el]) % eg.w, ej = ((e - off[el]) / eg.w) | 0;
    const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], la = heap.pop(); if (heap.length) { heap[0] = la; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[a][0] >= heap[i][0]) break; [heap[a], heap[i]] = [heap[i], heap[a]]; i = a; } } return t; };
    const hz = (l, i, j) => Math.hypot(i - ei, j - ej) * (l === el ? 1 : 0) + (l === el ? 0 : Math.abs(l - el) * 10);
    g[s] = 0; from[s] = -1; stamp[s] = tick; push(s, 0); const closed = this.closed || (this.closed = new Int32Array(g.length));
    while (heap.length) {
      const [, k] = pop(); if (closed[k] === tick) continue; closed[k] = tick; if (k === e) break;
      const l = k < off[1] ? 0 : k < off[2] ? 1 : 2, G = this.grids[l], q = k - off[l], i = q % G.w, j = (q / G.w) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; let nl = l;
        const inX = (i + 0.5) * C > 9 && (i + 0.5) * C < 11, line = 6 / C;
        if (inX && ((j >= line && nj < line) || (j < line && nj >= line))) { // merdiven ağzı
          if (di) continue;
          const up = nj < line; if (up && l < 2 && stairAt(l, (i + 0.5) * C, (j + 0.5) * C)) nl = l + 1; else if (!up && l > 0) nl = l - 1; else continue;
          if (Math.min(l, nl) === 0 && !free && !this.passable('bodrum')) continue;
          if (Math.min(l, nl) === 0 && Math.abs((i + 0.5) * C - 10) > 0.3) continue;
        }
        const NG = this.grids[nl]; if (ni < 0 || nj < 0 || ni >= NG.w || nj >= NG.h) continue; const nq = nj * NG.w + ni; if (!NG.cell[nq]) continue;
        if (!free && !this.passable(NG.door[nq])) continue;
        if (di && dj && (!G.cell[j * G.w + ni] || !G.cell[nj * G.w + i])) continue;
        const nk = off[nl] + nq, ng = g[k] + Math.hypot(di, dj) * (1 + NG.cost[nq]) + (NG.door[nq] && !free ? 0.6 : 0);
        if (stamp[nk] === tick && ng >= g[nk]) continue; stamp[nk] = tick; g[nk] = ng; from[nk] = k; push(nk, ng + hz(nl, ni, nj));
      }
    }
    if (stamp[e] !== tick || (e !== s && closed[e] !== tick)) return null;
    const pts = []; for (let k = e; k !== -1; k = from[k]) { const l = k < off[1] ? 0 : k < off[2] ? 1 : 2, q = k - off[l], W = this.grids[l].w; pts.push({ l, x: (q % W + 0.5) * C, z: (((q / W) | 0) + 0.5) * C, door: this.grids[l].door[q] }); }
    pts.reverse(); return this.smooth(pts);
  }
  walkClear(l, a, b) { const G = this.grids[l], C = this.C, n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.1); for (let i = 1; i < n; i++) { const t = i / n, q = Math.floor((a.z + (b.z - a.z) * t) / C) * G.w + Math.floor((a.x + (b.x - a.x) * t) / C); if (!G.cell[q] || G.cost[q] > 1 || G.door[q]) return false; } return true; }
  smooth(p) {
    const out = [p[0]]; let i = 0;
    while (i < p.length - 1) { let j = i + 1; if (!p[i].door) for (let k = Math.min(p.length - 1, i + 28); k > i + 1; k--) { let ok = p[k].l === p[i].l && !p[k].door; for (let m = i; ok && m <= k; m++) if (p[m].l !== p[i].l || p[m].door) ok = false; if (ok && this.walkClear(p[i].l, p[i], p[k])) { j = k; break; } } out.push(p[j]); i = j; }
    return out;
  }
  static len(p) { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z) + (p[i].l !== p[i - 1].l ? 0.3 : 0); return d; }
}
