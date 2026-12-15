// Monkey Seas models. Every model is built from code (simple low-poly shapes).
// Used by the model viewer (index.html) and the VR game (game.html).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- Helpers ----------
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

// Low detail (for the many little monsters seen from a distance): round parts use about half as many triangles
let lowDetail = 1;
function setLowDetail(on) { lowDetail = on ? 0.55 : 1; }
function blob(r, sx, sy, sz, m, seg = 8) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, Math.max(6, Math.round(seg * 1.7 * lowDetail)), Math.max(4, Math.round(Math.max(5, seg - 2) * 1.7 * lowDetail))), m);
  mesh.scale.set(sx, sy, sz);
  return mesh;
}

// A tapered limb that hangs DOWN from its pivot (y = 0 to y = -len)
function limbMesh(rTop, rBot, len, m) {
  const g = new THREE.CylinderGeometry(rTop, rBot, len, 12);
  g.translate(0, -len / 2, 0);
  return new THREE.Mesh(g, m);
}

// Build a red lightning zig-zag from a list of points
function zigzag(points, m, thick = 0.04) {
  const group = new THREE.Group();
  const Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const dir = b.clone().sub(a);
    const len = dir.length();
    const seg = new THREE.Mesh(new THREE.BoxGeometry(thick, thick * 0.7, len + thick * 0.6), m);
    seg.position.copy(a).add(b).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(Z, dir.normalize());
    group.add(seg);
  }
  return group;
}

// Zig-zag running down a tapered limb, around angle theta
function limbStripe(rTop, rBot, len, y0, y1, theta, m, steps = 5, wiggle = 0.35) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const y = -(y0 + (y1 - y0) * f) * len;
    const r = (rTop + (rBot - rTop) * (-y / len)) + 0.012;
    const a = theta + (i % 2 ? wiggle : -wiggle);
    pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  return zigzag(pts, m);
}

// Zig-zag across an ellipsoid surface (theta = around, phi = from top)
function bodyStripe(rx, ry, rz, phi0, phi1, theta, m, steps = 5, wiggle = 0.22) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const phi = phi0 + (phi1 - phi0) * (i / steps);
    const t = theta + (i % 2 ? wiggle : -wiggle);
    pts.push(new THREE.Vector3(
      rx * Math.sin(phi) * Math.sin(t) * 1.02,
      ry * Math.cos(phi) * 1.02,
      rz * Math.sin(phi) * Math.cos(t) * 1.02));
  }
  return zigzag(pts, m, 0.045);
}

// ---------- Gorilla hero ----------
const FUR_COLORS = {
  Black: 0x241a1a, White: 0xe8e8e8, Brown: 0x6b4423, Red: 0xb3202a,
  Blue: 0x1f5fd1, Purple: 0x7a2fd1, Green: 0x2f9e3a, Yellow: 0xe0b020,
};
const furMat = mat(FUR_COLORS.Black);
const skinMat = mat(0x8c8580);
const darkMat = mat(0x151010);
const stripeMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xd01010, emissiveIntensity: 1.3, flatShading: true });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff0000, emissiveIntensity: 2 });

function buildGorilla() {
  const root = new THREE.Group();
  const body = new THREE.Group();       // everything that bobs together
  root.add(body);
  const parts = {};

  // Torso: big, leaning forward
  const torso = new THREE.Group();
  torso.position.set(0, 1.22, 0);
  torso.rotation.x = 0.38;
  body.add(torso);
  torso.add(blob(1, 0.68, 0.62, 0.52, furMat, 9));
  const chest = blob(1, 0.44, 0.42, 0.22, skinMat, 8);
  chest.position.set(0, 0.02, 0.36);
  torso.add(chest);
  // Back shoulder hump
  const hump = blob(1, 0.6, 0.35, 0.4, furMat, 8);
  hump.position.set(0, 0.35, -0.08);
  torso.add(hump);
  // Stripes on the back and sides
  torso.add(bodyStripe(0.68, 0.62, 0.52, 0.5, 1.6, Math.PI * 0.82, stripeMat));
  torso.add(bodyStripe(0.68, 0.62, 0.52, 0.5, 1.6, -Math.PI * 0.82, stripeMat));
  torso.add(bodyStripe(0.68, 0.62, 0.52, 0.8, 1.9, Math.PI * 0.55, stripeMat, 4));
  torso.add(bodyStripe(0.68, 0.62, 0.52, 0.8, 1.9, -Math.PI * 0.55, stripeMat, 4));

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.82, 0.42);
  body.add(head);
  parts.head = head;
  head.add(blob(0.33, 1, 0.95, 0.95, furMat, 9));
  const face = blob(1, 0.24, 0.22, 0.14, skinMat, 8);
  face.position.set(0, 0.0, 0.22);
  head.add(face);
  const muzzle = blob(1, 0.2, 0.14, 0.14, skinMat, 8);
  muzzle.position.set(0, -0.12, 0.27);
  head.add(muzzle);
  // Friendly face: soft raised brows, big eyes with a shine, and a smile
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.12), furMat);
    brow.position.set(s * 0.1, 0.14, 0.27);
    brow.rotation.set(-0.2, 0, -s * 0.12);
    head.add(brow);
  }
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(0xffffff));
    eye.position.set(s * 0.09, 0.04, 0.31);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mat(0x3a2414));
    pupil.position.set(s * 0.09, 0.04, 0.352);
    head.add(pupil);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }));
    shine.position.set(s * 0.09 + 0.012, 0.055, 0.382);
    head.add(shine);
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), darkMat);
    nostril.position.set(s * 0.05, -0.07, 0.4);
    head.add(nostril);
    const ear = blob(0.06, 0.6, 1, 0.8, skinMat, 6);
    ear.position.set(s * 0.32, 0.02, 0.02);
    head.add(ear);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.013, 4, 12, Math.PI), darkMat);
  mouth.position.set(0, -0.14, 0.4);
  mouth.rotation.set(-0.3, 0, Math.PI);
  head.add(mouth);
  // Spiky hair with red tips
  const spikes = [
    [0, 0.3, -0.02, -0.35, 0], [0.12, 0.27, 0.0, -0.3, -0.35], [-0.12, 0.27, 0.0, -0.3, 0.35],
    [0.06, 0.3, -0.14, -0.9, -0.15], [-0.06, 0.3, -0.14, -0.9, 0.15], [0, 0.22, -0.26, -1.4, 0],
    [0.2, 0.2, -0.12, -0.8, -0.7], [-0.2, 0.2, -0.12, -0.8, 0.7],
  ];
  for (const [x, y, z, rx, rz] of spikes) {
    const spike = new THREE.Group();
    spike.position.set(x, y, z);
    spike.rotation.set(rx, 0, rz);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), furMat);
    c.position.y = 0.1;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 5), stripeMat);
    tip.position.y = 0.23;
    spike.add(c, tip);
    head.add(spike);
  }

  // Arms (long, knuckles on the ground)
  const UA = 0.72, FA = 0.68;
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.64, 1.6, 0.22);
    shoulder.rotation.z = s * 0.14;
    body.add(shoulder);
    shoulder.add(blob(0.27, 1, 1, 1, furMat, 8));
    shoulder.add(limbMesh(0.25, 0.18, UA, furMat));
    shoulder.add(limbStripe(0.25, 0.18, UA, 0.05, 0.9, s * 1.6, stripeMat));
    shoulder.add(limbStripe(0.25, 0.18, UA, 0.1, 0.85, s * 0.6 + Math.PI, stripeMat));
    shoulder.add(limbStripe(0.25, 0.18, UA, 0.15, 0.75, s * 0.45, stripeMat, 4, 0.3));
    shoulder.add(bodyStripe(0.27, 0.27, 0.27, 0.3, 1.2, s * 1.2, stripeMat, 4, 0.35));
    const elbow = new THREE.Group();
    elbow.position.y = -UA;
    shoulder.add(elbow);
    elbow.add(blob(0.2, 1, 1, 1, furMat, 7));
    elbow.add(limbMesh(0.23, 0.18, FA, furMat));
    elbow.add(limbStripe(0.23, 0.18, FA, 0.1, 0.8, s * 1.4, stripeMat, 4));
    elbow.add(limbStripe(0.23, 0.18, FA, 0.2, 0.7, s * 0.3, stripeMat, 3, 0.3));
    const fist = blob(0.17, 1.1, 0.9, 1.15, skinMat, 7);
    fist.position.y = -FA - 0.02;
    elbow.add(fist);
    parts[s < 0 ? 'armR' : 'armL'] = shoulder;
    parts[s < 0 ? 'elbowR' : 'elbowL'] = elbow;
  }

  // No legs: it moves on its arms only. (Empty leg slots so the moves code still works.)
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    const knee = new THREE.Group();
    hip.add(knee);
    body.add(hip);
    parts[s < 0 ? 'legR' : 'legL'] = hip;
    parts[s < 0 ? 'kneeR' : 'kneeL'] = knee;
  }

  // Save resting pose so moves can blend from it
  parts.body = body;
  parts.rest = {};
  for (const k of ['head', 'armL', 'armR', 'elbowL', 'elbowR', 'legL', 'legR', 'kneeL', 'kneeR', 'body']) {
    parts.rest[k] = { rot: parts[k].rotation.clone(), pos: parts[k].position.clone() };
  }
  root.userData.parts = parts;
  root.userData.kind = 'gorilla';
  return root;
}

// Moves from the design sheet
const MOVES = {
  Idle(p, t) {
    p.body.position.y = Math.sin(t * 2) * 0.02;
    p.head.rotation.y = Math.sin(t * 0.7) * 0.25;
    p.armL.rotation.x = Math.sin(t * 2) * 0.04;
    p.armR.rotation.x = Math.sin(t * 2 + 1) * 0.04;
  },
  // Arm walking: the arms push the ground and carry the body, legs just tuck and follow
  'Run (Arm Swing)'(p, t) {
    const s = Math.sin(t * 6);
    p.body.position.y = 0.12 + Math.abs(Math.cos(t * 6)) * 0.12;
    p.body.position.z = Math.sin(t * 12) * 0.04;
    p.body.rotation.x = 0.12;
    p.body.rotation.z = s * 0.06;
    p.armL.rotation.x = -0.3 + s * 0.9;
    p.armR.rotation.x = -0.3 - s * 0.9;
    p.elbowL.rotation.x = -Math.max(0, -s) * 0.7;
    p.elbowR.rotation.x = -Math.max(0, s) * 0.7;
    p.legL.rotation.x = p.legR.rotation.x = 0.7;
    p.kneeL.rotation.x = p.kneeR.rotation.x = 0.4 + Math.abs(s) * 0.15;
  },
  Climb(p, t) {
    const s = Math.sin(t * 3);
    p.body.rotation.x = -0.35;
    p.body.position.set(0, 0.25 + Math.abs(s) * 0.05, 0);
    p.armL.rotation.x = -2.6 + s * 0.45;
    p.armR.rotation.x = -2.6 - s * 0.45;
    p.elbowL.rotation.x = -0.5 - Math.max(0, -s) * 0.6;
    p.elbowR.rotation.x = -0.5 - Math.max(0, s) * 0.6;
    p.legL.rotation.x = -0.6 - s * 0.4;
    p.legR.rotation.x = -0.6 + s * 0.4;
    p.kneeL.rotation.x = 0.9;
    p.kneeR.rotation.x = 0.9;
    p.head.rotation.x = -0.4;
  },
  Leap(p, t) {
    const c = (t % 1.6) / 1.6;  // 0..1 loop
    if (c < 0.25) {             // crouch
      const k = c / 0.25;
      p.body.position.y = -0.18 * k;
      p.armL.rotation.x = p.armR.rotation.x = 0.4 * k;
      p.legL.rotation.x = p.legR.rotation.x = -0.5 * k;
      p.kneeL.rotation.x = p.kneeR.rotation.x = 0.9 * k;
    } else if (c < 0.8) {       // fly
      const k = (c - 0.25) / 0.55;
      p.body.position.y = Math.sin(k * Math.PI) * 1.1;
      p.body.position.z = Math.sin(k * Math.PI) * 0.3;
      p.body.rotation.x = 0.15;
      p.armL.rotation.x = p.armR.rotation.x = -1.6 * Math.sin(k * Math.PI);
      p.legL.rotation.x = p.legR.rotation.x = 0.4 * Math.sin(k * Math.PI);
    } else {                    // land
      const k = (c - 0.8) / 0.2;
      p.body.position.y = -0.12 * (1 - k);
      p.kneeL.rotation.x = p.kneeR.rotation.x = 0.5 * (1 - k);
    }
  },
  'Wall Push'(p, t) {
    const push = (Math.sin(t * 2.5) + 1) / 2;
    p.body.rotation.x = 0.1;
    p.body.position.z = -0.1 + push * 0.12;
    p.armL.rotation.x = p.armR.rotation.x = -1.45;
    p.armL.rotation.z = 0.05; p.armR.rotation.z = -0.05;
    p.elbowL.rotation.x = p.elbowR.rotation.x = -0.6 * (1 - push);
    p.legL.rotation.x = 0.5; p.legR.rotation.x = -0.3;
    p.kneeL.rotation.x = 0.3; p.kneeR.rotation.x = 0.5;
    p.head.rotation.x = -0.15;
  },
};

function resetPose(p) {
  for (const [k, v] of Object.entries(p.rest)) {
    p[k].rotation.copy(v.rot);
    p[k].position.copy(v.pos);
  }
}

// ---------- Fruits ----------
function label(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px sans-serif';
  const fit = g.measureText(text).width;   // long signs shrink to fit instead of being cut off
  if (fit > 244) g.font = 'bold ' + Math.floor(30 * 244 / fit) + 'px sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 6;
  g.strokeStyle = '#000';
  g.strokeText(text, 128, 42);
  g.fillStyle = color;
  g.fillText(text, 128, 42);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }));
  sprite.scale.set(1, 0.25, 1);
  return sprite;
}

const FRUITS = [
  ['Flame Fruit', 0xff7a1a, 0x8a2500, '#ffb070'],
  ['Ice Fruit', 0x4fb8ff, 0x1a4f9a, '#9fd8ff'],
  ['Lightning Fruit', 0xffd21a, 0x9a6a00, '#ffe680'],
  ['Magma Fruit', 0xff4a1a, 0x3a0d00, '#ff9070'],
  ['Gravity Fruit', 0x8a3cff, 0x3a1080, '#c8a0ff'],
  ['Shadow Fruit', 0x4a2470, 0x12051f, '#b080e0'],
  ['Tidal Fruit', 0x2ad4ff, 0x0a5a8a, '#90ecff'],
  ['Blossom Fruit', 0xff8ad8, 0xc04a9a, '#ffc0ec'],
];

function buildFruit([name, color, swirl]) {
  const g = new THREE.Group();
  const holder = new THREE.Group();   // spins
  g.add(holder);
  if (name === 'Blossom Fruit') {
    const petalMat = mat(color, { emissive: color, emissiveIntensity: 0.2 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = blob(0.16, 1, 0.35, 0.65, petalMat, 7);
      petal.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15);
      petal.rotation.y = -a + Math.PI / 2;
      holder.add(petal);
    }
    const mid = blob(0.09, 1, 0.8, 1, mat(0xffe066), 7);
    mid.position.y = 0.04;
    holder.add(mid);
    holder.rotation.x = 0.7;
  } else {
    holder.add(fruitBody(color, swirl, 0.25, 0.15));
  }
  g.add(glowSprite(color, 0.9));
  g.userData.holder = holder;
  return g;
}

// ---------- Shiny swirly fruit parts ----------
const swirlCache = new Map();
function swirlTexture(color, swirl) {
  const key = color + ':' + swirl;
  if (swirlCache.has(key)) return swirlCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const base = new THREE.Color(color);
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#' + base.clone().lerp(new THREE.Color(0xffffff), 0.3).getHexString());
  grad.addColorStop(0.5, '#' + base.getHexString());
  grad.addColorStop(1, '#' + base.clone().multiplyScalar(0.7).getHexString());
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#' + new THREE.Color(swirl).getHexString();
  g.lineCap = 'round';
  g.lineWidth = 6;
  for (let k = 0; k < 6; k++) {
    for (const row of [0, 1]) {
      const cx = ((k + 0.5 + row * 0.5) * 256 / 6) % 256, cy = row ? 86 : 40;
      g.beginPath();
      for (let t = 0; t <= 1.001; t += 0.025) {
        const a = t * Math.PI * 3.4, r = 3 + t * 16;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.75;
        t ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  swirlCache.set(key, tex);
  return tex;
}

let glowTex = null;
function glowSprite(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  return s;
}

// Round, shiny fruit with swirls, a curly stem and a leaf
function fruitBody(color, swirl, size, glow = 0.15) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(size, 18, 11),
    new THREE.MeshStandardMaterial({ map: swirlTexture(color, swirl), roughness: 0.28, metalness: 0.05, emissive: color, emissiveIntensity: glow }));
  body.scale.y = 0.92;
  g.add(body);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, size * 0.85, 0), new THREE.Vector3(size * 0.05, size * 1.15, 0),
    new THREE.Vector3(size * 0.25, size * 1.3, 0), new THREE.Vector3(size * 0.38, size * 1.18, 0)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, size * 0.05, 5), mat(0x5a3a1a)));
  const leaf = blob(size * 0.3, 1, 0.18, 0.55, mat(0x3fbf3a), 8);
  leaf.position.set(-size * 0.22, size * 1.08, 0);
  leaf.rotation.z = 0.5;
  g.add(leaf);
  return g;
}

function buildFruitShelf() {
  const root = new THREE.Group();
  root.userData.kind = 'fruits';
  root.userData.fruits = [];
  FRUITS.forEach((f, i) => {
    const fruit = buildFruit(f);
    const col = i % 4, row = Math.floor(i / 4);
    fruit.position.set((col - 1.5) * 0.95, 1.65 - row * 0.95, 0);
    const tag = label(f[0], f[3]);
    tag.position.y = -0.38;
    fruit.add(tag);
    root.add(fruit);
    root.userData.fruits.push(fruit);
  });
  return root;
}

// ---------- Small building helpers ----------
const matCache = new Map();
function M(color, glow = 0) {
  const key = color + ':' + glow;
  if (!matCache.has(key)) matCache.set(key, mat(color, glow ? { emissive: color, emissiveIntensity: glow, flatShading: true } : { flatShading: true }));
  return matCache.get(key);
}
const box = (w, h, d, c, g) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, g));
const cyl = (rt, rb, h, c, seg = 8, g) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c, g));
const cone = (r, h, c, seg = 6, g) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(c, g));
const ball = (r, c, seg = 8, g) => new THREE.Mesh(new THREE.SphereGeometry(r, Math.max(6, Math.round(seg * 1.6 * lowDetail)), Math.max(4, Math.round(Math.max(4, seg - 2) * 1.6 * lowDetail))), M(c, g));
const rock = (r, c, g) => new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M(c, g));
function put(parent, mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}
function tag(parent, text, color, x, y, z, w = 1) {
  const l = label(text, color);
  l.scale.set(w, w / 4, 1);
  l.position.set(x, y, z);
  parent.add(l);
  return l;
}
function tree(p, x, z, s = 1, leaf = 0x2f8f3a) {
  put(p, cyl(0.03 * s, 0.04 * s, 0.25 * s, 0x6b4423, 5), x, 0.12 * s, z);
  put(p, cone(0.14 * s, 0.3 * s, leaf, 6), x, 0.36 * s, z);
}
function palm(p, x, z, s = 1) {
  put(p, cyl(0.025 * s, 0.035 * s, 0.4 * s, 0x8a6a3a, 5), x, 0.2 * s, z, 0, 0, 0.15);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    put(p, blob(0.12 * s, 1, 0.15, 0.4, M(0x3faa3a), 5), x + 0.06 * s + Math.cos(a) * 0.08 * s, 0.4 * s, z + Math.sin(a) * 0.08 * s, 0, -a, 0.3);
  }
}
function hut(p, x, z, s = 1, wall = 0xd9c49a, roof = 0xb3402a) {
  put(p, box(0.2 * s, 0.16 * s, 0.2 * s, wall), x, 0.08 * s, z);
  put(p, cone(0.17 * s, 0.14 * s, roof, 4), x, 0.23 * s, z, 0, Math.PI / 4, 0);
}
function skullFlag(w = 0.8, h = 0.55) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 88;
  const g = c.getContext('2d');
  g.fillStyle = '#111'; g.fillRect(0, 0, 128, 88);
  g.strokeStyle = '#eee'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(34, 70); g.lineTo(94, 30); g.moveTo(34, 30); g.lineTo(94, 70); g.stroke();
  g.fillStyle = '#eee';
  g.beginPath(); g.arc(64, 38, 20, 0, Math.PI * 2); g.fill();
  g.fillRect(54, 50, 20, 12);
  g.fillStyle = '#111';
  g.beginPath(); g.arc(56, 37, 5, 0, Math.PI * 2); g.arc(72, 37, 5, 0, Math.PI * 2); g.fill();
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
}
function spinner(root, obj, axis, speed) {
  (root.userData.spinners ||= []).push({ obj, axis, speed });
}

// ---------- All 48 fruits ----------
const RARITIES = [
  ['Common', '#d8d8d8', [0xe0302a, 0x3a7bff, 0xf0c020, 0x3fbf3a, 0x8a3cff, 0x9ad020]],
  ['Uncommon', '#7be07b', [0x3fbf3a, 0xff8a1a, 0xff4a6a, 0xf0d020, 0x2a9aff, 0xe0302a]],
  ['Rare', '#6ab4ff', [0x8a3cff, 0x5a5aff, 0xe0302a, 0xff5ab4, 0xf0c020, 0xa040e0]],
  ['Epic', '#c080ff', [0x9a3cff, 0xff3a3a, 0xff7a1a, 0xff5ab4, 0xb040ff, 0xff70d0]],
  ['Legendary', '#ffc640', [0xff7a1a, 0xffa020, 0xff70b0, 0xa040e0, 0x2ad4c0, 0xffd040]],
  ['Mythic', '#d070ff', [0x8a3cff, 0xd0c0ff, 0xffc020, 0xe02a3a, 0xff5ab4, 0x3a7bff]],
  ['Exotic', '#ff7ad8', [0x9a3cff, 0x2a9aff, 0xff70d0, 0x7a2fd1, 0xffc640, 0xe030c0]],
  ['Divine', '#fff080', [0xffc020, 0x3aa0ff, 0x8a3cff, 0xffd040, 0xff5ab4, 0x9a3cff]],
];

function fancyFruit(color, size, level) {
  const g = new THREE.Group();
  const darker = new THREE.Color(color).multiplyScalar(0.45).getHex();
  g.add(fruitBody(color, darker, size, 0.1 + level * 0.06));
  if (level >= 3) g.add(glowSprite(color, size * (3 + level * 0.4)));
  if (level >= 5) {   // Mythic and up: spikes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      put(g, cone(size * 0.12, size * 0.4, color, 4, 0.6), Math.cos(a) * size, 0, Math.sin(a) * size, Math.PI / 2 * Math.sin(a), 0, -Math.PI / 2 * Math.cos(a));
    }
  }
  if (level >= 7) {   // Divine: golden halo
    put(g, new THREE.Mesh(new THREE.TorusGeometry(size * 0.6, size * 0.06, 4, 20), M(0xffe070, 1)), 0, size * 1.75, 0, Math.PI / 2, 0, 0);
  }
  return g;
}

function buildAllFruits() {
  const root = new THREE.Group();
  root.userData.view = { pos: [0, 2.3, 6.2], target: [0, 2.2, 0] };
  root.userData.hideFloor = true;
  const spin = [];
  RARITIES.forEach(([name, hex, colors], row) => {
    const y = 4.0 - row * 0.5;
    const first = row * 6 + 1;
    tag(root, `${name} (${first}-${first + 5})`, hex, -2.35, y, 0, 1.3);
    colors.forEach((c, col) => {
      const f = fancyFruit(c, 0.15, row);
      f.position.set(-1.2 + col * 0.55, y, 0);
      root.add(f);
      spin.push(f);
    });
  });
  root.userData.update = t => spin.forEach((f, i) => { f.rotation.y = t * 0.8 + i; });
  return root;
}

// ---------- Monsters (from Kace's design sheet: sea dragon, rock golem, wolf, kraken, shark ship) ----------
// A thin slanted spike that points from (x,y,z) in direction (dx,dy,dz)
function spike(parent, r, len, color, x, y, z, dx, dy, dz, glow) {
  const c = cone(r, len, color, 4, glow);
  const dir = new THREE.Vector3(dx, dy, dz).normalize();
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  c.position.set(x + dir.x * len / 2, y + dir.y * len / 2, z + dir.z * len / 2);
  parent.add(c);
  return c;
}

// Sea Dragon: a blue dragon rising out of the water, jaws open, fins down its neck
function buildSerpent() {
  const root = new THREE.Group();
  root.userData.view = { pos: [2.6, 2.0, 4.6], target: [0, 1.4, 0] };
  const water = put(root, cyl(2.4, 2.4, 0.05, 0x2a7fd0, 16), 0, 0.05, 0);
  water.material = new THREE.MeshStandardMaterial({ color: 0x2a7fd0, transparent: true, opacity: 0.75, flatShading: true });
  const blue = 0x1f78e0, deep = 0x14509a, belly = 0xa8e4ff, fin = 0x6ae0ff;
  // white splash where the neck comes out of the water
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; put(root, cone(0.09, 0.3 + (i % 3) * 0.12, 0xeaf8ff, 5), Math.cos(a) * 0.38 - 0.4, 0.15, Math.sin(a) * 0.38); }
  // a back hump further behind, half under water
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * Math.PI, x = 0.9 - Math.cos(a) * 0.5, y = Math.sin(a) * 0.35 - 0.05;
    put(root, ball(0.17, blue, 6), x, y, -0.9);
    if (i > 0 && i < 6) spike(root, 0.06, 0.25, fin, x, y + 0.14, -0.9, 0, 1, 0);
  }
  const segs = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const r = 0.27 - 0.1 * (i / N);
    const s = new THREE.Group();
    s.add(ball(r, blue, 7));
    put(s, ball(r * 0.82, belly, 6), r * 0.35, 0, 0).scale.set(0.7, 1, 0.9);
    spike(s, r * 0.35, r * 1.4, fin, -r * 0.8, r * 0.2, 0, -1, 0.6, 0);
    root.add(s);
    segs.push(s);
  }
  // The head looks along +x (turned a bit toward you)
  const head = new THREE.Group();
  root.add(head);
  head.add(blob(1, 0.3, 0.2, 0.22, M(blue), 8));
  put(head, blob(1, 0.3, 0.09, 0.16, M(blue), 7), 0.33, 0.03, 0, 0, 0, 0.12);
  for (const z of [-1, 1]) put(head, ball(0.035, deep, 5), 0.6, 0.1, z * 0.06);
  const jaw = new THREE.Group();
  jaw.position.set(0.05, -0.08, 0);
  head.add(jaw);
  put(jaw, blob(1, 0.32, 0.055, 0.14, M(belly), 7), 0.3, -0.03, 0);
  put(head, blob(1, 0.27, 0.06, 0.12, M(0x8a1030), 6), 0.3, -0.07, 0);
  for (let i = 0; i < 7; i++) for (const z of [-1, 1]) {
    const x = 0.14 + i * 0.065, w = 0.14 - i * 0.012;
    put(head, cone(0.02, 0.09, 0xffffff, 4), x, -0.09, z * w, Math.PI, 0, 0);
    put(jaw, cone(0.018, 0.08, 0xffffff, 4), x + 0.03, 0.03, z * (w - 0.01));
  }
  for (const z of [-1, 1]) {
    put(head, ball(0.05, 0xffd020, 6, 2), 0.14, 0.09, z * 0.18);
    put(head, box(0.015, 0.06, 0.02, 0x111111), 0.17, 0.09, z * 0.215);
    put(head, blob(1, 0.1, 0.035, 0.05, M(deep), 5), 0.15, 0.15, z * 0.16, 0, 0, -0.2);   // brow
    spike(head, 0.04, 0.55, fin, -0.1, 0.15, z * 0.1, -1, 0.55, z * 0.25);           // horns
    spike(head, 0.03, 0.35, fin, -0.05, 0.08, z * 0.18, -1, 0.1, z * 0.6);           // cheek frills
    spike(head, 0.025, 0.3, fin, -0.1, -0.05, z * 0.15, -1, -0.3, z * 0.6);
    spike(head, 0.008, 0.45, belly, 0.55, 0.0, z * 0.08, -0.6, -0.5, z * 0.7);       // whiskers
  }
  for (let i = 0; i < 5; i++) spike(head, 0.04, 0.22 + i * 0.04, fin, 0.1 - i * 0.09, 0.18, 0, -0.5, 1, 0);   // crest
  head.rotation.y = -0.45;
  const curve = (u, t) => new THREE.Vector3(
    -0.4 + 0.5 * u - 0.35 * Math.sin(u * Math.PI * 1.3) + Math.sin(t * 0.9 + u * 2) * 0.06 * u,
    0.05 + 2.05 * u,
    0.22 * Math.sin(u * Math.PI * 1.6 + t * 1.2) * (0.4 + u * 0.6));
  root.userData.update = t => {
    segs.forEach((s, i) => s.position.copy(curve(i / N, t)));
    head.position.copy(curve(1, t)).add(new THREE.Vector3(0.12, 0.08, 0));
    head.rotation.z = -0.15 + Math.sin(t * 1.3) * 0.08;
    jaw.rotation.z = -0.35 - (Math.sin(t * 2.5) + 1) * 0.12;
  };
  root.userData.update(0);
  return root;
}

// Rock Golem: big blocky dark stone with a glowing orange core and glowing cracks
function buildGolem() {
  const root = new THREE.Group();
  root.userData.view = { pos: [2.0, 1.9, 4.2], target: [0, 1.1, 0] };
  const stone = 0x3c3a38, stone2 = 0x555048, glow = 0xff5a00;
  const gm = M(glow, 2);
  const body = new THREE.Group();
  root.add(body);
  put(body, box(0.8, 0.35, 0.5, stone), 0, 0.78, 0);
  const torso = put(body, box(1.1, 0.8, 0.72, stone), 0, 1.38, 0, 0.12, 0, 0);
  for (const s of [-1, 1]) put(torso, box(0.46, 0.38, 0.12, stone2), s * 0.27, 0.12, 0.36, 0, s * 0.08, s * 0.05);
  put(torso, box(0.34, 0.3, 0.1, stone2), 0, -0.24, 0.36);
  put(torso, cyl(0.17, 0.17, 0.08, glow, 8, 2.5), 0, 0.0, 0.4, Math.PI / 2, 0, 0);       // glowing core
  put(torso, cyl(0.24, 0.24, 0.05, 0x2a2826, 8), 0, 0.0, 0.37, Math.PI / 2, 0, 0);
  torso.add(zigzag([new THREE.Vector3(-0.45, 0.3, 0.37), new THREE.Vector3(-0.3, 0.1, 0.37), new THREE.Vector3(-0.42, -0.15, 0.37), new THREE.Vector3(-0.25, -0.35, 0.37)], gm, 0.04));
  torso.add(zigzag([new THREE.Vector3(0.45, 0.25, 0.37), new THREE.Vector3(0.3, 0.05, 0.37), new THREE.Vector3(0.4, -0.2, 0.37)], gm, 0.04));
  put(body, box(0.95, 0.06, 0.6, glow, 2), 0, 0.98, 0);   // glowing gap at the waist
  const head = new THREE.Group();
  head.position.set(0, 1.92, 0.18);
  body.add(head);
  head.add(box(0.4, 0.32, 0.38, stone2));
  put(head, box(0.46, 0.1, 0.16, stone), 0, 0.12, 0.16);
  for (const x of [-0.1, 0.1]) put(head, box(0.1, 0.05, 0.03, glow, 2.5), x, 0.03, 0.2);
  put(head, box(0.2, 0.03, 0.03, glow, 1.8), 0, -0.09, 0.2);
  const arms = [];
  for (const s of [-1, 1]) {
    put(body, new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), M(stone2)), s * 0.72, 1.78, 0);   // shoulder boulders
    const sh = new THREE.Group();
    sh.position.set(s * 0.78, 1.62, 0.05);
    body.add(sh);
    put(sh, box(0.32, 0.5, 0.32, stone), 0, -0.3, 0, 0, 0, s * 0.08);
    put(sh, box(0.3, 0.06, 0.3, glow, 2), 0, -0.6, 0);
    put(sh, box(0.42, 0.55, 0.42, stone2), s * 0.04, -0.92, 0.04);
    put(sh, box(0.5, 0.42, 0.5, stone), s * 0.05, -1.36, 0.08);
    put(sh, box(0.04, 0.3, 0.02, glow, 2), s * 0.12, -0.92, 0.26);
    arms.push(sh);
    put(body, box(0.36, 0.45, 0.38, stone2), s * 0.26, 0.42, 0);
    put(body, box(0.3, 0.05, 0.32, glow, 2), s * 0.26, 0.66, 0);
    put(body, box(0.46, 0.18, 0.58, stone), s * 0.26, 0.09, 0.06);
  }
  put(body, new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), M(stone)), -0.2, 1.85, -0.35);
  put(body, new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), M(stone2)), 0.25, 1.9, -0.3);
  root.userData.update = t => {
    body.position.y = Math.sin(t * 1.2) * 0.03;
    arms[0].rotation.x = Math.sin(t * 1.2) * 0.15;
    arms[1].rotation.x = -Math.sin(t * 1.2) * 0.15;
    head.rotation.y = Math.sin(t * 0.5) * 0.3;
  };
  return root;
}

// Wolf: big shaggy dark-blue wolf on four legs, white mane, red eyes, mouth open
function buildWerewolf() {
  const root = new THREE.Group();
  root.userData.view = { pos: [2.6, 1.9, 3.4], target: [0, 1.1, 0.1] };
  const navy = 0x262a44, dark = 0x17182a, grey = 0xc4cad6, white = 0xeef0f6;
  const body = new THREE.Group();
  root.add(body);
  put(body, blob(1, 0.42, 0.42, 0.72, M(navy), 8), 0, 1.12, -0.05);
  put(body, blob(1, 0.46, 0.5, 0.42, M(grey), 8), 0, 1.22, 0.45);   // white mane / chest
  // shaggy fur
  for (let i = 0; i < 9; i++) {
    const z = -0.6 + i * 0.15;
    spike(body, 0.09, 0.32, i < 6 ? navy : dark, 0, 1.48 + Math.sin(i) * 0.03, z, 0, 1, -0.6);
    for (const s of [-1, 1]) spike(body, 0.08, 0.26, navy, s * 0.36, 1.25, z, s, 0.4, -0.5);
  }
  for (let i = 0; i < 12; i++) {
    const a = -1.4 + i / 11 * 2.8;
    spike(body, 0.09, 0.32, i % 2 ? grey : white, Math.sin(a) * 0.42, 1.05 + Math.abs(Math.cos(a)) * 0.05, 0.55 + Math.cos(a) * 0.25, Math.sin(a) * 0.6, -1, 0.4);
    spike(body, 0.08, 0.3, grey, Math.sin(a) * 0.4, 1.55, 0.4 + Math.cos(a) * 0.15, Math.sin(a), 0.6, -0.4);
  }
  // legs
  for (const s of [-1, 1]) for (const [z, back] of [[0.45, false], [-0.55, true]]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.24, back ? 1.0 : 0.95, z);
    body.add(hip);
    if (back) put(hip, blob(1, 0.2, 0.3, 0.26, M(navy), 7), 0, 0.05, 0);
    hip.add(limbMesh(back ? 0.15 : 0.13, 0.1, 0.5, M(navy)));
    const knee = put(hip, new THREE.Group(), 0, -0.5, back ? -0.05 : 0, back ? 0.3 : 0, 0, 0);
    knee.add(limbMesh(0.09, 0.075, 0.42, M(dark)));
    put(knee, blob(1, 0.1, 0.06, 0.14, M(grey), 6), 0, -0.44, 0.05);
    for (let k = -1; k <= 1; k++) put(knee, cone(0.015, 0.06, 0xffffff, 4), k * 0.04, -0.47, 0.19, Math.PI / 2, 0, 0);
  }
  // head
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.78);
  body.add(head);
  head.add(blob(1, 0.25, 0.23, 0.27, M(navy), 8));
  put(head, blob(1, 0.17, 0.12, 0.16, M(grey), 7), 0, -0.04, 0.12);   // pale face
  put(head, blob(1, 0.11, 0.09, 0.22, M(grey), 7), 0, -0.06, 0.3);    // snout
  put(head, blob(1, 0.07, 0.05, 0.06, M(0x111111), 6), 0, -0.01, 0.51);
  put(head, blob(1, 0.09, 0.05, 0.16, M(0x9a1020), 6), 0, -0.15, 0.3);
  const jaw = put(head, blob(1, 0.09, 0.035, 0.18, M(grey), 6), 0, -0.2, 0.28, 0.25, 0, 0);
  for (const s of [-1, 1]) {
    put(head, cone(0.02, 0.09, 0xffffff, 4), s * 0.06, -0.13, 0.42, Math.PI, 0, 0);   // fangs
    put(head, cone(0.018, 0.07, 0xffffff, 4), s * 0.05, -0.19, 0.38);
    put(head, ball(0.04, 0xff3030, 6, 2.2), s * 0.1, 0.05, 0.22);
    put(head, box(0.12, 0.03, 0.05, dark), s * 0.1, 0.1, 0.22, 0, 0, s * 0.35);
    const ear = put(head, cone(0.09, 0.32, navy, 4), s * 0.15, 0.28, -0.05, -0.15, 0, -s * 0.3);
    put(ear, cone(0.05, 0.2, grey, 4), 0, -0.02, 0.03);
    spike(head, 0.07, 0.24, grey, s * 0.2, -0.05, 0.05, s, -0.3, -0.5);   // cheek fur
    spike(head, 0.06, 0.2, white, s * 0.18, -0.12, 0.0, s * 0.6, -1, -0.3);
  }
  spike(head, 0.06, 0.22, navy, 0, 0.2, -0.1, 0, 1, -0.8);
  // bushy tail
  const tail = new THREE.Group();
  tail.position.set(0, 1.25, -0.72);
  body.add(tail);
  for (let i = 0; i < 6; i++) put(tail, ball(0.11 + Math.sin(i / 5 * Math.PI) * 0.06, i > 3 ? grey : navy, 6), 0, -i * 0.1, -i * 0.12);
  root.userData.update = t => {
    body.position.y = Math.sin(t * 2) * 0.02;
    head.rotation.y = Math.sin(t * 0.8) * 0.3;
    jaw.rotation.x = 0.25 + Math.sin(t * 2.2) * 0.1;
    tail.rotation.y = Math.sin(t * 3) * 0.35;
  };
  return root;
}

// Shadow Kraken: glowing purple, a glowing crest, lots of curling tentacles
function buildKraken() {
  const root = new THREE.Group();
  root.userData.view = { pos: [0.4, 1.9, 4.8], target: [0, 1.4, 0] };
  const purple = 0x7a2ad0, deep = 0x4a1890, glow = 0xff70ff, pink = 0xffa0ff;
  const head = new THREE.Group();
  root.add(head);
  head.add(blob(1, 0.5, 0.72, 0.5, M(purple, 0.35), 9));
  put(head, cone(0.3, 0.55, purple, 8, 0.35), 0, 0.85, -0.05);
  for (const s of [-1, 1]) {
    put(head, blob(1, 0.14, 0.12, 0.12, M(deep, 0.3), 6), s * 0.24, 0.0, 0.38);   // brows
    put(head, ball(0.1, glow, 7, 2.5), s * 0.22, -0.12, 0.42);
    put(head, box(0.02, 0.1, 0.03, 0x220033), s * 0.22, -0.12, 0.52);
    for (let k = 0; k < 3; k++) spike(head, 0.05, 0.25 - k * 0.04, glow, s * 0.18, 0.55 - k * 0.2, 0.3, s * 0.5, 1, 0.2, 1.5);
  }
  head.add(zigzag([new THREE.Vector3(0, 1.1, 0.12), new THREE.Vector3(0.05, 0.8, 0.38), new THREE.Vector3(-0.05, 0.55, 0.47), new THREE.Vector3(0.04, 0.3, 0.5), new THREE.Vector3(0, 0.12, 0.5)], M(glow, 2.5), 0.06));
  for (let i = 0; i < 6; i++) put(head, ball(0.04, glow, 5, 2), Math.cos(i * 1.1) * 0.42, 0.25 + (i % 3) * 0.18, Math.sin(i * 1.1) * 0.35 - 0.1);
  // The tentacles: chains of balls. All the purple balls are ONE instanced mesh and all the pink suckers another,
  // so the whole Kraken's tentacles cost 2 draw calls (they used to be ~170 separate balls, one draw call each).
  const tentacles = [];
  const T = 10, L = lowDetail < 1 ? 12 : 17;   // (little monsters: fewer, more spaced balls per tentacle, same length)
  const unit = new THREE.SphereGeometry(1, Math.max(6, Math.round(9.6 * lowDetail)), Math.max(4, Math.round(6.4 * lowDetail)));
  const nPink = T * Array.from({ length: L }, (_, i) => i % 4 === 3).filter(Boolean).length;
  const inst = { purple: new THREE.InstancedMesh(unit, M(purple, 0.35), T * L - nPink), pink: new THREE.InstancedMesh(unit, M(pink, 0.9), nPink) };
  root.add(inst.purple, inst.pink);
  const used = { purple: 0, pink: 0 };
  for (let k = 0; k < T; k++) {
    const front = k < 6;
    const a = front ? -1.1 + k / 5 * 2.2 : Math.PI + (k - 7.5) * 0.7;   // 6 hang in front like a beard, 4 spread at the back
    const balls = [];
    for (let i = 0; i < L; i++) {
      const kind = i % 4 === 3 ? 'pink' : 'purple';
      balls.push({ mesh: inst[kind], idx: used[kind]++, r: Math.max(0.05, (front ? 0.15 : 0.17) - i * 0.12 / (L - 1)) });
    }
    tentacles.push({ a, front, balls });
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  root.userData.update = t => {
    head.position.set(0, 1.85 + Math.sin(t * 1.5) * 0.05, 0);
    for (const { a, front, balls } of tentacles) {
      balls.forEach((b, i) => {
        const f = i / (L - 1);
        const sway = Math.sin(t * 2 + a * 3 + i * 0.45) * 0.12 * f;
        if (front) {
          const r = 0.3 + f * 0.25 + Math.max(0, f - 0.75) * 1.2;
          _p.set(Math.sin(a) * r + sway, 1.45 - f * 1.35 + Math.max(0, f - 0.8) * 0.9, 0.3 + Math.cos(a) * r * 0.6 + Math.abs(sway));
        } else {
          const r = 0.35 + f * 1.1;
          _p.set(Math.sin(a + sway) * r, 1.3 - f * 1.2 + Math.max(0, f - 0.7) * 1.4 + Math.sin(t * 2 + i * 0.5 + a) * 0.05, Math.cos(a + sway) * r);
        }
        b.mesh.setMatrixAt(b.idx, _m.compose(_p, _q, _s.setScalar(b.r)));
      });
    }
    inst.purple.instanceMatrix.needsUpdate = inst.pink.instanceMatrix.needsUpdate = true;
  };
  root.userData.update(0);
  for (const im of [inst.purple, inst.pink]) { im.computeBoundingSphere(); im.boundingSphere.radius *= 1.4; }   // (a bit of room for the wiggle)
  return root;
}

// All five monsters side by side (to compare with the design sheet)
function buildMonsterLineup() {
  const root = new THREE.Group();
  root.userData.view = { pos: [0, 3.2, 10.5], target: [0, 1.3, 0] };
  const list = [[buildSerpent, -7.5], [buildGolem, -3.8], [buildWerewolf, 0], [buildKraken, 3.8], [buildSharkShip, 8]];
  const parts = list.map(([fn, x]) => { const m = fn(); m.position.x = x; if (fn === buildWerewolf) m.rotation.y = 0.6; if (fn === buildSharkShip) { m.rotation.y = -0.9; m.scale.setScalar(0.85); } root.add(m); return m; });
  root.userData.update = t => parts.forEach(p => p.userData.update?.(t));
  return root;
}

// ---------- Ships ----------
// Pirate look like the design sheet: black sails with a white skull and crossbones
const PIRATE_SAIL = 0x2a2a30;
function addSailSkull(g) {
  put(g, ball(0.17, 0xf2efe6, 8), 0.2, 2.68, 0).scale.set(0.45, 1, 1);
  put(g, box(0.07, 0.1, 0.18, 0xf2efe6), 0.2, 2.5, 0);
  for (const z of [-0.06, 0.06]) put(g, ball(0.04, 0x111111, 6), 0.2, 2.7, z).scale.set(2.4, 1, 1);
  for (const a of [0.75, -0.75]) put(g, box(0.05, 0.05, 0.62, 0xf2efe6), 0.2, 2.35, 0, a, 0, 0);
}
function buildShipBody(hullColor = 0x7a4a24, sailColor = 0xf0e6cc, skull = false) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-1.5, 0.9); shape.lineTo(-1.3, 0); shape.lineTo(1.2, 0); shape.lineTo(1.8, 0.9); shape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: false });
  hullGeo.translate(0, 0, -0.5);
  g.add(new THREE.Mesh(hullGeo, M(hullColor)));
  put(g, box(3.1, 0.06, 0.92, 0xb88a50), 0.1, 0.9, 0);
  put(g, box(0.7, 0.45, 0.9, 0x5a3418), -1.1, 1.15, 0);
  for (const z of [-0.5, 0.5]) put(g, box(3.0, 0.12, 0.04, 0x5a3418), 0.15, 0.98, z);
  for (let i = 0; i < 4; i++) for (const z of [-0.51, 0.51]) put(g, cyl(0.05, 0.05, 0.02, 0x222222, 8), -0.5 + i * 0.5, 0.6, z, Math.PI / 2, 0, 0);
  const mast = put(g, cyl(0.05, 0.06, 2.6, 0x5a3418, 6), 0.2, 2.2, 0);
  put(g, box(0.04, 0.9, 1.3, sailColor), 0.2, 2.6, 0);
  put(g, box(0.04, 0.7, 1.1, sailColor), 0.2, 1.6, 0);
  const flag = skullFlag(0.7, 0.48);
  put(g, flag, -0.17, 3.25, 0, 0, Math.PI / 2, 0);
  g.userData.flag = flag;
  if (skull) addSailSkull(g);
  return g;
}

function buildPirateShip() {
  const root = new THREE.Group();
  root.userData.view = { pos: [3, 2.6, 5], target: [0, 1.3, 0] };
  const water = put(root, cyl(3.2, 3.2, 0.05, 0x2a7fd0, 16), 0, 0.25, 0);
  water.material = new THREE.MeshStandardMaterial({ color: 0x2a7fd0, transparent: true, opacity: 0.75, flatShading: true });
  const ship = buildShipBody(undefined, PIRATE_SAIL, true);
  root.add(ship);
  root.userData.update = t => {
    ship.rotation.x = Math.sin(t * 1.2) * 0.04;
    ship.position.y = Math.sin(t * 1.5) * 0.04;
    ship.userData.flag.rotation.x = Math.sin(t * 4) * 0.15;
  };
  return root;
}

function buildSharkShip() {
  const root = buildPirateShip();
  const ship = root.children[1];
  const navy = 0x2a3a5a, white = 0xe8eef4;
  ship.children[0].material = M(navy);
  put(ship, box(2.9, 0.18, 1.04, white), 0.0, 0.12, 0);   // white belly along the bottom
  // A giant shark face on the front of the ship, mouth wide open
  const head = new THREE.Group();
  head.position.set(1.7, 0.55, 0);
  ship.add(head);
  put(head, blob(1, 0.7, 0.42, 0.6, M(navy), 9), 0, 0.3, 0, 0, 0, 0.18);           // top of the head
  put(head, blob(1, 0.32, 0.24, 0.36, M(navy), 8), 0.55, 0.42, 0, 0, 0, 0.25);     // snout
  put(head, blob(1, 0.62, 0.2, 0.55, M(white), 8), 0.08, -0.38, 0, 0, 0, -0.2);    // lower jaw
  put(head, blob(1, 0.5, 0.32, 0.48, M(0x5a0a1a), 7), 0.18, -0.08, 0);             // inside the mouth
  put(head, blob(1, 0.25, 0.08, 0.25, M(0xc04050), 6), 0.3, -0.3, 0);              // tongue
  for (let i = 0; i <= 12; i++) {
    const a = -1.35 + i / 12 * 2.7;
    const x = 0.12 + Math.cos(a) * 0.58, z = Math.sin(a) * 0.5;
    const big = 1 - Math.abs(a) / 2.2;
    put(head, cone(0.06, 0.12 + big * 0.14, 0xffffff, 4), x, 0.04 + Math.cos(a) * 0.12, z, Math.PI, 0, 0);   // top teeth
    put(head, cone(0.055, 0.1 + big * 0.12, 0xffffff, 4), x - 0.04, -0.27 + Math.cos(a) * 0.05, z * 0.95);    // bottom teeth
  }
  for (const z of [-1, 1]) {
    put(head, ball(0.08, 0xffffff, 6), 0.3, 0.38, z * 0.48);
    put(head, ball(0.05, 0x111111, 5), 0.34, 0.38, z * 0.54);
    for (let k = 0; k < 3; k++) put(head, box(0.03, 0.3, 0.03, 0x15203a), -0.35 - k * 0.1, 0.2, z * 0.55, 0, 0, 0.15);   // gills
  }
  put(ship, cone(0.3, 0.75, navy, 4), 0.9, 1.3, 0, 0, 0, -0.4);   // shark fin on deck
  ship.children.filter(c => c.geometry?.type === 'BoxGeometry' && c.material === M(0xf0e6cc)).forEach(s => s.material = M(0x2a2a2a));
  return root;
}

// ---------- World map: 18 islands ----------
const ISLANDS = [
  [1, 'Starter Isle', 335, 550, 'starter'], [2, 'Windmill Village', 465, 525, 'windmill'],
  [3, 'Coral Coast', 560, 545, 'coral'], [4, 'Shipwright Cove', 540, 620, 'shipwright'],
  [5, '???', 470, 600, 'mystery'], [6, 'Ruin Depths', 410, 640, 'ruin'],
  [7, 'Bamboo Vale', 300, 645, 'bamboo'], [8, 'Beast Jungle', 180, 645, 'jungle'],
  [9, 'Ghost Harbor', 70, 595, 'ghost'], [10, 'Mirage Sands', 205, 525, 'desert'],
  [11, 'Storm Atoll', 60, 515, 'storm'], [12, 'Boulder Bay', 530, 465, 'boulder'],
  [13, 'Volcano Core', 405, 460, 'volcano'], [14, 'Crystal Reef', 260, 460, 'crystal'],
  [15, 'Shadow Grove', 95, 445, 'shadow'], [16, 'Frostspire', 205, 405, 'frost'],
  [17, 'Skyreach', 330, 385, 'sky'], [18, 'Divine Isle', 455, 400, 'divine'],
];

function buildIsland(theme, root) {
  const g = new THREE.Group();
  const caps = { starter: 0x4fb04a, windmill: 0x5fc050, coral: 0xf0d8a0, shipwright: 0xe8d090, mystery: 0x4fb04a,
    ruin: 0x7a9a6a, bamboo: 0x4a9a3a, jungle: 0x2f7a2f, ghost: 0x4a4a52, desert: 0xf0c870, storm: 0x6a6e78,
    boulder: 0xc8b088, volcano: 0x4a3028, crystal: 0x40b0b0, shadow: 0x3a2050, frost: 0xf0f6ff, sky: 0x5fc050, divine: 0xf0e8c0 };
  const floating = theme === 'sky' || theme === 'divine';
  const top = new THREE.Group();
  g.add(top);
  put(top, cyl(0.52, 0.42, 0.3, floating ? 0x8a7a6a : 0xe0c890, 8), 0, 0.05, 0);
  put(top, cyl(0.5, 0.5, 0.05, caps[theme], 8), 0, 0.22, 0);
  const d = new THREE.Group();
  d.position.y = 0.245;
  top.add(d);
  if (floating) {
    top.position.y = 0.7;
    put(top, cone(0.42, 0.6, 0x7a6a5a, 7), 0, -0.4, 0, Math.PI, 0, 0);
  }
  switch (theme) {
    case 'starter':
      put(d, cyl(0.07, 0.09, 0.45, 0xeeeeee, 8), 0, 0.22, 0);
      put(d, cone(0.11, 0.15, 0xc0302a, 8), 0, 0.52, 0);
      put(d, cyl(0.03, 0.03, 0.5, 0x7fe8ff, 6, 1.5), 0, 0.85, 0);
      tree(d, 0.28, 0.15); tree(d, -0.3, -0.1); tree(d, -0.15, 0.3, 0.8);
      break;
    case 'windmill': {
      hut(d, -0.2, 0.15); hut(d, 0.25, 0.2, 0.8, 0xe0d0b0, 0x3a6ac0);
      put(d, cyl(0.06, 0.09, 0.45, 0xe8dcc0, 8), 0.05, 0.22, -0.15);
      const blades = put(d, new THREE.Group(), 0.05, 0.42, -0.04);
      for (let i = 0; i < 4; i++) put(blades, box(0.04, 0.32, 0.01, 0xf5f0e0), 0, 0, 0, 0, 0, i * Math.PI / 2).geometry.translate(0, 0.16, 0);
      spinner(root, blades, 'z', 1.5);
      break;
    }
    case 'coral':
      for (let i = 0; i < 6; i++) put(d, ball(0.06 + (i % 3) * 0.02, [0xff70a0, 0xff9a6a, 0xff50c0][i % 3], 6), Math.cos(i) * 0.3, 0.05, Math.sin(i) * 0.3);
      palm(d, 0, 0); palm(d, -0.15, 0.25, 0.8);
      break;
    case 'shipwright': {
      const s = buildShipBody();
      s.scale.setScalar(0.15);
      put(d, s, 0.12, 0, 0.1, 0, 0.6, 0);
      put(d, box(0.4, 0.03, 0.1, 0x8a6a3a), -0.25, 0.02, 0.1);
      hut(d, -0.25, -0.2, 0.9, 0x9a7048, 0x6a3a1a);
      break;
    }
    case 'mystery':
      tree(d, 0.2, 0); tree(d, -0.2, 0.1); tree(d, 0, -0.25, 0.8);
      break;
    case 'ruin':
      [[0.25, 0.1, 0.4], [-0.2, 0.2, 0.25], [0.05, -0.25, 0.32], [-0.3, -0.15, 0.15]].forEach(([x, z, h]) => put(d, cyl(0.05, 0.05, h, 0xb0aaa0, 6), x, h / 2, z));
      put(d, box(0.4, 0.06, 0.08, 0xb0aaa0), 0.1, 0.42, 0.05, 0, 0.6, 0.15);
      break;
    case 'bamboo':
      for (let i = 0; i < 14; i++) {
        const h = 0.3 + (i % 4) * 0.08;
        put(d, cyl(0.015, 0.015, h, 0x7ac040, 5), Math.cos(i * 2.4) * 0.35 * Math.sqrt(i / 14), h / 2, Math.sin(i * 2.4) * 0.35 * Math.sqrt(i / 14));
      }
      break;
    case 'jungle':
      tree(d, 0, 0, 1.6, 0x1f6a24); tree(d, 0.28, 0.15, 1.2, 0x2a7f2a); tree(d, -0.28, 0.1, 1.3, 0x1f6a24); tree(d, 0.05, 0.3, 1, 0x3a8f2f); tree(d, -0.1, -0.3, 1.1, 0x2a7f2a);
      break;
    case 'ghost':
      put(d, box(0.4, 0.03, 0.1, 0x3a3028), 0.25, 0.03, 0.15, 0, 0.3, 0.05);
      put(d, cyl(0.03, 0.04, 0.35, 0x3a2a20, 5), -0.15, 0.17, 0);
      put(d, cyl(0.015, 0.02, 0.18, 0x3a2a20, 4), -0.1, 0.32, 0, 0, 0, -0.8);
      for (let i = 0; i < 3; i++) put(d, ball(0.045, 0x8affc0, 6, 1.5), -0.25 + i * 0.2, 0.35 + (i % 2) * 0.1, -0.2);
      break;
    case 'desert':
      put(d, cone(0.25, 0.3, 0xe0b060, 4), 0.05, 0.15, -0.05, 0, Math.PI / 4, 0);
      palm(d, -0.3, 0.15, 0.8); palm(d, 0.3, 0.25, 0.7);
      break;
    case 'storm':
      for (let i = 0; i < 5; i++) put(d, ball(0.15, 0x3a3e48, 6), -0.25 + i * 0.12, 0.85 + (i % 2) * 0.06, (i % 2) * 0.1);
      d.add(zigzag([new THREE.Vector3(0, 0.8, 0), new THREE.Vector3(0.08, 0.6, 0), new THREE.Vector3(-0.04, 0.45, 0), new THREE.Vector3(0.06, 0.25, 0)], M(0xffe040, 2), 0.03));
      tree(d, -0.25, 0.2, 0.8, 0x3a5a3a);
      break;
    case 'boulder':
      for (let i = 0; i < 5; i++) put(d, rock(0.08 + (i % 3) * 0.04, 0x8a8278), Math.cos(i * 1.3) * 0.3, 0.06, Math.sin(i * 1.3) * 0.3);
      hut(d, 0, 0, 1, 0xc8b088, 0x8a5a3a);
      break;
    case 'volcano':
      put(d, cone(0.42, 0.6, 0x5a3a2a, 8), 0, 0.3, 0);
      put(d, cyl(0.1, 0.12, 0.04, 0xff6020, 8, 1.5), 0, 0.57, 0);
      for (const a of [0.5, 2.5, 4]) put(d, box(0.04, 0.4, 0.02, 0xff5010, 1.2), Math.cos(a) * 0.17, 0.32, Math.sin(a) * 0.17, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      break;
    case 'crystal':
      for (let i = 0; i < 7; i++) {
        const c = put(d, new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + (i % 3) * 0.03), M([0x60f0ff, 0xff80e0, 0xa080ff][i % 3], 0.8)), Math.cos(i * 0.9) * 0.3, 0.12, Math.sin(i * 0.9) * 0.3);
        c.scale.y = 2;
      }
      put(d, box(0.15, 0.25, 0.15, 0xc0d8f0), 0, 0.12, 0);
      put(d, cone(0.1, 0.18, 0x5a8af0, 4), 0, 0.33, 0, 0, Math.PI / 4, 0);
      break;
    case 'shadow':
      put(d, cone(0.3, 0.6, 0x2a1240, 5), 0, 0.3, 0);
      for (let i = 0; i < 5; i++) {
        const c = put(d, new THREE.Mesh(new THREE.OctahedronGeometry(0.06), M(0xb050ff, 1.2)), Math.cos(i * 1.3) * 0.35, 0.12, Math.sin(i * 1.3) * 0.35);
        c.scale.y = 2.2;
      }
      break;
    case 'frost':
      put(d, cone(0.3, 0.7, 0xf4f8ff, 6), -0.05, 0.35, 0);
      put(d, cone(0.2, 0.5, 0xd8e8ff, 6), 0.25, 0.25, 0.15);
      put(d, cone(0.18, 0.4, 0xe8f2ff, 6), -0.28, 0.2, 0.2);
      put(d, new THREE.Mesh(new THREE.OctahedronGeometry(0.06), M(0x9ad8ff, 0.6)), 0.25, 0.1, -0.25);
      break;
    case 'sky':
      put(d, box(0.3, 0.25, 0.25, 0xeef0f5), 0, 0.12, 0);
      for (const [x, z] of [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]]) {
        put(d, cyl(0.06, 0.06, 0.4, 0xeef0f5, 8), x, 0.2, z);
        put(d, cone(0.08, 0.15, 0x4a7ae0, 8), x, 0.47, z);
      }
      break;
    case 'divine':
      put(d, cyl(0.32, 0.35, 0.06, 0xf5f0e0, 10), 0, 0.03, 0);
      for (let i = 0; i < 6; i++) put(d, cyl(0.025, 0.025, 0.3, 0xf5f0e0, 6), Math.cos(i * 1.05) * 0.25, 0.2, Math.sin(i * 1.05) * 0.25);
      put(d, new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffd040, 0.5)), 0, 0.35, 0);
      break;
  }
  return g;
}

function buildWorldMap() {
  const root = new THREE.Group();
  root.userData.view = { pos: [0, 7, 7.5], target: [0, 0, 0.3] };
  root.userData.hideFloor = true;
  const ocean = put(root, cyl(5.6, 5.6, 0.1, 0x1f78c8, 24), 0, 0, 0);
  ocean.material = new THREE.MeshStandardMaterial({ color: 0x1f78c8, flatShading: true, roughness: 0.4 });
  const pts = {};
  for (const [num, name, sx, sy, theme] of ISLANDS) {
    const x = (sx - 315) / 62, z = (sy - 540) / 50;
    pts[num] = new THREE.Vector3(x, 0.08, z);
    const isl = buildIsland(theme, root);
    isl.position.set(x, 0, z);
    root.add(isl);
    tag(root, num + '. ' + name, '#ffffff', x, theme === 'sky' || theme === 'divine' ? 1.75 : theme === 'storm' ? 1.45 : 1.1, z, 1.3);
  }
  // Dotted sea routes from Starter Isle
  const lineMat = new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.12, gapSize: 0.1 });
  for (const n of [2, 6, 7, 10, 13, 14, 17]) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([pts[1], pts[n]]), lineMat);
    line.computeLineDistances();
    root.add(line);
  }
  return root;
}

// ---------- Chip shop + chips ----------
const CHIPS = [
  ['Island Chip', 0x2a7aff, 'anchor', '#8ab8ff'], ['Spawn Chip', 0x2fbf4a, 'house', '#90f0a0'],
  ['EXP Chip', 0xf0b020, 'star', '#ffe080'], ['Spirit Chip', 0xe0302a, 'flame', '#ff9080'],
  ['Race Chip', 0x8a3cff, 'star', '#c8a0ff'], ['Fruit Chip', 0x2aa0ff, 'fruit', '#90d8ff'],
  ['Awakening Chip', 0xff9a20, 'star', '#ffc080'], ['Event Chip', 0xff50c0, 'star', '#ffa0e0'],
];

function emblem(type) {
  const g = new THREE.Group();
  const w = 0xffffff;
  if (type === 'star') {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.08 : 0.19, a = Math.PI / 2 + i * Math.PI / 5;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), M(w, 0.3)));
  } else if (type === 'anchor') {
    put(g, box(0.04, 0.28, 0.03, w, 0.3), 0, 0, 0.015);
    put(g, box(0.18, 0.04, 0.03, w, 0.3), 0, 0.08, 0.015);
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 4, 12, Math.PI), M(w, 0.3)), 0, -0.04, 0.015, 0, 0, Math.PI);
  } else if (type === 'house') {
    put(g, box(0.2, 0.15, 0.03, w, 0.3), 0, -0.06, 0.015);
    put(g, cone(0.18, 0.13, w, 3, 0.3), 0, 0.08, 0.015);
  } else if (type === 'flame') {
    put(g, cone(0.11, 0.3, w, 6, 0.3), 0, 0, 0.015).scale.z = 0.2;
    put(g, cone(0.06, 0.18, w, 6, 0.3), 0.08, -0.05, 0.015, 0, 0, -0.4).scale.z = 0.2;
  } else if (type === 'fruit') {
    put(g, ball(0.12, w, 8, 0.3), 0, -0.02, 0.015).scale.z = 0.25;
    put(g, blob(0.06, 1, 0.4, 0.3, M(w, 0.3), 5), 0.05, 0.13, 0.015);
  }
  return g;
}

function chipCoin(color, type, r = 0.35) {
  const g = new THREE.Group();
  const holder = new THREE.Group();
  g.add(holder);
  put(holder, cyl(r, r, 0.08, color, 20, 0.35), 0, 0, 0, Math.PI / 2, 0, 0);
  put(holder, new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 5, 20), M(0xffd860, 0.4)), 0, 0, 0);
  const s = r / 0.35;
  const front = emblem(type); front.scale.setScalar(s); front.position.z = 0.04; holder.add(front);
  const back = emblem(type); back.scale.setScalar(s); back.position.z = -0.04; back.rotation.y = Math.PI; holder.add(back);
  g.userData.holder = holder;
  return g;
}

function buildChips() {
  const root = new THREE.Group();
  root.userData.view = { pos: [0, 1.3, 4.6], target: [0, 1.2, 0] };
  const coins = [];
  CHIPS.forEach(([name, color, type, hex], i) => {
    const c = chipCoin(color, type);
    c.position.set(((i % 4) - 1.5) * 1.0, 1.75 - Math.floor(i / 4) * 1.1, 0);
    tag(c, name, hex, 0, -0.5, 0, 1.1);
    root.add(c);
    coins.push(c);
  });
  root.userData.update = t => coins.forEach((c, i) => { c.userData.holder.rotation.y = t * 1.2 + i * 0.5; });
  return root;
}

function stall(p, awningA = 0xd0302a, awningB = 0xf5f0e8, w = 2.4) {
  put(p, box(w, 0.9, 0.7, 0x8a5a30), 0, 0.45, 0.3);
  put(p, box(w + 0.1, 0.06, 0.8, 0xb07a40), 0, 0.92, 0.3);
  // back wall: warm wooden planks in two shades with cross beams (like the design sheet's market stall)
  const pn = Math.max(4, Math.round(w / 0.3));
  for (let i = 0; i < pn; i++) put(p, box(w / pn - 0.015, 1.6, 0.1, i % 2 ? 0x9a6436 : 0x86542c), -w / 2 + (i + 0.5) * (w / pn), 1.3, -0.4);
  for (const y of [0.75, 1.85]) put(p, box(w + 0.05, 0.1, 0.13, 0x5a3418), 0, y, -0.38);
  for (const x of [-w / 2, w / 2]) for (const z of [-0.35, 0.6]) put(p, cyl(0.04, 0.04, 2.1, 0x5a3418, 6), x, 1.05, z);
  const n = Math.round(w / 0.3), aw = new THREE.Group();
  for (let i = 0; i < n; i++) put(aw, box(w / n, 0.04, 1.3, i % 2 ? awningB : awningA), -w / 2 + (i + 0.5) * (w / n), 2.3, 0.2, 0.4, 0, 0);
  // striped hanging front edge with round scallops underneath (like the design sheet's market awning)
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n), c = i % 2 ? awningB : awningA;
    put(aw, box(w / n, 0.22, 0.03, c), x, 1.95, 0.82);
    put(aw, cyl(w / n / 2, w / n / 2, 0.03, c, 8), x, 1.84, 0.81, Math.PI / 2, 0, 0);
  }
  // glue the awning into one piece per colour (2 draw calls instead of ~24)
  aw.updateMatrixWorld(true);
  for (const c of [awningA, awningB]) {
    const parts = aw.children.filter(m => m.material.color.getHex() === M(c).color.getHex()).map(m => m.geometry.clone().applyMatrix4(m.matrix));
    p.add(new THREE.Mesh(mergeGeometries(parts), M(c)));
  }
}

function buildChipShop() {
  const root = new THREE.Group();
  root.userData.view = { pos: [1.5, 2, 5], target: [0, 1.1, 0] };
  stall(root);
  tag(root, 'CHIP SHOP', '#ffd860', 0, 2.55, 0.4, 1.6);
  for (const [x, z] of [[-1.7, 0.6], [-1.9, 0.0], [1.75, 0.5]]) {
    put(root, cyl(0.22, 0.25, 0.55, 0x8a5a30, 10), x, 0.28, z);
    for (const y of [0.1, 0.45]) put(root, cyl(0.235, 0.255, 0.04, 0x333333, 10), x, y, z);
  }
  for (const x of [-1.0, 0, 1.0]) {
    put(root, cyl(0.005, 0.005, 0.2, 0x222222, 4), x, 2.0, 0.75);
    put(root, ball(0.08, 0xffc040, 6, 1.5), x, 1.86, 0.75);
  }
  CHIPS.forEach(([, color, type], i) => {
    const c = chipCoin(color, type, 0.12);
    c.position.set(-0.95 + i * 0.27, 1.08, 0.35);
    root.add(c);
  });
  return root;
}

// ---------- Key locations ----------
const spots = [];
const make = (name, fn) => spots.push([name, fn]);
{
  let root;   // set while building, so spinning parts know who to tell
  const spinnerProxy = (obj, axis, speed) => spinner(root, obj, axis, speed);
  make('Town / Hub', p => { hut(p, -0.35, 0, 2.2); hut(p, 0.3, -0.2, 2.6, 0xe8d8b0, 0x3a6ac0); hut(p, 0.2, 0.4, 1.8, 0xd0b890, 0x2f8f3a); });
  make('Fruit Dealer', p => {
    const s = new THREE.Group(); s.scale.setScalar(0.35); p.add(s); stall(s, 0x2f9e3a, 0xf5f0e8);
    [0xff7a1a, 0x4fb8ff, 0x8a3cff, 0xffd21a].forEach((c, i) => { const f = fancyFruit(c, 0.07, 1); f.position.set(-0.25 + i * 0.17, 0.42, 0.12); p.add(f); });
    // Like the design sheet: warm lanterns, fruit baskets and a hanging sign
    for (const x of [-0.42, 0.42]) { put(p, cyl(0.015, 0.015, 0.25, 0x3a2a1a, 4), x, 0.78, 0.22); put(p, ball(0.05, 0xffb040, 8, 1.6), x, 0.64, 0.22); }
    [[-0.5, 0.35, [0xff3a3a, 0x3ad0ff]], [0.52, 0.32, [0xa040ff, 0xffd21a]]].forEach(([x, z, cs]) => {
      put(p, cyl(0.1, 0.08, 0.1, 0x9a6a3a, 8), x, 0.05, z);
      cs.forEach((c, i) => { const f = fancyFruit(c, 0.05, 1); f.position.set(x + (i - 0.5) * 0.08, 0.14, z); p.add(f); });
    });
    put(p, box(0.36, 0.1, 0.02, 0xf0d8a0), 0, 0.92, 0.2);
    {   // painted words on the hanging sign
      const c = document.createElement('canvas'); c.width = 256; c.height = 72;
      const g = c.getContext('2d');
      g.fillStyle = '#f0d8a0'; g.fillRect(0, 0, 256, 72);
      g.strokeStyle = '#7a4a26'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 64);
      g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#c0302a'; g.fillText('FRUITS', 128, 53);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      put(p, new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.098), new THREE.MeshBasicMaterial({ map: t })), 0, 0.92, 0.212);
    }
  });
  make('Spirit Trainer', p => {
    put(p, box(0.8, 0.45, 0.6, 0x9a3a2a), 0, 0.22, -0.1);
    put(p, cone(0.65, 0.3, 0x2a2a2a, 4), 0, 0.6, -0.1, 0, Math.PI / 4, 0);
    put(p, cone(0.4, 0.25, 0x2a2a2a, 4), 0, 0.85, -0.1, 0, Math.PI / 4, 0);
    put(p, cyl(0.06, 0.06, 0.4, 0xc8a070, 6), 0.45, 0.2, 0.45);
    put(p, ball(0.08, 0xc8a070, 6), 0.45, 0.45, 0.45);
    // Like the design sheet: a dojo porch with red pillars, red lanterns and more training dummies
    put(p, box(1.0, 0.04, 0.35, 0x8a6a48), 0, 0.02, 0.32);
    for (const x of [-0.42, 0.42]) { put(p, cyl(0.035, 0.035, 0.5, 0xc0302a, 8), x, 0.25, 0.42); put(p, ball(0.05, 0xff3a2a, 8, 1.4), x, 0.42, 0.5); }
    put(p, box(0.95, 0.05, 0.06, 0xc0302a), 0, 0.5, 0.42);
    // dark doorway with cream paper sliding panels (shoji) on each side
    put(p, box(0.2, 0.32, 0.012, 0x2a1408), 0, 0.16, 0.205);
    for (const x of [-0.25, 0.25]) {
      put(p, box(0.2, 0.26, 0.012, 0xf5ecd0), x, 0.2, 0.205);
      put(p, box(0.012, 0.26, 0.016, 0x5a3418), x, 0.2, 0.208);
      put(p, box(0.2, 0.012, 0.016, 0x5a3418), x, 0.2, 0.208);
    }
    for (const x of [-0.55, 0.62]) { put(p, cyl(0.05, 0.05, 0.35, 0xc8a070, 6), x, 0.17, 0.62); put(p, box(0.28, 0.04, 0.04, 0xc8a070), x, 0.28, 0.62); put(p, ball(0.06, 0xc8a070, 6), x, 0.4, 0.62); }
  });
  make('Boss Arena', p => {
    put(p, cyl(0.7, 0.7, 0.06, 0x8a2020, 12), 0, 0.03, 0);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      put(p, cyl(0.06, 0.08, 0.6, 0x5a5050, 6), Math.cos(a) * 0.68, 0.3, Math.sin(a) * 0.68);
      put(p, ball(0.06, 0xff4020, 6, 1.5), Math.cos(a) * 0.68, 0.66, Math.sin(a) * 0.68);
    }
  });
  make('Quest Board', p => {
    for (const x of [-0.35, 0.35]) put(p, cyl(0.04, 0.04, 0.9, 0x5a3418, 6), x, 0.45, 0);
    put(p, box(0.8, 0.5, 0.05, 0x8a5a30), 0, 0.6, 0);
    {   // the board's front, painted: a QUESTS header and pinned notes with writing on them (like the design sheet's Quest Board)
      const c = document.createElement('canvas'); c.width = 320; c.height = 200;
      const g = c.getContext('2d');
      g.fillStyle = '#8a5a30'; g.fillRect(0, 0, 320, 200);
      for (let y = 0; y < 200; y += 25) { g.fillStyle = y % 50 ? '#7e5229' : '#93613a'; g.fillRect(0, y, 320, 24); }
      g.fillStyle = '#f0d8a0'; g.fillRect(95, 6, 130, 30); g.strokeStyle = '#5a3418'; g.lineWidth = 3; g.strokeRect(95, 6, 130, 30);
      g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#7a2a1a'; g.fillText('QUESTS', 160, 30);
      [[30, 48, '#ffffff', -0.08], [120, 52, '#fff0b0', 0.05], [215, 46, '#ffc8d8', -0.04], [65, 122, '#c8e8ff', 0.07], [170, 120, '#d8ffc8', -0.06]].forEach(([x, y, col, rot]) => {
        g.save(); g.translate(x + 35, y + 33); g.rotate(rot);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-33, -29, 70, 66);
        g.fillStyle = col; g.fillRect(-35, -33, 70, 66);
        g.fillStyle = '#5a5a6a'; for (let k = 0; k < 5; k++) g.fillRect(-26, -18 + k * 10, 40 + ((k * 13) % 12), 3);
        g.fillStyle = '#d02a2a'; g.beginPath(); g.arc(0, -28, 5, 0, Math.PI * 2); g.fill();
        g.restore();
      });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      put(p, new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })), 0, 0.6, 0.027);
    }
    // Like the design sheet: a little roof and lanterns
    put(p, box(0.95, 0.04, 0.25, 0x7a3a22), 0, 0.9, 0.02, 0.35, 0, 0);
    for (const x of [-0.42, 0.42]) put(p, ball(0.045, 0xffb040, 8, 1.6), x, 0.8, 0.08);
  });
  make('Upgrade Plaza', p => {
    put(p, cyl(0.7, 0.7, 0.04, 0xc8c0b0, 12), 0, 0.02, 0);
    put(p, cyl(0.35, 0.38, 0.15, 0x9a9488, 12), 0, 0.1, 0);
    put(p, cyl(0.3, 0.3, 0.02, 0x3ac8ff, 12, 0.5), 0, 0.17, 0);
    const beam = put(p, cyl(0.08, 0.08, 1.2, 0x7fe8ff, 8, 1.5), 0, 0.75, 0);
    beam.material = new THREE.MeshStandardMaterial({ color: 0x7fe8ff, emissive: 0x7fe8ff, emissiveIntensity: 1.5, transparent: true, opacity: 0.6 });
    // Like the design sheet: a big floating blue crystal that spins, and glowing pillars around the plaza
    const gem = put(p, new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0x6ad8ff, emissive: 0x3aa8ff, emissiveIntensity: 1.1, roughness: 0.2, metalness: 0.3, flatShading: true })), 0, 1.5, 0);
    gem.scale.set(1, 1.6, 1); spinnerProxy(gem, 'y', 0.8);
    {   // little glowing sparks circling the crystal the other way (one cheap draw)
      const N = 10, P = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P[i * 3] = Math.cos(a) * 0.42; P[i * 3 + 1] = 1.5 + Math.sin(a * 3) * 0.12; P[i * 3 + 2] = Math.sin(a) * 0.42; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      const sparks = new THREE.Points(g, new THREE.PointsMaterial({ map: glowSprite(0xffffff, 1).material.map, color: 0x9af0ff, size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      p.add(sparks); spinnerProxy(sparks, 'y', -1.4);
    }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; put(p, cyl(0.05, 0.06, 0.4, 0xd8d0c0, 8), Math.cos(a) * 0.6, 0.2, Math.sin(a) * 0.6); put(p, ball(0.06, 0x6ad8ff, 8, 1.5), Math.cos(a) * 0.6, 0.45, Math.sin(a) * 0.6); }
  });
  make('Ship Dock', p => {
    const w = put(p, box(1.4, 0.03, 1.4, 0x2a7fd0), 0, 0.015, 0);
    for (let i = 0; i < 6; i++) put(p, box(0.25, 0.03, 0.12, 0x9a7048), -0.3, 0.12, -0.5 + i * 0.15);
    for (const z of [-0.55, 0.3]) for (const x of [-0.42, -0.18]) put(p, cyl(0.03, 0.03, 0.25, 0x5a3418, 5), x, 0.1, z);
    const s = buildShipBody(); s.scale.setScalar(0.17); put(p, s, 0.3, 0.02, 0, 0, Math.PI / 2, 0);
  });
  make('Raid Portal', p => {
    put(p, cyl(0.5, 0.55, 0.08, 0x4a4a52, 10), 0, 0.04, 0);
    put(p, new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 16), M(0x5a5a64)), 0, 0.55, 0);
    const disk = put(p, new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), M(0x9a3cff, 1.2)), 0, 0.55, 0);
    {   // a glowing swirl (it spins, so it looks like a whirlpool vortex, like the design sheet's Raid Portal)
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.18, '#f0b0ff'); rg.addColorStop(0.55, '#9a3cff'); rg.addColorStop(1, '#3a0a6a');
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
      g.lineCap = 'round';
      for (let arm = 0; arm < 4; arm++) {
        g.beginPath();
        for (let k = 0; k <= 60; k++) { const t = k / 60, a = arm * Math.PI / 2 + t * 5.2, r = 10 + t * 118; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.strokeStyle = arm % 2 ? 'rgba(255,140,240,0.85)' : 'rgba(255,235,255,0.75)'; g.lineWidth = 9; g.stroke();
      }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      disk.material = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.1, side: THREE.DoubleSide });
    }
    spinnerProxy(disk, 'z', 1);
    // Like the design sheet: a stone arch, jagged rocks and glowing purple runes
    for (const x of [-0.5, 0.5]) put(p, box(0.14, 0.95, 0.14, 0x3a3640), x, 0.5, 0);
    put(p, box(1.18, 0.14, 0.16, 0x3a3640), 0, 1.02, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; put(p, cone(0.07, 0.28, 0x2a2630, 4), Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62 * 0.6, (i % 3 - 1) * 0.2, 0, ((i + 1) % 3 - 1) * 0.2); }
    for (const x of [-0.5, 0.5]) for (const y of [0.3, 0.6]) put(p, box(0.08, 0.08, 0.01, 0xc060ff, 2), x, y, 0.075);
  });
  // Build one key location by name (used by the game's town)
  buildKeyLocation = (name, owner) => {
    const p = new THREE.Group();
    root = owner || p;
    spots.find(s => s[0] === name)[1](p);
    return p;
  };
  buildKeyLocationsImpl = () => {
    root = new THREE.Group();
    const all = root;
    all.userData.view = { pos: [0, 5.5, 8], target: [0, 0.5, 0] };
    all.userData.hideFloor = true;
    spots.forEach(([name, fn], i) => {
    const p = new THREE.Group();
    p.position.set(((i % 4) - 1.5) * 2.3, 0, Math.floor(i / 4) * 2.4 - 1.2);
    put(p, cyl(0.85, 0.9, 0.1, 0x7a9a6a, 12), 0, -0.05, 0);
    fn(p);
    tag(p, name, '#ffffff', 0, 1.35, 0, 1.3);
    all.add(p);
  });
  return all;
  };
}
var buildKeyLocation, buildKeyLocationsImpl;
function buildKeyLocations() { return buildKeyLocationsImpl(); }

// ---------- Picker + buttons ----------
const MODELS = {
  'Gorilla Hero': buildGorilla,
  'Fruits: 8 Examples': buildFruitShelf,
  'Fruits: All 48': buildAllFruits,
  'Monsters: All 5': buildMonsterLineup,
  'Monster: Sea Dragon': buildSerpent,
  'Monster: Rock Golem': buildGolem,
  'Monster: Wolf': buildWerewolf,
  'Monster: Shadow Kraken': buildKraken,
  'Monster: Shark Ship': buildSharkShip,
  'World Map: 18 Islands': buildWorldMap,
  'Chip Shop': buildChipShop,
  'Chips: All 8': buildChips,
  'Key Locations': buildKeyLocations,
  'Pirate Ship': buildPirateShip,
};

export { setLowDetail, buildKeyLocation, buildShipBody, glowSprite, fruitBody, swirlTexture, stall, MODELS, MOVES, resetPose, FUR_COLORS, furMat, buildGorilla, buildIsland, fancyFruit, buildFruit, FRUITS, RARITIES, buildSerpent, buildGolem, buildWerewolf, buildKraken, buildPirateShip, buildSharkShip, buildChipShop, chipCoin, CHIPS, label, tree, palm, hut, M, put, ISLANDS };
