/* KIRKEY ARENA — inti simulasi mini battle-arena 5v5. Murni logika, tanpa DOM.
 * Semua karakter & nama asli buatan sendiri. Bisa jalan di WebView dan node (headless test). */
(function (root) {
'use strict';

var WORLD = { w: 2400, h: 720, minY: 140, maxY: 580, midY: 360 };

var ROLES = [
  { id: 'tank', name: 'Bronto', job: 'Tank', color: '#37b06c',
    hp: 980, hpg: 150, dmg: 40, dmgg: 5, range: 60, speed: 96, atkCd: 1.0,
    desc: 'Keras, pelindung tim',
    skills: [
      { name: 'Hantam', kind: 'aoe-self', power: 46, perLvl: 22, radius: 130, cd: 6 },
      { name: 'Tameng', kind: 'shield-self', power: 110, perLvl: 45, cd: 11 },
      { name: 'Gempa', kind: 'aoe-self', power: 130, perLvl: 60, radius: 170, cd: 22 }
    ] },
  { id: 'mage', name: 'Lila', job: 'Penyihir', color: '#a55eea',
    hp: 640, hpg: 82, dmg: 34, dmgg: 6, range: 235, speed: 92, atkCd: 1.1,
    desc: 'Sihir sakit dari jauh',
    skills: [
      { name: 'Petir', kind: 'target-dmg', power: 60, perLvl: 26, cd: 5 },
      { name: 'Nova', kind: 'aoe-self', power: 52, perLvl: 24, radius: 140, cd: 8 },
      { name: 'Meteor', kind: 'aoe-target', power: 150, perLvl: 70, radius: 150, cd: 24 }
    ] },
  { id: 'marksman', name: 'Srikandi', job: 'Pemanah', color: '#f7b731',
    hp: 600, hpg: 76, dmg: 46, dmgg: 8, range: 275, speed: 98, atkCd: 0.8,
    desc: 'Panah cepat jarak jauh',
    skills: [
      { name: 'Panah Api', kind: 'target-dmg', power: 55, perLvl: 24, cd: 5 },
      { name: 'Sigap', kind: 'haste-self', power: 0.55, perLvl: 0, cd: 12 },
      { name: 'Hujan Panah', kind: 'aoe-target', power: 120, perLvl: 55, radius: 150, cd: 20 }
    ] },
  { id: 'assassin', name: 'Bayang', job: 'Penyusup', color: '#778390',
    hp: 660, hpg: 88, dmg: 52, dmgg: 9, range: 65, speed: 114, atkCd: 0.85,
    desc: 'Cepat, mematikan',
    skills: [
      { name: 'Tusuk', kind: 'target-dmg', power: 62, perLvl: 28, cd: 5 },
      { name: 'Lompatan', kind: 'dash-dmg', power: 50, perLvl: 25, cd: 9 },
      { name: 'Habisi', kind: 'target-dmg', power: 170, perLvl: 80, cd: 21 }
    ] },
  { id: 'support', name: 'Nara', job: 'Penyembuh', color: '#45aaf2',
    hp: 700, hpg: 98, dmg: 26, dmgg: 4, range: 215, speed: 94, atkCd: 1.1,
    desc: 'Menyembuhkan kawan',
    skills: [
      { name: 'Berkat', kind: 'target-dmg', power: 44, perLvl: 20, cd: 5 },
      { name: 'Pulih', kind: 'heal-ally', power: 120, perLvl: 55, cd: 9 },
      { name: 'Anugerah', kind: 'heal-all', power: 110, perLvl: 50, cd: 25 }
    ] }
];

function xpNeed(lvl) { return 90 + lvl * 70; }

function mkHero(roleIdx, side, slot, isPlayer) {
  var r = ROLES[roleIdx];
  return {
    kind: 'hero', role: r, roleIdx: roleIdx, side: side, isPlayer: !!isPlayer,
    x: side === 0 ? 120 + slot * 40 : 2280 - slot * 40, y: WORLD.midY + (slot - 2) * 30,
    lvl: 1, xp: 0, gold: 0, kills: 0, deaths: 0,
    maxhp: r.hp, hp: r.hp, shield: 0, shieldT: 0,
    atkT: 0, cds: [0, 0, 0], hasteT: 0,
    dead: false, respawnT: 0, retreat: false,
    dmg: r.dmg
  };
}

function mkMinion(side, x) {
  return {
    kind: 'minion', side: side, x: x, y: WORLD.midY + (Math.random() * 90 - 45),
    hp: 330, maxhp: 330, dmg: 15, range: 48, speed: 62, atkT: 0
  };
}

function mkTower(side, x, front) {
  return { kind: 'tower', side: side, x: x, y: WORLD.midY, front: front,
    hp: 1550, maxhp: 1550, dmg: 110, range: 205, atkT: 0 };
}

function mkNexus(side, x) {
  return { kind: 'nexus', side: side, x: x, y: WORLD.midY, hp: 2700, maxhp: 2700 };
}

function newMatch(playerRole) {
  var st = {
    t: 0, over: false, winner: -1, waveT: 4,
    heroes: [], minions: [], structs: [], fx: []
  };
  for (var i = 0; i < 5; i++) {
    st.heroes.push(mkHero(i, 0, i, i === playerRole));
    st.heroes.push(mkHero(i, 1, i, false));
  }
  st.structs.push(mkTower(0, 650, false));
  st.structs.push(mkTower(0, 1050, true));
  st.structs.push(mkTower(1, 1350, true));
  st.structs.push(mkTower(1, 1750, false));
  st.structs.push(mkNexus(0, 70));
  st.structs.push(mkNexus(1, 2330));
  return st;
}

function dist(a, b) { var dx = a.x - b.x, dy = (a.y || WORLD.midY) - (b.y || WORLD.midY); return Math.sqrt(dx * dx + dy * dy); }

function alive(u) { return u && u.hp > 0; }

function structVulnerable(st, s) {
  if (s.kind === 'nexus') {
    for (var i = 0; i < st.structs.length; i++) {
      var t = st.structs[i];
      if (t.kind === 'tower' && t.side === s.side && alive(t)) return false;
    }
    return true;
  }
  if (!s.front) {
    for (var j = 0; j < st.structs.length; j++) {
      var f = st.structs[j];
      if (f.kind === 'tower' && f.side === s.side && f.front && alive(f)) return false;
    }
  }
  return true;
}

function enemies(st, side, includeStructs) {
  var out = [];
  var i;
  for (i = 0; i < st.heroes.length; i++) {
    var h = st.heroes[i];
    if (h.side !== side && !h.dead && alive(h)) out.push(h);
  }
  for (i = 0; i < st.minions.length; i++) {
    var m = st.minions[i];
    if (m.side !== side && alive(m)) out.push(m);
  }
  if (includeStructs) {
    for (i = 0; i < st.structs.length; i++) {
      var s = st.structs[i];
      if (s.side !== side && alive(s) && structVulnerable(st, s)) out.push(s);
    }
  }
  return out;
}

function nearest(x, y, list) {
  var best = null, bd = 1e9;
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    var dx = u.x - x, dy = (u.y || WORLD.midY) - y;
    var d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = u; }
  }
  return best ? { u: best, d: Math.sqrt(bd) } : null;
}

function fx(st, x, y, r, color) {
  if (st.fx.length < 60) st.fx.push({ x: x, y: y, r: 10, max: r, t: 0.35, color: color });
}

function deal(st, src, target, amount) {
  if (!target || target.hp <= 0) return;
  if (target.side === 0 && src && src.side === 1) amount *= 0.985; // mode mudah: tim pemain sedikit diunggulkan
  if (target.shield > 0) {
    var ab = Math.min(target.shield, amount);
    target.shield -= ab; amount -= ab;
  }
  target.hp -= amount;
  if (target.hp <= 0) {
    target.hp = 0;
    if (target.kind === 'hero') {
      target.dead = true;
      target.deaths++;
      target.respawnT = 4 + target.lvl * 1.6;
      var ks = src && src.side !== undefined ? src.side : (1 - target.side);
      for (var i = 0; i < st.heroes.length; i++) {
        var h = st.heroes[i];
        if (h.side === ks && !h.dead) {
          if (dist(h, target) < 500) { addXp(st, h, 55); h.gold += 80; }
        }
      }
      if (src && src.kind === 'hero') src.kills++;
      fx(st, target.x, target.y, 90, '#ffffff');
    } else if (target.kind === 'minion') {
      var side2 = src && src.side !== undefined ? src.side : (1 - target.side);
      for (var j = 0; j < st.heroes.length; j++) {
        var h2 = st.heroes[j];
        if (h2.side === side2 && !h2.dead && dist(h2, target) < 460) {
          addXp(st, h2, 34); h2.gold += 32;
        }
      }
    } else if (target.kind === 'tower') {
      var side3 = 1 - target.side;
      for (var k = 0; k < st.heroes.length; k++) {
        var h3 = st.heroes[k];
        if (h3.side === side3) { h3.gold += 120; addXp(st, h3, 80); }
      }
      fx(st, target.x, target.y, 160, '#ffd166');
    } else if (target.kind === 'nexus') {
      st.over = true;
      st.winner = 1 - target.side;
    }
  }
}

function addXp(st, h, amt) {
  if (h.dead) return;
  var maxFoe = 1;
  for (var ri = 0; ri < st.heroes.length; ri++) {
    var r = st.heroes[ri];
    if (r.side !== h.side && r.lvl > maxFoe) maxFoe = r.lvl;
  }
  if (h.lvl + 2 <= maxFoe) amt *= 1.6;
  h.xp += amt;
  while (h.lvl < 15 && h.xp >= xpNeed(h.lvl)) {
    h.xp -= xpNeed(h.lvl);
    h.lvl++;
    h.maxhp = h.role.hp + h.role.hpg * (h.lvl - 1);
    h.dmg = h.role.dmg + h.role.dmgg * (h.lvl - 1);
    h.hp = Math.min(h.maxhp, h.hp + h.role.hpg + h.maxhp * 0.15);
    fx(st, h.x, h.y, 70, '#8dff8d');
  }
}

function moveToward(u, tx, ty, speed, dt) {
  var dx = tx - u.x, dy = ty - u.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) return;
  var step = Math.min(d, speed * dt);
  u.x += dx / d * step;
  u.y += dy / d * step;
  u.x = Math.max(35, Math.min(WORLD.w - 35, u.x));
  u.y = Math.max(WORLD.minY, Math.min(WORLD.maxY, u.y));
}

function basicAttack(st, u, target) {
  u.atkT = u.atkCdVal * (u.hasteT > 0 ? 0.55 : 1);
  deal(st, u, target, u.dmg);
  fx(st, target.x, target.y, 26, '#ffffff');
}

function castSkill(st, h, idx) {
  var sk = h.role.skills[idx];
  if (!sk || h.cds[idx] > 0 || h.dead) return false;
  var power = sk.power + (sk.perLvl || 0) * (h.lvl - 1);
  var list, t, i;
  if (sk.kind === 'target-dmg') {
    t = nearest(h.x, h.y, enemies(st, h.side, false));
    if (!t || t.d > h.role.range + 80) return false;
    deal(st, h, t.u, power);
    fx(st, t.u.x, t.u.y, 50, h.role.color);
  } else if (sk.kind === 'aoe-self') {
    list = enemies(st, h.side, false);
    var hit = false;
    for (i = 0; i < list.length; i++) {
      if (dist(h, list[i]) <= sk.radius) { deal(st, h, list[i], power); hit = true; }
    }
    if (!hit) return false;
    fx(st, h.x, h.y, sk.radius, h.role.color);
  } else if (sk.kind === 'aoe-target') {
    t = nearest(h.x, h.y, enemies(st, h.side, false));
    if (!t || t.d > h.role.range + 120) return false;
    list = enemies(st, h.side, false);
    for (i = 0; i < list.length; i++) {
      if (dist(t.u, list[i]) <= sk.radius) deal(st, h, list[i], power);
    }
    fx(st, t.u.x, t.u.y, sk.radius, h.role.color);
  } else if (sk.kind === 'shield-self') {
    h.shield = power; h.shieldT = 4;
    fx(st, h.x, h.y, 60, '#9bd7ff');
  } else if (sk.kind === 'haste-self') {
    h.hasteT = 5;
    fx(st, h.x, h.y, 60, '#fff3a0');
  } else if (sk.kind === 'heal-ally') {
    var worst = null, wr = 1;
    for (i = 0; i < st.heroes.length; i++) {
      var a = st.heroes[i];
      if (a.side === h.side && !a.dead && dist(h, a) < 420) {
        var r = a.hp / a.maxhp;
        if (r < wr) { wr = r; worst = a; }
      }
    }
    if (!worst || wr > 0.85) return false;
    worst.hp = Math.min(worst.maxhp, worst.hp + power);
    fx(st, worst.x, worst.y, 70, '#8dff8d');
  } else if (sk.kind === 'heal-all') {
    var cnt = 0;
    for (i = 0; i < st.heroes.length; i++) {
      var a2 = st.heroes[i];
      if (a2.side === h.side && !a2.dead && a2.hp < a2.maxhp * 0.75) cnt++;
    }
    if (cnt < 2) return false;
    for (i = 0; i < st.heroes.length; i++) {
      var a3 = st.heroes[i];
      if (a3.side === h.side && !a3.dead) {
        a3.hp = Math.min(a3.maxhp, a3.hp + power);
        fx(st, a3.x, a3.y, 60, '#8dff8d');
      }
    }
  } else if (sk.kind === 'dash-dmg') {
    t = nearest(h.x, h.y, enemies(st, h.side, false));
    if (!t || t.d > 260 || t.d < 90) return false;
    h.x = t.u.x + (h.x < t.u.x ? -50 : 50);
    h.y = t.u.y;
    deal(st, h, t.u, power);
    fx(st, h.x, h.y, 60, h.role.color);
  }
  h.cds[idx] = sk.cd;
  return true;
}

function heroBrain(st, h, dt, input) {
  if (h.dead) {
    h.respawnT -= dt;
    if (h.respawnT <= 0) {
      h.dead = false;
      h.hp = h.maxhp; h.shield = 0;
      h.x = h.side === 0 ? 140 : 2260;
      h.y = WORLD.midY + (Math.random() * 120 - 60);
    }
    return;
  }
  var i;
  h.hp = Math.min(h.maxhp, h.hp + h.maxhp * 0.012 * dt);
  addXp(st, h, 1.5 * dt);
  h.gold += 1.2 * dt;
  for (i = 0; i < 3; i++) if (h.cds[i] > 0) h.cds[i] -= dt;
  if (h.atkT > 0) h.atkT -= dt;
  if (h.hasteT > 0) h.hasteT -= dt;
  if (h.shieldT > 0) { h.shieldT -= dt; if (h.shieldT <= 0) h.shield = 0; }
  h.atkCdVal = h.role.atkCd;

  // Mundur bila sekarat
  var foe = nearest(h.x, h.y, enemies(st, h.side, false));
  if (h.hp < h.maxhp * 0.28 && foe && foe.d < 320) h.retreat = true;
  if (h.hp > h.maxhp * 0.65) h.retreat = false;

  var moved = false;
  if (input && (input.mx || input.my)) {
    var len = Math.sqrt(input.mx * input.mx + input.my * input.my) || 1;
    moveToward(h, h.x + input.mx / len * 60, h.y + input.my / len * 60, h.role.speed, dt);
    moved = true;
  }

  if (input && input.castSkill !== undefined && input.castSkill !== null) {
    castSkill(st, h, input.castSkill);
    input.castSkill = null;
  }

  if (h.retreat) {
    if (!moved) moveToward(h, h.side === 0 ? 100 : 2300, WORLD.midY, h.role.speed, dt);
  } else if (!moved) {
    // AI: cari target terdekat; struktur HANYA diserang bila ada >=2 minion kawan di dekatnya
    var units = enemies(st, h.side, false);
    var structs = enemies(st, h.side, true);
    for (var si = 0; si < structs.length; si++) {
      var s = structs[si];
      if (s.kind !== 'tower' && s.kind !== 'nexus') continue;
      var sup = 0;
      for (var mi = 0; mi < st.minions.length; mi++) {
        var mm = st.minions[mi];
        if (mm.side === h.side && alive(mm) && dist(mm, s) < 320) sup++;
      }
      if (sup >= 2 || (s.kind === 'nexus' && sup >= 1)) units.push(s);
    }
    var tgt = nearest(h.x, h.y, units);
    if (tgt) {
      if (tgt.d > h.role.range) moveToward(h, tgt.u.x, tgt.u.y, h.role.speed, dt);
      else if (h.atkT <= 0) basicAttack(st, h, tgt.u);
    } else {
      moveToward(h, h.side === 0 ? WORLD.w - 60 : 60, WORLD.midY, h.role.speed, dt);
    }
  } else {
    // pemain bergerak: tetap serang otomatis bila ada musuh dalam jangkauan
    var near = nearest(h.x, h.y, enemies(st, h.side, false));
    if (near && near.d <= h.role.range && h.atkT <= 0) basicAttack(st, h, near.u);
  }

  if (input && input.attack) {
    var nt = nearest(h.x, h.y, enemies(st, h.side, false));
    if (nt && nt.d <= h.role.range && h.atkT <= 0) basicAttack(st, h, nt.u);
    input.attack = false;
  }

  // AI pakai skill
  if (!input) {
    for (i = 0; i < 3; i++) {
      if (h.cds[i] <= 0) castSkill(st, h, i);
    }
  }
}

function minionBrain(st, m, dt) {
  if (m.atkT > 0) m.atkT -= dt;
  var tgt = nearest(m.x, m.y, enemies(st, m.side, true));
  if (tgt && tgt.d < 170) {
    if (tgt.d > m.range) moveToward(m, tgt.u.x, tgt.u.y, m.speed, dt);
    else if (m.atkT <= 0) { m.atkT = 1.1; deal(st, m, tgt.u, m.dmg); }
  } else {
    moveToward(m, m.side === 0 ? WORLD.w - 40 : 40, WORLD.midY, m.speed, dt);
  }
}

function structBrain(st, s, dt) {
  if (s.kind !== 'tower' || !alive(s)) return;
  if (s.atkT > 0) s.atkT -= dt;
  var list = enemies(st, s.side, false);
  // utamakan minion
  var best = null, bd = 1e9;
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    var d = dist(s, u);
    if (d <= s.range) {
      var score = d + (u.kind === 'hero' ? 400 : 0);
      if (score < bd) { bd = score; best = u; }
    }
  }
  if (best && s.atkT <= 0) {
    s.atkT = 1.2;
    deal(st, s, best, s.dmg);
    fx(st, best.x, best.y, 30, '#ffd166');
  }
}

function step(st, dt, input) {
  if (st.over) return;
  if (dt > 0.1) dt = 0.1;
  st.t += dt;

  st.waveT -= dt;
  if (st.waveT <= 0) {
    st.waveT = 20;
    var c0 = 0, c1 = 0, i;
    for (i = 0; i < st.minions.length; i++) {
      if (alive(st.minions[i])) { if (st.minions[i].side === 0) c0++; else c1++; }
    }
    if (c0 < 24) for (i = 0; i < 3; i++) st.minions.push(mkMinion(0, 120 + i * 30));
    if (c1 < 24) for (i = 0; i < 3; i++) st.minions.push(mkMinion(1, 2280 - i * 30));
  }

  st.tick = (st.tick || 0) + 1;
  var n = st.heroes.length;
  for (i = 0; i < n; i++) {
    var h = st.heroes[(st.tick % 2 === 0) ? i : (n - 1 - i)];
    heroBrain(st, h, dt, h.isPlayer ? input : null);
  }
  var mn = st.minions.length;
  for (i = 0; i < mn; i++) {
    var m = st.minions[(st.tick % 2 === 0) ? i : (mn - 1 - i)];
    if (alive(m)) minionBrain(st, m, dt);
  }
  for (i = 0; i < st.structs.length; i++) {
    structBrain(st, st.structs[i]);
  }

  // bersih-bersih
  var aliveM = [];
  for (i = 0; i < st.minions.length; i++) if (alive(st.minions[i])) aliveM.push(st.minions[i]);
  st.minions = aliveM;
  var aliveFx = [];
  for (i = 0; i < st.fx.length; i++) {
    var f = st.fx[i];
    f.t -= dt; f.r += (f.max - f.r) * dt * 6;
    if (f.t > 0) aliveFx.push(f);
  }
  st.fx = aliveFx;
}

var API = { WORLD: WORLD, ROLES: ROLES, newMatch: newMatch, step: step, xpNeed: xpNeed };
root.ARENA = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
