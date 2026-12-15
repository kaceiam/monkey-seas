// ================= PvP =================
// Turn it on in the big menu (M). Rival gorilla players show up near you, run around, and throw fruit
// blasts at you. Your blasts hurt them; knock one out for 25 coins. Until online play is ready, the rivals
// are computer players; when real players can join, the same PvP switch decides if they can hit you.
import * as THREE from 'three';
import { buildGorilla, furMat, label, glowSprite } from './models.js';
import { COSMETICS, SLOTS, dress } from './cosmetics.js';

const NAMES = ['BananaKing', 'JungleJo', 'SeaSlapper', 'CocoNut99', 'VineSwinger', 'TideRider', 'GorillaGlue', 'MangoMilo', 'KongKid', 'ReefRanger'];
const FURS = [0x6b4226, 0xd8d0c0, 0x8a5a2b, 0x3a3a48, 0xc87a3a, 0x5a2a6a, 0x2a4a6a, 0x9a3a2a];
const BALLS = [0xff6a20, 0x9fe8ff, 0xfff060, 0x9a40ff, 0x40a0ff, 0xff60c0];
// easy, normal, hard
const HP = [16, 24, 34], SPEED = [3, 4, 5], THROW_EVERY = [2.8, 2.0, 1.4], DMG = [5, 8, 12], AIM = [2.2, 1.2, 0.5];

export function createPvp(ctx) {
  const { scene } = ctx;
  const rivals = [], balls = [];
  let nameAt = 0;
  const _me = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Vector3();

  function makeRival(i) {
    const g = new THREE.Group(), gor = buildGorilla(), fur = furMat.clone();
    fur.color.setHex(FURS[i % FURS.length]); fur.emissive.setHex(0); fur.emissiveIntensity = 0;
    gor.traverse(o => { if (o.material === furMat) o.material = fur; });
    // rivals dress up too: a random outfit from the Style Shop (one to three things)
    const wear = {}; for (const slot of Object.keys(SLOTS)) if (Math.random() < 0.55) { const pick = COSMETICS.filter(c => c.slot === slot); wear[slot] = pick[Math.floor(Math.random() * pick.length)].id; }
    if (!Object.keys(wear).length) wear.head = 'tophat';
    dress(gor, wear);
    gor.scale.setScalar(0.62); g.add(gor);
    const name = NAMES[(nameAt++) % NAMES.length];
    const tag = label(name, '#ff9a8a'); tag.scale.set(2.2, 0.55, 1); tag.position.y = 1.95; g.add(tag);
    // health bar over the name
    const bar = new THREE.Group(); bar.position.y = 1.62; g.add(bar);
    bar.add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.14), new THREE.MeshBasicMaterial({ color: 0x3a1a24, depthTest: false })));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.1).translate(0.53, 0, 0), new THREE.MeshBasicMaterial({ color: 0xff5a6a, depthTest: false }));
    fill.position.set(-0.53, 0, 0.001); bar.add(fill);
    bar.children.forEach(m => m.renderOrder = 10);
    scene.add(g);
    return { g, gor, parts: gor.userData.parts, fur, name, bar, fill, hp: 1, hpMax: 1, ball: BALLS[i % BALLS.length], throwAt: 0, downUntil: 0, side: Math.random() < 0.5 ? -1 : 1, wob: Math.random() * 9 };
  }

  // a spot on land 22-34 m from you
  function placeRival(r, t) {
    for (let k = 0; k < 30; k++) {
      const a = Math.random() * Math.PI * 2, d = 22 + Math.random() * 12;
      const x = _me.x + Math.cos(a) * d, z = _me.z + Math.sin(a) * d, y = ctx.height(x, z);
      if (y > 0.6) { r.g.position.set(x, y, z); r.g.visible = true; r.hpMax = r.hp = HP[ctx.hard()]; r.throwAt = t + 2 + Math.random() * 2; r.downUntil = 0; setBar(r); return true; }
    }
    r.g.visible = false; return false;
  }
  function setBar(r) { r.fill.scale.x = Math.max(0.001, r.hp / r.hpMax); }

  function removeAll() { for (const r of rivals) { scene.remove(r.g); r.g.traverse(o => o.geometry?.dispose?.()); r.fur.dispose(); } rivals.length = 0; for (const b of balls) scene.remove(b.m); balls.length = 0; }

  function throwBall(r, t) {
    const hand = r.g.position.clone(); hand.y += 1.2;
    // aim at you, a bit off (easier rivals miss more)
    const err = AIM[ctx.hard()];
    _q.copy(_me).add(_v.set((Math.random() - 0.5) * err, (Math.random() - 0.5) * err * 0.6, (Math.random() - 0.5) * err));
    const vel = _q.sub(hand).normalize().multiplyScalar(17);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: r.ball }));
    m.add(glowSprite(r.ball, 1.8)); m.position.copy(hand); scene.add(m);
    balls.push({ m, vel, life: 2.6, dmg: DMG[ctx.hard()], from: r.name });
    r.parts.armL.rotation.x = -2.2; r.throwPose = 0.3;
    ctx.beep?.(500, 0.08, 'triangle', 0.04);
  }

  function update(dt, t) {
    const want = ctx.isOn() ? Math.max(1, Math.min(5, ctx.count())) : 0;
    const active = want && ctx.canFight();
    if (!want) { if (rivals.length) removeAll(); return; }
    ctx.getMe(_me);
    while (rivals.length < want) { const r = makeRival(rivals.length); rivals.push(r); placeRival(r, t); }
    while (rivals.length > want) { const r = rivals.pop(); scene.remove(r.g); }
    for (const r of rivals) {
      if (r.downUntil) { if (t > r.downUntil) placeRival(r, t); else continue; }
      if (!r.g.visible) { if (Math.random() < 0.02) placeRival(r, t); continue; }
      const P = r.g.position, dx = _me.x - P.x, dz = _me.z - P.z, d = Math.hypot(dx, dz) || 1;
      if (d > 120) { placeRival(r, t); continue; }   // you went far away: they catch up
      if (!active) continue;
      // keep 8-14 m away, circling you
      const sp = SPEED[ctx.hard()] * dt;
      let mx = 0, mz = 0;
      if (d > 14) { mx = dx / d; mz = dz / d; } else if (d < 8) { mx = -dx / d; mz = -dz / d; }
      mx += -dz / d * r.side * 0.7; mz += dx / d * r.side * 0.7;
      if (Math.random() < dt * 0.3) r.side *= -1;
      const nx = P.x + mx * sp, nz = P.z + mz * sp, ny = ctx.height(nx, nz);
      if (ny > 0.6 && Math.abs(ny - P.y) < 1.5) { P.x = nx; P.z = nz; P.y = ny; } else r.side *= -1;   // (no swimming, no cliffs)
      r.g.rotation.y = Math.atan2(dx, dz);
      // run animation: arms swing like a gorilla knuckle-walking
      const w = t * 8 + r.wob;
      if (r.throwPose > 0) r.throwPose -= dt; else r.parts.armL.rotation.x = Math.sin(w) * 0.5;
      r.parts.armR.rotation.x = -Math.sin(w) * 0.5; r.parts.body.position.y = Math.abs(Math.sin(w)) * 0.05;
      r.bar.lookAt(_me);
      if (t > r.throwAt && d < 26) { r.throwAt = t + THROW_EVERY[ctx.hard()] * (0.8 + Math.random() * 0.4); throwBall(r, t); }
    }
    // their balls fly; they hurt you if they reach you
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.m.position.addScaledVector(b.vel, dt); b.life -= dt;
      let gone = b.life <= 0 || b.m.position.y < ctx.height(b.m.position.x, b.m.position.z);
      if (!gone && active && b.m.position.distanceTo(_me) < 0.9) { gone = true; ctx.hurt(b.dmg, b.from); }
      if (gone) { ctx.sparkle?.(b.m.position, b.m.material.color.getHex(), 8, 0.6); scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); balls.splice(i, 1); }
    }
  }

  function damage(r, dmg, t, pos) {
    if (r.downUntil || !r.g.visible) return;
    r.hp -= dmg; setBar(r);
    ctx.floatText?.(pos || r.g.position.clone().setY(r.g.position.y + 1.4), '-' + dmg, '#ff7060');
    if (r.hp <= 0) {
      r.downUntil = t + 10; r.g.visible = false;
      ctx.sparkle?.(r.g.position.clone().setY(r.g.position.y + 1), 0xffd860, 30, 1.4);
      ctx.knockedOut?.(r.name, r.g.position.clone().setY(r.g.position.y + 1.6));
    }
  }
  const center = (r, out) => out.copy(r.g.position).setY(r.g.position.y + 0.9);
  // your blast at pos (radius rad): did it hit a rival?
  function hitBall(pos, rad, dmg, t) {
    for (const r of rivals) { if (r.downUntil || !r.g.visible) continue; if (center(r, _q).distanceTo(pos) < 0.9 + rad) { damage(r, dmg, t, _q.clone()); return true; } }
    return false;
  }
  function hitArea(pos, rad, dmg, t) { for (const r of rivals) { if (r.downUntil || !r.g.visible) continue; if (center(r, _q).distanceTo(pos) < rad + 0.9) damage(r, dmg, t, _q.clone()); } }
  function nearest(pos, maxD) { let best = null, bd = maxD; for (const r of rivals) { if (r.downUntil || !r.g.visible) continue; const d = r.g.position.distanceTo(pos); if (d < bd) { bd = d; best = r; } } return best; }

  return { update, hitBall, hitArea, nearest, damage, get rivals() { return rivals; } };
}
