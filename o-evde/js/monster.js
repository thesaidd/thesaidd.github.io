// O. Modeli, hareketi ve aklı.
import * as THREE from '../vendor/three.module.min.js';
import { faceTexture, hairTexture, gownTexture, rng, plainTexture } from './textures.js';
import { groundY, baseY, roomAt, stairAt } from './layout.js';
import { Physics } from './physics.js';

const lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
const turn = (a, b, m) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return a + Math.max(-m, Math.min(m, d)); };

function buildBody(low) {
  const r = rng(7), M = (o) => low ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ roughness: 0.82, ...o });
  const skin = M({ color: 0x5f574b }), dark = M({ color: 0x0b0908, side: THREE.DoubleSide }), cloth = M({ map: plainTexture(gownTexture()), color: 0xd8d4cc, side: THREE.DoubleSide }), hairM = M({ map: plainTexture(hairTexture()), color: 0x8c8782, alphaTest: 0.35, side: THREE.DoubleSide });
  const faceC = faceTexture(), faceT = plainTexture(faceC), face = M({ map: faceT, emissive: 0xffffff, emissiveMap: faceT, emissiveIntensity: 0.07 });
  const root = new THREE.Group(), J = {}; const joint = (n, p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); J[n] = g; return g; };
  const limb = (p, l, r0, r1, mat = skin) => { const g = new THREE.CylinderGeometry(r0, r1, l, 9, 5), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + (r() - 0.5) * 0.16; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.y = -l / 2; m.castShadow = true; p.add(m); const s = new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.12, 9, 7), mat); s.castShadow = true; p.add(s); return m; };
  const hips = joint('hips', root, 0, 1.18, 0), spine = joint('spine', hips, 0, 0.05, 0), chest = joint('chest', spine, 0, 0.42, 0), neck = joint('neck', chest, 0, 0.2, 0.02), head = joint('head', neck, 0, 0.17, 0.03);
  for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; const t = joint('th' + n, hips, s * 0.1, 0, 0); limb(t, 0.58, 0.058, 0.04); const k = joint('sh' + n, t, 0, -0.58, 0); limb(k, 0.58, 0.042, 0.028); const f = joint('ft' + n, k, 0, -0.58, 0); const fm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.24), skin); fm.position.set(0, -0.005, 0.07); fm.castShadow = true; f.add(fm);
    const a = joint('ar' + n, chest, s * 0.19, 0.12, 0); limb(a, 0.56, 0.04, 0.027); const e = joint('el' + n, a, 0, -0.56, 0); limb(e, 0.6, 0.029, 0.02); const h = joint('hn' + n, e, 0, -0.6, 0); const pm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), skin); pm.scale.set(1, 1.5, 0.55); pm.position.y = -0.04; h.add(pm); for (let i = 0; i < 4; i++) { const fg = new THREE.Group(); fg.position.set((i - 1.5) * 0.018, -0.08, 0); fg.rotation.set(-0.18, 0, (i - 1.5) * 0.12); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.004, 0.19, 5), skin); b.position.y = -0.09; b.castShadow = true; fg.add(b); h.add(fg); } }
  const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.22, 8), skin); nk.position.y = 0.06; neck.add(nk);
  const tor = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), cloth); tor.scale.set(1.12, 1.25, 0.72); chest.add(tor); tor.castShadow = true;
  // yırtık gecelik
  { const g = new THREE.CylinderGeometry(0.15, 0.36, 1.2, 26, 9, true), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), q = (0.6 - y) / 1.2, an = Math.atan2(a.getZ(i), a.getX(i)), w = 1 + Math.sin(an * 7) * 0.1 * q + Math.sin(an * 13 + 2) * 0.05 * q; a.setX(i, a.getX(i) * w * (1 - 0.1 * Math.sin(q * 3.1))); a.setZ(i, a.getZ(i) * w * (0.72 + 0.28 * q)); if (q > 0.98) a.setY(i, y - Math.abs(Math.sin(an * 9)) * 0.16 - r() * 0.13 + 0.06); } g.computeVertexNormals(); const m = new THREE.Mesh(g, cloth); m.position.y = -0.06; m.castShadow = true; const d = joint('dress', spine, 0, 0, 0); d.add(m); }
  // yüz
  { const g = new THREE.PlaneGeometry(0.215, 0.335, 14, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.max(0, 1 - (x / 0.115) ** 2 - (y / 0.178) ** 2); a.setZ(i, 0.115 * Math.sqrt(q)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, face); m.position.set(0, 0.04, 0.012); head.add(m); J.faceMat = face; const sk = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), dark); sk.scale.set(0.97, 1.42, 1); sk.position.set(0, 0.05, -0.016); sk.castShadow = true; head.add(sk); J.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8f2ff, fog: false })); e.position.set(s * 0.026, 0.066, 0.118); head.add(e); J.eyes.push(e); } }
  // saç
  { const p = [], n = [], uv = [], idx = []; for (let i = 0; i < 210; i++) { const a = r() * Math.PI * 2, fr = Math.sin(a), side = Math.abs(Math.cos(a)); if (fr > 0.2 && side < 0.72 && r() < 0.9) continue; const front = fr > 0.2, len = 0.42 + r() * 0.62, w = front ? 0.009 + r() * 0.01 : 0.017 + r() * 0.02, rx = 0.121 + r() * 0.024, ca = Math.cos(a), sa = Math.sin(a), tx = -sa * w, tz = ca * w, o = (r() - 0.5) * 0.03; const pts = [[ca * 0.02, 0.226 + r() * 0.008, sa * 0.02 - 0.02], [ca * rx * 0.72, 0.192, sa * rx * 0.78 - 0.014], [ca * rx * 1.0, 0.07, sa * rx * 1.06 - 0.006], [ca * rx * 1.06 + o, -0.13, sa * rx * 1.02], [ca * rx * (1 + r() * 0.25) + o * 2, -len * 0.7, sa * rx * 0.95 + o], [ca * rx * (1 + r() * 0.3) + o * 3, -len, sa * rx * 0.9 + o * 2]]; const s = p.length / 3, u0 = r() * 0.5, u1 = u0 + (front ? 0.25 : 0.5); pts.forEach((q, k) => { p.push(q[0] - tx, q[1], q[2] - tz, q[0] + tx, q[1], q[2] + tz); n.push(ca * 0.8, 0.3, sa * 0.8, ca, 0.3, sa); uv.push(u0, 1 - k / 5, u1, 1 - k / 5); if (k) idx.push(s + k * 2 - 2, s + k * 2 - 1, s + k * 2, s + k * 2 - 1, s + k * 2 + 1, s + k * 2); }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, hairM); m.castShadow = true; head.add(m); J.hair = m; }
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return { root, J, faceCanvas: faceC };
}

export const DIFF = {
  kolay: { name: 'Hikâye', walk: 1.05, hunt: 1.7, chase: 2.75, fin: 0.9, see: 0.72, hear: 0.7, rest: 1.7, detect: 1.1 },
  normal: { name: 'Gerçek', walk: 1.25, hunt: 2.0, chase: 3.3, fin: 0.9, see: 1, hear: 1, rest: 1, detect: 1.9 },
  zor: { name: 'Kâbus', walk: 1.5, hunt: 2.5, chase: 3.8, fin: 0.96, see: 1.25, hear: 1.35, rest: 0.55, detect: 3 },
};

export class Monster {
  constructor(game, low) {
    this.g = game; const b = buildBody(low); this.root = b.root; this.J = b.J; this.faceCanvas = b.faceCanvas; game.scene.add(this.root); this.root.visible = false;
    Object.assign(this, { l: 1, x: 7.5, z: 5, yaw: 0, state: 'off', path: null, pi: 0, aware: 0, timer: 0, phase: 0, pt: 0, lost: 0, rep: 0, door: null, wait: 0, tw: { t: 0, x: 0, y: 0, z: 0 }, speed: 0, rest: 0, clicks: 2, script: null, sawHide: false, rageT: 0, active: false });
  }
  get on() { return this.state !== 'off'; }
  place(l, x, z, yaw = this.yaw) { this.l = l; this.x = x; this.z = z; this.yaw = yaw; this.path = null; this.door = null; this.sync(); }
  sync() { this.root.position.set(this.x, groundY(this.l, this.x, this.z), this.z); this.root.rotation.y = this.yaw; }
  go(l, x, z, speed) { const p = this.g.phys.path(this.l, this.x, this.z, l, x, z); this.path = p; this.pi = 1; this.speed = speed; this.target = { l, x, z }; return !!p; }
  sleep(sec) { this.state = 'off'; this.rest = sec * this.g.diff.rest; this.root.visible = false; this.aware = 0; this.path = null; this.script = null; }
  vanish(sec = 30) { this.sleep(sec); }
  dist() { const p = this.g.player; return Math.hypot(this.x - p.x, this.z - p.z) + Math.abs(this.l - p.l) * 4; }
  canSee() {
    const g = this.g, p = g.player; if (p.hidden || g.cine) return 0; const d = Math.hypot(this.x - p.x, this.z - p.z); let max = (p.flash ? 11 : p.crouch ? 4.2 : 6.8) * g.diff.see; if (g.world.lamps.some(l => l.on && l.k > 0.3 && l.room === p.room?.id)) max += 1.5; if (d > max) return 0;
    const f = ((p.x - this.x) * Math.sin(this.yaw) + (p.z - this.z) * Math.cos(this.yaw)) / (d || 1); if (f < 0.25 && d > 1.5) return 0; if (!g.phys.sees(this.l, this.x, this.z, p.l, p.x, p.z)) return 0; return 0.25 + (1 - d / max);
  }
  hear(l, x, z, radius) {
    if (!this.on || this.script || this.state === 'chase' || this.state === 'sniff') return; const d = Math.hypot(this.x - x, this.z - z) + Math.abs(this.l - l) * 4.5; if (d > radius * this.g.diff.hear) return; if (this.state === 'investigate' && this.timer > 0 && d > 4) return;
    this.state = 'investigate'; this.timer = 0; this.go(l, x + rand(-0.5, 0.5), z + rand(-0.5, 0.5), this.g.diff.hunt); this.g.audio.croak(this, 0.6);
  }
  chase() { if (this.state === 'chase') return; this.state = 'chase'; this.lost = 0; this.rep = 0; this.aware = 1; this.chaseT = 0; this.g.audio.shriek(this, 0.55); this.g.stats.chases++; this.g.onChase(); }
  farWaypoint(min = 0) { const p = this.g.player; let best = null, bs = -1; for (const w of this.g.phys.way) { if (!this.allowed(w)) continue; const d = Math.hypot(w.x - p.x, w.z - p.z) + Math.abs(w.l - p.l) * 6; if (d < min) continue; const s = d + Math.random() * 6; if (s > bs) { bs = s; best = w; } } return best; }
  allowed(w) { const g = this.g; if (w.l === 0 && !g.world.doors.get('bodrum').open && g.player.l !== 0) return false; const r = roomAt(w.l, w.x, w.z); if (r && (r.id === 'muhur' || r.id === 'gecit')) return g.world.doors.get('demir').open; if (r?.id === 'gizli') return false; return true; }
  spawn() {
    const g = this.g, p = g.player, c = g.phys.way.filter(w => this.allowed(w) && w.l === p.l || Math.abs(w.l - p.l) === 1 && this.allowed(w)).map(w => { const path = g.phys.path(w.l, w.x, w.z, p.l, p.x, p.z); return { w, d: path ? Physics.len(path) : -1 }; }).filter(o => o.d > 9 && !g.phys.sees(o.w.l, o.w.x, o.w.z, p.l, p.x, p.z)).sort((a, b) => a.d - b.d); if (!c.length) { this.rest = 5; return; }
    const o = c[Math.min(c.length - 1, Math.random() * 4 | 0)].w; this.place(o.l, o.x, o.z, Math.random() * 6); this.state = 'patrol'; this.aware = 0; this.nextPatrol(); this.hunts = 0; g.audio.distantThump();
  }
  nextPatrol() {
    const g = this.g, p = g.player; let w = null; this.hunts = (this.hunts || 0) + 1; if (this.hunts > 7) { this.leave(); return; }
    const c = g.phys.way.filter(q => this.allowed(q) && !(Math.hypot(q.x - this.x, q.z - this.z) < 1.5 && q.l === this.l)).map(q => { const d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.l - p.l) * 7; return [Math.abs(d - (this.hunts % 3 === 0 ? 2.5 : 7)) + Math.random() * 7, q]; }).sort((a, b) => a[0] - b[0]); for (const [, q] of c.slice(0, 4)) if (this.go(q.l, q.x, q.z, g.diff.walk)) { w = q; break; } if (!w) this.leave(); this.state = w ? 'patrol' : this.state; this.timer = 0;
  }
  leave() { const w = this.farWaypoint(8); this.state = 'leave'; if (!w || !this.go(w.l, w.x, w.z, this.g.diff.hunt)) this.sleep(rand(16, 28)); }
  // Sahne: verilen noktaya yürü, sonra geri çağır
  walkScript(l, x, z, speed, done) { this.root.visible = true; this.state = 'script'; this.script = done || (() => { }); if (!this.go(l, x, z, speed)) { const f = this.script; this.script = null; f(); } }

  update(dt, t) {
    const g = this.g, p = g.player; this.danger = 0;
    if (!this.on) { if (this.active && !g.cine && !g.finale) { this.rest -= dt; if (this.rest <= 0) this.spawn(); } return; }
    this.root.visible = true; const d = this.dist(); let mv = 0;
    // --- algı ---
    if (this.state !== 'script' && this.state !== 'frozen') {
      const s = this.canSee(); if (s > 0) { this.aware = Math.min(1, this.aware + s * g.diff.detect * dt * (d < 2.5 ? 2.5 : 1)); this.lost = 0; this.last = { l: p.l, x: p.x, z: p.z }; } else this.aware = Math.max(0, this.aware - dt * (this.state === 'chase' ? 0 : 0.28));
      if (this.aware >= 1 && this.state !== 'chase' && s > 0) this.chase(); else if (this.aware > 0.45 && this.state === 'patrol' && this.last) { this.state = 'investigate'; this.timer = 0; this.go(this.last.l, this.last.x, this.last.z, g.diff.hunt); g.audio.croak(this, 0.7); }
      if (!p.hidden && !g.cine && p.l === this.l && Math.hypot(this.x - p.x, this.z - p.z) < 0.85 && g.phys.segClear(this.l, this.x, this.z, p.x, p.z, false)) { g.caught(); return; }
    }
    // --- davranış ---
    if (this.state === 'chase') {
      this.chaseT += dt; this.lost += dt; this.rep -= dt; const sp = g.finale ? g.diff.chase * g.diff.fin * (g.holdT > 0 ? 0.5 : d > 9 ? 1.25 : d < 2.6 ? 0.78 : d < 4.5 ? 0.88 : 1) : g.diff.chase * (this.chaseT > 16 ? 0.9 : 1);
      if (p.hidden) { if (this.sawHide || this.lost < 0.8) { this.sawHide = true; if (this.rep <= 0) { this.rep = 0.4; this.go(p.hidden.l, p.hidden.ox, p.hidden.oz, sp); } if (Math.hypot(this.x - p.hidden.ox, this.z - p.hidden.oz) < 0.5 && this.l === p.l) { g.caught(true); return; } } else if (this.lost > 1.2) this.toSearch(); }
      else if (this.rep <= 0) { this.rep = 0.25; const tg = this.lost < 2.2 || g.finale ? p : this.last; if (!this.go(tg.l, tg.x, tg.z, sp)) { if (g.finale) { this.path = null; } else this.toSearch(); } }
      if (this.lost > 4.2 && !p.hidden && !g.finale) this.toSearch(); this.speed = sp; this.danger = 1;
    } else if (this.state === 'patrol') { if (!this.path) { this.timer += dt; if (this.timer > 1.6) this.nextPatrol(); } }
    else if (this.state === 'investigate') { if (!this.path) { this.timer += dt; this.yaw += Math.sin(t * 1.7) * dt * 1.4; if (this.timer > 2.6) { if (p.hidden && p.l === this.l && Math.hypot(p.x - this.x, p.z - this.z) < 5 && Math.random() < 0.6) this.sniff(); else this.nextPatrol(); } } }
    else if (this.state === 'search') {
      this.searchT -= dt; if (!this.path) { this.timer += dt; this.yaw += Math.sin(t * 2.1) * dt * 1.8; if (this.timer > 1.1) { this.timer = 0; if (p.hidden && p.l === this.l && !this.sniffed && Math.hypot(p.x - this.x, p.z - this.z) < 7) this.sniff(); else if (this.searchT <= 0) this.leave(); else { const o = this.last || this, a = Math.random() * 6.3, q = rand(1, 3.2); this.go(o.l, o.x + Math.cos(a) * q, o.z + Math.sin(a) * q, g.diff.hunt); } } }
    } else if (this.state === 'sniff') {
      const h = p.hidden; if (!h) { this.state = 'search'; this.searchT = 6; this.last = { l: p.l, x: p.x, z: p.z }; }
      else if (!this.path) { this.yaw = turn(this.yaw, Math.atan2(h.x - this.x, h.z - this.z), dt * 3); this.timer += dt; g.sniffing = true; if (this.timer > 0.7) { if (!p.holding) { this.heard = (this.heard || 0) + dt; if (this.heard > 0.9) { g.caught(true); return; } } else this.heard = Math.max(0, (this.heard || 0) - dt * 0.5); } if (this.timer > this.sniffT) { this.sniffed = true; this.leave(); g.say('…Gitti mi?', 2.5); } } this.danger = 0.95;
    } else if (this.state === 'leave') { if (!this.path) this.sleep(rand(14, 30)); }
    else if (this.state === 'script') { if (!this.path) { const f = this.script; this.script = null; if (this.state === 'script') this.state = 'frozen'; f && f(); } }
    // --- yürüme ---
    if (this.path && this.wait > 0) this.wait -= dt;
    else if (this.path) {
      const n = this.path[this.pi]; if (!n) this.path = null; else {
        const id = n.door || this.path[this.pi - 1]?.door, dr = id && g.world.doors.get(id);
        if (dr && !dr.open && !(this.l === 1 && id === 'bodrum' && stairAt(1, this.x, this.z))) { if (dr.locked || dr.bolted) { this.path = null; } else { g.world.setDoor(id, true, this.x, this.z); g.audio.door(dr, 'open', this.state === 'chase'); this.wait = this.state === 'chase' ? 0.38 : 0.75; } }
        else { const dx = n.x - this.x, dz = n.z - this.z, q = Math.hypot(dx, dz), st = this.speed * dt; if (q <= st + 0.02) { this.x = n.x; this.z = n.z; this.l = n.l; this.pi++; if (this.pi >= this.path.length) this.path = null; } else { const px = this.x, pz = this.z; this.x += dx / q * st; this.z += dz / q * st; this.l = g.phys.layerAfter(this.l, px, pz, this.x, this.z); } mv = this.speed; this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * (this.state === 'chase' ? 9 : 5)); }
      }
    }
    if (this.state !== 'chase') this.danger = Math.max(this.danger, Math.max(0, 1 - d / 9) * 0.85);
    this.sync(); this.pose(dt, t, mv); this.clicks -= dt; if (this.clicks <= 0) { this.clicks = this.state === 'chase' ? rand(0.8, 1.8) : rand(2.5, 6); g.audio.croak(this, this.state === 'chase' ? 1 : 0.55); }
  }
  toSearch() { this.state = 'search'; this.searchT = rand(7, 11); this.timer = 0; this.sniffed = false; this.aware = 0.5; const q = this.last || this.g.player; this.go(q.l, q.x, q.z, this.g.diff.hunt); }
  sniff() { const h = this.g.player.hidden; this.state = 'sniff'; this.timer = 0; this.heard = 0; this.sniffT = rand(3.2, 4.8); if (!this.go(h.l, h.ox + h.fx * 0.34, h.oz + h.fz * 0.34, this.g.diff.walk) && !this.go(h.l, h.ox, h.oz, this.g.diff.walk)) this.leave(); }
  // Kesik kesik, kare atlayan bir yürüyüş: poz saniyede ~13 kez güncellenir
  pose(dt, t, mv) {
    const J = this.J, prev = this.phase; this.phase += mv * dt * 2.15; const s0 = Math.floor(prev / Math.PI), s1 = Math.floor(this.phase / Math.PI); if (s1 !== s0) this.g.audio.monsterStep(this, mv > 2.4); this.pt -= dt; if (this.pt > 0) return; this.pt = this.state === 'chase' ? 0.05 : 0.075;
    const ph = this.phase, run = this.state === 'chase' ? 1 : 0, w = mv > 0.05 ? 1 : 0, A = w * (0.42 + run * 0.28), R = () => (Math.random() - 0.5); this.tw.t -= 0.08; if (this.tw.t <= 0) { this.tw.t = rand(0.15, run ? 0.5 : 1.9); const k = Math.random() < 0.4 ? 1 : 0.25; this.tw.x = R() * 0.7 * k; this.tw.y = R() * 1.5 * k; this.tw.z = R() * 1.7 * k; }
    for (const [n, o] of [['L', 0], ['R', Math.PI]]) { const s = Math.sin(ph + o), c = Math.cos(ph + o); J['th' + n].rotation.x = -s * A - run * 0.18; J['sh' + n].rotation.x = Math.max(0, c) * A * 1.5 + 0.08 + run * 0.25; J['ft' + n].rotation.x = 0.1 - J['sh' + n].rotation.x * 0.3; const ar = J['ar' + n], el = J['el' + n]; if (run) { ar.rotation.set(-1.35 + s * 0.35 + R() * 0.12, 0, (n === 'L' ? -1 : 1) * 0.28); el.rotation.x = -0.35 + c * 0.3; } else { ar.rotation.set(s * A * 0.4 + 0.1, 0, (n === 'L' ? -1 : 1) * (0.1 + 0.03 * Math.sin(t))); el.rotation.x = -0.22 + R() * 0.03; } J['hn' + n].rotation.x = R() * 0.25 - run * 0.5; }
    J.hips.position.y = 1.18 - Math.abs(Math.sin(ph)) * 0.05 * w - run * 0.1; J.spine.rotation.set(0.14 + run * 0.34, Math.sin(ph) * 0.1 * w, Math.sin(ph) * 0.05 * w + R() * 0.02); J.chest.rotation.set(0.24 + run * 0.1, -Math.sin(ph) * 0.14 * w, 0); J.neck.rotation.x = -0.12 - run * 0.22; J.head.rotation.set(-0.12 - run * 0.22 + this.tw.x * 0.5, this.tw.y * 0.5, this.tw.z * 0.6); J.dress.rotation.set(-0.1 - run * 0.2 + Math.sin(ph * 2) * 0.04, 0, Math.sin(ph) * 0.06); J.hair.rotation.z = -this.tw.z * 0.22;
    // Dolabın önünde: eğilir, yüzünü panjura dayar, koklar
    const lean = this.state === 'sniff' && !this.path; this.ln = lerp(this.ln || 0, lean ? 1 : 0, lean ? 0.12 : 0.3); J.faceMat.emissiveIntensity = 0.07 + this.ln * 0.2; if (this.ln > 0.02) { const k = this.ln, sn = Math.sin(t * 7) * 0.5 + Math.sin(t * 11.3) * 0.5; J.hips.position.y -= 0.57 * k; J.hips.position.x = Math.sin(t * 0.7) * 0.11 * k; J.spine.rotation.x += 0.34 * k; J.neck.rotation.x -= 0.34 * k; J.head.rotation.set(-0.12 - 0.12 * k + sn * 0.04, Math.sin(t * 0.9) * 0.3 * k, Math.sin(t * 0.63) * 0.5 * k); for (const n of ['L', 'R']) { J['th' + n].rotation.x = -1.15 * k; J['sh' + n].rotation.x = 2.0 * k; J['ar' + n].rotation.set(-1.25 * k, 0, (n === 'L' ? -1 : 1) * 0.5 * k); J['el' + n].rotation.x = -0.5 * k; } }
  }
}
