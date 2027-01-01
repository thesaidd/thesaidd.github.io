// Evin planı. Ölçüler metre; katlar: 0 bodrum, 1 zemin, 2 üst kat.
export const H = 3.2, ROOM_H = 2.8, DOOR_H = 2.1;
export const baseY = l => (l - 1) * H;

export const ROOMS = [
  // zemin kat
  { id: 'hol', name: 'Hol', l: 1, r: [6, 4, 11, 13], wall: 'w_hol', floor: 'f_karo', ceil: 'c_tavan', hole: [9, 6, 11, 11], holeIn: ['floor', 'ceil'], step: 'tile' },
  { id: 'salon', name: 'Salon', l: 1, r: [0, 5.4, 6, 13], wall: 'w_salon', floor: 'f_parke', ceil: 'c_tavan', step: 'wood' },
  { id: 'mutfak', name: 'Mutfak', l: 1, r: [0, 0, 6, 5.4], wall: 'w_mutfak', floor: 'f_karo2', ceil: 'c_tavan', step: 'tile' },
  { id: 'kiler', name: 'Kiler', l: 1, r: [6, 0, 9, 4], wall: 'w_siva', floor: 'f_beton', ceil: 'c_ahsap', step: 'stone' },
  { id: 'yemek', name: 'Yemek odası', l: 1, r: [9, 0, 16, 4], wall: 'w_yemek', floor: 'f_parke', ceil: 'c_tavan', step: 'wood' },
  { id: 'calisma', name: 'Çalışma odası', l: 1, r: [11, 4, 16, 9], wall: 'w_calisma', floor: 'f_koyu', ceil: 'c_ahsap', step: 'wood' },
  { id: 'atolye', name: 'Saat atölyesi', l: 1, r: [11, 9, 16, 13], wall: 'w_siva', floor: 'f_koyu', ceil: 'c_ahsap', step: 'wood' },
  // üst kat
  { id: 'usthol', name: 'Üst hol', l: 2, r: [6, 4, 11, 13], wall: 'w_hol', floor: 'f_koyu', ceil: 'c_tavan', hole: [9, 6, 11, 11], holeIn: ['floor'], step: 'wood' },
  { id: 'babaanne', name: 'Babaannenin odası', l: 2, r: [0, 7, 6, 13], wall: 'w_yatak', floor: 'f_koyu', ceil: 'c_tavan', step: 'wood' },
  { id: 'cocuk', name: 'Çocuk odası', l: 2, r: [0, 0, 6, 7], wall: 'w_cocuk', floor: 'f_parke', ceil: 'c_tavan', step: 'wood' },
  { id: 'banyo', name: 'Banyo', l: 2, r: [6, 0, 11, 4], wall: 'w_banyo', floor: 'f_karo2', ceil: 'c_tavan', step: 'tile' },
  { id: 'muzik', name: 'Müzik odası', l: 2, r: [11, 0, 16, 5.4], wall: 'w_yemek', floor: 'f_parke', ceil: 'c_tavan', step: 'wood' },
  { id: 'gizli', name: 'Gizli oda', l: 2, r: [11, 5.4, 16, 7.2], wall: 'w_siva', floor: 'f_koyu', ceil: 'c_ahsap', step: 'wood' },
  { id: 'kutuphane', name: 'Kütüphane', l: 2, r: [11, 7.2, 16, 13], wall: 'w_calisma', floor: 'f_koyu', ceil: 'c_ahsap', step: 'wood' },
  // bodrum
  { id: 'kazan', name: 'Kazan dairesi', l: 0, r: [5, 11, 11, 17], wall: 'w_tas', floor: 'f_beton', ceil: 'c_ahsap', step: 'stone' },
  { id: 'depo', name: 'Depo', l: 0, r: [0, 11, 5, 17], wall: 'w_tas', floor: 'f_beton', ceil: 'c_ahsap', step: 'stone' },
  { id: 'gecit', name: 'Geçit', l: 0, r: [6, 17, 8, 21], wall: 'w_tas', floor: 'f_beton', ceil: 'w_tas', step: 'stone' },
  { id: 'muhur', name: 'Mühür odası', l: 0, r: [3, 21, 11, 28], wall: 'w_tas', floor: 'f_beton', ceil: 'w_tas', step: 'stone' },
];

// ax: duvarın sabit ekseni ('x' → x = at düzleminde), c: merkez, w: genişlik
export const DOORS = [
  { id: 'on', name: 'Ön kapı', l: 1, ax: 'z', at: 13, c: 7.5, w: 1.1, kind: 'front', lock: 'on' },
  { id: 'salon', l: 1, ax: 'x', at: 6, c: 9.5, w: 0.95 },
  { id: 'mutfak', l: 1, ax: 'x', at: 6, c: 4.7, w: 0.9 },
  { id: 'mutsal', l: 1, ax: 'z', at: 5.4, c: 2.5, w: 1.2, kind: 'open' },
  { id: 'kiler', l: 1, ax: 'x', at: 6, c: 2.5, w: 0.95, white: 1 },
  { id: 'yemek', l: 1, ax: 'z', at: 4, c: 10, w: 0.95 },
  { id: 'calisma', l: 1, ax: 'x', at: 11, c: 5.05, w: 0.95, lock: 'calisma' },
  { id: 'yemcal', l: 1, ax: 'z', at: 4, c: 13.5, w: 0.95, bolt: 1 },
  { id: 'calato', l: 1, ax: 'z', at: 9, c: 14, w: 0.95 },
  { id: 'atolye', l: 1, ax: 'x', at: 11, c: 12, w: 0.95, bolt: 1 },
  { id: 'babaanne', l: 2, ax: 'x', at: 6, c: 10, w: 0.95 },
  { id: 'cocuk', l: 2, ax: 'x', at: 6, c: 5, w: 0.95, white: 1 },
  { id: 'banyo', l: 2, ax: 'z', at: 4, c: 7.5, w: 0.95, white: 1 },
  { id: 'muzik', l: 2, ax: 'x', at: 11, c: 4.72, w: 0.9, lock: 'muzik' },
  { id: 'kutuphane', l: 2, ax: 'x', at: 11, c: 12, w: 0.95 },
  { id: 'gizli', l: 2, ax: 'z', at: 7.2, c: 13.5, w: 1.0, kind: 'secret', lock: 'gizli' },
  { id: 'bodrum', name: 'Bodrum kapısı', l: 1, ax: 'z', at: 6, c: 10, w: 0.95, kind: 'cellar', lock: 'bodrum' },
  { id: 'merdaralik', l: 0, ax: 'z', at: 11, c: 10, w: 1.8, kind: 'open', tall: 1 },
  { id: 'depo', l: 0, ax: 'x', at: 5, c: 14, w: 0.95 },
  { id: 'demir', name: 'Demir kapı', l: 0, ax: 'z', at: 17, c: 7, w: 1.0, kind: 'iron', lock: 'demir' },
  { id: 'muhuragiz', l: 0, ax: 'z', at: 21, c: 7, w: 1.2, kind: 'open' },
];

// İki merdiven üst üste biner: z = 11'de alt uç, z = 6'da üst uç
export const STAIRS = [{ lo: 1, hi: 2, x0: 9, x1: 11, zt: 6, zb: 11 }, { lo: 0, hi: 1, x0: 9, x1: 11, zt: 6, zb: 11 }];
export const stairAt = (l, x, z) => { for (const s of STAIRS) if (s.lo === l && x >= s.x0 && x <= s.x1 && z > s.zt && z <= s.zb) return s; return null; };
export const groundY = (l, x, z) => { const s = stairAt(l, x, z); return baseY(l) + (s ? H * (s.zb - z) / (s.zb - s.zt) : 0); };
export const roomAt = (l, x, z) => ROOMS.find(r => r.l === l && x >= r.r[0] && x <= r.r[2] && z >= r.r[1] && z <= r.r[3]) || null;

// Pencereler: yüzün baktığı yön n (0:+z 1:+x 2:-z 3:-x)
export const WINDOWS = [
  { l: 1, x: 0, z: 11.2, n: 1 }, { l: 1, x: 2.2, z: 0, n: 0, w: 1.0, sill: 1.15, top: 2.1 }, { l: 1, x: 11, z: 0, n: 0 }, { l: 1, x: 14.4, z: 0, n: 0 }, { l: 1, x: 16, z: 5.0, n: 3, w: 0.9 }, { l: 1, x: 3.0, z: 13, n: 2, w: 1.3 },
  { l: 2, x: 7.5, z: 13, n: 2 }, { l: 2, x: 3, z: 13, n: 2, w: 1.3 }, { l: 2, x: 0, z: 5.4, n: 1 }, { l: 2, x: 3.9, z: 0, n: 0 }, { l: 2, x: 9.5, z: 0, n: 0, w: 0.7, sill: 1.35, top: 2.15 }, { l: 2, x: 16, z: 2.9, n: 3 }, { l: 2, x: 14.6, z: 13, n: 2 },
];

// Canavarın dolaştığı duraklar
export const WAYPOINTS = [
  [1, 7.5, 9], [1, 7.5, 5], [1, 2.6, 7.2], [1, 4.8, 11.6], [1, 1.9, 3.9], [1, 4.9, 1.6], [1, 7.4, 1.8], [1, 10, 2.8], [1, 14.6, 3.2], [1, 12.3, 5.2], [1, 14.2, 8.2], [1, 13.2, 11],
  [2, 7.5, 9], [2, 7.5, 5], [2, 4.6, 9], [2, 3.2, 11.8], [2, 4.4, 4.6], [2, 2.6, 2.6], [2, 8.2, 2.4], [2, 13.4, 3.4], [2, 12.6, 11.6], [2, 14, 9],
  [0, 8, 14], [0, 6, 15.8], [0, 3, 14], [0, 1.4, 12.6], [0, 7, 19], [0, 7, 22.4], [0, 4.4, 26.6], [0, 9.8, 26.6],
];
