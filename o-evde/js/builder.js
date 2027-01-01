// Parçaları malzemeye göre tek ağda toplayan küçük geometri üretici.
import * as THREE from '../vendor/three.module.min.js';

const V = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color(), NM = new THREE.Matrix3(), L = new THREE.Matrix4();
const E = new THREE.Euler(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();

export class Builder {
  constructor(mats) { this.mats = mats; this.m = new THREE.Matrix4(); this.stack = []; this.buckets = new Map(); this.parent = null; this.base = 0; this.ao = true; }
  into(parent, base = 0) { this.parent = parent; this.base = base; return this; }
  push(x, y, z, ry = 0) { this.stack.push(this.m.clone()); E.set(0, ry, 0); Q.setFromEuler(E); L.compose(P.set(x, y, z), Q, S1); this.m.multiply(L); return this; }
  pop() { this.m.copy(this.stack.pop()); return this; }
  bucket(mat) {
    let pm = this.buckets.get(this.parent); if (!pm) this.buckets.set(this.parent, pm = new Map());
    let b = pm.get(mat); if (!b) pm.set(mat, b = { p: [], n: [], u: [], c: [], i: [] });
    return b;
  }
  geo(g, mat, x = 0, y = 0, z = 0, o = {}) {
    const b = this.bucket(mat), start = b.p.length / 3;
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E);
    L.compose(P.set(x, y, z), Q, S1); L.premultiply(this.m); NM.getNormalMatrix(L);
    C.set(o.tint === undefined ? 0xffffff : o.tint);
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, us = o.uv || 1;
    for (let i = 0; i < pa.count; i++) {
      V.fromBufferAttribute(pa, i).applyMatrix4(L); N.fromBufferAttribute(na, i).applyMatrix3(NM).normalize();
      b.p.push(V.x, V.y, V.z); b.n.push(N.x, N.y, N.z); b.u.push(ua ? ua.getX(i) * us : 0, ua ? ua.getY(i) * us : 0);
      const k = this.ao && !o.noao ? 0.55 + 0.45 * Math.min(1, Math.max(0, (V.y - this.base) / 0.55)) : 1;
      b.c.push(C.r * k, C.g * k, C.b * k);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(start + g.index.getX(i)); else for (let i = 0; i < pa.count; i++) b.i.push(start + i);
    g.dispose(); return this;
  }
  box(w, h, d, mat, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], s = o.uvm || 1;
    for (let f = 0; f < 6; f++) {
      const [a, b] = dims[f], swap = a > b;
      for (let k = f * 4; k < f * 4 + 4; k++) { const uu = u.getX(k) * a / s, vv = u.getY(k) * b / s; if (swap) u.setXY(k, vv + x * 0.37, uu + z * 0.21); else u.setXY(k, uu + x * 0.37, vv + z * 0.21); }
    }
    return this.geo(g, mat, x, y, z, o);
  }
  // Yumuşak köşeli kutu: minder, yatak, yastık
  soft(w, h, d, mat, x, y, z, o = {}) {
    const seg = 4, g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, r = Math.min(w, h, d) * (o.r || 0.45), v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      q.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
      v.sub(q); if (v.lengthSq() > 0) v.normalize().multiplyScalar(r); v.add(q); p.setXYZ(i, v.x, v.y, v.z);
    }
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(w, d) * 1.4, u.getY(i) * Math.max(h, d) * 1.4);
    g.computeVertexNormals(); return this.geo(g, mat, x, y, z, o);
  }
  cyl(rt, rb, h, mat, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, o.seg || 14, 1, !!o.open), mat, x, y, z, o); }
  sph(r, mat, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10); if (o.s) g.scale(...o.s); return this.geo(g, mat, x, y, z, o); }
  tor(r, t, mat, x, y, z, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, 8, o.seg || 22, o.arc || Math.PI * 2), mat, x, y, z, o); }
  lathe(pts, mat, x, y, z, o = {}) { return this.geo(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 18), mat, x, y, z, o); }
  plane(w, h, mat, x, y, z, o = {}) { return this.geo(new THREE.PlaneGeometry(w, h), mat, x, y, z, o); }
  shadow(w, d, x = 0, z = 0) { const g = new THREE.PlaneGeometry(w + 0.5, d + 0.5); return this.geo(g, 'shadow', x, 0.012, z, { rx: -Math.PI / 2, noao: true }); }
  // Serbest dörtgen ızgarası: köşeler ve köşe ışığı doğrudan verilir
  quad(mat, pts, n, uvs, cols) { const b = this.bucket(mat), s = b.p.length / 3; for (let i = 0; i < 4; i++) { V.fromArray(pts[i]).applyMatrix4(this.m); b.p.push(V.x, V.y, V.z); b.n.push(...n); b.u.push(...uvs[i]); const c = cols ? cols[i] : 1; b.c.push(c, c, c); } b.i.push(s, s + 1, s + 2, s, s + 2, s + 3); return this; }
  flush(opts = {}) {
    for (const [parent, pm] of this.buckets) for (const [name, b] of pm) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, this.mats.get(name)); m.userData.mat = name;
      const lit = this.mats.isLit(name); m.castShadow = lit && opts.cast !== false; m.receiveShadow = lit; if (name === 'shadow' || name === 'moon' || name === 'shaft') m.renderOrder = 1;
      m.matrixAutoUpdate = true; parent.add(m);
    }
    this.buckets.clear(); return this;
  }
}

// ---- Malzemeler: her birinin ayrıntılı ve hafif iki sürümü vardır ---------------------
export class Materials {
  constructor(tex) {
    this.tex = tex; this.low = false; this.cache = { hi: new Map(), lo: new Map() };
    const t = (k, rough = 0.85, metal = 0, ns = 1) => ({ k, rough, metal, ns });
    this.defs = {};
    for (const k of Object.keys(tex)) this.defs[k] = t(k, 0.88);
    Object.assign(this.defs, {
      f_karo: t('f_karo', 0.42), f_karo2: t('f_karo2', 0.46), f_parke: t('f_parke', 0.55), f_koyu: t('f_koyu', 0.6), w_mutfak: t('w_mutfak', 0.6), w_banyo: t('w_banyo', 0.45),
      wood: t('wood', 0.52), metal: t('metal', 0.45, 0.65), paint: t('paint', 0.3), door: t('door', 0.55), doorWhite: t('doorWhite', 0.6), brass: t('metal', 0.32, 0.9), black: t('paint', 0.25),
    });
    this.special = new Map();
  }
  add(name, mat, lit = false) { this.special.set(name, { mat, lit }); return mat; }
  isLit(n) { const s = this.special.get(n); return s ? s.lit : true; }
  get(name) {
    const s = this.special.get(name); if (s) return s.mat;
    const c = this.low ? this.cache.lo : this.cache.hi; let m = c.get(name); if (m) return m;
    const d = this.defs[name], t = this.tex[d.k];
    if (this.low) m = new THREE.MeshLambertMaterial({ map: t.map, vertexColors: true });
    else { m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughness: d.rough, metalness: d.metal, vertexColors: true }); m.normalScale.set(d.ns, d.ns); }
    c.set(name, m); return m;
  }
  swap(root, low) { this.low = low; root.traverse(o => { if (o.isMesh && o.userData.mat && !this.special.has(o.userData.mat)) o.material = this.get(o.userData.mat); }); }
}
