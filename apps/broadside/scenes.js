// Broadside: battle cutscenes. Attacker on the top half, target on the bottom half,
// split by a slanted divider, like the side-view battle screens of classic war games.
import { W, H, X, R, px, disc, ring, line, poly, put, putFlip, putRot, putScaled, sprite, text, textC, tw, backdrop, PAL, panel } from './gfx.js';
import { sideSprite, hullChunk, droneSprite, missileSprite, DESIGN, FACTIONS, TYPE } from './ships.js';
import { portrait, COMMANDERS } from './portraits.js';
import { sfx, buzz } from './audio.js';

const LINES = {
  marlow:   { miss: ['NOT EVEN CLOSE!', 'WATER\'S LOVELY TODAY.', 'HOLD THE LINE!'], hit: ['ARMOUR HOLDING!', 'DAMAGE CONTROL, NOW!', 'THAT ONE STUNG.'], sunk: ['WE\'LL AVENGE HER!', 'ABANDON SHIP!'] },
  kestrel:  { miss: ['HA! PATHETIC!', 'YOU CALL THAT AIM?', 'MY FLEET LAUGHS.'], hit: ['NOT MY FLAGSHIP!', 'YOU\'LL PAY FOR THAT!', 'GRR... LUCKY SHOT!'], sunk: ['IMPOSSIBLE!', 'THIS ISN\'T OVER!'] },
  nettle:   { miss: ['AS CALCULATED.', 'PREDICTABLE.', 'MISS. NOTED.'], hit: ['A 3% CHANCE...', 'RECALCULATING!', 'HOW DID YOU KNOW?'], sunk: ['MY DATA WAS WRONG?!', 'UNACCEPTABLE.'] },
  barnacle: { miss: ['SPLASH! HO HO!', 'SEEN BIGGER WAVES.', 'MISSED ME, NIPPER.'], hit: ['I\'LL PATCH THAT.', 'BLAST AND BARNACLES!', 'OOF, MY OLD HULL!'], sunk: ['SHE WAS A GOOD SHIP.', 'MY BEAUTIFUL BOAT!'] },
};
const SHOUTS = {
  marlow: ['FIRE!', 'TAKE THE SHOT!', 'GUNS AWAY!', 'FOR THE FLEET!'],
  kestrel: ['BURN!', 'NO MERCY!', 'BREAK THEM!', 'BLAZE AWAY!'],
  nettle: ['CALCULATED.', 'PROBABILITY ZERO.', 'OPTIMAL SHOT.', 'SOLUTION FOUND.'],
  barnacle: ['HAVE AT YE!', 'SEND THEM DOWN!', 'GIVE THEM A BROADSIDE!', 'STEADY NOW!'],
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => 1 - Math.pow(1 - clamp01(v), 3);
const BEATS = { intro: 0, lockOn: 0.6, charge: 1.2, fire: 1.8, travel: 1.8, impact: 2.6, aftermath: 2.6, reaction: 3.8, wipe: 4.8, end: 5.1 };
const BANNER = 2.85;
const miniPortraits = new Map();

function miniPortrait(id) {
  if (!miniPortraits.has(id)) {
    const c = COMMANDERS[id], f = FACTIONS[c.fac];
    miniPortraits.set(id, sprite(20, 20, () => {
      R(0, 0, 20, 20, f.C); R(0, 13, 20, 7, f.c);
      poly([[2, 20], [4, 15], [7, 13], [14, 13], [18, 16], [20, 20]], f.D);
      R(7, 5, 7, 10, c.skin); R(5, 7, 2, 4, c.skinD); R(14, 7, 2, 4, c.skinD);
      if (id === 'kestrel' || id === 'barnacle') {
        poly([[4, 6], [5, 2], [10, 0], [15, 2], [16, 6]], c.id === 'kestrel' ? f.C : f.D);
        R(4, 5, 12, 2, c.id === 'kestrel' ? f.D : f.C);
      } else {
        poly([[5, 7], [5, 3], [8, 1], [13, 1], [16, 4], [15, 7], [13, 5], [8, 5]], c.hair);
      }
      R(8, 8, 2, 2, c.eye); R(12, 8, 2, 2, c.eye); R(9, 13, 4, 1, PAL.ol);
      if (id === 'kestrel') R(12, 8, 3, 3, PAL.ol);
    }));
  }
  return miniPortraits.get(id);
}

function drawCommanderCutIn(t, y, cmd, shout, fac) {
  const start = 1.48, end = 2.0;
  if (t < start || t > end) return;
  const x = -W + Math.round((W + 12) * ease((t - start) / 0.14));
  const ox = Math.max(0, Math.round((W - 240) / 2));
  X.save(); X.beginPath(); X.rect(0, y, W, 40); X.clip();
  R(x, y, W, 40, FACTIONS[fac].c);
  R(x, y + 2, W, 36, FACTIONS[fac].D);
  const lineW = Math.max(72, Math.floor(W * 0.3));
  for (let i = 0; i < 13; i++) {
    const ly = y + 2 + i * 3;
    R(x + ((i * 59 + Math.floor(t * 400)) % (W + lineW)) - lineW, ly, lineW, 1, i % 2 ? FACTIONS[fac].C : FACTIONS[fac].G);
  }
  const p = portrait(cmd, 'n');
  X.drawImage(p, 1, 13, 40, 10, x + ox + 5, y + 10, 80, 20);
  text(shout, x + ox + 96, y + 16, FACTIONS[fac].Y, 1, PAL.ol);
  X.restore();
}

// opts: { atk:{cmd,type}, def:{cmd,type|null,known}, results, backdrops:[top,bottom], speed }
export function battleScene(opts) {
  const { atk, def, results } = opts;
  const af = COMMANDERS[atk.cmd].fac, df = COMMANDERS[def.cmd].fac;
  const weather = opts.backdrops[0] || 'day';
  const hits = results.filter(r => r.hit).length, sunk = results.find(r => r.sunk);
  const outcome = sunk ? 'sunk' : hits ? 'hit' : results.some(r => r.near) ? 'close' : 'miss';
  const line1 = pick(LINES[def.cmd][outcome === 'close' ? 'miss' : outcome]);
  const shout = pick(SHOUTS[atk.cmd]);
  const sunkType = sunk ? sunk.sunk.type : null;
  // what the target half shows
  const showType = sunkType || (def.known && hits ? results.find(r => r.hit).type : null);
  const shots = Math.max(1, results.length);
  const impactAt = i => BEATS.impact + i * 0.25;
  const sinkIndex = results.findIndex(r => r.sunk);
  const critical = results.map(r => r.hit && Math.random() < 1 / 8);
  const damage = opts.damage || {};
  const bannerAt = t => {
    let i = -1;
    for (let j = 0; j < results.length; j++) if (t >= impactAt(j)) i = j;
    if (i < 0) return '';
    if (critical[i] && t < impactAt(i) + 0.6) return 'CRITICAL!';
    if (results.length === 1) return results[i].sunk ? 'SUNK!' : results[i].hit ? 'HIT!' : results[i].near ? 'CLOSE!' : 'MISS';
    if (results[i].sunk && t >= impactAt(i) + 0.45) return 'SUNK!';
    const total = results.reduce((n, r, j) => n + (r.hit && t >= impactAt(j) ? 1 : 0), 0);
    if (results[i].hit) return total + (total === 1 ? ' HIT' : ' HITS!');
    return results[i].near ? 'CLOSE!' : 'MISS';
  };
  const S = { t: 0, visualT: 0, dur: BEATS.end, done: false, sounds: new Set(), hitStop: 0, flash: false, slow: 0, slowElapsed: 0 };
  const once = (k, f) => { if (!S.sounds.has(k)) { S.sounds.add(k); f(); } };
  const split = Math.round(H * 0.46);
  const topHz = Math.round(split * 0.58), topWater = split - 26;
  const botHz = split + Math.round((H - split) * 0.42), botWater = H - 46;
  const atkPad = Math.round(Math.max(0, (W - 280) * 0.35));
  const rxPad = Math.round(Math.max(0, (W - 480) * 0.12));
  const debris = Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * Math.PI * 2 + Math.random() * 0.4, v: 30 + Math.random() * 50 }));
  S.update = dt => {
    const speed = opts.speed || 1;
    if (S.hitStop > 0) {
      S.hitStop = Math.max(0, S.hitStop - dt);
      if (!S.hitStop) S.flash = false;
      return;
    }
    const previous = S.t;
    S.t = Math.min(BEATS.end, S.t + dt * speed);
    const step = S.t - previous;
    let motionRate = 1;
    if (S.slow > 0) {
      motionRate = S.slowElapsed < 0.4 ? 0.5 : 0.5 + 0.5 * clamp01((S.slowElapsed - 0.4) / 0.1);
      S.slowElapsed += dt * speed;
      S.slow = Math.max(0, 0.5 - S.slowElapsed);
    }
    S.visualT += step * motionRate;
    if (S.t >= BEATS.end) S.done = true;
    const t = S.t;
    if (t >= BEATS.charge) once('charge', () => atk.type === 'beam' || atk.type === 'rail' ? sfx('charge') : null);
    if (previous < BEATS.fire && t >= BEATS.fire) once('fire', () => { sfx(TYPE[atk.type].attack); buzz(15); });
    for (let i = 0; i < 5; i++) {
      const tick = BEATS.lockOn + 0.1 + i * 0.1;
      if (previous < tick && t >= tick) once('lock' + i, () => sfx('lock'));
    }
    for (let i = 0; i < results.length; i++) {
      const impact = impactAt(i);
      if (previous < impact && t >= impact) {
        const result = results[i];
        once('impact' + i, () => { sfx(result.sunk ? 'sink' : result.hit ? 'boom' : 'splash'); if (result.hit) buzz(result.sunk ? [60, 40, 90] : 40); });
        if (result.hit) {
          S.t = impact;
          S.visualT = impact;
          S.hitStop = 0.12;
          S.flash = true;
          S.slow = 0.5;
          S.slowElapsed = 0;
          return;
        }
      }
    }
    if (previous < BANNER && t >= BANNER) once('banner', () => sfx(outcome === 'miss' || outcome === 'close' ? 'blip' : 'sting'));
  };
  S.skip = () => { S.t = Math.max(S.t, BEATS.end - 0.25); S.visualT = Math.max(S.visualT, BEATS.end - 0.25); S.hitStop = 0; S.flash = false; };

  S.draw = () => {
    const t = S.visualT;
    const fireShake = t >= BEATS.fire && t < BEATS.fire + 0.15;
    const impactShake = results.some((r, i) => t >= impactAt(i) && t < impactAt(i) + 0.25);
    const topShake = fireShake ? 2 : 0, botShake = impactShake ? 3 : 0;
    R(-4, -4, W + 8, H + 8, PAL.ol);

    /* ---------------- top half: attacker ---------------- */
    X.save(); X.beginPath(); X.moveTo(0, 0); X.lineTo(W, 0); X.lineTo(W, split - 10); X.lineTo(0, split + 8); X.closePath(); X.clip();
    if (topShake) X.translate(Math.round((Math.random() - 0.5) * topShake * 2), Math.round((Math.random() - 0.5) * topShake * 2));
    backdrop(opts.backdrops[0], 0, split + 10, topHz, t, 1);
    const atkKind = TYPE[atk.type].attack;
    const d = DESIGN[atk.type], spr = sideSprite(atk.type, af);
    let shipX = -d.w + 14 + Math.round(ease(t / BEATS.lockOn) * (d.w + atkPad)), bob = Math.round(Math.sin(t * 3) * 1.2);
    if (atkKind === 'rail') {
      shipX = -d.w + 8 + Math.round(ease(t / 1.05) * (d.w + 112 + atkPad));
      if (t > BEATS.fire && t < BEATS.fire + 0.2) shipX -= Math.round(14 * (1 - (t - BEATS.fire) / 0.2));
    }
    const surfaced = atkKind === 'torpedo' ? ease((t - 0.65) / 0.55) : 1;
    const surf = atkKind === 'torpedo' ? Math.round((1 - surfaced) * 12) : 0;
    const shipY = topWater - d.water + bob + surf;
    if (atkKind === 'rail' && t < 2.0) {
      for (let i = 3; i > 0; i--) {
        X.globalAlpha = [0.2, 0.4, 0.7][i - 1];
        put(spr, shipX - i * 14, shipY);
      }
      X.globalAlpha = 1;
    }
    if (atkKind === 'torpedo' && t < 0.8) {
      const mastX = shipX + 55;
      R(mastX, topWater - 8, 3, 8, FACTIONS[af].D);
      R(mastX + 1, topWater - 8, 1, 3, FACTIONS[af].G);
      R(mastX + 3, topWater - 8, 4, 1, FACTIONS[af].C);
    } else if (surf > 0) {
      X.save(); X.beginPath(); X.rect(0, 0, W, topWater + 2); X.clip(); put(spr, shipX, shipY); X.restore();
    } else put(spr, shipX, shipY);
    // water line foam across the hull
    if (atkKind !== 'torpedo' || t >= 0.8) {
      for (let x = shipX - 6; x < shipX + d.w + 6; x += 3) px(x, topWater + 1 + ((x >> 2) % 2), PAL.foam);
    }
    const mx = shipX + d.muzzle[0], my = shipY + d.muzzle[1];
    drawAttack(atkKind, t, BEATS, mx, my, af, shipX, shipY, d, topWater, shots);
    const cardX = -230 + Math.round(ease(t / BEATS.lockOn) * 236);
    poly([[cardX + 5, 4], [cardX + 224, 4], [cardX + 214, 48], [cardX - 5, 48]], FACTIONS[af].c);
    poly([[cardX + 8, 6], [cardX + 220, 6], [cardX + 211, 45], [cardX - 2, 45]], FACTIONS[af].C);
    put(miniPortrait(atk.cmd), cardX + 8, 16);
    text(COMMANDERS[atk.cmd].short, cardX + 36, 9, FACTIONS[af].Y);
    text(TYPE[atk.type].name, cardX + 36, 20, PAL.white);
    text(TYPE[atk.type].weapon, cardX + 36, 31, FACTIONS[af].G);
    drawCommanderCutIn(t, Math.round(split * 0.52) - 20, atk.cmd, shout, af);
    X.restore();

    /* ---------------- bottom half: target ---------------- */
    X.save(); X.beginPath(); X.moveTo(0, split + 8); X.lineTo(W, split - 10); X.lineTo(W, H); X.lineTo(0, H); X.closePath(); X.clip();
    if (botShake) X.translate(Math.round((Math.random() - 0.5) * botShake * 2), Math.round((Math.random() - 0.5) * botShake * 2));
    backdrop(opts.backdrops[1], split - 12, H, botHz, t * 0.8, 3);
    const tx = Math.round(W * 0.56), ty = botWater - 10;
    const shipDrift = def.cmd === 'marlow' ? Math.round(ease((t - 1.15) / 0.8) * 9) : 0;
    // target object
    const sinkElapsed = sinkIndex >= 0 ? t - impactAt(sinkIndex) : -1;
    let targetX = 0, targetY = 0;
    if (showType) {
      const ds = DESIGN[showType], ss = sideSprite(showType, df);
      const bx = targetX = Math.round(tx + shipDrift - ds.w / 2), by = targetY = botWater - ds.water + Math.round(Math.sin(t * 2.6) * 1);
      X.save(); X.beginPath(); X.rect(0, 0, W, botWater + 3); X.clip();
      if (sinkElapsed < 0) putFlip(ss, bx, by);
      X.restore();
      for (let x = bx - 6; x < bx + ds.w + 6; x += 3) px(x, botWater + 1 + ((x >> 2) % 2), PAL.foam);
      if (sinkElapsed >= 0) for (let i = 0; i < 8; i++) ring(bx + 10 + i * (ds.w / 8), botWater - 2 - ((t * 30 + i * 7) % 18), 2, PAL.foam);
      else if (damage[showType]?.length && t > BEATS.impact + 0.3) {
        const cells = damage[showType];
        for (let i = 0; i < cells.length; i++) {
          const fireX = bx + 8 + Math.round((ds.w - 16) * (i + 1) / (cells.length + 1));
          const fireY = by + ds.water - 10;
          disc(fireX, fireY - 5, 5, PAL.smoke);
          flame(fireX, fireY, t + i * 0.17);
        }
      }
    } else if (hits) {
      const ch = hullChunk(df);
      X.save(); X.beginPath(); X.rect(0, 0, W, botWater + 3); X.clip();
      put(ch, tx + shipDrift - 45, botWater - 30 + Math.round(Math.sin(t * 2.6)));
      X.restore();
      // smoke hides the rest of the ship
      for (const [dx, dy, r] of [[-56, -10, 12], [52, -12, 13], [-44, -24, 9], [44, -26, 10]]) { disc(tx + dx, botWater + dy, r + 1, PAL.ol); disc(tx + dx, botWater + dy, r, PAL.smoke); disc(tx + dx - 2, botWater + dy - 2, r - 4, PAL.smokeL); }
    }
    if (def.cmd === 'barnacle' && (t < BEATS.impact || (outcome === 'miss' && t < BEATS.impact + 0.6)) && Math.floor(t * 14) % 2 === 0) {
      const shield = [[tx - 30, ty - 25], [tx + 30, ty - 25], [tx + 40, ty], [tx + 30, ty + 22], [tx - 30, ty + 22], [tx - 40, ty]];
      for (let i = 0; i < shield.length; i++) line(...shield[i], ...shield[(i + 1) % shield.length], FACTIONS[df].G);
    }
    if (def.cmd === 'nettle' && t < BEATS.impact) {
      const scanY = split + 25 + Math.round((t * 42) % Math.max(1, botWater - split - 45));
      R(tx - 52, scanY, 104, 1, FACTIONS[df].G);
      R(tx - 52, scanY + 1, 104, 1, FACTIONS[df].c);
    }
    if (def.cmd === 'kestrel' && t >= BEATS.fire && t < BEATS.impact) {
      for (let i = 0; i < 3; i++) {
        const k = clamp01((t - BEATS.fire - i * 0.12) / 0.35);
        if (k > 0 && k < 1) {
          const x = tx + (i - 1) * 16;
          line(x, botWater - 10 - Math.round(k * 35), x + (i - 1) * 4, botWater - 12, FACTIONS[df].C);
          px(x, botWater - 10 - Math.round(k * 35), FACTIONS[df].G);
        }
      }
    }
    if (def.cmd === 'marlow' && shipDrift > 0) {
      for (let i = 0; i < 7; i++) {
        const x = tx + shipDrift + 22 + i * 5;
        const curve = Math.round((i * i) / 4);
        px(x, botWater - 3 + curve, FACTIONS[df].G);
        px(x, botWater - 1 + curve, PAL.foam);
      }
    }
    if (t >= BEATS.lockOn && t < BEATS.charge) {
      const k = Math.max(0, Math.min(5, Math.floor((t - BEATS.lockOn - 0.1 + 0.000001) * 10) + 1));
      const size = [56, 46, 36, 28, 22, 16][k], halfW = Math.round(size / 2), halfH = Math.max(8, Math.round(size * 0.32));
      const left = tx - halfW, right = tx + halfW, top = ty - halfH, bottom = ty + halfH, corner = 7;
      for (const [x, y, dx, dy] of [[left, top, 1, 1], [right, top, -1, 1], [left, bottom, 1, -1], [right, bottom, -1, -1]]) {
        line(x, y, x + dx * corner, y, PAL.cyan);
        line(x, y, x, y + dy * corner, PAL.cyan);
      }
      line(tx - 2, ty, tx + 2, ty, PAL.white);
      line(tx, ty - 2, tx, ty + 2, PAL.white);
    }
    drawIncoming(atkKind, t, BEATS, tx, ty, af, botWater, shots, split);
    // Impacts are staggered so each shot in a salvo gets its own reaction.
    for (let i = 0; i < results.length; i++) {
      const result = results[i], k = t - impactAt(i);
      if (k < 0 || k > 1.6) continue;
      const ix = tx + Math.round((result.x - 4.5) * 5), iy = ty + Math.round((result.y - 4.5) * 3);
      if (result.hit) {
        const scale = critical[i] ? 2 : result.sunk ? 0.8 : 1.4;
        explosion(ix, iy - 8, k, debris, FACTIONS[af], scale);
        if (critical[i] && k >= 0.3) explosion(ix + 5, iy - 5, k - 0.3, debris.slice(0, 8), FACTIONS[af], 1.15);
        if (weather === 'ice') iceShards(ix, iy - 8, k, FACTIONS[af]);
      } else {
        if (result.near) drawNearHull(ix, botWater, t);
        splash(ix, botWater, k, result.near ? 1.2 : 1);
      }
    }
    if (sinkElapsed >= 0 && showType) {
      X.save(); X.beginPath(); X.rect(0, 0, W, botWater + 3); X.clip();
      drawSinking(showType, sideSprite(showType, df), targetX, targetY, sinkElapsed, botWater, FACTIONS[df], debris);
      X.restore();
    }
    X.restore();

    /* ---------------- divider ---------------- */
    poly([[0, split + 4], [W, split - 14], [W, split - 6], [0, split + 12]], PAL.ol);
    poly([[0, split + 6], [W, split - 12], [W, split - 8], [0, split + 10]], PAL.yel);
    poly([[0, split + 7], [W, split - 11], [W, split - 10], [0, split + 8]], PAL.white);

    if (weather === 'night' && t < BEATS.lockOn) {
      const sweep = clamp01(t / BEATS.lockOn), sourceX = Math.round(shipX + d.w * 0.58);
      const beamX = Math.round(tx + (sweep * 2 - 1) * 55), sourceY = topWater - 16;
      X.globalAlpha = 0.22;
      poly([[sourceX - 2, sourceY], [sourceX + 2, sourceY], [beamX + 8, ty], [beamX - 8, ty]], FACTIONS[af].G);
      X.globalAlpha = 1;
      line(sourceX, sourceY, beamX, ty, FACTIONS[af].C);
    }
    if (weather === 'storm' && t >= 2.05 && t < 2.18) {
      const lox = Math.round(W * 0.73) - 176;
      X.fillStyle = 'rgba(255,255,255,0.3)'; X.fillRect(0, 0, W, H);
      poly([[176 + lox, 12], [165 + lox, 35], [174 + lox, 33], [160 + lox, 58], [183 + lox, 28], [174 + lox, 30]], PAL.white);
    }

    /* ---------------- defender HUD + banner ---------------- */
    const dfc = FACTIONS[df];
    const dname = showType ? TYPE[showType].name : (def.known ? 'YOUR WATERS' : 'ENEMY ???');
    panel(4, split + 16, Math.max(tw(dname), 54) + 12, 22);
    text(showType ? TYPE[showType].name : (def.known ? 'YOUR WATERS' : 'ENEMY ???'), 9, split + 20, dfc.C);
    text(results.length > 1 ? results.length + ' TARGETS' : opts.cellName || '', 9, split + 29, PAL.soft);
    const banner = bannerAt(t);
    if (t > (results.length > 1 ? BEATS.impact + 0.05 : BANNER) && banner) {
      const k = ease((t - BANNER) / 0.18), s = banner.length > 5 ? 4 : 5;
      const bw = tw(banner, s), by = split + 46 + Math.round((1 - k) * -20);
      const col = banner === 'MISS' || banner === 'CLOSE!' ? PAL.foam : banner === 'SUNK!' ? PAL.orng : PAL.yel;
      text(banner, W - 8 - bw, by, col, s, PAL.ol, PAL.ol);
      if (banner !== 'MISS' && banner !== 'CLOSE!') for (let i = 0; i < bw; i += 6) R(W - 8 - bw + i, by + 3, 3, 1, PAL.white);
    }
    if (t > BEATS.reaction) {
      const k = ease((t - BEATS.reaction) / 0.2);
      const pxp = Math.round(-50 + k * (54 + rxPad)), py = H - 48;
      const mood = outcome === 'miss' ? 'h' : 's';
      put(portrait(def.cmd, mood), pxp, py);
      if (k > 0.9) {
        const bw = tw(line1) + 10, bx = 50 + rxPad, by = py + 12;
        R(bx, by, bw, 15, PAL.ol); R(bx + 1, by + 1, bw - 2, 13, PAL.white); R(bx - 3, by + 6, 4, 3, PAL.white); px(bx - 4, by + 7, PAL.ol);
        text(line1, bx + 5, by + 4, PAL.ol);
      }
    }
    // wipes
    if (S.t < 0.25) wipe(1 - S.t / 0.25);
    if (S.t > BEATS.wipe) wipe((S.t - BEATS.wipe) / (BEATS.end - BEATS.wipe));
    text('TAP TO SKIP', W - tw('TAP TO SKIP') - 4, H - 10, 'rgba(255,255,255,0.75)');
    if (S.flash) { X.fillStyle = PAL.white; X.fillRect(0, 0, W, H); }
  };
  return S;
}

function wipe(k) {
  // diagonal stripes sweep across
  k = clamp01(k); if (k <= 0) return;
  const span = W + 240;
  for (let i = 0; i < 12; i++) {
    const off = (i % 2 ? 1 : 0.85) * k;
    const x = -60 + (W + 120) * off;
    poly([[x - span, i * (H / 12)], [x, i * (H / 12)], [x - 20, (i + 1) * (H / 12) + 1], [x - span - 20, (i + 1) * (H / 12) + 1]], i % 2 ? PAL.navy : PAL.ink);
  }
}

function drawNearHull(x, water, t) {
  const y = water - 12 + Math.round(Math.sin(t * 18) * 2);
  poly([[x - 22, y + 6], [x - 16, y + 1], [x + 12, y + 1], [x + 22, y + 6], [x + 17, y + 10], [x - 18, y + 10]], PAL.greyD);
  R(x - 13, y - 2, 9, 4, PAL.grey);
  R(x + 2, y - 1, 8, 3, PAL.greyL);
  R(x - 22, y + 7, 44, 4, PAL.foam);
}

function drawSlice(s, sx, sw, x, y, flip) {
  X.save();
  if (flip) {
    X.translate(Math.round(x + sw), 0);
    X.scale(-1, 1);
    X.drawImage(s, sx, 0, sw, s.height, 0, Math.round(y), sw, s.height);
  } else X.drawImage(s, sx, 0, sw, s.height, Math.round(x), Math.round(y), sw, s.height);
  X.restore();
}

function drawSinking(type, s, x, y, elapsed, water, fac, debris) {
  const w = s.width, h = s.height;
  if (type === 'carrier') {
    const k = clamp01(elapsed / 1.25), split = Math.floor(w / 2);
    const gap = Math.round(k * 32), tilt = Math.round(k * 22), sink = Math.round(k * 26);
    for (let sx = 0; sx < w; sx += 4) {
      const sw = Math.min(4, w - sx);
      if (sx < split) {
        const p = (sx + sw / 2) / split;
        drawSlice(s, sx, sw, x + sx - Math.round(gap * p), y + sink + Math.round(p * tilt), true);
      } else {
        const p = (sx - split + sw / 2) / (w - split);
        drawSlice(s, sx, sw, x + sx + Math.round(gap * (1 - p)), y + sink + Math.round((1 - p) * tilt), true);
      }
    }
    return;
  }
  if (type === 'battleship') {
    const sink = Math.round(clamp01(elapsed / 1.2) * 52);
    if (elapsed < 0.32) putFlip(s, x, y + Math.round(sink * 0.3));
    else putRot(s, x + Math.floor(w / 2), y + Math.floor(h / 2) + sink, 3);
    return;
  }
  if (type === 'cruiser') {
    const k = clamp01(elapsed / 1.3), tilt = Math.round(k * 48), sink = Math.round(k * 24);
    for (let sx = 0; sx < w; sx += 4) {
      const sw = Math.min(4, w - sx), bowProgress = 1 - (sx + sw / 2) / w;
      const dy = Math.round((0.5 - bowProgress) * tilt);
      drawSlice(s, sx, sw, x + w - sx - sw, y + sink + dy, true);
    }
    return;
  }
  if (type === 'submarine') {
    const dive = clamp01(elapsed / 0.55), cx = x + Math.floor(w / 2);
    if (elapsed < 0.72) putFlip(s, x, y + Math.round(dive * 48));
    for (let i = 0; i < 7; i++) {
      const rise = Math.round((elapsed * 44 + i * 13) % 34);
      ring(cx + (i % 2 ? 1 : -1) * (8 + (i % 3) * 5), water - rise, 1 + (i % 3 === 0 ? 1 : 0), PAL.foam);
    }
    if (elapsed > 0.62) {
      const boom = elapsed - 0.62;
      explosion(cx, water + 2, boom, debris.slice(0, 7), fac, 1.1);
      splash(cx, water + 4, boom, 0.9);
    }
    return;
  }
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  if (elapsed < 0.08) putFlip(s, x, y);
  const blast = Math.max(0, elapsed - 0.04);
  if (blast < 1.2) {
    explosion(cx, cy, blast, debris, fac, 1.9);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, d = Math.round(blast * (36 + (i % 3) * 8));
      R(cx + Math.cos(a) * d, cy + Math.sin(a) * d + Math.round(blast * blast * 26), 2, 2, i % 2 ? fac.C : fac.G);
    }
  }
}

function drawAttack(kind, t, beats, mx, my, fac, shipX, shipY, d, water, shots) {
  const f = FACTIONS[fac];
  if (kind === 'beam') {
    const charge = clamp01((t - beats.charge) / (beats.fire - beats.charge));
    if (t >= beats.charge && t < beats.fire) {
      const lift = Math.round(charge * 3);
      R(shipX + 109, shipY + 22 - lift, 19, 3, f.D);
      R(shipX + 112, shipY + 20 - lift, 15, 2, f.C);
      R(shipX + 125, shipY + 20 - lift, 5, 2, f.G);
      const pulse = Math.floor(t * 22) % 2 ? f.G : f.C;
      R(shipX + d.head[0] - 5, shipY + d.head[1] + 4, 10, 2, pulse);
      for (let i = 0; i < 6; i++) {
        const k = clamp01((t - beats.charge - i * 0.06) / 0.28);
        if (k < 1) px(mx - 22 + Math.round(k * 22), my - 3 + (i % 3) * 3, i % 2 ? f.G : f.C);
      }
      const r = Math.round(charge * 6);
      disc(mx, my, r + 1, f.C); disc(mx, my, r, f.G);
    }
    for (let n = 0; n < shots; n++) {
      const k = t - (beats.fire + n * 0.12);
      if (k > 0 && k < 0.4) {
        const flicker = Math.floor(t * 34 + n) % 2;
        R(mx, my - 3 + n * 3, W, 7, f.C);
        R(mx, my - 2 + n * 3, W, 5, f.G);
        R(mx, my - 1 + n * 3, W, flicker ? 2 : 1, flicker ? f.C : f.G);
        if (k < 0.08) { disc(mx, my + n * 3, 7, f.C); disc(mx, my + n * 3, 4, f.G); }
      }
    }
  } else if (kind === 'rail') {
    if (t >= beats.charge && t < beats.fire) {
      for (let i = 0; i < 7; i++) {
        const x = shipX + 20 + ((i * 13 + Math.floor(t * 50)) % 42);
        px(x, shipY + 12 + (i % 4) * 4, i % 2 ? f.G : f.C);
      }
    }
    for (let n = 0; n < shots; n++) {
      const k = t - (beats.fire + n * 0.14);
      if (k > 0 && k < 0.22) {
        const recoil = Math.round(14 * (1 - k / 0.22));
        R(mx - recoil, my - 2, W, 5, f.C);
        R(mx - recoil, my, W, 2, f.G);
        disc(mx - recoil, my, 9, f.C); disc(mx - recoil, my, 5, f.G);
      }
    }
  } else if (kind === 'missile') {
    const m = missileSprite(fac);
    const count = 4 * Math.min(shots, 2);
    for (let i = 0; i < 4; i++) {
      const openAt = beats.fire - 0.32 + i * 0.08;
      const open = clamp01((t - openAt) / 0.08);
      if (!open) continue;
      const hx = shipX + 22 + i * 5, hy = shipY + 23;
      R(hx, hy, 4, 4, f.D);
      R(hx + Math.round(open * 5), hy - Math.round(open * 3), 4, 2, f.C);
      R(hx + 1, hy + 1, 2, 1, f.G);
    }
    for (let i = 0; i < count; i++) {
      const k = t - (beats.fire + i * 0.08);
      if (k <= 0) continue;
      const x = mx + i * 4 + k * k * 260, y = my - k * 150 + Math.sin(i) * 4;
      if (k < 0.95) for (let j = 1; j < 8; j++) {
        const drift = Math.round(Math.max(0, k - 0.35) * j * 5);
        disc(x - j * 5, y + j * 4 - drift, 2 + (j > 4 ? 1 : 0), j % 2 ? f.G : f.C);
      }
      if (k < 0.42 && y > -10) put(m, x, y);
    }
  } else if (kind === 'torpedo') {
    const surf = clamp01((t - 0.65) / 0.55);
    if (t >= 0.65 && t < 1.2) {
      const foam = Math.round((1 - Math.abs(surf - 0.5) * 2) * 9);
      for (let i = 0; i < 8; i++) {
        const x = shipX + 12 + i * 15, y = water + 1 - ((i % 2) * foam);
        R(x, y, 4, Math.max(1, foam), i % 2 ? PAL.foam : f.G);
      }
    }
    if (t >= beats.charge && t < beats.fire) {
      const glow = Math.floor(t * 20) % 2 ? f.G : f.C;
      R(mx - 9, my - 5, 8, 8, f.D);
      R(mx - 7, my - 3, 5, 5, glow);
      R(mx - 4, my - 2, 3, 3, PAL.white);
    }
    for (let n = 0; n < shots; n++) {
      const k = t - (beats.fire + n * 0.12); if (k <= 0) continue;
      const x = mx + k * 320, y = water + 6 + n * 3;
      R(x - 14, y, 14, 2, f.C); R(x - 2, y, 5, 2, f.G);
      for (let j = 0; j < 7; j++) {
        const bx = x - 16 - j * 7, by = water - 2 - ((j * 5 + Math.floor(t * 30)) % 18);
        ring(bx, by, j % 3 === 0 ? 2 : 1, j % 2 ? f.G : f.C);
      }
    }
  } else if (kind === 'drone') {
    const ds = droneSprite(fac);
    const charge = clamp01((t - beats.charge) / (beats.fire - beats.charge));
    R(shipX + 8, shipY + 24, Math.round((d.w - 24) * charge), 2, f.C);
    R(shipX + 8, shipY + 24, Math.round((d.w - 24) * charge), 1, f.G);
    for (let i = 0; i < 3; i++) {
      const launch = beats.fire + Math.floor(i / 3) * 0.12 + (i % 3) * 0.16;
      const elapsed = t - launch; if (elapsed < 0 || elapsed > 1.2) continue;
      const formX = shipX + d.w + 8 + (i % 3) * 12;
      const formY = water - 34 + (i % 3) * 5;
      let x, y;
      if (elapsed < 0.24) {
        x = mx - 10 + Math.round(elapsed * 70);
        y = my - 4 - Math.round(elapsed * elapsed * 170);
        const puff = Math.round(7 * (1 - elapsed / 0.24));
        disc(mx, my - 2, puff, f.C); disc(mx, my - 2, Math.max(1, puff - 3), f.G);
      } else if (elapsed < 0.46) {
        const bank = Math.round(Math.sin((elapsed - 0.24) * 18 + i) * 3);
        x = formX + Math.round(Math.sin((elapsed - 0.24) * 18 + i) * 2);
        y = formY + bank;
      } else {
        x = formX + Math.round((elapsed - 0.46) * 250);
        y = formY - Math.round((elapsed - 0.46) * 70) + Math.round(Math.sin((elapsed - 0.46) * 10 + i) * 2);
      }
      put(ds, x, y); px(x - 2, y + 3, f.G); px(x - 4, y + 3, f.C);
      if (elapsed < 0.46) line(x - 8, y + 5, x - 18, y + 9, f.G);
    }
  }
  if ((kind === 'beam' || kind === 'rail') && t > beats.fire && t < beats.fire + 0.1) {
    disc(mx, my, 9, f.C); disc(mx, my, 5, f.G);
  }
  if (kind === 'missile' && t > beats.fire && t < beats.fire + 0.12) {
    disc(mx, my - 2, 7, f.C); disc(mx + 4, my - 6, 4, f.G);
  }
}

function drawIncoming(kind, t, beats, tx, ty, fac, water, shots, split) {
  const f = FACTIONS[fac];
  const k = (t - beats.travel) / (beats.impact - beats.travel);
  if (k < 0 || k > 1.05) return;
  const e = ease(k);
  if (kind === 'beam') {
    const sx = W + 10, sy = split - 30, ex = sx + (tx - sx) * Math.min(1, k * 1.4), ey = sy + (ty - 6 - sy) * Math.min(1, k * 1.4);
    line(sx, sy, ex, ey, f.C, 6); line(sx, sy + 1, ex, ey + 1, f.G, 4); line(sx, sy + 2, ex, ey + 2, f.G, 2);
  } else if (kind === 'rail') {
    if (k > 0.6) { line(W + 4, split, tx, ty - 6, f.C, 3); line(W + 4, split + 1, tx, ty - 5, f.G, 1); }
  } else if (kind === 'missile') {
    const m = missileSprite(fac);
    for (let i = 0; i < 4; i++) {
      const kk = clamp01(k * 1.2 - i * 0.07);
      const x = W + 20 - (W + 20 - tx - (i - 1.5) * 6) * kk, y = split - 20 + (ty - 8 - split + 20) * kk * kk;
      for (let j = 1; j < 5; j++) disc(x + j * 5, y - j * 3, 2, j % 2 ? f.G : f.C);
      put(m, x - 4, y);
    }
  } else if (kind === 'torpedo') {
    const x = W + 10 - (W + 10 - tx) * e, y = water + 6;
    R(x, y, 14, 2, f.C); R(x + 2, y, 9, 1, f.G);
    for (let j = 0; j < 6; j++) ring(x + 16 + j * 8, y - 2 - ((j * 3 + t * 40) % 5), 1, j % 2 ? f.G : f.C);
  } else if (kind === 'drone') {
    const ds = droneSprite(fac);
    for (let i = 0; i < 3; i++) {
      const x = W + 10 - (W + 10 - tx + 20 - i * 18) * e, y = split + 12 + i * 8 + Math.sin(e * 3) * 6;
      putFlip(ds, x, y);
      if (k > 0.6) { const bk = (k - 0.6) / 0.4; R(x + 4, y + 8 + bk * (ty - y - 8), 2, 3, f.C); }
    }
  }
}

function explosion(x, y, k, debris, f, scale = 1) {
  if (k > 1.4) { // lingering smoke
    const a = Math.min(1, (k - 1.4)); disc(x, y - 8 - a * 10, 10 * scale, PAL.smoke); disc(x - 3, y - 11 - a * 10, 6 * scale, PAL.smokeL); return;
  }
  const r = Math.round((6 + Math.min(1, k * 4) * 14) * scale);
  const fade = k > 0.6 ? (k - 0.6) / 0.8 : 0;
  for (const [dx, dy, rr] of [[-14, -8, 8], [12, -12, 9], [-4, -20, 8], [16, 2, 6], [-16, 4, 6]]) { disc(x + dx * scale, y + dy * scale - fade * 8, (rr + 1) * scale, PAL.ol); disc(x + dx * scale, y + dy * scale - fade * 8, rr * scale, PAL.smoke); disc(x + dx * scale - 2, y + dy * scale - 2 - fade * 8, (rr - 3) * scale, PAL.smokeL); }
  if (fade < 1) {
    const rr = Math.round(r * (1 - fade * 0.6));
    disc(x, y, rr + 1, PAL.ol); disc(x, y, rr, f.C); disc(x - 1, y - 1, rr * 0.75, f.G); disc(x - 2, y - 2, rr * 0.48, f.C); disc(x - 2, y - 2, rr * 0.25, f.G);
  }
  if (k < 0.1) { disc(x, y, 26 * scale, '#ffffff'); }
  for (const p of debris) { const d = p.v * k * scale; if (k < 1.1) R(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d * 0.7 + k * k * 30, 2, 2, (p.v | 0) % 2 ? f.G : f.C); }
}
function iceShards(x, y, k, f) {
  if (k > 0.65) return;
  const dirs = [[-1, -1], [1, -1], [-1, 0], [1, 0], [0, -1], [0, 1]];
  const dist = Math.round(k * 28);
  for (let i = 0; i < dirs.length; i++) {
    const [dx, dy] = dirs[i], sx = x + dx * dist, sy = y + dy * dist;
    line(sx, sy, sx + dx * 4, sy + dy * 3, PAL.white, 2);
    px(sx - dx, sy - dy, i % 2 ? f.G : f.C);
  }
}
function splash(x, y, k, scale = 1) {
  const h = Math.round(Math.min(1, k * 4) * 34 * scale * (k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.6) : 1));
  if (h > 0) {
    R(x - 4 * scale, y - h, 9 * scale, h, PAL.foam); R(x - 7 * scale, y - h * 0.7, 3 * scale, h * 0.7, PAL.sea3); R(x + 5 * scale, y - h * 0.6, 3 * scale, h * 0.6, PAL.sea3);
    disc(x, y - h, 5 * scale, '#fff'); disc(x - 6 * scale, y - h * 0.7, 3 * scale, '#fff'); disc(x + 6 * scale, y - h * 0.6, 3 * scale, '#fff');
  }
  if (k > 0.3) for (let i = 0; i < 2; i++) { const rr = (k - 0.3) * 40 * scale + i * 6; X.fillStyle = PAL.foam; for (let a = 0; a < 40; a++) { const ang = a / 40 * Math.PI * 2; X.fillRect(Math.round(x + Math.cos(ang) * rr), Math.round(y + 2 + Math.sin(ang) * rr * 0.22), 1, 1); } }
  // droplets
  if (k < 1) for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.25, v = 60 * scale; R(x + Math.cos(a) * v * k, y - 10 + Math.sin(a) * v * k + 80 * k * k, 2, 2, '#fff'); }
}
export function flame(x, y, t) {
  const f = Math.floor(t * 10) % 3;
  disc(x, y, 4, PAL.red); disc(x, y - 2 - f, 3, PAL.orng); disc(x, y - 3 - f, 1, PAL.yel);
  disc(x + 2, y - 10 - ((t * 20) % 8), 3, PAL.smoke);
}

// Commander power cutscene.
export function powerScene(cmdId, speed = 1) {
  const c = COMMANDERS[cmdId], f = FACTIONS[c.fac];
  const S = { t: 0, dur: 2.6, done: false, played: false };
  S.update = dt => { S.t += dt * speed; if (!S.played) { S.played = true; sfx('power'); buzz([20, 30, 20]); } if (S.t >= S.dur) S.done = true; };
  S.skip = () => { S.t = Math.max(S.t, S.dur - 0.1); };
  S.draw = () => {
    const t = S.t;
    X.fillStyle = 'rgba(10,12,30,0.75)'; X.fillRect(0, 0, W, H);
    const cy = Math.round(H * 0.42);
    const k = ease(t / 0.3), out = t > S.dur - 0.25 ? ease((t - (S.dur - 0.25)) / 0.25) : 0;
    const bx = Math.round(-W + k * W + out * (W + 60));
    const cx0 = Math.round((W - 240) / 2);
    poly([[bx, cy - 50], [bx + W + 40, cy - 64], [bx + W + 40, cy + 40], [bx, cy + 54]], f.c);
    poly([[bx, cy - 44], [bx + W + 40, cy - 58], [bx + W + 40, cy + 34], [bx, cy + 48]], f.C);
    const nLines = Math.max(14, Math.round(W / 24));
    for (let i = 0; i < nLines; i++) { const ly = cy - 40 + (i % 14) * 6, lx = ((i * 53 + t * 400) % (W + 60)) - 30; R(lx, ly, 20 + (i % 3) * 10, 1, 'rgba(255,255,255,0.4)'); }
    const p = portrait(cmdId, 'h');
    putScaled(p, cx0 + 12 + Math.round((1 - k) * -(cx0 + 92)) + Math.round(out * (W - cx0 + 60)), cy - 42, 2);
    const nx = cx0 + 104 + Math.round((1 - k) * (W - cx0)) + Math.round(out * (W - cx0 + 60));
    if (t >= 0.8) {
      text('POWER!', nx, cy - 30, f.Y, 2, PAL.ol);
      const words = c.power.split(' ');
      words.forEach((w, i) => text(w, nx, cy - 8 + i * 22, '#ffffff', 3, PAL.ol, PAL.ol));
    }
    if (t >= 0.95 && t < 1.05) { X.fillStyle = 'rgba(255,255,255,0.6)'; X.fillRect(0, 0, W, H); }
    if (t > S.dur - 0.25) wipe((t - (S.dur - 0.25)) / 0.25);
  };
  return S;
}

// Sonar ping overlay animation on the enemy grid (drawn by the battle screen).
export function sonarRings(cx, cy, k, col) {
  for (let i = 0; i < 3; i++) { const r = ((k * 60) + i * 14) % 42; ring(cx, cy, r, col); }
}
