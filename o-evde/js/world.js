// Evi kurar: duvarlar, merdivenler, kapılar, pencereler, mobilyalar, ışıklar.
import * as THREE from '../vendor/three.module.min.js';
import { Builder } from './builder.js';
import { P, makeItem } from './props.js';
import * as T from './textures.js';
import { ROOMS, DOORS, WINDOWS, H, ROOM_H, DOOR_H, baseY, roomAt, stairAt } from './layout.js';

const HALF = Math.PI / 2;
const lerp = (a, b, t) => a + (b - a) * t;

const lerp2 = (a, b, t) => a + (b - a) * t;
export class World {
  constructor(scene, mats, tex, phys) {
    Object.assign(this, { scene, mats, tex, phys });
    this.root = new THREE.Group(); scene.add(this.root); this.b = new Builder(mats);
    this.rooms = {}; this.doors = new Map(); this.hides = []; this.lamps = []; this.dyn = {}; this.items = {}; this.flash = 0; this.power = false; this.shake = 0;
    this.dot = T.softDot();
    mats.add('shadow', new THREE.MeshBasicMaterial({ map: T.shadowDot(), transparent: true, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mats.add('moon', new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, color: 0x35506f, fog: false, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide }));
    const shaft = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, color: 0x35506f, fog: false, side: THREE.DoubleSide }); shaft.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDep;').replace('#include <project_vertex>', '#include <project_vertex>\nvDep = -mvPosition.z;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDep;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= smoothstep(1.2, 4.0, vDep);'); }; mats.add('shaft', shaft);
    mats.add('window', new THREE.MeshBasicMaterial({ map: T.nightWindow(false), color: 0x8fa3bd }));
    mats.add('glass', new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: 0.16, depthWrite: false }));
    mats.add('mirror', new THREE.MeshStandardMaterial({ color: 0x77868c, metalness: 0.35, roughness: 0.12 }), true);
    mats.add('glow', new THREE.MeshBasicMaterial({ vertexColors: true }));
    for (const r of ROOMS) { const g = new THREE.Group(); g.name = r.id; this.root.add(g); this.rooms[r.id] = { def: r, g, links: [] }; }
    this.stairs = new THREE.Group(); this.root.add(this.stairs);
  }
  at(room) { const r = this.rooms[room]; this.cur = r; return this.b.into(r.g, baseY(r.def.l)); }
  // Mobilya yerleştir: rot çeyrek dönüş, cols yerel çarpışma kutuları [cx, cz, w, d, alçakMı]
  put(x, z, rot, fn, cols = [], y = 0) {
    const l = this.cur.def.l, a = rot * HALF; this.b.push(x, baseY(l) + y, z, a); fn(this.b); this.b.pop();
    for (const [cx, cz, w, d, low] of cols) { const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), wx = x + cx * c + cz * s, wz = z - cx * s + cz * c, ww = c ? w : d, dd = c ? d : w; this.phys.add(l, wx - ww / 2, wz - dd / 2, wx + ww / 2, wz + dd / 2, { tall: !low }); }
    return this;
  }
  group(room, x, y, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, baseY(this.rooms[room].def.l) + y, z); g.rotation.y = ry; this.rooms[room].g.add(g); return g; }

  // ---- Duvar, zemin, tavan -------------------------------------------------------------
  shell(r) {
    const b = this.at(r.id), y0 = baseY(r.l), [x0, z0, x1, z1] = r.r, t = 0.1;
    const surf = (kind) => {
      const y = kind === 'floor' ? y0 : y0 + ROOM_H, hole = r.hole && r.holeIn.includes(kind) ? r.hole : null, up = kind === 'floor', mat = r[kind];
      const cut = (a, c, h0, h1) => { const s = new Set([a, a + 0.55, c - 0.55, c]); if (hole) { s.add(h0); s.add(h1); } for (let q = a + 2; q < c - 1; q += 2) s.add(q); return [...s].filter(v => v >= a && v <= c).sort((m, n) => m - n); };
      const X = cut(x0, x1, hole?.[0], hole?.[2]), Z = cut(z0, z1, hole?.[1], hole?.[3]), sc = mat.startsWith('f_karo') ? 2 : mat === 'w_tas' ? 2.6 : 2.4;
      const shade = (x, z) => { const d = Math.min(x - x0, x1 - x, z - z0, z1 - z); return (up ? 0.5 : 0.42) + (up ? 0.5 : 0.42) * Math.min(1, d / 0.55); };
      for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
        const a = X[i], c = X[i + 1], d = Z[j], e = Z[j + 1], mx = (a + c) / 2, mz = (d + e) / 2; if (hole && mx > hole[0] && mx < hole[2] && mz > hole[1] && mz < hole[3]) continue;
        const p = up ? [[a, y, e], [c, y, e], [c, y, d], [a, y, d]] : [[a, y, d], [c, y, d], [c, y, e], [a, y, e]];
        b.quad(mat, p, [0, up ? 1 : -1, 0], p.map(q => [q[0] / sc, q[2] / sc]), p.map(q => shade(q[0], q[2])));
      }
    };
    surf('floor'); surf('ceil');
    const sides = [{ ax: 'z', at: z0, n: [0, 0, 1], a: x0, c: x1, flip: false }, { ax: 'z', at: z1, n: [0, 0, -1], a: x0, c: x1, flip: true }, { ax: 'x', at: x0, n: [1, 0, 0], a: z0, c: z1, flip: true }, { ax: 'x', at: x1, n: [-1, 0, 0], a: z0, c: z1, flip: false }];
    for (const s of sides) {
      const gaps = DOORS.filter(d => d.l === r.l && d.ax === s.ax && Math.abs(d.at - s.at) < 0.01 && d.c > s.a && d.c < s.c && d.kind !== 'cellar').sort((p, q) => p.c - q.c);
      const sg = s.n[0] + s.n[2], pos = s.at + sg * t; let cur = s.a; const pieces = [];
      for (const d of gaps) { pieces.push([cur, d.c - d.w / 2, 0, ROOM_H]); if (!d.tall) pieces.push([d.c - d.w / 2, d.c + d.w / 2, DOOR_H, ROOM_H]); cur = d.c + d.w / 2; } pieces.push([cur, s.c, 0, ROOM_H]);
      for (const [a, c, ya, yb] of pieces) {
        if (c - a < 0.02) continue; const As = [a, ...(a === s.a ? [a + 0.5] : []), ...(c === s.c ? [c - 0.5] : []), c].filter((v, i, q) => v >= a && v <= c && q.indexOf(v) === i).sort((m, n) => m - n), Ys = (ya ? [ya, yb] : [0, 0.45, 2.25, ROOM_H]);
        const sh = (q, y) => { let k = 1; if (q === s.a || q === s.c) k *= 0.5; if (y === 0) k *= 0.55; if (y === ROOM_H) k *= 0.5; return k; };
        for (let i = 0; i < As.length - 1; i++) for (let j = 0; j < Ys.length - 1; j++) {
          let p = [[As[i], Ys[j]], [As[i + 1], Ys[j]], [As[i + 1], Ys[j + 1]], [As[i], Ys[j + 1]]]; if (s.flip) p = [p[1], p[0], p[3], p[2]];
          b.quad(r.wall, p.map(([q, y]) => s.ax === 'z' ? [q, y0 + y, pos] : [pos, y0 + y, q]), s.n, p.map(([q, y]) => [(s.flip ? -q : q) / 2.8, y / ROOM_H]), p.map(([q, y]) => sh(q, y)));
        }
        if (!ya) { if (s.ax === 'z') this.phys.add(r.l, a, s.at, c, pos); else this.phys.add(r.l, s.at, a, pos, c); }
      }
    }
  }
  buildStairs() {
    const b = this.b.into(this.stairs, -99), N = 16, rise = H / N, run = 5 / N; b.ao = false;
    for (const [off, tint] of [[0, 0x5a3a22], [-H, 0x54483a]]) for (let i = 0; i < N; i++) {
      const y = off + (i + 1) * rise, z = 11 - (i + 0.5) * run; b.box(1.8, 0.035, run + 0.04, 'wood', 10, y - 0.017, z + 0.02, { tint }); b.box(1.8, rise, 0.02, 'wood', 10, y - rise / 2, z + run / 2, { tint: off ? 0x3a3128 : 0x3a2416 });
      if (!off) { b.box(0.9, 0.012, run + 0.05, 'fabric', 10, y + 0.005, z + 0.022, { tint: 0x5a1f1c }); b.box(0.9, rise, 0.012, 'fabric', 10, y - rise / 2, z + run / 2 + 0.012, { tint: 0x4a1a18 }); }
    }
    const Y = (z, o) => o + H * (11 - z) / 5, q = (mat, pts, n, k = 1, sc = 2.4) => b.quad(mat, pts, n, pts.map(p => [(p[2] + p[0]) / sc, p[1] / sc]), [k, k, k, k]);
    // üst kolun alt yüzü = bodrum merdiveninin tavanı
    const ud = -0.24; q('c_ahsap', [[9.1, Y(6, ud), 6], [10.9, Y(6, ud), 6], [10.9, Y(11, ud), 11], [9.1, Y(11, ud), 11]], [0, -0.84, -0.54], 0.5);
    q('w_tas', [[9.1, 0, 6], [9.1, -H, 11], [9.1, 0, 11], [9.1, H, 6]].reverse(), [1, 0, 0], 0.7); q('w_tas', [[10.885, 0, 6], [10.885, -H, 11], [10.885, 0, 11], [10.885, H, 6]], [-1, 0, 0], 0.7);
    // alt ağız kirişi
    b.box(1.8, 0.5, 0.2, 'wood', 10, -0.3, 11.0, { tint: 0x2c1c12 }); b.box(2.0, 0.24, 0.1, 'wood', 10, -0.12, 11.02, { tint: 0x2c1c12 });
    // hol tarafındaki üçgen lambri
    const tri = [[8.93, 0, 11], [8.93, 0, 6], [8.93, H - 0.02, 6]]; { const bk = b.bucket('w_hol'), s = bk.p.length / 3; for (const p of tri) { bk.p.push(...p); bk.n.push(-1, 0, 0); bk.u.push(p[2] / 2.8, p[1] / 2.8 * 0.345); bk.c.push(0.8, 0.8, 0.8); } bk.i.push(s, s + 2, s + 1); bk.i.push(s, s + 1, s + 2); }
    b.ao = false; const str = (x, o, w = 0.07) => { const g = new THREE.BoxGeometry(w, 0.28, Math.hypot(5, H)); b.geo(g, 'wood', x, o + H / 2 - 0.02, 8.5, { tint: 0x2c1c12, rx: Math.atan2(H, 5) }); }; str(8.97, 0); str(10.87, 0, 0.05);
    // korkuluklar
    const post = (x, y, z, h = 1.05) => { b.box(0.1, h, 0.1, 'wood', x, y + h / 2, z, { tint: 0x3a2416 }); b.sph(0.075, 'wood', x, y + h + 0.05, z, { tint: 0x3a2416 }); };
    const bal = (x, y, z, h) => b.lathe([[0.012, 0], [0.022, h * 0.15], [0.011, h * 0.3], [0.024, h * 0.5], [0.011, h * 0.8], [0.016, h]], 'wood', x, y, z, { tint: 0x4a2e1c, seg: 7 });
    for (let i = 0; i < N; i++) bal(8.99, (i + 1) * rise - 0.02, 11 - (i + 0.5) * run, 0.82);
    b.geo(new THREE.BoxGeometry(0.075, 0.06, Math.hypot(5, H)), 'wood', 8.99, H / 2 + 0.93, 8.5, { tint: 0x2c1710, rx: Math.atan2(H, 5) }); post(8.99, 0, 11.05, 1.1);
    for (let z = 6.2; z < 11; z += 0.3) bal(9.0, H, z, 0.88); for (let x = 9.25; x < 10.9; x += 0.3) bal(x, H, 11.0, 0.88);
    b.box(0.075, 0.06, 5.0, 'wood', 9.0, H + 0.9, 8.5, { tint: 0x2c1710 }); b.box(1.9, 0.06, 0.075, 'wood', 9.95, H + 0.9, 11.0, { tint: 0x2c1710 }); post(9.0, H, 6.0); post(9.0, H, 11.0);
    // döşeme alnı
    const sk = (p, n) => q('wood', p, n, 0.25); sk([[9, 2.8, 11], [9, 2.8, 6], [9, 3.2, 6], [9, 3.2, 11]], [1, 0, 0]); sk([[10.9, 2.8, 6], [10.9, 2.8, 11], [10.9, 3.2, 11], [10.9, 3.2, 6]], [-1, 0, 0]); sk([[11, 2.8, 11], [9, 2.8, 11], [9, 3.2, 11], [11, 3.2, 11]], [0, 0, -1]);
    b.box(0.06, 0.4, 5, 'wood', 8.97, 3.0, 8.5, { tint: 0x2c1c12 }); b.box(2, 0.4, 0.06, 'wood', 10, 3.0, 11.03, { tint: 0x2c1c12 });
    // bodrum kapısının duvarı
    for (const [xa, xb, ya, yb] of [[8.9, 9.52, 0, 3.17], [10.48, 11, 0, 3.17], [9.52, 10.48, DOOR_H, 3.17]]) { const g = new THREE.BoxGeometry(xb - xa, yb - ya, 0.16), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (xa + u.getX(i) * (xb - xa)) / 2.8, (ya + u.getY(i) * (yb - ya)) / 2.8 * 0.875); b.geo(g, 'w_hol', (xa + xb) / 2, (ya + yb) / 2, 6, {}); }
    b.ao = true; b.flush();
    const p = this.phys, S = { side: 1 };
    p.add(1, 8.9, 5.92, 9.52, 6.08, S); p.add(1, 10.48, 5.92, 11, 6.08, S); p.add(1, 8.9, 6, 9.06, 11.1, { tall: false }); p.add(0, 9, 5.92, 9.52, 6.08); p.add(0, 10.48, 5.92, 11, 6.08);
    p.add(0, 8.9, 6, 9.1, 11); p.add(0, 10.9, 6, 11.1, 11); p.add(2, 8.95, 6, 9.05, 11.05, { tall: false }); p.add(2, 9, 10.95, 11, 11.05, { tall: false }); p.add(1, 8.9, 6.08, 9.0, 6.6);
  }
  // ---- Kapılar ----------------------------------------------------------------------------
  buildDoors() {
    for (const d of DOORS) {
      const y = baseY(d.l), alongX = d.ax === 'z', side = (s) => alongX ? roomAt(d.l, d.c, d.at + s * 0.3) : roomAt(d.l, d.at + s * 0.3, d.c);
      const rp = d.id === 'bodrum' ? this.rooms.hol.def : side(1), rn = side(-1), A = rp && this.rooms[rp.id], Bm = rn && this.rooms[rn.id];
      const host = d.id === 'bodrum' ? this.stairs : this.doorHost(d); const b = this.b.into(host, y), tint = d.white ? 0x8d8874 : 0x3a2416;
      if (d.kind !== 'cellar' && !d.tall) {
        const th = d.kind === 'open' || d.kind === 'iron' ? 0.27 : 0.25, mt = d.l === 0 ? 'w_tas' : 'wood', J = (o, yy, w, h) => alongX ? b.box(w, h, th, mt, d.c + o, y + yy, d.at, { tint: d.l === 0 ? 0xbbbbbb : tint }) : b.box(th, h, w, mt, d.at, y + yy, d.c + o, { tint: d.l === 0 ? 0xbbbbbb : tint });
        J(-d.w / 2 - 0.02, DOOR_H / 2, 0.08, DOOR_H); J(d.w / 2 + 0.02, DOOR_H / 2, 0.08, DOOR_H); J(0, DOOR_H + 0.02, d.w + 0.14, 0.09);
      }
      if (d.kind === 'open') { b.flush(); this.link(A, Bm, null); continue; }
      const g = new THREE.Group(); host.add(g); const closed = alongX ? 0 : HALF; g.position.set(alongX ? d.c - d.w / 2 : d.at, y, alongX ? d.at : d.c + d.w / 2); g.rotation.y = closed;
      const w = d.w - 0.03, h = DOOR_H - 0.03, bb = this.b.into(g, y); bb.ao = false;
      if (d.kind === 'secret') { bb.push(w / 2, 0, 0.1); P.shelf(bb, w, { h: 2.06, d: 0.3, n: 5, kind: 'book', seed: 8 }); bb.pop(); }
      else if (d.kind === 'iron') { bb.box(w, h, 0.09, 'metal', w / 2, h / 2, 0, { tint: 0x5f564c }); for (const yy of [0.3, 1.05, 1.8]) { bb.box(w, 0.1, 0.12, 'metal', w / 2, yy, 0, { tint: 0x3d3833 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bb.sph(0.018, 'metal', 0.08 + i * (w - 0.16) / 5, yy, s * 0.06, { tint: 0x8a8070, seg: 8, seg2: 6 }); } bb.box(0.36, 0.13, 0.17, 'brass', w / 2, 1.28, 0, { tint: 0x8a744a }); for (let i = 0; i < 4; i++) bb.cyl(0.035, 0.035, 0.19, 'brass', w / 2 - 0.12 + i * 0.08, 1.28, 0, { tint: 0xc79a4a, rx: HALF, seg: 12 }); }
      else {
        const geo = new THREE.BoxGeometry(w, h, 0.045), mat = d.white ? 'doorWhite' : 'door'; bb.geo(geo, mat, w / 2, h / 2 + 0.01, 0, { tint: d.kind === 'front' ? 0x7f9a86 : d.kind === 'cellar' ? 0x8f8474 : 0xffffff });
        for (const s of [-1, 1]) { bb.sph(0.03, 'brass', w - 0.07, 1.0, s * 0.07, { tint: 0xc79a4a, seg: 10, seg2: 8 }); bb.cyl(0.01, 0.01, 0.05, 'brass', w - 0.07, 1.0, s * 0.04, { tint: 0xc79a4a, rx: HALF, seg: 6 }); bb.box(0.045, 0.16, 0.01, 'brass', w - 0.07, 0.98, s * 0.026, { tint: 0xa07a3a }); }
        if (d.kind === 'cellar') for (const yy of [0.35, 1.7]) bb.box(w - 0.06, 0.07, 0.06, 'metal', w / 2, yy, 0, { tint: 0x3a3630 });
        if (d.kind === 'front') { for (const yy of [0.7, 1.45]) bb.box(0.16, 0.06, 0.08, 'metal', w - 0.1, yy, -0.05, { tint: 0x55504a }); bb.cyl(0.016, 0.016, 0.06, 'brass', w / 2, 1.52, 0, { tint: 0xc79a4a, rx: HALF, seg: 12 }); }
        if (d.bolt) bb.box(0.18, 0.03, 0.03, 'metal', w - 0.12, 1.2, d.bolt * 0.045, { tint: 0x777068 });
      }
      bb.ao = true; b.flush();
      const door = { id: d.id, def: d, g, closed, k: 0, dir: 1, open: false, locked: d.lock || null, bolted: d.bolt || 0, cols: [], x: alongX ? d.c : d.at, z: alongX ? d.at : d.c, l: d.l, A, Bm };
      const hw = d.w / 2; if (d.id === 'bodrum') { door.cols.push(this.phys.add(1, 10 - hw, 5.95, 10 + hw, 6.05, { door: d.id, side: 1 }), this.phys.add(0, 10 - hw, 5.95, 10 + hw, 6.05, { door: d.id })); }
      else door.cols.push(alongX ? this.phys.add(d.l, d.c - hw, d.at - 0.05, d.c + hw, d.at + 0.05, { door: d.id }) : this.phys.add(d.l, d.at - 0.05, d.c - hw, d.at + 0.05, d.c + hw, { door: d.id }));
      this.doors.set(d.id, door); this.link(A, Bm, door);
    }
    this.phys.doors = this.doors;
  }
  doorHost(d) { if (!this.doorGroups) this.doorGroups = [0, 1, 2].map(() => { const g = new THREE.Group(); this.root.add(g); return g; }); const g = new THREE.Group(); this.doorGroups[d.l].add(g); (this.frames ||= []).push({ g, d }); return g; }
  link(a, b, door) { if (a && b) { a.links.push({ to: b, door }); b.links.push({ to: a, door }); } }
  setDoor(id, open, fromX, fromZ, instant) {
    const d = this.doors.get(id); if (!d || (d.open === open && !instant)) return false; if (open) { const s = d.def.ax === 'z' ? fromZ - d.z : fromX - d.x; d.dir = id === 'bodrum' ? 1 : s >= 0 ? 1 : -1; if (d.def.kind === 'secret') d.dir = 1; }
    d.open = open; for (const c of d.cols) c.on = !open; if (instant) { d.k = open ? 1 : 0; d.g.rotation.y = d.closed + d.dir * d.k * 1.75; } this.visDirty = true; return true;
  }
  // ---- Pencereler ve ay ışığı ------------------------------------------------------------
  buildWindows() {
    for (const w of WINDOWS) {
      const d = [[0, 1], [1, 0], [0, -1], [-1, 0]][w.n], r = roomAt(w.l, w.x + d[0] * 0.3, w.z + d[1] * 0.3); this.at(r.id);
      const ww = w.w || 1.05, sill = w.sill || 0.95, top = w.top || 2.25, hh = top - sill, tint = 0x8a8570;
      this.put(w.x + d[0] * 0.1, w.z + d[1] * 0.1, w.n, b => {
        b.ao = false; b.plane(ww, hh, 'window', 0, sill + hh / 2, 0.006, {}); for (const m of [-1, 1]) b.box(0.07, hh + 0.14, 0.07, 'paint', m * (ww / 2 + 0.03), sill + hh / 2, 0.03, { tint }); for (const yy of [sill - 0.03, top + 0.03]) b.box(ww + 0.18, 0.07, yy < 1.5 ? 0.14 : 0.07, 'paint', 0, yy, 0.03, { tint });
        b.box(0.04, hh, 0.04, 'paint', 0, sill + hh / 2, 0.02, { tint }); b.box(ww, 0.035, 0.04, 'paint', 0, sill + hh * 0.66, 0.02, { tint });
        if (r.id === 'salon' || r.id === 'babaanne' || r.id === 'yemek' || r.id === 'kutuphane' || r.id === 'muzik') { b.push(0, 0.35, 0.02); P.curtain(b, ww, 2.1, r.id === 'babaanne' ? 0x6a5a50 : r.id === 'yemek' ? 0x28384a : 0x5a2422); b.pop(); } b.ao = true;
        // yerdeki ay ışığı: her cam gözü ayrı bir leke bırakır
        const len = w.sill > 1.2 ? 0.7 : 1, M = (x0, x1, z0, z1, k0, k1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0.016, z0, x1, 0.016, z0, x1, 0.016, z1, x0, 0.016, z1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 3, 2, 0, 2, 1]); const bk = b.bucket('moon'), s = bk.p.length / 3; b.geo(g, 'moon', 0, 0, 0, { noao: 1 }); [k0, k0, k1, k1].forEach((k, i) => { bk.c[(s + i) * 3] = bk.c[(s + i) * 3 + 1] = bk.c[(s + i) * 3 + 2] = k; }); };
        for (const m of [-1, 1]) { const a = m * 0.03, c = m * ww / 2 * 0.96; M(Math.min(a, c), Math.max(a, c), 0.55, 1.15 * len + 0.3, 0.55, 0.42); M(Math.min(a, c), Math.max(a, c), 1.22 * len + 0.3, 2.3 * len, 0.4, 0.14); }
        // ışık huzmesi
        const bk = b.bucket('shaft'), s0 = bk.p.length / 3, hw = ww * 0.48, g = new THREE.BufferGeometry(), P3 = [], ks = []; for (const [x, k] of [[-hw, 0], [-hw * 0.45, 0.8], [hw * 0.45, 1], [hw, 0]]) { const f = (x / hw + 1) / 2; P3.push(x, sill + (top - sill) * (0.35 + 0.5 * f), 0.06, x, 0.03, lerp2(0.9, 2.1 * len, f)); ks.push(k * 0.13, k * 0.03); }
        g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P3.map((_, q) => q % 3 === 0 ? 1 : 0), 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4, 4, 5, 7, 4, 7, 6]); b.geo(g, 'shaft', 0, 0, 0, { noao: 1 }); ks.forEach((k, q) => { bk.c[(s0 + q) * 3] = bk.c[(s0 + q) * 3 + 1] = bk.c[(s0 + q) * 3 + 2] = k; });
      });
    }
  }
  // ---- Işıklar ----------------------------------------------------------------------------
  lamp(room, type, x, y, z, o = {}) {
    const l = this.rooms[room].def.l, flame = type === 'oil' || type === 'candle' || type === 'fire', g = this.group(room, x, y, z), b = this.b.into(g, 0); b.ao = false; let fy = 0, shade = null;
    if (type === 'oil') { P.oillamp(b); fy = 0.2; } else if (type === 'candle') { const h = o.h || 0.14; P.candle(b, 0, 0, 0, h); fy = h + 0.035; } else if (type === 'table') { P.tablelamp(b); fy = 0.36; }
    else if (type === 'bulb') { b.cyl(0.006, 0.006, 0.5, 'black', 0, 0.3, 0, { tint: 0x0a0a0a, seg: 5 }); b.cyl(0.022, 0.022, 0.05, 'brass', 0, 0.06, 0, { tint: 0x8a744a, seg: 8 }); } else if (type === 'wall') { b.box(0.06, 0.16, 0.03, 'brass', 0, -0.1, 0, { tint: 0xc79a4a }); b.cyl(0.008, 0.008, 0.12, 'brass', 0, -0.06, 0, { tint: 0xc79a4a, seg: 6 }); }
    b.flush(); b.ao = true;
    if (type === 'table') shade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.2, 18, 1, true), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); if (type === 'bulb') shade = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshBasicMaterial()); if (type === 'wall') shade = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial());
    if (shade) { shade.position.y = type === 'table' ? 0.38 : type === 'wall' ? 0.05 : 0; g.add(shade); }
    let sprite = null, core = null; if (flame) { const mk = (c, s, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false })); m.scale.set(s, s * (type === 'fire' ? 0.9 : 1.9), 1); m.position.y = fy; g.add(m); return m; }; sprite = mk(0xff8a30, type === 'fire' ? 0.55 : 0.09, 0.8); core = mk(0xffe6b0, type === 'fire' ? 0.2 : 0.035, 1); }
    const lamp = { id: o.id || room, room, l, x, y: baseY(l) + y + (type === 'bulb' ? -0.1 : fy + 0.1), z, on: o.on || false, type, flame, electric: !flame, color: new THREE.Color(o.color || (flame ? 0xff8c3a : 0xffc27a)), power: o.power || (flame ? 2.2 : 3.2), dist: o.dist || 6, shade, sprite, core, seed: Math.random() * 99, k: 0, off: 0 };
    if (lamp.electric) { lamp.power *= 2.3; lamp.dist = Math.max(lamp.dist, 8.5); } this.lamps.push(lamp); return lamp;
  }
  buildLights(n) { this.pool = []; for (let i = 0; i < n; i++) { const p = new THREE.PointLight(0xffffff, 0, 6, 1.7); this.scene.add(p); this.pool.push({ p, lamp: null, k: 0 }); } }
  hide(id, room, x, z, rot, label = 'Dolaba saklan') { const l = this.rooms[room].def.l, a = rot * HALF, fx = Math.sin(a), fz = Math.cos(a); this.hides.push({ id, l, room, x, z, fx, fz, ox: x + fx * 0.78, oz: z + fz * 0.78, yaw: Math.atan2(-fx, -fz), label }); }
  wardrobe(id, room, x, z, rot, o) { this.put(x, z, rot, b => o?.metal ? P.locker(b) : P.wardrobe(b, o), [[0, 0, o?.metal ? 0.8 : 1.0, 0.6]]); this.hide(id, room, x, z, rot, o?.metal ? 'Metal dolaba saklan' : 'Dolaba saklan'); }
  picture(room, x, y, z, rot, w, h, texture, o = {}) {
    const g = this.group(room, x, y, z, rot * HALF), b = this.b.into(g, 0); b.ao = false; P.frame(b, w, h, 0.045, o.tint); b.flush(); b.ao = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.low ? new THREE.MeshLambertMaterial({ map: texture }) : new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 })); m.position.z = 0.012; m.receiveShadow = true; g.add(m); g.userData.canvas = m; return g;
  }
  rug(x, z, w, l, mat, ry = 0) { this.b.push(x, baseY(this.cur.def.l), z, ry); this.b.geo(new THREE.PlaneGeometry(w, l), mat, 0, 0.014, 0, { rx: -HALF, noao: 1 }); this.b.pop(); }
  item(id, type, room, x, y, z, o = {}) { const g = makeItem(this.mats, type); g.position.set(x, baseY(this.rooms[room].def.l) + y, z); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.s) g.scale.multiplyScalar(o.s); this.rooms[room].g.add(g); this.items[id] = { g, room, x, y: g.position.y, z, l: this.rooms[room].def.l }; return g; }

  // ---- Döşeme -----------------------------------------------------------------------------
  build(codes) {
    for (const r of ROOMS) this.shell(r);
    this.b.flush(); this.buildStairs(); this.buildDoors(); this.buildWindows(); this.furnish(codes); this.b.flush();
    for (const f of this.frames) { const d = this.doors.get(f.d.id); f.door = d; f.rooms = d ? [d.A, d.Bm] : ROOMS.filter(r => r.l === f.d.l && (f.d.ax === 'z' ? (f.d.c > r.r[0] && f.d.c < r.r[2] && (Math.abs(r.r[1] - f.d.at) < 0.02 || Math.abs(r.r[3] - f.d.at) < 0.02)) : (f.d.c > r.r[1] && f.d.c < r.r[3] && (Math.abs(r.r[0] - f.d.at) < 0.02 || Math.abs(r.r[2] - f.d.at) < 0.02)))).map(r => this.rooms[r.id]); }
    this.phys.buildNav();
  }
  furnish(codes) {
    const D = this.dyn, tex = (k, s) => T.portrait(s, k);
    // HOL
    this.at('hol'); this.put(6.31, 7.2, 1, b => P.console(b), [[0, 0, 1.2, 0.4, 1]]); this.put(6.33, 11.65, 1, b => P.phone(b), [[0, 0, 0.45, 0.42, 1]]); D.handset = this.group('hol', 6.33, 0.87, 11.65, HALF); { const b = this.b.into(D.handset, 0); P.handset(b); b.flush(); } this.at('hol');
    this.put(8.55, 12.55, 0, b => P.coat(b), [[0, 0, 0.36, 0.36]]); this.wardrobe('hol', 'hol', 7.9, 4.42, 0); this.at('hol'); this.rug(7.55, 9.0, 1.35, 5.4, 'kilim1');
    this.put(6.1, 8.45, 1, b => { b.push(0, 1.75, 0); P.clockFace(b, 0.17, 3, 33); b.pop(); });
    this.picture('hol', 6.1, 1.72, 7.2, 1, 0.56, 0.7, tex('family', 3)); this.picture('hol', 6.1, 1.62, 6.0, 1, 0.4, 0.5, tex('house', 4)); this.picture('hol', 9.3, 1.7, 12.9, 2, 0.45, 0.56, tex('man', 8)); this.lamp('hol', 'bulb', 7.5, 2.25, 9.6, { id: 'hol2', power: 2.6 }); this.lamp('hol', 'oil', 6.32, 0.865, 7.55, { id: 'hol', on: true, power: 3.4, dist: 7 });
    this.item('flash', 'flash', 'hol', 6.36, 0.867, 7.22, { ry: 0.5 }); this.item('n_hol', 'note', 'hol', 6.33, 0.868, 6.98, { ry: 0.35 });
    // SALON
    this.at('salon'); this.put(0.27, 8.6, 1, b => P.fireplace(b), [[0, 0.02, 1.6, 0.42]]); this.put(3.1, 9.15, 0, b => P.sofa(b), [[0, 0, 2.0, 0.85, 1]]); this.put(1.0, 11.0, 1, b => P.sofa(b, { w: 0.95, tint: 0x5a4630 }), [[0, 0, 0.95, 0.85, 1]]); this.put(3.0, 12.5, 2, b => P.tv(b), [[0, 0, 1.0, 0.48, 1]]);
    this.put(3.1, 10.6, 0, b => { P.table(b, { w: 1.1, d: 0.55, h: 0.42 }); P.clutter(b, 0.445, 0.7, 0.3, 4); b.cyl(0.035, 0.028, 0.07, 'paint', 0.3, 0.48, 0.1, { tint: 0xb8b09a, seg: 10 }); }, [[0, 0, 1.1, 0.55, 1]]); this.put(4.5, 9.1, 0, b => P.nightstand(b), [[0, 0, 0.45, 0.4, 1]]);
    this.put(4.35, 5.68, 0, b => P.shelf(b, 1.3, { kind: 'book', seed: 3 }), [[0, 0, 1.3, 0.36]]); this.wardrobe('salon', 'salon', 5.57, 6.5, 3); this.at('salon'); this.rug(3.1, 10.7, 2.3, 3.6, 'kilim2', HALF);
    this.embroidery = this.picture('salon', 5.9, 1.6, 7.75, 3, 0.62, 0.48, T.plainTexture(T.embroideryCanvas(codes.birth)), { tint: 0x6b4428 }); this.picture('salon', 0.1, 1.72, 8.6, 1, 0.46, 0.58, tex('girlclean', 12)); this.at('salon'); for (const z of [8.05, 9.2]) this.put(0.3, z, 1, b => { b.box(0.12, 0.16, 0.015, 'wood', 0, 0.08, 0, { tint: 0x8a6038, rx: -0.15 }); b.box(0.09, 0.12, 0.004, 'black', 0, 0.083, 0.01, { tint: 0x4a4034, rx: -0.15 }); }, [], 1.115);
    D.rocker = this.group('salon', 1.45, 0, 7.1, -2.2); { const b = this.b.into(D.rocker, baseY(1)); P.rocker(b); b.flush(); } this.phys.add(1, 1.15, 6.8, 1.75, 7.4, { tall: false });
    const tvm = new THREE.MeshBasicMaterial({ color: 0x0a0d0c }); D.tv = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), tvm); D.tv.position.set(3.05, 0.8, 12.5 - 0.232); D.tv.rotation.y = Math.PI; this.rooms.salon.g.add(D.tv);
    this.lamp('salon', 'table', 4.5, 0.6, 9.1, { id: 'salon', electric: 1 }); this.lamp('salon', 'fire', 0.5, 0.16, 8.6, { id: 'ocak', on: true, color: 0xff5a20, power: 1.8, dist: 5 }); this.item('bead1', 'bead', 'salon', 0.34, 1.165, 8.82, { ry: HALF });
    // MUTFAK
    this.at('mutfak'); this.put(1.95, 0.42, 0, b => P.counter(b, 3.6, { sink: 0.25 }), [[0, 0, 3.6, 0.62, 1]]); this.put(4.07, 0.42, 0, b => P.stove(b), [[0, 0, 0.6, 0.6, 1]]); this.put(4.75, 0.43, 0, b => P.fridge(b), [[0, 0, 0.64, 0.62]]); this.put(0.42, 2.2, 1, b => { P.counter(b, 1.7); b.lathe([[0.001, 0], [0.09, 0], [0.13, 0.08], [0.12, 0.085], [0.08, 0.01]], 'paint', -0.3, 0.91, 0, { tint: 0x7a5a3a }); b.box(0.24, 0.02, 0.34, 'wood', 0.3, 0.918, 0, { tint: 0x8a6038 }); b.box(0.02, 0.008, 0.3, 'metal', 0.34, 0.934, 0, {}); }, [[0, 0, 1.7, 0.62, 1]]);
    this.put(0.75, 0.27, 0, b => P.wallCab(b, 1.15), [], 1.75); this.put(3.3, 0.27, 0, b => P.wallCab(b, 0.9), [], 1.75); this.put(3.35, 3.0, 0, b => { P.table(b, { w: 1.3, d: 0.8 }); b.box(1.1, 0.004, 0.7, 'fabric', 0, 0.776, 0, { tint: 0x8a7a5a }); b.cyl(0.035, 0.03, 0.09, 'paint', -0.3, 0.82, 0.2, { tint: 0x9aa59a, seg: 10 }); b.cyl(0.055, 0.045, 0.006, 'paint', -0.3, 0.778, 0.2, { tint: 0xb8b09a }); }, [[0, 0, 1.3, 0.8, 1]]);
    this.put(3.0, 3.72, 2, b => P.chair(b), [[0, 0, 0.42, 0.42, 1]]); this.put(3.7, 2.28, 0, b => P.chair(b), [[0, 0, 0.42, 0.42, 1]]); this.wardrobe('mutfak', 'mutfak', 0.42, 4.5, 1, { tint: 0x5f6656 }); this.lamp('mutfak', 'candle', 3.55, 0.778, 2.95, { id: 'mutfak', on: true }); this.item('n_fatura', 'note', 'mutfak', 3.1, 0.784, 2.95, { ry: -0.3 }); this.at('mutfak');
    this.put(2.2, 0.16, 0, b => { for (let i = 0; i < 4; i++) { b.cyl(0.05, 0.035, 0.09, 'paint', -0.35 + i * 0.22, 0.045, 0.02, { tint: 0x8a4a30, seg: 10 }); for (let k = 0; k < 5; k++) b.cyl(0.002, 0.004, 0.16, 'fabric', -0.35 + i * 0.22 + (k - 2) * 0.012, 0.16, 0.02, { tint: 0x3a4028, seg: 4, rz: (k - 2) * 0.25 }); } }, [], 1.15);
    // KİLER
    this.at('kiler'); this.put(7.55, 0.29, 0, b => P.shelf(b, 2.3, { kind: 'jar', seed: 5 }), [[0, 0, 2.3, 0.36]]); this.put(8.72, 1.55, 3, b => P.shelf(b, 1.5, { kind: 'jar', seed: 6 }), [[0, 0, 1.5, 0.36]]); this.put(7.1, 3.9, 2, b => P.fusebox(b), [], 1.45); this.wardrobe('kiler', 'kiler', 8.57, 3.2, 3, { tint: 0x5b4630 }); this.at('kiler'); this.put(6.45, 3.58, 0, b => P.barrel(b), [[0, 0, 0.5, 0.5, 1]]); this.lamp('kiler', 'bulb', 7.5, 2.25, 2.1, { id: 'kiler' });
    // YEMEK ODASI
    this.at('yemek'); this.rug(12.6, 1.95, 2.2, 4.4, 'kilim1', HALF); this.put(12.6, 1.95, 0, b => { P.table(b, { w: 2.6, d: 1.0, tint: 0x54331f }); for (const [x, z] of [[-0.8, -0.26], [0.8, -0.26], [-0.8, 0.26], [0, 0.26]]) P.plate(b, x, z); b.cyl(0.02, 0.08, 0.24, 'brass', 0, 0.9, -0.02, { tint: 0xc79a4a }); b.box(0.44, 0.015, 0.02, 'brass', 0, 1.02, -0.02, { tint: 0xc79a4a }); }, [[0, 0, 2.6, 1.0, 1]]);
    for (const x of [11.8, 12.6, 13.4]) { this.put(x, 1.2, 0, b => P.chair(b, { seat: 0x26384a }), [[0, 0, 0.42, 0.42, 1]]); if (x !== 13.4) this.put(x, 2.7, 2, b => P.chair(b, { seat: 0x26384a }), [[0, 0, 0.42, 0.42, 1]]); } this.put(15.68, 2.0, 3, b => P.vitrine(b), [[0, 0, 1.3, 0.44]]); this.wardrobe('yemek', 'yemek', 9.42, 1.3, 1);
    this.picture('yemek', 12, 1.65, 3.9, 2, 0.5, 0.62, tex('man', 21)); this.picture('yemek', 15.0, 1.65, 3.9, 2, 0.5, 0.62, tex('dark', 22)); for (const x of [-0.2, 0, 0.2]) this.lamp('yemek', 'candle', 12.6 + x, 1.03, 1.93, { id: 'yemek', h: 0.12, power: x ? 0.01 : 3.2 }); this.item('hand', 'hand', 'yemek', 13.4, 0.797, 1.7, { ry: 0.7 });
    // ÇALIŞMA ODASI
    this.at('calisma'); this.rug(13.6, 6.6, 2.0, 3.2, 'kilim2'); this.put(13.35, 6.6, 1, b => { P.desk(b); P.clutter(b, 0.795, 1.0, 0.4, 9); b.cyl(0.04, 0.04, 0.06, 'black', 0.6, 0.82, -0.2, { tint: 0x0f1420 }); }, [[0, 0, 1.5, 0.78, 1]]); this.put(14.3, 6.6, 3, b => P.chair(b, { seat: 0x2c3a2c }), [[0, 0, 0.42, 0.42, 1]]);
    this.put(11.3, 7.65, 1, b => P.shelf(b, 1.9, { h: 2.2, n: 5, kind: 'book', seed: 11 }), [[0, 0, 1.9, 0.36]]); this.put(12.35, 8.72, 2, b => P.shelf(b, 1.3, { h: 2.2, n: 5, kind: 'book', seed: 12 }), [[0, 0, 1.3, 0.36]]); this.wardrobe('calisma', 'calisma', 15.38, 8.57, 2);
    D.safeDoor = this.group('calisma', 15.88, 1.45, 6.85, -HALF); { const b = this.b.into(D.safeDoor, 0); b.ao = false; b.box(0.5, 0.42, 0.04, 'metal', 0.25, 0, 0.02, { tint: 0x4a5250 }); b.cyl(0.06, 0.06, 0.04, 'metal', 0.28, 0, 0.055, { rx: HALF, tint: 0xa0a09a }); b.cyl(0.012, 0.012, 0.16, 'metal', 0.4, 0.02, 0.06, { tint: 0xa0a09a }); b.ao = true; b.flush(); }
    this.at('calisma'); this.put(15.895, 6.6, 3, b => { b.ao = false; b.box(0.5, 0.42, 0.012, 'black', 0, 1.45, 0, { tint: 0x050505 }); b.ao = true; }); D.safePic = this.picture('calisma', 15.84, 1.45, 6.6, 3, 0.66, 0.6, tex('dark', 31)); this.item('mirror', 'mirror', 'calisma', 15.86, 1.27, 6.6, { ry: -HALF }); this.items.mirror.g.visible = false;
    this.lamp('calisma', 'table', 13.3, 0.795, 7.1, { id: 'calisma', color: 0xd8e0a0 }); this.item('n_dede', 'note', 'calisma', 13.5, 0.805, 6.5, { ry: 1.2 });
    // SAAT ATÖLYESİ
    this.at('atolye'); this.put(13.6, 12.53, 2, b => P.workbench(b), [[0, 0, 2.3, 0.68, 1]]); this.put(15.68, 10.8, 3, b => P.grandClock(b), [[0, 0, 0.64, 0.42]]); this.wardrobe('atolye', 'atolye', 11.42, 10.2, 1); this.at('atolye'); this.put(15.5, 12.4, 0, b => { P.crate(b, 0.6); P.crate(b, 0.45, 0, 0.6, 0.05, 0.3); }, [[0, 0, 0.64, 0.64]]); this.put(12.5, 9.28, 0, b => P.shelf(b, 1.1, { kind: 'misc', seed: 14 }), [[0, 0, 1.1, 0.36]]);
    const bt = [3, 33]; this.put(0, 0, 0, b => { b.ao = false; for (const [x, y, r] of [[11.6, 1.7, 0.15], [12.1, 2.1, 0.12], [13.0, 2.15, 0.16], [14.1, 2.2, 0.13], [14.95, 1.9, 0.2], [15.5, 2.2, 0.11]]) { b.push(x, y, 12.9, Math.PI); P.clockFace(b, r, bt[0], bt[1]); b.pop(); } b.ao = true; });
    D.clock = this.group('atolye', 15.49, 1.74, 10.8, -HALF); { const b = this.b.into(D.clock, 0); b.ao = false; b.cyl(0.21, 0.21, 0.01, 'paint', 0, 0, 0, { tint: 0xc9bf9f, rx: HALF, seg: 30 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.box(0.01, i % 3 ? 0.025 : 0.045, 0.004, 'black', Math.sin(a) * 0.175, Math.cos(a) * 0.175, 0.007, { tint: 0x111111, rz: -a }); } b.ao = true; b.flush(); const hand = (l, w) => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.005), new THREE.MeshLambertMaterial({ color: 0x0c0c0c })); m.position.set(0, l * 0.42, 0.014); h.add(m); D.clock.add(h); return h; }; D.hHand = hand(0.11, 0.016); D.hHand.rotation.z = -1.1; D.mHand = hand(0.17, 0.01); D.mHand.visible = false; }
    D.pend = this.group('atolye', 15.66, 1.38, 10.8, -HALF); { const b = this.b.into(D.pend, 0); b.ao = false; b.cyl(0.006, 0.006, 0.62, 'brass', 0, -0.31, 0, { tint: 0xc79a4a, seg: 6 }); b.cyl(0.075, 0.075, 0.016, 'brass', 0, -0.64, 0, { tint: 0xc79a4a, rx: HALF, seg: 20 }); b.ao = true; b.flush(); }
    this.item('heart', 'heart', 'atolye', 15.6, 0.62, 10.8, { ry: -HALF }); this.items.heart.g.visible = false; this.lamp('atolye', 'bulb', 13.5, 2.25, 11, { id: 'atolye' }); this.item('n_saat', 'book', 'atolye', 13.0, 0.91, 12.45, { ry: 0.4 }); this.item('bead3', 'bead', 'atolye', 14.45, 0.94, 12.38, { rx: -0.5, ry: Math.PI });
    // ÜST HOL
    this.at('usthol'); this.wardrobe('usthol', 'usthol', 6.42, 7.55, 1); this.at('usthol'); this.put(8.6, 12.66, 2, b => P.nightstand(b), [[0, 0, 0.45, 0.42, 1]]); this.put(6.4, 12.5, 1, b => P.chair(b), [[0, 0, 0.44, 0.44, 1]]); this.rug(7.6, 9.1, 1.2, 5, 'kilim2'); this.picture('usthol', 6.1, 1.65, 6.4, 1, 0.45, 0.56, tex('girl', 41)); this.picture('usthol', 6.1, 1.65, 8.8, 1, 0.45, 0.56, tex('man', 42)); this.picture('usthol', 6.1, 1.65, 11.5, 1, 0.5, 0.62, tex('family', 43)); this.lamp('usthol', 'table', 8.6, 0.6, 12.66, { id: 'usthol' });
    // BABAANNENİN ODASI
    this.at('babaanne'); this.rug(3.9, 10, 1.5, 3, 'kilim1'); this.put(1.2, 10.2, 1, b => P.bed(b, 1.6, 2.0), [[0, 0, 1.6, 2.1, 1]]); this.put(0.36, 9.05, 1, b => P.nightstand(b), [[0, 0, 0.45, 0.42, 1]]); this.put(0.36, 11.35, 1, b => P.nightstand(b), [[0, 0, 0.45, 0.42, 1]]); this.wardrobe('babaanne', 'babaanne', 3.2, 7.42, 0); this.at('babaanne'); this.put(5.1, 12.67, 2, b => P.vanity(b), [[0, 0, 1.1, 0.44, 1]]); this.put(1.4, 12.35, 2, b => P.sofa(b, { w: 0.95, tint: 0x5f5548 }), [[0, 0, 0.95, 0.85, 1]]);
    this.picture('babaanne', 0.1, 1.75, 10.2, 1, 0.7, 0.55, tex('house', 51)); { const g = makeItem(this.mats, 'bead'); g.scale.setScalar(2.6); g.position.set(5.88, H + 1.8, 11.3); g.rotation.y = -HALF; this.rooms.babaanne.g.add(g); } this.lamp('babaanne', 'oil', 0.36, 0.6, 11.35, { id: 'babaanne', on: true, power: 3 }); this.item('n_gunluk', 'book', 'babaanne', 1.75, 0.665, 10.1, { ry: 0.5 }); this.item('key_study', 'key_study', 'babaanne', 0.42, 0.612, 9.05, { rx: -HALF, rz: 0.6 }); this.item('n_yarim', 'note', 'babaanne', 4.85, 0.79, 12.6, { ry: 0.3 });
    // ÇOCUK ODASI
    this.at('cocuk'); this.rug(3.1, 3.7, 1.7, 3.2, 'kilim2'); this.put(0.95, 1.12, 0, b => P.bed(b, 0.95, 1.8, { cover: 0x8a5a50, hb: 1.0 }), [[0, 0, 0.95, 1.9, 1]]); this.put(2.5, 0.4, 0, b => P.toychest(b), [[0, 0, 0.95, 0.52, 1]]); D.chestLid = this.group('cocuk', 2.5, 0.44, 0.15, 0); { const b = this.b.into(D.chestLid, 0); b.ao = false; b.box(1.0, 0.05, 0.54, 'wood', 0, 0.025, 0.25, { tint: 0x66787c }); b.ao = true; b.flush(); }
    D.jack = this.group('cocuk', 2.5, 0.1, 0.42, 0); { const b = this.b.into(D.jack, 0); b.ao = false; for (let i = 0; i < 9; i++) b.tor(0.05, 0.006, 'metal', 0, 0.05 + i * 0.05, 0, { rx: HALF, seg: 14 }); b.cyl(0.03, 0.13, 0.2, 'fabric', 0, 0.58, 0, { tint: 0x8a2d26 }); b.sph(0.1, 'paint', 0, 0.74, 0, { tint: 0xd8cdb2 }); for (const m of [-1, 1]) { b.sph(0.024, 'black', m * 0.038, 0.765, 0.085, { tint: 0 }); b.cyl(0.001, 0.05, 0.2, 'fabric', m * 0.08, 0.88, 0, { tint: m > 0 ? 0x1f3350 : 0x8a2d26, rz: -m * 0.7 }); } b.sph(0.022, 'paint', 0, 0.735, 0.1, { tint: 0xa02a20 }); b.box(0.1, 0.02, 0.01, 'black', 0, 0.685, 0.093, { tint: 0x200404 }); b.ao = true; b.flush(); D.jack.visible = false; }
    this.at('cocuk'); this.put(3.95, 0.36, 0, b => { P.table(b, { w: 0.9, d: 0.45, h: 0.5 }); b.push(0, 0.52, 0); P.dollhouse(b); b.pop(); }, [[0, 0, 0.9, 0.48, 1]]); this.wardrobe('cocuk', 'cocuk', 5.57, 1.4, 3, { tint: 0x6a6a58 }); this.at('cocuk');
    this.put(1.5, 4.6, 0, b => { P.table(b, { w: 0.75, d: 0.6, h: 0.46, tint: 0x8a6038 }); b.lathe([[0.001, 0], [0.05, 0], [0.06, 0.04], [0.03, 0.08]], 'paint', 0, 0.485, 0, { tint: 0xc5bba4 }); for (const [x, z] of [[-0.2, 0.1], [0.2, 0.1], [0, -0.17]]) b.cyl(0.025, 0.018, 0.03, 'paint', x, 0.5, z, { tint: 0xc5bba4, seg: 10 }); }, [[0, 0, 0.75, 0.6, 1]]); for (const [x, z, r] of [[1.5, 4.08, 0], [0.92, 4.65, 1], [2.08, 4.65, 3]]) this.put(x, z, r, b => { b.box(0.26, 0.24, 0.26, 'wood', 0, 0.12, 0, { tint: 0x5a6a6e }); b.push(0, 0.24, 0); P.doll(b); b.pop(); }, [[0, 0, 0.26, 0.26, 1]]);
    D.horse = this.group('cocuk', 4.3, 0, 3.8, -2.3); { const b = this.b.into(D.horse, baseY(2)); P.horse(b); b.flush(); } this.phys.add(2, 4.05, 3.55, 4.55, 4.05, { tall: false }); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 14), new THREE.MeshLambertMaterial({ color: 0x8f2f28 })); ball.position.set(5.2, H + 0.12, 3.0); ball.castShadow = true; this.rooms.cocuk.g.add(ball); D.ball = ball;
    D.drawing = this.picture('cocuk', 0.1, 1.5, 3.25, 1, 0.9, 0.65, T.plainTexture(T.drawingCanvas(codes.melody)), { tint: 0x8a6038 }); this.lamp('cocuk', 'bulb', 3.0, 2.25, 3.4, { id: 'cocuk', color: 0xffb070, power: 2.4 }); this.item('key_music', 'key_music', 'cocuk', 2.5, 0.32, 0.55, { rx: -0.9 }); this.items.key_music.g.visible = false; this.item('bead2', 'bead', 'cocuk', 1.3, 0.92, 0.24, {});
    // BANYO
    this.at('banyo'); this.put(10.48, 1.3, 0, b => P.tub(b), [[0, 0, 0.8, 1.72, 1]]); this.put(8.0, 0.33, 0, b => P.basin(b), [[0, 0, 0.56, 0.45, 1]]); this.put(6.6, 0.45, 0, b => P.toilet(b), [[0, 0, 0.42, 0.65, 1]]); this.wardrobe('banyo', 'banyo', 10.57, 3.3, 3, { tint: 0x6c7570 });
    const mg = this.group('banyo', 8.0, 1.52, 0.115, 0); { const b = this.b.into(mg, 0); b.ao = false; P.frame(b, 0.62, 0.8, 0.05, 0x8d8a78); b.ao = true; b.flush(); } D.glass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshBasicMaterial({ color: 0x1b2426 })); D.glass.position.z = 0.01; mg.add(D.glass); D.fogged = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.78), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); D.fogged.position.z = 0.016; mg.add(D.fogged); D.mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); D.mirrorFace.position.set(0.12, 0.05, 0.013); mg.add(D.mirrorFace); this.lamp('banyo', 'bulb', 8.5, 2.25, 2.0, { id: 'banyo', color: 0xd4e4cc });
    D.steam = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xa8b8b8, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(1.2); s.position.set(10.4, H + 0.6, 1.3); this.rooms.banyo.g.add(s); D.steam.push({ s, t: i / 14 }); }
    // MÜZİK ODASI
    this.at('muzik'); this.rug(13.4, 2.8, 1.9, 3.4, 'kilim1'); this.put(13.4, 0.43, 0, b => P.piano(b), [[0, 0.04, 1.5, 0.66, 1]]); this.put(13.4, 1.22, 0, b => P.stool(b), [[0, 0, 0.34, 0.34, 1]]); this.put(15.55, 0.5, 0, b => P.gramophone(b), [[0, 0, 0.5, 0.5, 1]]); this.wardrobe('muzik', 'muzik', 15.38, 4.97, 2); this.at('muzik'); this.put(12.0, 2.8, 1, b => P.chair(b, { seat: 0x5c2a2a }), [[0, 0, 0.42, 0.42, 1]]); this.put(14.6, 3.3, 2, b => P.chair(b, { seat: 0x5c2a2a }), [[0, 0, 0.42, 0.42, 1]]); this.picture('muzik', 12.1, 1.7, 0.1, 0, 0.5, 0.62, tex('girl', 61)); this.lamp('muzik', 'candle', 12.85, 1.26, 0.3, { id: 'muzik', h: 0.18, power: 2.8 }); this.item('musicbox', 'musicbox', 'muzik', 13.95, 1.265, 0.3, {}); this.items.musicbox.g.visible = false;
    // GİZLİ ODA
    this.at('gizli'); this.put(15.65, 6.3, 3, b => { P.table(b, { w: 1.3, d: 0.4, h: 0.84 }); b.box(1.2, 0.006, 0.36, 'fabric', 0, 0.867, 0, { tint: 0xb0a68c }); b.box(0.1, 0.05, 0.05, 'black', -0.45, 0.89, 0.05, { tint: 0x5a1f1c }); b.box(0.1, 0.05, 0.05, 'black', -0.45, 0.89, 0.12, { tint: 0x5a1f1c }); }, [[0, 0, 1.3, 0.42, 1]]); this.picture('gizli', 15.9, 1.6, 6.3, 3, 0.55, 0.68, tex('girlclean', 71)); this.picture('gizli', 15.9, 1.35, 5.75, 3, 0.22, 0.28, tex('girlclean', 72)); this.picture('gizli', 15.9, 1.35, 6.85, 3, 0.22, 0.28, tex('girl', 73)); this.at('gizli'); this.put(11.8, 6.3, 3, b => P.chair(b), [[0, 0, 0.44, 0.44, 1]]); this.put(11.45, 5.62, 0, b => { P.crate(b, 0.4); }, [[0, 0, 0.42, 0.42, 1]]); this.lamp('gizli', 'candle', 15.6, 0.87, 5.9, { id: 'gizli', on: true, h: 0.2 }); this.lamp('gizli', 'candle', 15.66, 0.87, 6.72, { id: 'gizli2', on: true, h: 0.12, power: 1 }); this.item('key_cellar', 'key_cellar', 'gizli', 15.5, 0.878, 6.18, { rx: -HALF, rz: 0.4 }); this.item('n_mektup', 'note', 'gizli', 15.5, 0.874, 6.6, { ry: 1.4 });
    // KÜTÜPHANE
    this.at('kutuphane'); this.put(12.1, 7.48, 0, b => P.shelf(b, 1.75, { h: 2.3, n: 5, kind: 'book', seed: 15 }), [[0, 0, 1.75, 0.36]]); this.put(14.95, 7.48, 0, b => P.shelf(b, 1.75, { h: 2.3, n: 5, kind: 'book', seed: 16 }), [[0, 0, 1.75, 0.36]]); this.put(15.72, 10.1, 3, b => P.shelf(b, 2.6, { h: 2.3, n: 5, kind: 'book', seed: 17 }), [[0, 0, 2.6, 0.36]]); this.rug(13.4, 10.3, 2.0, 3.4, 'kilim2'); this.put(13.4, 10.3, 0, b => { P.table(b, { w: 1.5, d: 0.8 }); P.clutter(b, 0.775, 1.0, 0.5, 19); }, [[0, 0, 1.5, 0.8, 1]]); this.put(13.2, 11.05, 2, b => P.chair(b, { seat: 0x2c3a2c }), [[0, 0, 0.42, 0.42, 1]]); this.wardrobe('kutuphane', 'kutuphane', 11.42, 9.6, 1); this.at('kutuphane'); this.put(13.0, 12.4, 2, b => P.sofa(b, { w: 0.95, tint: 0x3a4434 }), [[0, 0, 0.95, 0.85, 1]]); this.lamp('kutuphane', 'table', 13.9, 0.775, 10.2, { id: 'kutuphane', color: 0xd8e0a0 }); this.item('n_gazete', 'note', 'kutuphane', 13.05, 0.79, 10.35, { ry: 0.2, s: 1.6 });
    D.books = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.3, 0.22), [0, 1, 2, 3, 4, 5].map(k => new THREE.MeshLambertMaterial({ color: [0x5a1f1c, 0x1f3350, 0x2c4a34, 0x5a4424, 0x3c2436, 0x3a3a3a][i] }))); m.position.set(11.72 + i * 0.15, H + 1.16, 7.56); this.rooms.kutuphane.g.add(m); D.books.push(m); }
    // BODRUM
    this.at('kazan'); this.put(6.05, 12.05, 0, b => P.boiler(b), [[0, 0, 1.25, 1.25]]); this.put(0, 0, 0, b => { P.pipe(b, 6.05, 2.5, 12, 10.6, 2.5, 12); P.pipe(b, 10.6, 2.5, 12, 10.6, 2.5, 16.8); P.pipe(b, 6.3, 2.35, 12, 6.3, 2.35, 16.8, 0.06); P.pipe(b, 10.6, 2.5, 13.5, 10.6, 0, 13.5); P.pipe(b, 5.3, 2.6, 11.3, 5.3, 0, 11.3, 0.06); for (let i = 0; i < 26; i++) b.sph(0.07 + Math.random() * 0.09, 'black', 7.6 + (Math.random() - 0.5) * 0.9, 0.05 + Math.random() * 0.22, 11.5 + Math.random() * 0.5, { tint: 0x121212, seg: 5, seg2: 4 }); }); this.phys.add(0, 7.05, 11.1, 8.1, 12.05, { tall: false });
    this.wardrobe('kazan', 'kazan', 10.6, 14.9, 3, { metal: 1 }); this.at('kazan'); this.put(9.5, 16.7, 2, b => P.shelf(b, 1.8, { kind: 'misc', seed: 22 }), [[0, 0, 1.8, 0.36]]); this.put(5.5, 16.45, 0, b => P.barrel(b), [[0, 0, 0.5, 0.5, 1]]); this.lamp('kazan', 'fire', 6.05, 0.5, 12.72, { id: 'kazan', on: true, color: 0xff5a20, power: 3, dist: 7 }); this.lamp('kazan', 'bulb', 8.2, 2.2, 14.6, { id: 'kazan2', power: 2.2 });
    this.item('n_kayip', 'note', 'kazan', 8.0, 1.5, 16.89, { rx: HALF, s: 1.7 });
    this.at('depo'); this.put(0.75, 11.6, 0, b => { P.crate(b, 0.7); P.crate(b, 0.5, 0.05, 0.7, 0, 0.3); P.crate(b, 0.6, 0.75, 0, 0.05, 0.15); P.crate(b, 0.5, 0, 0, 0.75, 0.2); }, [[0.35, 0.05, 1.5, 0.8], [0, 0.75, 0.6, 0.6]]); this.put(2.4, 16.3, 0, b => P.sheet(b, 1.6, 0.95, 0.9), [[0, 0, 1.7, 1.0, 1]]); this.put(0.8, 16.4, 0, b => P.sheet(b, 0.8, 1.7, 0.8), [[0, 0, 0.9, 0.9]]); this.put(3.6, 11.3, 0, b => P.shelf(b, 1.8, { kind: 'misc', seed: 23 }), [[0, 0, 1.8, 0.36]]); this.wardrobe('depo', 'depo', 4.6, 16.2, 3, { metal: 1 }); this.at('depo');
    this.put(0.12, 14.3, 1, b => { b.ao = false; b.geo(new THREE.BoxGeometry(1.0, 2.0, 0.06), 'door', 0, 1.0, 0.02, { tint: 0x8f8474 }); for (const y of [0.5, 1.15, 1.7]) b.box(1.3, 0.13, 0.05, 'wood', 0, y, 0.085, { tint: 0x5f4428, rz: (y - 1.1) * 0.06 }); b.box(0.34, 0.05, 0.05, 'metal', 0.3, 0.95, 0.12, { tint: 0x777068 }); for (const m of [-1, 1]) b.box(0.1, 2.1, 0.12, 'wood', m * 0.56, 1.05, 0.02, { tint: 0x2c1c12 }); b.box(1.22, 0.1, 0.12, 'wood', 0, 2.1, 0.02, { tint: 0x2c1c12 }); b.ao = true; });
    this.put(2.0, 13.6, 3, b => P.chair(b), [[0, 0, 0.42, 0.42, 1]]); this.item('n_son', 'note', 'depo', 2.0, 0.53, 13.6, { ry: 0.3 }); this.lamp('depo', 'candle', 2.9, 0.02, 14.9, { id: 'depo', on: true }); this.item('bead4', 'bead', 'depo', 3.9, 0.62, 11.38, {});
    for (const [z, t] of [[18.2, ['Sesini çaldı.', 'Yüzünü çaldı.', 'Zamanını çaldı.']], [20, ['Geri verme.', 'Yerine koy.']]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshLambertMaterial({ map: T.wallWriting(t, { color: '#b9ae94' }), transparent: true })); m.position.set(6.115, -H + 1.45, z); m.rotation.y = HALF; this.rooms.gecit.g.add(m); } this.lamp('gecit', 'candle', 7.8, 0.01, 18.6, { id: 'gecit', on: true, h: 0.1 }); this.lamp('gecit', 'candle', 6.25, 0.01, 20.4, { id: 'gecit2', on: true, h: 0.07, power: 1.4 });
    this.at('muhur'); D.peds = [[4.7, 24.8], [9.3, 24.8], [7, 27.1]].map(([x, z]) => { this.at('muhur'); this.put(x, z, 0, b => P.pedestal(b), [[0, 0, 0.55, 0.55, 1]]); return { x, z }; }); this.at('muhur'); for (const [x, z] of [[3.5, 21.5], [10.5, 21.5], [3.5, 27.5], [10.5, 27.5]]) this.put(x, z, 0, b => { b.cyl(0.26, 0.26, 2.8, 'w_tas', 0, 1.4, 0, { seg: 8, uv: 2 }); b.cyl(0.36, 0.3, 0.25, 'w_tas', 0, 0.12, 0, { seg: 8 }); b.cyl(0.3, 0.38, 0.25, 'w_tas', 0, 2.68, 0, { seg: 8 }); }, [[0, 0, 0.6, 0.6]]);
    { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.translate(256, 256); x.strokeStyle = '#c8d4dc'; x.lineWidth = 7; for (const r of [246, 222, 120]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.lineWidth = 4; for (let i = 0; i < 2; i++) { x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * 2.0944 + i * 1.0472 - 1.5708; x.lineTo(Math.cos(a) * 222, Math.sin(a) * 222); } x.stroke(); } x.fillStyle = '#c8d4dc'; for (let i = 0; i < 36; i++) { x.save(); x.rotate(i * 0.1745); x.fillRect(-2, -240, 4, i % 3 ? 7 : 14); x.restore(); } x.beginPath(); x.ellipse(0, 0, 74, 40, 0, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 26, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fill();
      D.circle = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: T.plainTexture(c), transparent: true, depthWrite: false, color: 0x38506a, polygonOffset: true, polygonOffsetFactor: -3 })); D.circle.rotation.x = -HALF; D.circle.position.set(7, -H + 0.015, 24.8); this.rooms.muhur.g.add(D.circle); }
    for (let i = 0; i < 3; i++) this.lamp('muhur', 'candle', [4.7, 9.3, 7][i] + 0.2, 1.0, [24.8, 24.8, 27.1][i] + 0.1, { id: 'muhur' + i, h: 0.16, power: 3.4, color: 0x7fb4ff, dist: 7 }); this.lamp('muhur', 'candle', 7, 0.01, 21.6, { id: 'muhurgiris', on: true, power: 2.4 });
    this.at('muhur'); this.put(7, 24.8, 0, b => { b.cyl(0.34, 0.4, 0.3, 'w_tas', 0, 0.15, 0, { seg: 8 }); }, [[0, 0, 0.6, 0.6, 1]]); this.item('key_front', 'key_front', 'muhur', 7, 0.36, 24.8, { rx: -0.7 }); this.items.key_front.g.visible = false;
    // Son kaçışta holü kapatan kiriş
    D.beam = this.group('hol', 7.5, 0, 8.2, 0); { const b = this.b.into(D.beam, 0); b.ao = false; b.box(3.3, 0.26, 0.24, 'wood', 0, 0.75, 0, { tint: 0x2c1c12, rz: 0.3 }); b.box(3.0, 0.2, 0.2, 'wood', 0.1, 0.9, 0.3, { tint: 0x3a2416, rz: -0.42 }); b.box(1.6, 0.14, 1.0, 'paint', 0.3, 0.1, -0.1, { tint: 0x8d8673, ry: 0.4 }); for (let i = 0; i < 16; i++) b.box(0.15 + Math.random() * 0.25, 0.1, 0.2, 'paint', (Math.random() - 0.5) * 2.7, 0.06 + Math.random() * 0.2, (Math.random() - 0.5) * 1.0, { tint: 0x7c7462, ry: Math.random() * 3, rx: Math.random() }); b.ao = true; b.flush(); } D.beam.visible = false; D.beamCol = this.phys.add(1, 6, 7.9, 9, 8.7, { tall: false }); D.beamCol.on = false;
  }
  // ---- Kare başı --------------------------------------------------------------------------
  setPower(on) { this.power = on; for (const l of this.lamps) if (l.electric || ['yemek', 'muzik'].includes(l.id)) if (!l.dead) l.on = on; }
  visibility(room, onStairs) {
    const vis = new Set(), walk = (r, d) => { if (!r) return; vis.add(r); if (d <= 0) return; for (const k of r.links) if (!vis.has(k.to) && (!k.door || k.door.open || k.door.k > 0.01)) walk(k.to, d - 1); };
    if (room) walk(this.rooms[room.id], 3); if (onStairs) for (const s of onStairs) walk(this.rooms[s], 1); if (vis.has(this.rooms.hol)) vis.add(this.rooms.usthol); if (vis.has(this.rooms.usthol)) vis.add(this.rooms.hol);
    for (const id in this.rooms) { const r = this.rooms[id]; r.g.visible = vis.has(r); } for (const f of this.frames) f.g.visible = f.rooms.some(r => r && vis.has(r)); this.stairs.visible = vis.has(this.rooms.hol) || vis.has(this.rooms.kazan); this.vis = vis;
  }
  update(dt, t, pl, danger) {
    for (const d of this.doors.values()) { const goal = d.open ? 1 : 0; if (d.k !== goal) { const sp = d.def.kind === 'iron' || d.def.kind === 'secret' ? 0.8 : 2.4; d.k = goal > d.k ? Math.min(1, d.k + dt * sp) : Math.max(0, d.k - dt * sp * 1.5); const e = d.k * d.k * (3 - 2 * d.k); d.g.rotation.y = d.closed + d.dir * e * 1.75; } }
    // Işık havuzu: oyuncuya en yakın yanan lambalar gerçek ışık alır
    const scored = []; for (const l of this.lamps) { const f = l.flame ? 0.82 + 0.13 * Math.sin(t * 9 + l.seed) + 0.09 * Math.sin(t * 23.7 + l.seed * 3) : 1; let k = l.on ? f : 0; if (l.on && l.electric) { const n = Math.sin(t * 13 + l.seed * 7) * Math.sin(t * 31 + l.seed); if (danger > 0.25 && n > 0.75 - danger * 0.9) k *= 0.12; else if (n > 0.96) k *= 0.4; } else if (l.on && danger > 0.5) k *= 0.55 + 0.45 * Math.sin(t * 40 + l.seed); l.k = lerp(l.k, k, Math.min(1, dt * 18)); if (l.shade) l.shade.material.color.copy(l.color).multiplyScalar(0.03 + l.k * 0.95); if (l.sprite) { l.sprite.material.opacity = 0.75 * l.k; l.core.material.opacity = l.k; const s = 1 + 0.12 * Math.sin(t * 17 + l.seed); l.sprite.scale.y = (l.type === 'fire' ? 0.5 : 0.17) * s; }
      if (l.k > 0.02 && l.power > 0.5 && this.rooms[l.room].g.visible) { const d = Math.hypot(l.x - pl.x, l.z - pl.z) + Math.abs(l.y - pl.y) * 1.3; if (d < 13) scored.push([d, l]); } } scored.sort((a, b) => a[0] - b[0]);
    const want = scored.slice(0, this.pool.length).map(s => s[1]); for (const s of this.pool) { if (s.lamp && !want.includes(s.lamp)) { s.k -= dt * 5; if (s.k <= 0) { s.lamp = null; s.k = 0; } } } for (const l of want) if (!this.pool.some(s => s.lamp === l)) { const s = this.pool.find(q => !q.lamp); if (s) { s.lamp = l; s.k = 0; s.p.position.set(l.x, l.y, l.z); s.p.color.copy(l.color); s.p.distance = l.dist; } } for (const s of this.pool) { if (s.lamp && want.includes(s.lamp)) s.k = Math.min(1, s.k + dt * 5); s.p.intensity = s.lamp ? s.lamp.k * s.lamp.power * s.k : 0; }
  }
}
