// ================= Cosmetics =================
// Things to wear, bought with Gems 💎 at the Style Shop in town (or in the big menu, M).
// One thing per slot: head, face, back, neck. What you wear is saved in save.wear.
// dress(gorilla, save.wear) puts them on any Gorilla Hero: so they show on you everywhere,
// in the Domain, in the Cosmo Event, and on the shop's mirror gorilla.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const COSMETICS = [
  { id: 'scarf', name: 'Cosy Scarf', slot: 'neck', price: 8, icon: '🧣' },
  { id: 'shades', name: 'Cool Shades', slot: 'face', price: 10, icon: '🕶️' },
  { id: 'goggles', name: 'Diving Goggles', slot: 'face', price: 12, icon: '🥽' },
  { id: 'bowtie', name: 'Party Bow Tie', slot: 'neck', price: 13, icon: '🎀' },
  { id: 'tophat', name: 'Top Hat', slot: 'head', price: 15, icon: '🎩' },
  { id: 'chain', name: 'Gold Chain', slot: 'neck', price: 18, icon: '📿' },
  { id: 'pirate', name: 'Pirate Hat', slot: 'head', price: 20, icon: '🏴‍☠️' },
  { id: 'flowers', name: 'Flower Crown', slot: 'head', price: 22, icon: '🌸' },
  { id: 'cape', name: 'Hero Cape', slot: 'back', price: 25, icon: '🦸' },
  { id: 'crown', name: 'Gold Crown', slot: 'head', price: 30, icon: '👑' },
  { id: 'wizard', name: 'Star Wizard Hat', slot: 'head', price: 40, icon: '🧙' },
  { id: 'jetpack', name: 'Rocket Pack', slot: 'back', price: 45, icon: '🚀' },
  { id: 'halo', name: 'Glowing Halo', slot: 'head', price: 50, icon: '😇' },
  { id: 'wings', name: 'Ice Crystal Wings', slot: 'back', price: 60, icon: '❄️' },
  { id: 'starcape', name: 'Galaxy Cape', slot: 'back', price: 80, icon: '🌌' },
];
export const SLOTS = { head: 'Head', face: 'Face', back: 'Back', neck: 'Neck' };

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const GOLD = () => std(0xffc830, { metalness: 0.7, roughness: 0.3, emissive: 0x4a3000 });
const put = (par, m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };

// Each maker builds the thing in the right spot. Head things: the head's own space (radius ~0.33, face toward +z).
// Back and neck things: the body's space (head at y 1.82, shoulders ~1.6, back toward -z).
const MAKE = {
  crown(h) {
    const g = put(h, new THREE.Group(), 0, 0.3, -0.02, -0.15);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.12, 10, 1, true), Object.assign(GOLD(), { side: THREE.DoubleSide })));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; put(g, new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 4), GOLD()), Math.cos(a) * 0.19, 0.11, Math.sin(a) * 0.19); put(g, new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), std(k % 2 ? 0xff3050 : 0x30a0ff, { emissive: k % 2 ? 0x601020 : 0x103060 })), Math.cos(a) * 0.19, 0.19, Math.sin(a) * 0.19); }
  },
  pirate(h) {
    const g = put(h, new THREE.Group(), 0, 0.27, -0.02, -0.12), B = std(0x1a1a22);
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 3), B), 0, 0, 0, 0, Math.PI / 6);
    put(g, new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), B), 0, 0, 0);
    put(g, new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0xffffff)), 0, 0.14, 0.22);
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 4, 3), GOLD()), 0, 0.02, 0, Math.PI / 2, 0, Math.PI / 6);
  },
  tophat(h) {
    const g = put(h, new THREE.Group(), 0, 0.28, -0.03, -0.12), B = std(0x15151c);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16), B));
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.38, 16), B), 0, 0.2, 0);
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 16), std(0xd02030)), 0, 0.06, 0);
  },
  wizard(h) {
    const g = put(h, new THREE.Group(), 0, 0.27, -0.03, -0.2), P = std(0x4a2a9a, { emissive: 0x150830 });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 18), P));
    put(g, new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.75, 14), P), 0, 0.38, 0, -0.15);
    for (const [x, y, z] of [[0.12, 0.25, 0.2], [-0.1, 0.45, 0.13], [0.04, 0.62, 0.06]]) put(g, new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), std(0xffe060, { emissive: 0xffc020, emissiveIntensity: 0.9 })), x, y, z);
  },
  halo(h) { put(h, new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 28), std(0xfff0a0, { emissive: 0xffd040, emissiveIntensity: 1.2 })), 0, 0.58, -0.04, Math.PI / 2 - 0.2); },
  shades(h) {
    const B = std(0x0a0a10, { metalness: 0.6, roughness: 0.15 });
    for (const s of [-1, 1]) put(h, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.03), B), s * 0.09, 0.045, 0.39);
    put(h, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.02), B), 0, 0.065, 0.39);
    for (const s of [-1, 1]) put(h, new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.3), B), s * 0.17, 0.065, 0.25);
  },
  goggles(h) {
    const C = std(0x30c0e0), G = std(0x9fe8ff, { transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.05 });
    for (const s of [-1, 1]) { put(h, new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 16), C), s * 0.09, 0.045, 0.37); put(h, new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), G), s * 0.09, 0.045, 0.375); }
    put(h, new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 4, 28), std(0x203040)), 0, 0.05, 0, Math.PI / 2 - 0.12);
  },
  cape(b) { const m = put(b, new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15, 1, 4), std(0xd02030, { side: THREE.DoubleSide })), 0, 1.12, -0.78, 0.42); m.userData.cape = true; put(b, new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12), GOLD()), 0, 1.68, -0.5); },
  starcape(b) {
    const m = put(b, new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2, 1, 4), std(0x140a40, { side: THREE.DoubleSide, emissive: 0x200a50 })), 0, 1.1, -0.78, 0.42); m.userData.cape = true;
    for (let k = 0; k < 9; k++) put(m, new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), std(0xffffff, { emissive: 0xd0e0ff, emissiveIntensity: 1 })), (k * 0.37 % 1 - 0.5) * 0.8, (k * 0.61 % 1 - 0.5) * 0.9, -0.01);
  },
  wings(b) {
    const I = std(0xcdeeff, { emissive: 0x2f7fc8, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, flatShading: true });
    for (const s of [-1, 1]) {
      const w = put(b, new THREE.Group(), s * 0.25, 1.55, -0.45, 0, s * 0.35, -s * 0.5);
      put(w, new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), I), s * 0.35, 0.1, 0).scale.set(1.2, 0.5, 0.08);
      put(w, new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), I), s * 0.55, -0.22, 0).scale.set(1.2, 0.45, 0.08);
    }
  },
  bowtie(b) {
    const P = std(0xff5aa8);
    for (const s of [-1, 1]) put(b, new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), P), s * 0.075, 1.5, 0.52, 0, 0, s * Math.PI / 2).scale.set(1, 1, 0.5);
    put(b, new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xffd0e8)), 0, 1.5, 0.54);
  },
  flowers(h) {
    const g = put(h, new THREE.Group(), 0, 0.3, -0.02, -0.15);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 4, 20), std(0x3a9a3a)).rotateX(Math.PI / 2));
    const C = [0xff7ab8, 0xffffff, 0xffd040, 0xb07aff];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, x = Math.cos(a) * 0.23, z = Math.sin(a) * 0.23;
      put(g, new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 5), std(C[k % 4])), x, 0.02, z).scale.set(1, 0.55, 1);
      put(g, new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), std(0xffc020)), x, 0.055, z);
    }
  },
  jetpack(b) {
    const M = std(0xc8d0dc, { metalness: 0.7, roughness: 0.3 }), R = std(0xe03030), F = std(0xffa030, { emissive: 0xff6010, emissiveIntensity: 1.3 });
    put(b, new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.12), R), 0, 1.38, -0.5);
    for (const s of [-1, 1]) {
      put(b, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 12), M), s * 0.16, 1.36, -0.62);
      put(b, new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 12), R), s * 0.16, 1.71, -0.62);
      put(b, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.08, 12), std(0x404048)), s * 0.16, 1.05, -0.62);
      put(b, new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 8), F), s * 0.16, 0.86, -0.62, Math.PI);
    }
  },
  scarf(b) { put(b, new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 8, 18), std(0xe04040)), 0, 1.62, 0.32, Math.PI / 2 - 0.4); put(b, new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.05), std(0xe04040)), 0.12, 1.42, 0.55, -0.3, 0, 0.1); },
  chain(b) { put(b, new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 24), GOLD()), 0, 1.55, 0.42, Math.PI / 2 - 0.55); put(b, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), GOLD()), 0, 1.38, 0.6, Math.PI / 2 - 0.4); },
};

// Put the outfit on a gorilla (built with buildGorilla). Calling it again swaps the outfit.
export function dress(gor, wear = {}) {
  const p = gor.userData.parts; if (!p) return;
  for (const old of gor.userData.cosmetics || []) { old.parent?.remove(old); old.traverse(o => o.geometry?.dispose?.()); }
  const made = [];
  for (const slot of Object.keys(SLOTS)) {
    const id = wear[slot]; if (!id || !MAKE[id]) continue;
    const holder = new THREE.Group(); (slot === 'head' || slot === 'face' ? p.head : p.body).add(holder);
    MAKE[id](holder); made.push(holder);
  }
  gor.userData.cosmetics = made;
}


// For a gorilla that just stands there (like the shop's mirror): glue all its pieces into 3 (your fur, glowing
// bits, everything else, with colours painted on the corners) so it costs 3 draw calls instead of ~100.
// The fur piece keeps sharing your fur material, so it changes when you change fur.
export function bake(root, furMaterial) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), sets = { fur: [], glow: [], rest: [] };
  root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
    const mat = o.material, fur = mat === furMaterial, glow = !fur && mat.emissive && mat.emissiveIntensity * Math.max(mat.emissive.r, mat.emissive.g, mat.emissive.b) > 0.3;
    if (!fur) {
      const c = (glow ? mat.emissive.clone().lerp(mat.color, 0.5) : mat.color), n = g.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    sets[fur ? 'fur' : glow ? 'glow' : 'rest'].push(g);
  });
  const out = new THREE.Group();
  const mk = (geos, mat) => { if (geos.length) { out.add(new THREE.Mesh(mergeGeometries(geos), mat)); geos.forEach(g => g.dispose()); } };
  mk(sets.fur, furMaterial);
  mk(sets.glow, new THREE.MeshBasicMaterial({ vertexColors: true }));
  mk(sets.rest, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }));
  return out;
}
