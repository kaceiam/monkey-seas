// ================= The Cosmo Event =================
// A big 40-minute show. Kace picks one player by name, and everyone watches that player get the Cosmo Fruit:
// the sky turns purple, a star portal opens over town, a spotlight picks the chosen one, the fruit floats down,
// they eat it and power up, beat the Void Giant, and everyone gets a party with fireworks.
//
// Our own character and powers (white-gold-cyan stars, a Star Shield, Supernova): not a copy of anyone from a show.
//
// Try it:  game.html?event=cosmo&chosen=Kace&eventspeed=10&preview   (10x speed = 4 minutes; preview = no prizes)
// Kace's control box:  game.html?admin   (type a name, pick a speed, press Start)
//
// When online play exists, the event can start by itself once EVENT_PLAYERS monkeys are online.
import * as THREE from 'three';
import { glowSprite, label, buildGorilla } from './models.js';

export const EVENT_PLAYERS = 400;
export const EVENT_LENGTH = 40 * 60;   // event seconds (40 minutes at normal speed)

// The timeline, in event seconds
const PHASES = [
  [0, 'The sky turns purple'],
  [180, 'The star portal opens'],
  [480, 'Who will be chosen?'],
  [720, 'The Cosmo Fruit falls'],
  [1200, 'The trial: the Void Giant'],
  [1920, 'The party'],
  [2280, 'A new legend'],
];
const CROWD_NAMES = ['BananaKing', 'JungleJo', 'SeaSlapper', 'CocoNut99', 'VineSwinger', 'TideRider', 'GorillaGlue', 'MangoMilo'];

const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const clamp01 = x => Math.max(0, Math.min(1, x));
const span = (e, a, b) => clamp01((e - a) / (b - a));
const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const add = (par, m, x, y, z) => { m.position.set(x, y, z); par.add(m); return m; };
const lit = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
const shine = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });

// A simple monkey for the crowd and the chosen one (faces +z)
function makeMonkey(fur, name, nameColor = '#ffffff') {
  const g = new THREE.Group(), F = lit(fur), FACE = lit(0xe8c8a0), DARK = lit(0x111111);
  for (const s of [-1, 1]) add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 6), F), s * 0.15, 0.22, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), F), 0, 0.68, 0).scale.set(1, 1.15, 0.9);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), F), 0, 1.18, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), FACE), 0, 1.15, 0.2).scale.set(1.1, 0.9, 0.7);
  for (const s of [-1, 1]) { add(g, new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), FACE), s * 0.29, 1.22, 0); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), DARK), s * 0.08, 1.24, 0.3); }
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); add(g, a, s * 0.32, 0.9, 0); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.5, 6).translate(0, -0.25, 0), F); a.add(m); a.rotation.z = s * 0.25; arms.push(a); }
  if (name) { const l = label(name, nameColor); l.scale.set(2, 0.5, 1); add(g, l, 0, 1.85, 0); g.userData.label = l; }
  g.userData.arms = arms;
  return g;
}

// You: when you're the chosen one, the hero is your own Gorilla Hero (same fur as you), not a crowd monkey
function makeMe(name, ctx) {
  const g = new THREE.Group(), gor = buildGorilla(), p = gor.userData.parts;
  gor.scale.setScalar(0.7); g.add(gor); ctx.dress?.(gor);   // your cosmetics too
  const l = label(name, '#ffe680'); l.scale.set(2, 0.5, 1); add(g, l, 0, 1.95, 0); g.userData.label = l;
  g.userData.arms = [p.armR, p.armL];
  return g;
}

export function createCosmoEvent(ctx) {
  const { scene, renderer, params } = ctx;
  let on = false, E = 0, speed = 1, chosen = 'Kace', preview = true, paid = false, granted = false;
  let G = null, C = null, parts = null;
  const cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 4000);

  // ---------- the words on screen ----------
  const ui = document.createElement('div');
  ui.id = 'cosmoUI';
  ui.innerHTML = `<style>
    #cosmoUI{position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;z-index:50;display:none}
    #cosmoUI .top{position:absolute;top:10px;right:14px;color:#fff;background:#0008;padding:6px 12px;border-radius:10px;font-size:14px;text-align:right}
    #cosmoUI .big{position:absolute;left:0;right:0;top:16%;text-align:center;color:#fff;font-size:54px;font-weight:900;letter-spacing:2px;
      text-shadow:0 0 18px #7fd8ff,0 0 40px #b080ff,0 4px 0 #000;transition:opacity .4s,transform .4s}
    #cosmoUI .sub{position:absolute;left:0;right:0;top:calc(16% + 70px);text-align:center;color:#ffe9a0;font-size:26px;font-weight:700;text-shadow:0 2px 6px #000}
    #cosmoUI .bar{position:absolute;left:25%;right:25%;top:8%;height:20px;border:3px solid #fff;border-radius:12px;background:#0009;display:none}
    #cosmoUI .bar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#b040ff,#ff40c0)}
    #cosmoUI .bar b{position:absolute;left:0;right:0;top:-30px;text-align:center;color:#fff;font-size:18px;text-shadow:0 2px 4px #000}
    #cosmoUI .flash{position:absolute;inset:0;background:#fff;opacity:0}
    #cosmoUI .bars{position:absolute;left:0;right:0;height:9%;background:#000}
    body.cosmoOn #help,body.cosmoOn #moves,body.cosmoOn #aim,body.cosmoOn #tut,body.cosmoOn #hud{display:none!important}
  </style><div class="bars" style="top:0"></div><div class="bars" style="bottom:0"></div>
  <div class="flash"></div><div class="top"></div><div class="big"></div><div class="sub"></div><div class="bar"><b>VOID GIANT</b><i></i></div>`;
  document.body.appendChild(ui);
  const $ = s => ui.querySelector(s);
  const say = (big, sub = '') => { if ($('.big').textContent !== big) $('.big').textContent = big; if ($('.sub').textContent !== sub) $('.sub').textContent = sub; };

  // ---------- build the show (once, when it starts) ----------
  function build(world) {
    G = new THREE.Group(); scene.add(G);
    const sp = world.spawnPoint();
    C = new THREE.Vector3(sp.x, sp.y, sp.z);
    const P = parts = {};
    P.clouds = []; world.world.traverse(o => { if (o.material && o.material === world.cloudMat) { P.clouds.push(o); o.visible = false; } });   // (clouds hide so everyone can see the portal)
    // the star portal high over town
    P.portal = add(G, new THREE.Group(), C.x, C.y + 70, C.z - 10);
    P.ring = new THREE.Mesh(new THREE.TorusGeometry(22, 1.4, 8, 64), shine(0xbfe8ff)); P.ring.rotation.x = Math.PI / 2; P.portal.add(P.ring);
    P.ring2 = new THREE.Mesh(new THREE.TorusGeometry(18, 0.5, 6, 64), shine(0xffd860)); P.ring2.rotation.x = Math.PI / 2; P.portal.add(P.ring2);
    P.hole = new THREE.Mesh(new THREE.CircleGeometry(21, 48), shine(0x6a40ff, 0.5)); P.hole.rotation.x = Math.PI / 2; P.portal.add(P.hole);
    P.portal.add(glowSprite(0xbfe8ff, 90));
    P.portal.scale.setScalar(0.001);
    // falling stars (thin bright streaks)
    P.meteors = [];
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.02, 9, 4), shine(i % 3 ? 0xbfe8ff : 0xffe080)); m.visible = false; G.add(m); P.meteors.push({ m, seed: i * 7.31 }); }
    // the crowd in a circle round the middle, all looking in
    P.crowd = [];
    const names = [chosen, ...CROWD_NAMES];
    const furs = [0x6b4226, 0x8a5a2b, 0x9a6a3a, 0x5a3a1a, 0x7a4a2a, 0xa07040, 0x4a2e18, 0x8a6040, 0x6a4a30];
    names.forEach((n, i) => {
      const a = i / names.length * Math.PI * 2 + 0.35, r = 7;
      const m = i === 0 && n === (ctx.me?.() || 'Kace') ? makeMe(n, ctx) : makeMonkey(furs[i % furs.length], n, n === chosen ? '#ffe680' : '#ffffff');
      add(G, m, C.x + Math.cos(a) * r, C.y, C.z + Math.sin(a) * r);
      m.lookAt(C.x, C.y, C.z);
      m.userData.home = m.position.clone(); m.userData.a = a;
      P.crowd.push(m);
    });
    P.hero = P.crowd[0];
    // the spotlight
    P.spot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3.2, 60, 24, 1, true).translate(0, -30, 0), shine(0xfff4c0, 0.18)); P.spot.material.side = THREE.DoubleSide; P.spot.visible = false; G.add(P.spot);
    P.spotDisk = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), shine(0xfff4c0, 0.45)); P.spotDisk.rotation.x = -Math.PI / 2; P.spotDisk.visible = false; G.add(P.spotDisk);
    // the Cosmo Fruit: a white star-fruit with a cyan glow, gold rings round it and a leaf
    P.fruit = new THREE.Group(); P.fruit.visible = false; G.add(P.fruit);
    P.fruit.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x7fd8ff, emissiveIntensity: 0.9, roughness: 0.3 })));
    for (let k = 0; k < 5; k++) { const sp2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xffe680, emissive: 0xffc040, emissiveIntensity: 0.8 })); const a = k / 5 * Math.PI * 2; sp2.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0); sp2.rotation.z = a - Math.PI / 2; P.fruit.add(sp2); }
    add(P.fruit, new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 5), lit(0x5a3a1a)), 0, 0.65, 0);
    add(P.fruit, new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 4), lit(0x3aba5a)), 0.15, 0.75, 0).scale.set(1.4, 0.3, 0.7);
    P.fruitRings = [];
    for (let k = 0; k < 2; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1 + k * 0.3, 0.04, 4, 40), shine(k ? 0xbfe8ff : 0xffd860)); P.fruit.add(r); P.fruitRings.push(r); }
    P.fruit.add(glowSprite(0xbfe8ff, 6));
    // the hero's power-up: spinning rings, a crown of stars and a big glow
    P.aura = new THREE.Group(); P.aura.visible = false; P.hero.add(P.aura);
    P.auraRings = [];
    for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.0 + k * 0.25, 0.035, 4, 40), shine([0xbfe8ff, 0xffd860, 0xffffff][k], 0.8)); r.position.y = 0.8; P.aura.add(r); P.auraRings.push(r); }
    P.crown = new THREE.Group(); P.crown.position.y = 1.6; P.aura.add(P.crown);
    for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: 0xffe680, emissive: 0xffc040, emissiveIntensity: 1 })); const a = k / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); P.crown.add(s); }
    add(P.aura, glowSprite(0xbfe8ff, 5), 0, 0.8, 0);
    P.shield = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), shine(0x9fe8ff, 0)); P.shield.position.y = 0.8; P.aura.add(P.shield);
    // the Void Giant: a big dark round thing with glowing eyes and floppy arms
    P.giant = new THREE.Group(); P.giant.visible = false; add(G, P.giant, C.x, C.y + 8, C.z + 22);
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a1040, emissive: 0x3a0a60, emissiveIntensity: 0.5, roughness: 0.6 });
    P.giantBody = add(P.giant, new THREE.Mesh(new THREE.SphereGeometry(4, 20, 14), dark), 0, 5, 0);
    for (const s of [-1, 1]) { add(P.giant, new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), shine(0xff60ff)), s * 1.4, 6.2, 3.4); add(P.giant, glowSprite(0xff60ff, 3), s * 1.4, 6.2, 3.6); }
    const mouth = add(P.giant, new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.18, 6, 16, Math.PI), shine(0xff60ff)), 0, 4.2, 3.7); mouth.rotation.z = Math.PI;
    P.giantArms = [];
    for (let k = 0; k < 6; k++) { const arm = new THREE.Group(); const a = k / 6 * Math.PI * 2; add(P.giant, arm, Math.cos(a) * 3.2, 2.5, Math.sin(a) * 3.2); for (let j = 0; j < 6; j++) add(arm, new THREE.Mesh(new THREE.SphereGeometry(0.7 - j * 0.09, 8, 6), dark), Math.cos(a) * j * 0.8, -j * 0.4, Math.sin(a) * j * 0.8); arm.userData.a = a; P.giantArms.push(arm); }
    add(P.giant, glowSprite(0x8a30ff, 22), 0, 5, 0);
    // shots and sparkles
    P.shots = []; P.pops = []; P.works = [];
  }

  function clear() { if (parts) for (const o of parts.clouds) o.visible = true; if (G) { scene.remove(G); G.traverse(o => { o.geometry?.dispose?.(); }); } G = null; parts = null; }

  // little bursts of sparkle (fireworks, hits)
  function burst(pos, color, n = 18, sp = 8, life = 1.6) {
    for (let i = 0; i < n; i++) {
      const s = glowSprite(color, n > 20 ? 2.6 : 1.2); s.position.copy(pos); G.add(s);
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(sp * (0.6 + Math.random() * 0.6));
      parts.pops.push({ s, v, life, max: life });
    }
  }
  function shoot(from, to, color, size = 0.5, time = 3, onHit) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), shine(color)); m.add(glowSprite(color, size * 6)); m.position.copy(from); G.add(m);
    parts.shots.push({ m, from: from.clone(), to: to.clone(), t: 0, time, onHit });
  }

  // ---------- run it ----------
  let lastShot = 0, lastEnemy = 0, lastWork = 0, giantHp = 1, lastBeep = -1;
  function update(dt, world, lights) {
    if (!on) return;
    const prev = E; E += dt * speed;
    if (!G) build(world);
    const P = parts, t = performance.now() / 1000;
    const phase = PHASES.filter(p => E >= p[0]).pop();
    $('.top').innerHTML = `⭐ <b>COSMO EVENT</b> · ${phase[1]}<br>${fmt(E)} / ${fmt(EVENT_LENGTH)}${speed !== 1 ? ` · <b>${speed}× speed</b>` : ''}${preview ? ' · preview (no prizes)' : ''}`;
    const crossed = s => prev < s && E >= s;
    const beep = ctx.beep || (() => {});

    // sky: purple and starry for the whole show, back to normal at the end
    const skyK = Math.min(span(E, 0, 120), 1 - span(E, 2300, 2390));
    if (lights) {
      const top = new THREE.Color(0x12062a), bot = new THREE.Color(0x4a2a8a);
      lights.skyMat.uniforms.top.value.lerp(top, skyK); lights.skyMat.uniforms.bottom.value.lerp(bot, skyK);
      scene.background.lerp(bot, skyK); scene.fog.color.lerp(bot, skyK);
    }
    if (world.rainbow && skyK > 0.2) world.rainbow.visible = false;
    if (world.stars) { world.stars.visible = world.stars.visible || skyK > 0.05; world.stars.material.opacity = Math.max(world.stars.material.opacity, skyK * 0.9); }

    // portal grows open, spins all event, closes at the end
    const pk = ease(span(E, 180, 330)) * (1 - ease(span(E, 2300, 2380)));
    P.portal.scale.setScalar(Math.max(0.001, pk));
    P.ring.rotation.z = t * 0.3; P.ring2.rotation.z = -t * 0.5; P.hole.material.opacity = 0.35 + Math.sin(t * 2) * 0.15;

    // falling stars while the portal opens, and again in the party
    const showerK = E > 200 && E < 700 || E > 1920 && E < 2280;
    for (const mt of P.meteors) {
      mt.m.visible = showerK;
      if (!showerK) continue;
      const cyc = ((E * 0.12 + mt.seed) % 1);
      const sx = C.x + (Math.sin(mt.seed * 3.1) * 90), sz = C.z + Math.cos(mt.seed * 1.7) * 90;
      mt.m.position.set(sx + cyc * 40, C.y + 120 - cyc * 110, sz + cyc * 25);
      mt.m.rotation.set(0.4, 0, 0.9);
    }

    // crowd idles; cheers (arms up) at the pick and in the party
    const cheer = E > 660 && E < 760 || E > 1880;
    P.crowd.forEach((m, i) => {
      if (m === P.hero && E > 660) return;
      m.position.y = m.userData.home.y + (cheer ? Math.abs(Math.sin(t * 6 + i)) * 0.4 : 0);
      for (const [k, a] of m.userData.arms.entries()) a.rotation.z = (k ? 1 : -1) * (cheer ? -2.6 : 0.25 + Math.sin(t * 2 + i) * 0.08);
    });

    // spotlight hops between monkeys, slows down, lands on the chosen one
    P.spot.visible = P.spotDisk.visible = E > 500 && E < 1050;
    let pickName = '';
    if (P.spot.visible) {
      let idx = 0;
      if (E < 660) { const k = span(E, 500, 660), hops = 34 * (1 - Math.pow(1 - k, 2.2)); idx = Math.floor(hops) % P.crowd.length; if (k > 0.97) idx = 0; }
      const target = (E < 660 ? P.crowd[idx] : P.hero).position;
      P.spot.position.set(target.x, C.y + 60, target.z); P.spotDisk.position.set(target.x, C.y + 0.05, target.z);
      pickName = (E < 660 ? [chosen, ...CROWD_NAMES][idx] : chosen);
      if (Math.floor(E / 4) !== lastBeep && E < 660) { lastBeep = Math.floor(E / 4); beep(500 + idx * 60, 0.05, 'square', 0.04); }
    }
    if (crossed(660)) { beep(600, 0.3); setTimeout(() => beep(900, 0.4), 150); burst(P.hero.position.clone().setY(C.y + 2), 0xffe680, 30, 6); }

    // the hero walks to the middle once chosen
    if (E > 680) {
      const k = ease(span(E, 680, 740));
      P.hero.position.lerpVectors(P.hero.userData.home, C, k);
      P.hero.lookAt(C.x, C.y, C.z - 26);
    }

    // the fruit comes down out of the portal, hovers, gets eaten
    P.fruit.visible = E > 720 && E < 1035;
    if (P.fruit.visible) {
      const k = ease(span(E, 730, 930));
      const top = new THREE.Vector3(C.x, C.y + 68, C.z - 10), hover = new THREE.Vector3(C.x, C.y + 1.6, C.z - 1.6);
      P.fruit.position.lerpVectors(top, hover, k); P.fruit.position.y += Math.sin(t * 2) * 0.15;
      const eat = span(E, 1000, 1035);
      P.fruit.position.lerp(P.hero.position.clone().setY(C.y + 1.2), eat);
      P.fruit.scale.setScalar(1 - eat * 0.9);
      P.fruit.rotation.y = t * 1.5;
      P.fruitRings[0].rotation.set(t * 1.1, t * 0.7, 0); P.fruitRings[1].rotation.set(-t * 0.8, 0, t * 1.2);
      if (E > 920 && E < 1000 && Math.floor(E) % 10 === 0 && Math.floor(prev) % 10 !== 0) burst(P.fruit.position, 0xbfe8ff, 6, 2, 1);
      // the hero reaches up for it
      if (E > 940) for (const [k2, a] of P.hero.userData.arms.entries()) a.rotation.set(-2.2 * ease(span(E, 940, 990)), 0, (k2 ? 1 : -1) * 0.2);
    }
    // eaten: white flash, power-up, float up with rings and a star crown
    const flash = E > 1035 && E < 1075 ? 1 - span(E, 1035, 1075) : 0;
    $('.flash').style.opacity = flash.toFixed(2);
    if (crossed(1035)) { beep(120, 1.2, 'sawtooth', 0.12); setTimeout(() => beep(240, 1, 'sine', 0.12), 200); burst(P.hero.position.clone().setY(C.y + 1), 0xffffff, 60, 14, 2); }
    P.aura.visible = E > 1035 && E < 2390;
    if (P.aura.visible) {
      const up = ease(span(E, 1040, 1140)) * (1 - ease(span(E, 1880, 1940)));
      P.hero.position.y = C.y + up * 3 + Math.sin(t * 1.5) * 0.15 * up;
      P.auraRings.forEach((r, k) => r.rotation.set(t * (0.7 + k * 0.3), t * (0.4 + k * 0.2), 0));
      P.crown.rotation.y = t * 1.2;
      if (E < 1200) for (const [k2, a] of P.hero.userData.arms.entries()) a.rotation.set(0, 0, (k2 ? -1 : 1) * 2.4 * ease(span(E, 1040, 1100)));
    }

    // the trial: the Void Giant rises, the hero fights it with star shots and a Supernova
    P.giant.visible = E > 1200 && E < 1930;
    $('.bar').style.display = E > 1260 && E < 1900 ? 'block' : 'none';
    if (P.giant.visible) {
      const rise = ease(span(E, 1200, 1300)), pop = span(E, 1860, 1930);
      P.giant.position.y = C.y + 8 + Math.sin(t) * 0.4;
      P.giant.scale.setScalar(0.7 * Math.max(0.01, rise) * (1 - ease(pop) * 0.99));
      P.giantArms.forEach((arm, k) => { arm.rotation.x = Math.sin(t * 1.3 + k) * 0.4; arm.rotation.z = Math.cos(t * 1.1 + k) * 0.4; });
      const heroAt = P.hero.position.clone().setY(P.hero.position.y + 1), giantAt = P.giant.position.clone().setY(P.giant.position.y + 5);
      if (E > 1300 && E < 1840) {
        P.hero.lookAt(giantAt.x, P.hero.position.y, giantAt.z);
        if (E - lastShot > 5) {   // Star Shot
          lastShot = E;
          const k2 = Math.floor(E / 5) % 2; P.hero.userData.arms[k2].rotation.set(-1.5, 0, 0); setTimeout(() => P && P.hero.userData.arms[k2].rotation.set(0, 0, k2 ? -2.4 : 2.4), 120);
          shoot(heroAt, giantAt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 0)), 0xbfe8ff, 0.35, 2.5, p => { burst(p, 0xbfe8ff, 8, 5, 0.8); giantHp = Math.max(0.12, giantHp - 0.012); beep(900, 0.05, 'square', 0.03); });
        }
        if (E - lastEnemy > 18) {   // the giant throws dark orbs; they splash off the Star Shield
          lastEnemy = E;
          shoot(giantAt, heroAt, 0xc040ff, 0.7, 4, p => { burst(p, 0xc040ff, 10, 4, 0.8); P.shield.material.opacity = 0.5; beep(200, 0.1, 'triangle', 0.05); });
        }
      }
      if (crossed(1700)) { say('SUPERNOVA!', chosen + ' lets out all the starlight'); beep(80, 1.5, 'sawtooth', 0.15); }
      if (E > 1700 && E < 1780) {   // Supernova: a huge white-gold ball grows and slams into the giant
        P.nova ||= (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), shine(0xfff0c0, 0.9)); m.add(glowSprite(0xffffff, 8)); G.add(m); return m; })();
        const k = span(E, 1700, 1780), grow = ease(span(k, 0, 0.6)), fly = ease(span(k, 0.6, 1));
        P.nova.position.lerpVectors(heroAt.clone().setY(heroAt.y + 2), giantAt, fly); P.nova.scale.setScalar(0.2 + grow * 3.5);
        if (k > 0.98 && giantHp > 0) { giantHp = 0; burst(giantAt, 0xffffff, 80, 18, 2.2); burst(giantAt, 0xffd860, 40, 12, 2); }
      } else if (P.nova) { G.remove(P.nova); P.nova = null; }
      $('.bar i').style.width = (giantHp * 100).toFixed(1) + '%';
      P.shield.material.opacity = Math.max(0, P.shield.material.opacity - dt * speed * 0.15);
      if (crossed(1860)) { beep(60, 1.5, 'sawtooth', 0.15); burst(giantAt, 0x8a30ff, 70, 16, 2.5); }
    }

    // the party: fireworks all over town
    if (E > 1920 && E < 2300 && E - lastWork > 3) {
      lastWork = E;
      const p = new THREE.Vector3(C.x + (Math.random() - 0.5) * 50, C.y + 20 + Math.random() * 20, C.z + (Math.random() - 0.5) * 50);
      burst(p, [0xff5a8a, 0xffd860, 0x7fd8ff, 0x9aff7a, 0xc080ff][Math.floor(Math.random() * 5)], 26, 10, 1.8);
      beep(300 + Math.random() * 500, 0.08, 'triangle', 0.03);
    }
    if (crossed(1950) && !preview && !paid) { paid = true; ctx.reward?.(500); }

    // move shots and sparkles (in event time, so 10x speed makes them 10x faster too)
    const edt = dt * speed;
    for (let i = P.shots.length - 1; i >= 0; i--) {
      const s = P.shots[i]; s.t += edt; const k = s.t / s.time;
      s.m.position.lerpVectors(s.from, s.to, Math.min(1, k)); s.m.position.y += Math.sin(Math.min(1, k) * Math.PI) * 2;
      if (k >= 1) { s.onHit?.(s.to.clone()); G.remove(s.m); P.shots.splice(i, 1); }
    }
    for (let i = P.pops.length - 1; i >= 0; i--) {
      const p = P.pops[i]; p.life -= edt * 0.25;
      p.v.y -= 3 * edt * 0.25; p.s.position.addScaledVector(p.v, edt * 0.25); p.s.material.opacity = Math.max(0, p.life / p.max);
      if (p.life <= 0) { G.remove(p.s); p.s.material.dispose(); P.pops.splice(i, 1); }
    }

    // big words on screen
    if (E < 60) say('⭐ THE COSMO EVENT ⭐', '400 monkeys are online! Something is happening in the sky...');
    else if (E < 180) say('', 'Look up!');
    else if (E < 480) say(E < 330 ? 'A STAR PORTAL IS OPENING' : '', 'Someone will be chosen in ' + fmt((480 - E) / speed) + (speed !== 1 ? ' (' + fmt(480 - E) + ' at normal speed)' : ''));
    else if (E < 660) say('WHO WILL BE CHOSEN?', pickName);
    else if (E < 760) say(chosen.toUpperCase(), 'has been chosen by the stars!');
    else if (E < 1000) say(E < 930 ? 'THE COSMO FRUIT' : '', E < 930 ? 'falls from the portal...' : chosen + ' reaches for it...');
    else if (E < 1200) say(E > 1060 ? 'COSMO POWER!' : '', E > 1060 ? 'Star Shield · Star Shot · Comet · Supernova' : '');
    else if (E < 1700) say(E < 1300 ? 'THE TRIAL' : '', E < 1300 ? 'The Void Giant wants that power!' : 'The giant\'s dark orbs splash off the Star Shield!');
    else if (E < 1800) {}
    else if (E < 1920) say(E > 1860 ? 'VICTORY!' : '', '');
    else if (E < 2280) say('PARTY TIME!', preview ? 'Everyone would get 500 coins (not in preview)' : 'Everyone gets 500 coins!');
    else say(chosen.toUpperCase(), 'is now the Cosmo Monkey ⭐');

    // the camera: a different shot for each part of the show
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    const look = new THREE.Vector3();
    const orbit = (r, h, spd, tgt) => { const a = t * spd; cam.position.set(tgt.x + Math.cos(a) * r, tgt.y + h, tgt.z + Math.sin(a) * r); look.copy(tgt); };
    const heroP = P.hero.position.clone().setY(P.hero.position.y + 1.2);
    if (E < 180) { orbit(40 - E * 0.08, 14 + E * 0.05, 0.08, C.clone().setY(C.y + 4)); look.y += span(E, 60, 180) * 40; }
    else if (E < 480) { orbit(22, 3, 0.05, C); look.set(C.x, C.y + 60, C.z - 10); }
    else if (E < 660) { orbit(15, 6, 0.12, C); look.copy(C).setY(C.y + 1); }
    else if (E < 730) { const k = ease(span(E, 660, 730)); orbit(15 - k * 9, 6 - k * 4, 0.12, C); look.lerpVectors(C, heroP, k); }
    else if (E < 930) { cam.position.set(C.x + 4, C.y + 7, C.z + 10); look.copy(P.fruit.position); }
    else if (E < 1035) { const a = 0.6 + span(E, 930, 1035) * 0.8; cam.position.set(C.x + Math.sin(a) * 4, C.y + 2.2, C.z + Math.cos(a) * 4); look.copy(heroP); }
    else if (E < 1200) { orbit(5 + span(E, 1035, 1200) * 3, 1.5, 0.5, heroP); }
    else if (E < 1700) { const a = Math.sin(t * 0.1) * 0.35; cam.position.set(C.x - Math.cos(a) * 26, C.y + 9, C.z + 11 + Math.sin(a) * 26); look.set(C.x, C.y + 7, C.z + 11); }
    else if (E < 1800) { cam.position.set(C.x - 9, C.y + 15, C.z + 1); look.set(C.x, C.y + 7, C.z + 13); }
    else if (E < 1930) { cam.position.set(C.x - 12, C.y + 12, C.z + 4); look.set(C.x, C.y + 12, C.z + 22); }
    else if (E < 2280) { orbit(24, 3, 0.06, C); look.y += 12; }
    else { orbit(10 + span(E, 2280, 2400) * 30, 3 + span(E, 2280, 2400) * 40, 0.1, heroP); }
    cam.lookAt(look);

    if (E >= EVENT_LENGTH) stop(true);
  }

  function start(name = 'Kace', spd = 1, isPreview = true) {
    clear(); on = true; E = 0; speed = spd; chosen = String(name).slice(0, 18) || 'Kace'; preview = isPreview; paid = granted = false; giantHp = 1; lastShot = lastEnemy = lastWork = 0;
    ui.style.display = 'block'; document.body.classList.add('cosmoOn');
  }
  function stop(finished) {
    if (finished && !preview && !granted) { granted = true; ctx.grant?.(chosen); }
    on = false; clear(); ui.style.display = 'none'; document.body.classList.remove('cosmoOn');
  }

  // Kace's control box (game.html?admin)
  if (params.has('admin')) {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:60;background:#1a0a30ee;color:#fff;padding:12px;border-radius:12px;font:14px system-ui;border:2px solid #b080ff;width:250px';
    box.innerHTML = `<b>⭐ Cosmo Event (Kace only)</b><br><small>Players online: 1 · starts by itself at ${EVENT_PLAYERS} (needs online play first)</small><br>
      <input id="cosmoName" placeholder="Player name" style="width:95%;margin:6px 0;padding:4px"><br>
      Speed <select id="cosmoSpd"><option selected>1</option><option>2</option><option>5</option><option>10</option></select>
      <label><input type="checkbox" id="cosmoPrev" checked> preview</label><br>
      <button id="cosmoGo" style="margin-top:6px;padding:6px 14px;font-weight:bold">Start event</button> <button id="cosmoStop">Stop</button>`;
    document.body.appendChild(box);
    box.querySelector('#cosmoGo').onclick = () => start(box.querySelector('#cosmoName').value.trim() || 'Kace', +box.querySelector('#cosmoSpd').value, box.querySelector('#cosmoPrev').checked);
    box.querySelector('#cosmoStop').onclick = () => stop(false);
  }
  if (params.get('event') === 'cosmo') start(params.get('chosen') || 'Kace', +(params.get('eventspeed') || 1), params.has('preview'));
  if (params.has('eventat')) E = +params.get('eventat');   // (jump to a moment, for testing)

  return { update, start, stop, get on() { return on; }, cam };
}
