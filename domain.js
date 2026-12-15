// ================= Domain: Frozen Abyss =================
// The Cosmo Monkey's big power (Kace's GIF idea): close your eyes, reach out your hand, and the whole world
// turns into a frozen starry place: glowing rings in the sky, broken ice pillars, falling snow and an ice
// dragon swimming round overhead. Then ice crystals grow up round the enemy, freeze it solid, and it shatters.
//
// Our own version: a monkey in a dark cloak, our own dragon and pillars. Not a copy of anyone from a show.
//
// Try it:  game.html?domain        (a sparring bot to use it on)
// In the game: get the Cosmo Fruit, then press 4 (VR: hold trigger + grip + B). Every monster, boss and PvP player
// near you gets pulled in, frozen and shattered. Nobody near? A sparring robot stands in.
import * as THREE from 'three';
import { glowSprite, buildGorilla } from './models.js';

export const DOMAIN_LENGTH = 19;   // seconds
export const DOMAIN_COOLDOWN = 60;

const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const clamp01 = x => Math.max(0, Math.min(1, x));
const span = (e, a, b) => clamp01((e - a) / (b - a));
const add = (par, m, x, y, z) => { m.position.set(x, y, z); par.add(m); return m; };
const lit = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const shine = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const ICE = () => new THREE.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x2f7fc8, emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82, flatShading: true });

// The hero is YOU: the same Gorilla Hero you play as, with the same fur (it shares your fur material, so
// glowing furs glow here too). Only extra: eyelids for the eyes-closed moment. (faces -z)
function makeHero(ctx) {
  const g = new THREE.Group(), gor = buildGorilla(), p = gor.userData.parts;
  gor.scale.setScalar(0.62); gor.rotation.y = Math.PI; g.add(gor);
  ctx.dress?.(gor);   // your cosmetics stay on
  const lidMat = lit(0x8c8580), DARK = lit(0x111111), lids = [];
  for (const s of [-1, 1]) {
    const lid = add(p.head, new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), lidMat), s * 0.09, 0.045, 0.34); lid.scale.z = 0.75;
    add(lid, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.014, 0.01), DARK), 0, -0.01, 0.068);
    lids.push(lid);
  }
  g.userData = { parts: p, lids };
  return g;
}

// The sparring bot: a chunky friendly robot with one big eye (faces +z)
function makeBot() {
  const g = new THREE.Group(), M = lit(0x8a94a8, { metalness: 0.5, roughness: 0.4 }), D = lit(0x3a4050, { metalness: 0.4 });
  for (const s of [-1, 1]) add(g, new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.8, 0.4), D), s * 0.3, 0.4, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.75), M), 0, 1.3, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.05), shine(0xffa040, 0.8)), 0, 1.35, 0.39);
  const head = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), M), 0, 2.1, 0);
  add(head, new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), shine(0xff5040)), 0, 0.02, 0.37);
  add(head, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 4), D), 0, 0.5, 0);
  add(head, new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), shine(0xff5040)), 0, 0.7, 0);
  for (const s of [-1, 1]) { const a = add(g, new THREE.Group(), s * 0.68, 1.7, 0); a.add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 0.25).translate(0, -0.45, 0), D)); add(a, new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), M), 0, -0.95, 0); a.rotation.z = s * 0.25; }
  return g;
}

export function createDomain(ctx) {
  const { scene, params } = ctx;
  let on = false, T = 0, speed = 1, holdEnd = false, lastAt = null, lastOpts = {}, G = null, P = null, C = null, hitDone = false, targetName = 'Sparring Bot', onHit = null, foes = [];
  const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 500);

  // ---------- the words on screen ----------
  const ui = document.createElement('div');
  ui.id = 'domainUI';
  ui.innerHTML = `<style>
    #domainUI{position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;z-index:55;display:none}
    #domainUI .tint{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 45%,#02081cdd 100%)}
    #domainUI .bars{position:absolute;left:0;right:0;height:10%;background:#000}
    #domainUI .title{position:absolute;left:0;right:0;top:30%;text-align:center;opacity:0;transition:opacity .6s}
    #domainUI .title .a{color:#e8f6ff;font:600 26px Georgia,serif;letter-spacing:6px;text-shadow:0 0 12px #6fc8ff}
    #domainUI .title .b{display:inline-block;margin-top:8px;padding:6px 40px;color:#e8f8ff;font:italic 800 64px Georgia,serif;letter-spacing:4px;
      border-top:2px solid #8fd8ff;border-bottom:2px solid #8fd8ff;background:linear-gradient(90deg,transparent,#0a2a5acc 20%,#0a2a5acc 80%,transparent);
      text-shadow:0 0 14px #6fc8ff,0 0 34px #2f8fff,0 3px 0 #02122a}
    #domainUI .hp{position:absolute;left:28%;right:28%;top:12%;display:none}
    #domainUI .hp b{display:flex;justify-content:space-between;color:#fff;font-size:22px;text-shadow:0 2px 4px #000;margin-bottom:4px}
    #domainUI .hp div{height:16px;border:2px solid #cfe8ff;border-radius:6px;background:#0009;overflow:hidden}
    #domainUI .hp i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3fa8ff,#bfeaff)}
    #domainUI .pop{position:absolute;left:0;right:0;top:62%;text-align:center;color:#dff4ff;font:900 46px system-ui;text-shadow:0 0 16px #4fb8ff,0 3px 0 #000;opacity:0}
    #domainUI .flash{position:absolute;inset:0;background:#eaf8ff;opacity:0}
    body.domainOn #help,body.domainOn #moves,body.domainOn #aim,body.domainOn #tut,body.domainOn #hud{display:none!important}
  </style><div class="tint"></div><div class="bars" style="top:0"></div><div class="bars" style="bottom:0"></div>
  <div class="title"><div class="a">ICE REALM UNLEASHED</div><div class="b">FROZEN ABYSS</div></div>
  <div class="hp"><b><span class="nm"></span><span>Lv. 87</span></b><div><i></i></div></div>
  <div class="pop">SHATTERED!</div><div class="flash"></div>`;
  document.body.appendChild(ui);
  const $ = s => ui.querySelector(s);

  // ---------- build the frozen world (high up in the sky, so nothing else gets in the way) ----------
  function build(at) {
    G = new THREE.Group(); scene.add(G);
    C = at.clone(); C.y += 400;
    P = { shards: [] };
    // the sky dome, dark navy, with stars and blue mist
    add(G, new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), new THREE.MeshBasicMaterial({ color: 0x040a1c, side: THREE.BackSide, fog: false, depthWrite: false })), C.x, C.y, C.z).renderOrder = -1;
    const sp = [];
    for (let i = 0; i < 900; i++) { const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.02, Math.random() - 0.5).normalize().multiplyScalar(85); sp.push(v.x + C.x, v.y + C.y, v.z + C.z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    G.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfe8ff, size: 2, sizeAttenuation: false, fog: false })));
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const m = glowSprite(i % 2 ? 0x2a5aff : 0x3fa0ff, 60); m.material.opacity = 0.25; m.material.fog = false; add(G, m, C.x + Math.cos(a) * 70, C.y + 25 + (i % 3) * 12, C.z + Math.sin(a) * 70); }
    // the icy floor, with chunks of ice
    const floor = add(G, new THREE.Mesh(new THREE.CircleGeometry(60, 40), lit(0x8fb0d0, { roughness: 0.15, metalness: 0.2, emissive: 0x0a2040 })), C.x, C.y, C.z); floor.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 30; const ch = add(G, new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.9, 0), ICE()), C.x + Math.cos(a) * r, C.y + 0.1, C.z + Math.sin(a) * r); ch.rotation.set(Math.random() * 3, Math.random() * 3, 0); ch.scale.y = 0.5; }
    // broken ice pillars in a big ring (some short, some leaning)
    const stone = lit(0x7a90a8, { roughness: 0.5, emissive: 0x0c2240 });
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.1, r = 22 + (i % 3) * 4, h = [12, 7, 15, 5, 10][i % 5];
      const p = add(G, new THREE.Group(), C.x + Math.cos(a) * r, C.y, C.z + Math.sin(a) * r);
      add(p, new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 2.6), stone), 0, 0.4, 0);
      add(p, new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, h, 8), stone), 0, h / 2 + 0.8, 0);
      if (i % 5 !== 3) add(p, new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), stone), 0, h + 1.1, 0); else add(p, new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.4, 8), stone), 0.3, h + 1.2, 0).rotation.z = 0.5;
      add(p, new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 5), ICE()), 0.9, 1.6, 0.4).rotation.z = -0.4;   // ice growing up the side
      if (i % 4 === 1) p.rotation.z = 0.12; if (i % 4 === 2) p.rotation.x = -0.1;
    }
    // the glowing rings and star in the sky
    P.runes = add(G, new THREE.Group(), C.x, C.y + 26, C.z - 6); P.runes.rotation.x = -Math.PI / 2 + 0.25;
    [5, 9, 13, 17].forEach((r, k) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, k % 2 ? 0.08 : 0.16, 4, 80), shine(0x8fd8ff, 0.9)); ring.userData.spin = (k % 2 ? -1 : 1) * (0.15 + k * 0.05); P.runes.add(ring); });
    for (let k = 0; k < 8; k++) { const ray = new THREE.Mesh(new THREE.BoxGeometry(0.12, k % 2 ? 26 : 34, 0.05), shine(0xbfe8ff, 0.7)); ray.rotation.z = k / 8 * Math.PI; P.runes.add(ray); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const d = add(P.runes, new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), shine(0xe0f6ff)), Math.cos(a) * 11, Math.sin(a) * 11, 0); d.scale.set(0.6, 1.4, 0.3); }
    P.star = glowSprite(0xffffff, 12); P.star.material.fog = false; P.runes.add(P.star);
    P.runes.add(glowSprite(0x4fb8ff, 45));
    P.runes.scale.setScalar(0.001);
    // falling snow
    const sn = [];
    for (let i = 0; i < 700; i++) sn.push(C.x + (Math.random() - 0.5) * 60, C.y + Math.random() * 30, C.z + (Math.random() - 0.5) * 60);
    P.snowGeo = new THREE.BufferGeometry(); P.snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(sn, 3));
    G.add(new THREE.Points(P.snowGeo, new THREE.PointsMaterial({ color: 0xe8f6ff, size: 0.12, transparent: true, opacity: 0.85, fog: false })));
    // the ice dragon: a long chain of glowing ice pieces with a big horned head, a mane of spikes and claws
    P.dragon = [];
    for (let i = 0; i < 40; i++) {
      const s = 2.1 * (1 - i / 48);
      const seg = new THREE.Group(); G.add(seg);
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), ICE()); body.scale.set(1, 0.8, 1.7); seg.add(body);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(s * 0.35, s * 1.8, 4), ICE()); fin.position.y = s * 0.95; fin.rotation.x = -0.6; seg.add(fin);
      if (i === 6 || i === 18) for (const k of [-1, 1]) { const claw = new THREE.Mesh(new THREE.ConeGeometry(s * 0.25, s * 2.2, 4), ICE()); claw.position.set(k * s * 1.1, -s * 0.9, 0); claw.rotation.set(0.6, 0, k * 0.5); seg.add(claw); }
      if (i % 3 === 0) seg.add(glowSprite(0x6fc8ff, s * 4.5));
      P.dragon.push(seg);
    }
    const head = P.dragon[0];
    head.clear(); head.scale.setScalar(1.5);
    const skull = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), ICE()); skull.scale.set(1, 0.7, 2.0); head.add(skull);
    P.jaw = new THREE.Group(); P.jaw.position.set(0, -0.45, 0.6); head.add(P.jaw);   // the jaw opens for the roar
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.6, 4), ICE()); jaw.rotation.x = Math.PI / 2; jaw.position.set(0, -0.15, 1.5); P.jaw.add(jaw);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 4), shine(0xffffff, 0.9)); tooth.position.set(s * (0.45 - k * 0.07), 0.12, 0.6 + k * 0.45); P.jaw.add(tooth); }
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.3, 3.2, 5), ICE()); horn.position.set(s * 0.7, 0.9, -1.2); horn.rotation.set(-1.1, 0, s * 0.35); head.add(horn);
      add(head, new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), shine(0xffffff)), s * 0.6, 0.35, 1.2);
      add(head, glowSprite(0x9fe8ff, 1.8), s * 0.6, 0.35, 1.3);
      for (let k = 0; k < 4; k++) { const sp2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.4, 4), ICE()); sp2.position.set(s * 1.0, 0.1, 0.4 - k * 0.7); sp2.rotation.z = -s * 1.3; head.add(sp2); }
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.01, 3, 4), shine(0xbfe8ff, 0.8)); whisker.position.set(s * 0.8, -0.3, 2.2); whisker.rotation.set(0.3, 0, s * 1.2); head.add(whisker);
    }
    head.add(glowSprite(0x9fe8ff, 5));
    // icy breath: a cone of glowing mist from the mouth (only while it dives)
    P.breath = new THREE.Mesh(new THREE.ConeGeometry(1.6, 7, 12, 1, true).translate(0, -3.5, 0), shine(0xcfefff, 0)); P.breath.rotation.x = -Math.PI / 2; P.breath.position.set(0, -0.4, 2.4); P.breath.material.side = THREE.DoubleSide; head.add(P.breath);
    // a cold blue light so everything looks icy
    const l = new THREE.PointLight(0x7fc8ff, 400, 80); l.position.set(C.x, C.y + 20, C.z); G.add(l);
    const l2 = new THREE.PointLight(0xbfe8ff, 60, 20); l2.position.set(C.x, C.y + 4, C.z - 4); G.add(l2);
    // the two of them
    // VR: the big title as a sign in the sky (the computer version shows it on the screen instead)
    if (ctx.vr?.()) {
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g = cv.getContext('2d');
      g.textAlign = 'center'; g.shadowColor = '#4fb8ff'; g.shadowBlur = 24; g.fillStyle = '#dff6ff';
      g.font = 'bold 54px Georgia, serif'; g.fillText('ICE REALM UNLEASHED', 512, 80);
      g.font = 'italic bold 110px Georgia, serif'; g.fillText('FROZEN ABYSS', 512, 200);
      P.vrTitle = add(G, new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, fog: false, depthTest: false })), C.x, C.y + 9, C.z - 10);
      P.vrTitle.scale.set(16, 4, 1); P.vrTitle.renderOrder = 10; P.vrTitle.visible = false;
    }
    P.hero = add(G, makeHero(ctx), C.x, C.y, C.z + 6);
    // The enemies: everyone who was near you when you opened the domain (monsters, bosses, PvP players) gets pulled in.
    // Nobody near you? Then the sparring robot stands in. Up to 3 in the front row, the rest behind.
    const list = foes.length ? foes.slice(0, 6) : [makeBot()];
    const front = Math.min(3, list.length), back = list.length - front;
    P.foes = list.map((g, i) => {
      const row = i < front ? 0 : 1, k = row ? back : front, j = row ? i - front : i;
      const x = C.x + (j - (k - 1) / 2) * 2.6, z = C.z - 8 - row * 3;
      if (g.userData.standIn) {   // fit it to about robot size, feet on the ice, facing you
        g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3());
        const s = Math.min(2.3 / Math.max(0.01, sz.y), 2.6 / Math.max(0.01, sz.x, sz.z)); g.scale.setScalar(s);
        g.position.set(x, C.y - box.min.y * s, z); g.lookAt(C.x, g.position.y, C.z + 6);
        g.userData.faceY = g.rotation.y;
      } else g.position.set(x, C.y, z);
      G.add(g);
      // the crystals that grow round it, and the ice block that freezes it
      const crystals = [], n = Math.max(9, Math.round(22 / list.length));
      for (let c2 = 0; c2 < n; c2++) {
        const a = c2 / n * Math.PI * 2 + Math.random() * 0.3, r = 0.3 + Math.random() * 0.9, h = 1.6 + Math.random() * 2.4;
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.25 + Math.random() * 0.3, h, 5).translate(0, h / 2, 0), ICE());
        c.position.set(x + Math.cos(a) * r, C.y, z + Math.sin(a) * r); c.rotation.set(Math.sin(a) * 0.45, Math.random() * 3, -Math.cos(a) * 0.45);
        c.scale.set(1, 0.001, 1); c.userData.when = 12.2 + i * 0.12 + c2 * 0.07; G.add(c); crystals.push(c);
      }
      const block = add(G, new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 1), ICE()), x, C.y + 1.4, z); block.scale.set(0.001, 0.001, 0.001);
      return { g, crystals, block, at: new THREE.Vector3(x, C.y + 1.4, z) };
    });
  }

  function clear() {
    if (G) {
      scene.remove(G);
      for (const f of P?.foes || []) if (f.g.userData.standIn) f.g.traverse(o => [].concat(o.material || []).forEach(m => m.dispose()));   // (their own colour copies)
      for (const f of P?.foes || []) if (f.g.userData.keepGeo) G.remove(f.g);   // (copies of real monsters share their shapes: don't throw those away)
      G.traverse(o => { o.geometry?.dispose?.(); });
    }
    G = P = null;
  }

  function shatter() {
    for (const f of P.foes) {
      const ctr = f.at, bits = [...f.crystals, f.block];
      for (let i = 0; i < Math.round(40 / P.foes.length) + 8; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.2 + Math.random() * 0.4, 0), ICE()); m.position.copy(ctr).add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.3) * 2.5, (Math.random() - 0.5) * 2)); G.add(m); bits.push(m); }
      for (const m of bits) { const v = m.getWorldPosition(new THREE.Vector3()).sub(ctr); v.y = Math.abs(v.y) + 0.5; v.normalize().multiplyScalar(6 + Math.random() * 10); P.shards.push({ m, v, spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8) }); }
      for (let i = 0; i < 3; i++) { const g = glowSprite(i ? 0x9fe8ff : 0xffffff, 6 + i * 4); g.position.copy(ctr); G.add(g); P.shards.push({ m: g, v: new THREE.Vector3(), spin: new THREE.Vector3(), fade: true }); }
      f.g.visible = false;
    }
  }

  // Where the dragon's head is at time u: circling the sky, then diving through the enemy and away up again.
  const circleAt = (u, out) => { const s = u * 0.5 + 0.4, R = 19 + Math.sin(s * 0.7) * 3; return out.set(C.x + Math.cos(s) * R, C.y + 14 + Math.sin(s * 2) * 3, C.z - 4 + Math.sin(s) * R); };
  const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3();
  function headAt(u, out) {
    if (u < 11.3) return circleAt(u, out);
    circleAt(11.3, _p0); _p2.set(C.x + 6, C.y + 18, C.z - 32);
    _p1.set(C.x, C.y + 6, C.z - 8).multiplyScalar(2).addScaledVector(_p0, -0.5).addScaledVector(_p2, -0.5);   // (so the curve passes right over the enemy)
    if (u > 12.6) return out.copy(_p2).add(new THREE.Vector3(0.2, 0.6, -1).multiplyScalar((u - 12.6) * 16));
    const k = (u - 11.3) / 1.3, a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    return out.set(a * _p0.x + b * _p1.x + c * _p2.x, a * _p0.y + b * _p1.y + c * _p2.y, a * _p0.z + b * _p1.z + c * _p2.z);
  }

  // ---------- run it ----------
  // 0 eyes closed · 2.4 hand out, the domain spreads · 5.5 the dragon roars past · 8 the title · 11.3 the dragon dives
  // 12.2 ice grows round the enemy · 15.2 it shatters · 17.4 back out
  const _h = new THREE.Vector3(), _n = new THREE.Vector3();
  function update(dt) {
    if (!on) return;
    const prev = T; T += dt * speed;
    const t = T, crossed = s => prev < s && T >= s, beep = ctx.beep || (() => {});
    const { parts: hp0, lids } = P.hero.userData;

    // eyes: closed at first, open when the domain spreads
    for (const l of lids) l.visible = T < 2.4;
    hp0.head.rotation.x = T < 2.4 ? -0.2 : -0.2 + ease(span(T, 2.4, 3)) * 0.2;
    // your hand reaches out toward the enemy
    const reach = ease(span(T, 2.6, 3.6)) * (1 - ease(span(T, 17, 18)));
    hp0.armR.rotation.set(-1.45 * reach, 0, hp0.rest.armR.rot.z * (1 - reach));
    hp0.body.position.y = Math.sin(t * 2) * 0.02;
    if (crossed(2.4)) { beep(55, 2.5, 'sawtooth', 0.12); setTimeout(() => beep(110, 2, 'sine', 0.1), 300); }

    // the sky rings open up and spin
    P.runes.scale.setScalar(Math.max(0.001, ease(span(T, 3, 5.5))));
    P.runes.children.forEach(r => { if (r.userData.spin) r.rotation.z = t * r.userData.spin; });
    P.star.scale.setScalar(12 + Math.sin(t * 4) * 2);
    if (crossed(3.2)) for (let k = 0; k < 4; k++) setTimeout(() => beep(1400 + k * 300, 0.4, 'sine', 0.05), k * 120);

    // the dragon: every piece follows the head's path a little behind it, like a snake
    for (let i = 0; i < P.dragon.length; i++) {
      const u = T - i * 0.075, seg = P.dragon[i];
      seg.visible = T > 4.2 && u > 3.4;
      headAt(u, seg.position); seg.lookAt(headAt(u + 0.03, _n));
    }
    const roar = Math.max(span(T, 6.2, 6.6) - span(T, 7.6, 8.2), span(T, 11.1, 11.4) - span(T, 12.6, 13));
    P.jaw.rotation.x = roar * 0.7;
    P.breath.material.opacity = (span(T, 11.4, 11.7) - span(T, 12.5, 12.9)) * 0.55;
    P.breath.scale.set(1, 1 + Math.sin(t * 30) * 0.08, 1);
    if (crossed(6.3)) { beep(70, 1.4, 'sawtooth', 0.14); beep(140, 1.2, 'square', 0.05); setTimeout(() => beep(55, 1, 'sawtooth', 0.1), 400); }
    if (crossed(11.2)) { beep(90, 1.2, 'sawtooth', 0.12); for (let k = 0; k < 8; k++) setTimeout(() => beep(2600 + Math.random() * 1200, 0.08, 'sine', 0.03), 300 + k * 90); }

    // snow falls the whole time
    const sa = P.snowGeo.attributes.position;
    for (let i = 0; i < sa.count; i++) { let y = sa.getY(i) - dt * 2.2; if (y < C.y) y += 30; sa.setY(i, y); sa.setX(i, sa.getX(i) + Math.sin(t + i) * dt * 0.3); }
    sa.needsUpdate = true;

    // the title
    $('.title').style.opacity = T > 8 && T < 11.2 ? 1 : 0;
    if (crossed(8)) { beep(220, 1.2, 'triangle', 0.1); setTimeout(() => beep(330, 1.2, 'triangle', 0.08), 150); }

    // the enemy's health bar, then the crystals grow, freeze it and it shatters
    $('.hp').style.display = T > 11.6 && T < 17.4 ? 'block' : 'none';
    let hp = 1 - ease(span(T, 12.4, 14.8)) * 0.97; if (T > 15.2) hp = 0;
    $('.hp i').style.width = (hp * 100).toFixed(1) + '%';
    if (!P.shards.length) {
      const fz = ease(span(T, 13.6, 14.8));
      for (const f of P.foes) {
        for (const c of f.crystals) { const k = ease(span(T, c.userData.when, c.userData.when + 0.6)); c.scale.y = Math.max(0.001, k); if (crossed(c.userData.when)) beep(1800 + Math.random() * 1200, 0.12, 'sine', 0.035 / Math.sqrt(P.foes.length)); }
        f.block.scale.set(0.9 * fz + 0.001, 1.6 * fz + 0.001, 0.9 * fz + 0.001);
        const froz = fz > 0.3; if (froz !== !!f.frozen) { f.frozen = froz; f.g.traverse(o => { if (o.material?.color && o.material.emissive) o.material.emissive.setHex(froz ? 0x2a6aa8 : 0x000000); }); }   // (stand-ins have their own copies of the colours)
        if (T < 13.6) f.g.rotation.y = (f.g.userData.faceY || 0) + Math.sin(t * 6 + f.at.x) * 0.15 * span(T, 11.2, 11.6);   // it wobbles in a panic
      }
    }
    if (crossed(15.2)) { shatter(); beep(70, 1.2, 'sawtooth', 0.15); for (let k = 0; k < 6; k++) setTimeout(() => beep(2200 + Math.random() * 1500, 0.15, 'square', 0.04), k * 60); if (!hitDone) { hitDone = true; onHit?.(); } }
    for (const s of P.shards) {
      s.v.y -= dt * 9; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.spin.x * dt; s.m.rotation.y += s.spin.y * dt;
      if (s.m.position.y < C.y + 0.1) { s.m.position.y = C.y + 0.1; s.v.multiplyScalar(0.4); s.v.y = Math.abs(s.v.y) * 0.3; }
      if (s.fade) { s.m.material.opacity = Math.max(0, s.m.material.opacity - dt * 1.2); s.m.scale.multiplyScalar(1 + dt * 2); }
    }
    $('.pop').style.opacity = T > 15.4 && T < 17.2 ? 1 : 0;

    // white flashes: when the domain opens, when it shatters, and at the end
    const fl = Math.max(T > 2.4 && T < 3.2 ? 1 - span(T, 2.4, 3.2) : 0, T > 15.2 && T < 15.8 ? 1 - span(T, 15.2, 15.8) : 0, span(T, 18, 18.6) - span(T, 18.6, 19));
    $('.flash').style.opacity = fl.toFixed(2);

    if (P.vrTitle) { P.vrTitle.visible = T > 8 && T < 11.4; P.vrTitle.material.opacity = Math.min(1, span(T, 8, 8.5), 1 - span(T, 11, 11.4)); }
    // the camera: a different shot for each part
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    const look = new THREE.Vector3(), face = new THREE.Vector3(C.x, C.y + 1.15, C.z + 5.74), many = P.foes.length > 1 ? 1 : 0, botAt = new THREE.Vector3(C.x, C.y + 1.3, C.z - 8 - (P.foes.length > 3 ? 1.5 : 0));
    let shake = 0;
    if (T < 2.4) { const k = span(T, 0, 2.4); cam.position.set(C.x + 0.3 - k * 0.15, C.y + 1.22, C.z + 5.74 - 1.2 + k * 0.3); look.copy(face); }
    else if (T < 5.5) { const k = ease(span(T, 2.4, 5.2)); cam.position.set(C.x + 1.1 + k * 0.6, C.y + 1.5 + k * 0.5, C.z + 8.6 + k * 1.5); look.lerpVectors(botAt, new THREE.Vector3(C.x, C.y + 22, C.z - 6), k * 0.55); shake = T < 3.4 ? 0.06 : 0; }
    else if (T < 8) {   // the dragon roars past: seen from the side, a little below, with the sky behind it
      headAt(T, look); headAt(T + 0.05, _n); _n.sub(look).setY(0).normalize();
      const out = new THREE.Vector3(look.x - C.x, 0, look.z - C.z + 4).normalize();
      cam.position.copy(look).addScaledVector(out, 13).addScaledVector(_n, 5); cam.position.y = C.y + 6;
      look.addScaledVector(_n, -2); shake = roar * 0.12;
    }
    else if (T < 11.6) { const a = (T - 8) * 0.06; cam.position.set(C.x - 11 + a * 20, C.y + 2.2, C.z + 15); look.set(C.x, C.y + 9, C.z - 6); }
    else if (T < 17.4) { const k = span(T, 12.6, 17.4), w = 1 - ease(span(T, 12, 12.8)); cam.position.set(C.x + 3.2 - k * 1.5 + w * 3 - many * 2, C.y + 2.4 + w * 2 + many * 1.2, C.z - 8 + 5.5 + k * 1.5 + w * 6 + many * 3.5); look.copy(botAt); shake = T > 15.2 && T < 16.2 ? 0.25 * (1 - span(T, 15.2, 16.2)) : T > 11.4 && T < 12.6 ? 0.08 : 0; }
    else { const k = ease(span(T, 17.4, 19)); cam.position.set(C.x - 2, C.y + 3 + k * 14, C.z + 10 + k * 10); look.set(C.x, C.y + 6, C.z - 4); }
    if (shake) cam.position.add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    cam.lookAt(look);

    if (T >= DOMAIN_LENGTH) { if (holdEnd) { T = DOMAIN_LENGTH - 0.01; speed = 0; } else stop(); }   // (the video player keeps the last frame)
  }

  // at: where the domain opens (your feet). hit: called the moment the enemy shatters.
  function start(at, opts = {}) {
    clear(); foes = opts.targets || []; build(at);
    lastAt = at.clone(); lastOpts = opts; holdEnd = !!opts.hold;
    on = true; T = opts.from || 0; speed = opts.speed || 1; hitDone = false; onHit = opts.hit || null;
    targetName = opts.name || 'Sparring Bot'; $('.nm').textContent = targetName;
    ui.style.display = 'block'; document.body.classList.add('domainOn');
    if (T > 15.2) { shatter(); hitDone = true; }   // (jumped past the shatter, for testing)
  }
  function stop() { on = false; clear(); ui.style.display = 'none'; $('.flash').style.opacity = 0; document.body.classList.remove('domainOn'); }

  // For the Domain video player (game.html?domainplayer): pause, play, and jump to any moment.
  function seek(t) { const sp = speed; start(lastAt, { ...lastOpts, from: Math.max(0, Math.min(DOMAIN_LENGTH - 0.01, t)) }); speed = sp; update(0); }
  // VR: where you stand to watch (behind your gorilla, a little to the side, looking at the enemy)
  const watch = new THREE.Vector3();
  return { update, start, stop, seek, get on() { return on; }, cam, get watchSpot() { return C ? watch.set(C.x + 2.6, C.y, C.z + 11) : null; }, get time() { return T; }, get speed() { return speed; }, set speed(s) { speed = s; } };
}
