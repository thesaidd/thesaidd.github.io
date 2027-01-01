// Oyuncu: yürüme, koşma, eğilme, saklanma, fener.
import * as THREE from '../vendor/three.module.min.js';
import { groundY, roomAt, stairAt } from './layout.js';

const lerp = (a, b, t) => a + (b - a) * t;
export class Player {
  constructor(game) { this.g = game; Object.assign(this, { l: 1, x: 7.5, z: 12.2, y: 0, yaw: 0, pitch: 0, eye: 1.6, crouch: false, stam: 1, tired: false, hidden: null, flash: false, breath: 1, holding: false, bob: 0, room: null, moving: 0, lean: 0, kick: 0 }); this.v = new THREE.Vector2(); this.cam = game.camera; this.fq = new THREE.Quaternion(); }
  set(l, x, z, yaw) { Object.assign(this, { l, x, z, yaw, pitch: 0, hidden: null }); this.y = groundY(l, x, z); this.v.set(0, 0); this.apply(0); }
  enter(h) { this.hidden = h; this.crouch = false; this.back = { x: h.ox, z: h.oz }; this.x = h.x + h.fx * 0.37; this.z = h.z + h.fz * 0.37; this.yaw = h.yaw; this.pitch = 0; this.v.set(0, 0); this.flash0 = this.flash; this.setFlash(false); }
  exit() { const h = this.hidden; if (!h) return; this.hidden = null; this.holding = false; this.x = h.ox; this.z = h.oz; if (this.flash0) this.setFlash(true); }
  setFlash(on) { if (on && !this.g.S.has('flash')) return; this.flash = on; }
  update(dt, inp) {
    const g = this.g, s = g.settings; const k = s.sens; this.yaw -= inp.lx * k; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - inp.ly * k * (s.invert ? -1 : 1)));
    if (this.hidden) { const h = this.hidden; let d = ((this.yaw - h.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; d = Math.max(-0.75, Math.min(0.75, d)); this.yaw = h.yaw + d; this.pitch = Math.max(-0.5, Math.min(0.5, this.pitch)); const want = inp.hold && !this.winded; if (want && this.breath > 0) { this.holding = true; this.breath = Math.max(0, this.breath - dt / 7.5); if (this.breath <= 0) { this.winded = true; g.audio.gasp(); } } else { this.holding = false; this.breath = Math.min(1, this.breath + dt / 4); if (this.winded && this.breath > 0.3) this.winded = false; } this.moving = 0; this.eye = lerp(this.eye, 1.45, dt * 8); this.stam = Math.min(1, this.stam + dt * 0.2); this.apply(dt); return; }
    let mx = inp.mx, mz = inp.my; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; } const moving = Math.min(1, m);
    let run = inp.run && moving > 0.3 && !this.tired && mz > -0.3; if (run && this.crouch) this.crouch = false; if (run) { if (!g.finale) this.stam -= dt / 7.5; if (this.stam <= 0) { this.stam = 0; this.tired = true; g.audio.gasp(); } } else { this.stam = Math.min(1, this.stam + dt * (moving > 0.1 ? 0.13 : 0.22)); if (this.tired && this.stam > 0.35) this.tired = false; }
    const sp = (this.crouch ? 1.15 : run ? 3.95 : 2.25) * (this.tired && !this.crouch ? 0.85 : 1), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); const tx = (mx * cs - mz * sn) * sp, tz = (-mx * sn - mz * cs) * sp; const a = Math.min(1, dt * (moving > 0.05 ? 10 : 13)); this.v.x = lerp(this.v.x, tx, a); this.v.y = lerp(this.v.y, tz, a);
    const dist = Math.hypot(this.v.x, this.v.y) * dt, n = Math.max(1, Math.ceil(dist / 0.08)); for (let i = 0; i < n; i++) { const px = this.x, pz = this.z; let [nx, nz] = g.phys.move(this.l, px, pz, px + this.v.x * dt / n, pz + this.v.y * dt / n, 0.25); if (g.gate && g.gate(this.l, nx, nz)) { nx = px; nz = pz; } const nl = g.phys.layerAfter(this.l, px, pz, nx, nz); this.x = nx; this.z = nz; if (nl !== this.l) this.l = nl; }
    const real = Math.hypot(this.v.x, this.v.y); this.moving = real; this.running = run && real > 2.5; const pb = this.bob; this.bob += real * dt * (run ? 1.75 : this.crouch ? 2.2 : 2.05); if (Math.floor(pb / Math.PI) !== Math.floor(this.bob / Math.PI) && real > 0.4) { const kind = stairAt(this.l, this.x, this.z) ? 'wood' : this.room?.step || 'wood'; g.audio.step(kind, this.crouch ? 0.22 : run ? 1 : 0.55); g.noise(this.l, this.x, this.z, this.crouch ? 0.8 : run ? 7.5 : 3.1); }
    this.eye = lerp(this.eye, this.crouch ? 0.92 : 1.6, Math.min(1, dt * 9)); this.room = roomAt(this.l, this.x, this.z) || (stairAt(this.l, this.x, this.z) ? null : this.room); this.onStair = !!stairAt(this.l, this.x, this.z); this.apply(dt);
  }
  apply(dt) {
    const gy = groundY(this.l, this.x, this.z); this.y = dt ? lerp(this.y, gy, Math.min(1, dt * 16)) : gy; const amp = Math.min(1, this.moving / 2.2) * (this.g.settings.bob ? 1 : 0), c = this.cam; c.position.set(this.x, this.y + this.eye + Math.sin(this.bob * 2) * 0.022 * amp, this.z); const sh = this.g.shake, r = () => (Math.random() - 0.5) * sh; c.rotation.set(this.pitch + r() * 0.05, this.yaw + Math.sin(this.bob) * 0.004 * amp + r() * 0.05, Math.sin(this.bob) * 0.006 * amp + r() * 0.06, 'YXZ');
    if (sh > 0) c.position.y += r() * 0.05;
  }
}
