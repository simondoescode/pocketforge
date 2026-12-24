// Broadside: battle cutscenes. Attacker on the top half, target on the bottom half,
// split by a slanted divider, like the side-view battle screens of classic war games.
import { W, H, X, R, px, disc, ring, line, poly, put, putFlip, putRot, putScaled, sprite, text, textC, tw, backdrop, PAL, panel } from './gfx.js';
import { sideSprite, hullChunk, droneSprite, missileSprite, bowWave, DESIGN, FACTIONS, TYPE } from './ships.js';
import { portrait, COMMANDERS } from './portraits.js';
import { sfx, buzz } from './audio.js';

// What each commander says. Lines stay short (20 characters or fewer) to fit the speech bubble.
const LINES = {
  marlow: {
    miss: ['NOT EVEN CLOSE!', 'WATER\'S LOVELY TODAY.', 'HOLD THE LINE!', 'STEADY, CREW.', 'THEY\'RE GUESSING.', 'KEEP HER MOVING!', 'SPLASH. NEXT!'],
    close: ['THAT WAS CLOSE!', 'TOO NEAR FOR COMFORT.', 'THEY\'RE ZEROING IN.', 'EVASIVE, NOW!'],
    hit: ['ARMOUR HOLDING!', 'DAMAGE CONTROL, NOW!', 'THAT ONE STUNG.', 'PATCH IT AND FIGHT!', 'WE\'VE TAKEN WORSE.', 'STAY AT YOUR POSTS!'],
    sunk: ['WE\'LL AVENGE HER!', 'ABANDON SHIP!', 'NOT HER... NOT HER!', 'GET THEM TO SAFETY!'],
    last: ['ONE SHIP. ONE CHANCE.', 'IT\'S DOWN TO US NOW.', 'WE DON\'T GIVE UP!'],
  },
  kestrel: {
    miss: ['HA! PATHETIC!', 'YOU CALL THAT AIM?', 'MY FLEET LAUGHS.', 'TRY OPENING EYES!', 'IS THAT ALL?', 'BORING!', 'MISSED. OBVIOUSLY.'],
    close: ['YOU GOT LUCKY THERE.', 'CLOSE ISN\'T A HIT!', 'HOW DARE YOU!', 'TOO CLOSE, FOOL!'],
    hit: ['NOT MY FLAGSHIP!', 'YOU\'LL PAY FOR THAT!', 'GRR... LUCKY SHOT!', 'A SCRATCH! NOTHING!', 'YOU SCUFFED MY PAINT!', 'NOW I\'M ANGRY!'],
    sunk: ['IMPOSSIBLE!', 'THIS ISN\'T OVER!', 'I\'LL REMEMBER THIS!', 'MY BEAUTIFUL SHIP!'],
    last: ['I NEVER LOSE!', 'YOU WON\'T DARE!', 'ONE IS ALL I NEED!'],
  },
  nettle: {
    miss: ['AS CALCULATED.', 'PREDICTABLE.', 'MISS. NOTED.', 'ERROR: YOURS.', 'WITHIN TOLERANCE.', 'LOGGED AND IGNORED.', 'AS MODELLED.'],
    close: ['ADJUSTING MARGINS.', 'AN OUTLIER.', 'TOO CLOSE. NOTED.', 'VARIANCE DETECTED.'],
    hit: ['A 3% CHANCE...', 'RECALCULATING!', 'HOW DID YOU KNOW?', 'NOT IN THE SPEC.', 'HULL INTEGRITY 61%.', 'ANOMALY!'],
    sunk: ['MY DATA WAS WRONG?!', 'UNACCEPTABLE.', 'SYSTEM FAILURE.', 'DOES NOT COMPUTE!'],
    last: ['ODDS: STILL MINE.', 'ONE UNIT REMAINS.', 'FINAL SIMULATION.'],
  },
  barnacle: {
    miss: ['SPLASH! HO HO!', 'SEEN BIGGER WAVES.', 'MISSED ME, NIPPER.', 'FEED THE FISHES!', 'HO! WIDE AGAIN!', 'MY GRAN AIMS BETTER.', 'THAT\'S THE SEA, LAD.'],
    close: ['MIND MY PAINT!', 'OOH, SHAVED A RIVET!', 'CLOSE ONE, THAT.', 'NEARLY GOT ME!'],
    hit: ['I\'LL PATCH THAT.', 'BLAST AND BARNACLES!', 'OOF, MY OLD HULL!', 'FETCH ME HAMMER!', 'SHE\'LL HOLD. MOSTLY.', 'THAT\'LL BUFF OUT.'],
    sunk: ['SHE WAS A GOOD SHIP.', 'MY BEAUTIFUL BOAT!', 'DOWN TO DAVY JONES.', 'NOT ME OLD GIRL!'],
    last: ['STILL GOT ONE, HO!', 'LAST SHIP? FINE.', 'NEVER COUNT ME OUT!'],
  },
};
const SHOUTS = {
  marlow: ['FIRE!', 'TAKE THE SHOT!', 'GUNS AWAY!', 'FOR THE FLEET!', 'ON MY MARK!', 'LET \'EM HAVE IT!', 'TARGET LOCKED!'],
  kestrel: ['BURN!', 'NO MERCY!', 'BREAK THEM!', 'BLAZE AWAY!', 'SINK THEM ALL!', 'CRIMSON TIDE!', 'KNEEL!'],
  nettle: ['CALCULATED.', 'PROBABILITY ZERO.', 'OPTIMAL SHOT.', 'SOLUTION FOUND.', 'EXECUTE.', 'VECTOR CONFIRMED.', 'AS PREDICTED.'],
  barnacle: ['HAVE AT YE!', 'SEND THEM DOWN!', 'GIVE THEM A BROADSIDE!', 'STEADY NOW!', 'HEAVE HO!', 'FIRE THE OLD GUNS!', 'FOR THE OLD SEA!'],
};
// Picks a line, avoiding the last one each commander said.
const lastSaid = {};
function sayFrom(key, list) {
  let l = pick(list);
  if (list.length > 1) while (l === lastSaid[key]) l = pick(list);
  lastSaid[key] = l;
  return l;
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => 1 - Math.pow(1 - clamp01(v), 3);
function seaMotion(t, commander, type) {
  const key = `${commander}:${type}`;
  const seed = [...key].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const phase = (seed % 628) / 100;
  const rate = 0.86 + (seed % 29) / 100;
  return {
    bob: Math.round(Math.sin(t * (2.05 + rate) + phase) * 1.5),
    drift: Math.round(Math.sin(t * rate + phase + 1.7) * 1.5),
    wake: phase,
  };
}
// Hold a readable beat after the muzzle flash, then give incoming shots time
// to cross the scene before impact. This is the cinematic part of every duel.
const BEATS = { intro: 0, lockOn: 0.6, charge: 1.2, fire: 1.8, travel: 2.4, impact: 4.8, aftermath: 4.8, reaction: 5.75, wipe: 6.55, end: 6.9 };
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

function drawCommanderCutIn(t, y, cmd, shout, fac, areaW = W) {
  const start = 1.48, end = 2.0;
  if (t < start || t > end) return;
  const x = -areaW + Math.round((areaW + 12) * ease((t - start) / 0.14));
  const compact = areaW < 230;
  X.save(); X.beginPath(); X.rect(0, y, areaW, 40); X.clip();
  R(x, y, areaW, 40, FACTIONS[fac].c);
  R(x, y + 2, areaW, 36, FACTIONS[fac].D);
  const lineW = Math.max(36, Math.floor(areaW * 0.3));
  for (let i = 0; i < 13; i++) {
    const ly = y + 2 + i * 3;
    R(x + ((i * 59 + Math.floor(t * 400)) % (areaW + lineW)) - lineW, ly, lineW, 1, i % 2 ? FACTIONS[fac].C : FACTIONS[fac].G);
  }
  const p = portrait(cmd, 'n');
  if (compact) {
    X.drawImage(p, 1, 13, 40, 10, x + 8, y + 10, 36, 20);
    const maxChars = Math.max(1, Math.floor((areaW - 54) / 6));
    text(shout.slice(0, maxChars), x + 52, y + 16, FACTIONS[fac].Y, 1, PAL.ol);
  } else {
    // Anchor the whole group at the left of this panel. Centering a fixed
    // 240px group in the full canvas pushed the shout into the split divider.
    X.drawImage(p, 1, 13, 40, 10, x + 8, y + 10, 80, 20);
    text(shout, x + 100, y + 16, FACTIONS[fac].Y, 1, PAL.ol);
  }
  X.restore();
}

// opts: { atk:{cmd,type}, def:{cmd,type|null,known}, results, backdrops:[top,bottom], speed }
export function battleScene(opts) {
  const { atk, def, results } = opts;
  const af = atk.fac || COMMANDERS[atk.cmd].fac, df = def.fac || COMMANDERS[def.cmd].fac;
  const weather = opts.backdrops[0] || 'day';
  const hits = results.filter(r => r.hit).length, sunk = results.find(r => r.sunk);
  const outcome = sunk ? 'sunk' : hits ? 'hit' : results.some(r => r.near) ? 'close' : 'miss';
  // Down to the last ship? That beats a plain hit or miss line.
  const mood = opts.defLeft === 1 && outcome !== 'sunk' ? 'last' : outcome;
  const line1 = sayFrom(def.cmd + mood, LINES[def.cmd][mood]);
  const shout = sayFrom(atk.cmd + 'shout', SHOUTS[atk.cmd]);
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
  let split, topHz, topWater, botHz, botWater, atkPad, rxPad, wide, midX, sideHz, sideWater;
  let layoutW = 0, layoutH = 0;
  const refreshLayout = () => {
    if (layoutW === W && layoutH === H) return;
    layoutW = W; layoutH = H;
    split = Math.round(H * 0.46);
    topHz = Math.round(split * 0.54); topWater = split - 22;
    botHz = split + Math.round((H - split) * 0.38); botWater = H - 38;
    atkPad = Math.round(Math.max(0, (W - 280) * 0.35));
    rxPad = Math.round(Math.max(0, (W - 480) * 0.12));
    wide = W >= 440;
    midX = Math.round(W / 2);
    sideHz = Math.round(H * 0.30);
    sideWater = Math.round(H * 0.78);
  };
  refreshLayout();
  const debris = Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * Math.PI * 2 + Math.random() * 0.4, v: 30 + Math.random() * 50 }));
  S.update = dt => {
    const speed = opts.speed || 1;
    if (S.hitStop > 0) {
      S.hitStop = Math.max(0, S.hitStop - dt);
      if (!S.hitStop) S.flash = false;
      return;
    }
    const previous = S.t;
    // Keep projectile flight and the pause before impact at cinematic speed;
    // speed controls setup and aftermath pacing only.
    const flight = S.t >= BEATS.fire && S.t < BEATS.impact;
    S.t = Math.min(BEATS.end, S.t + dt * (flight ? 1 : speed));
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
    refreshLayout();
    const t = S.visualT;
    const fireShake = t >= BEATS.fire && t < BEATS.fire + 0.15;
    const impactShake = results.some((r, i) => t >= impactAt(i) && t < impactAt(i) + 0.25);
    const topShake = fireShake ? 2 : 0, botShake = impactShake ? 3 : 0;
    R(-4, -4, W + 8, H + 8, PAL.ol);

    const atkKind = TYPE[atk.type].attack;
    const d = DESIGN[atk.type], spr = sideSprite(atk.type, af);
    const atkMotion = seaMotion(t, atk.cmd, atk.type);
    const targetMotion = seaMotion(t, def.cmd, showType || 'unknown');
    const bob = atkMotion.bob;
    const surfaced = atkKind === 'torpedo' ? ease((t - 0.65) / 0.55) : 1;
    const surf = atkKind === 'torpedo' ? Math.round((1 - surfaced) * 16) : 0;
    const recoilPush = (t >= BEATS.fire && t < BEATS.fire + 0.22 && (atkKind === 'beam' || atkKind === 'rail' || atkKind === 'missile'))
      ? Math.round((atkKind === 'missile' ? 5 : 10) * (1 - (t - BEATS.fire) / 0.22)) : 0;
    const shipDrift = targetMotion.drift + (def.cmd === 'marlow' ? Math.round(ease((t - 1.15) / 0.8) * 8) : 0);
    const sinkElapsed = sinkIndex >= 0 ? t - impactAt(sinkIndex) : -1;

    if (wide) {
      /* ---------------- WIDE SIDE-BY-SIDE SPLIT (classic GBA naval duel!) ---------------- */
      const aWater = sideWater, dWater = sideWater;
      const aXBase = Math.round(midX - d.w - Math.max(12, Math.round(midX * 0.12)));
      let shipX = -d.w + Math.round(ease(t / BEATS.lockOn) * (d.w + aXBase)) + atkMotion.drift - recoilPush;
      if (atkKind === 'rail') {
        shipX = -d.w + Math.round(ease(t / 1.05) * (d.w + aXBase + 24)) + atkMotion.drift - recoilPush;
      }
      const shipY = aWater - d.water + bob + surf;
      const mx = shipX + d.muzzle[0], my = shipY + d.muzzle[1];
      const tx = Math.round(midX + (W - midX) * 0.52), ty = dWater - 20;

      // Left half: Attacker
      X.save(); X.beginPath(); X.rect(0, 0, midX - 2, H); X.clip();
      if (topShake) X.translate(Math.round((Math.random() - 0.5) * topShake * 2), Math.round((Math.random() - 0.5) * topShake * 2));
      backdrop(opts.backdrops[0], 0, H, sideHz, t, 1);
      if (atkKind === 'rail' && t < 2.0) {
        for (let i = 3; i > 0; i--) { X.globalAlpha = [0.2, 0.4, 0.7][i - 1]; put(spr, shipX - i * 14, shipY); }
        X.globalAlpha = 1;
      }
      if (atkKind === 'torpedo' && t < 0.8) {
        const mastX = shipX + 44;
        R(mastX, aWater - 12, 3, 12, FACTIONS[af].D); R(mastX + 1, aWater - 12, 1, 4, FACTIONS[af].G); R(mastX + 3, aWater - 12, 5, 2, FACTIONS[af].C);
        bowWave(shipX + 20, aWater, 52, t, atkMotion.wake);
      } else {
        X.save(); X.beginPath(); X.rect(0, 0, midX, aWater + 3); X.clip(); put(spr, shipX, shipY); X.restore();
        bowWave(shipX + 2, aWater, d.w - 4, t, atkMotion.wake);
      }
      drawAttack(atkKind, t, BEATS, mx, my, af, shipX, shipY, d, aWater, shots);
      drawCommanderCutIn(t, Math.round(H * 0.5) - 20, atk.cmd, shout, af, midX);
      X.restore();

      // Right half: Defender
      X.save(); X.beginPath(); X.rect(midX + 2, 0, W - midX - 2, H); X.clip();
      if (botShake) X.translate(Math.round((Math.random() - 0.5) * botShake * 2), Math.round((Math.random() - 0.5) * botShake * 2));
      backdrop(opts.backdrops[1], 0, H, sideHz, t * 0.8, 3);
      let targetX = 0, targetY = 0;
      if (showType) {
        const ds = DESIGN[showType], ss = sideSprite(showType, df);
        const bx = targetX = Math.round(tx + shipDrift - ds.w / 2), by = targetY = dWater - ds.water + targetMotion.bob;
        X.save(); X.beginPath(); X.rect(midX, 0, W - midX, dWater + 3); X.clip();
        if (sinkElapsed < 0) putFlip(ss, bx, by);
        X.restore();
        if (sinkElapsed < 0) bowWave(bx + 2, dWater, ds.w - 4, t, targetMotion.wake, true);
        if (sinkElapsed >= 0) for (let i = 0; i < 8; i++) ring(bx + 10 + i * (ds.w / 8), dWater - 2 - ((t * 30 + i * 7) % 18), 2, PAL.foam);
        else if (damage[showType]?.length && t > BEATS.impact + 0.3) {
          const cells = damage[showType];
          for (let i = 0; i < cells.length; i++) {
            const fireX = bx + 8 + Math.round((ds.w - 16) * (i + 1) / (cells.length + 1));
            const fireY = by + ds.water - 12;
            disc(fireX, fireY - 5, 5, PAL.smoke); flame(fireX, fireY, t + i * 0.17);
          }
        }
      } else if (hits) {
        const ch = hullChunk(df);
        const cx = tx + shipDrift - 48, cy = dWater - 44 + targetMotion.bob;
        X.save(); X.beginPath(); X.rect(midX, 0, W - midX, dWater + 3); X.clip();
        putFlip(ch, cx, cy);
        X.restore();
        bowWave(cx + 2, dWater, 92, t, targetMotion.wake, true);
        fogScreen(tx, dWater, t);
      }
      if (t >= BEATS.lockOn && t < BEATS.charge) {
        const k = Math.max(0, Math.min(5, Math.floor((t - BEATS.lockOn - 0.1 + 0.000001) * 10) + 1));
        const size = [56, 46, 36, 28, 22, 16][k], halfW = Math.round(size / 2), halfH = Math.max(8, Math.round(size * 0.34));
        const left = tx - halfW, right = tx + halfW, top = ty - halfH, bottom = ty + halfH, corner = 7;
        for (const [x, y, dx, dy] of [[left, top, 1, 1], [right, top, -1, 1], [left, bottom, 1, -1], [right, bottom, -1, -1]]) {
          line(x, y, x + dx * corner, y, PAL.cyan); line(x, y, x, y + dy * corner, PAL.cyan);
        }
        line(tx - 2, ty, tx + 2, ty, PAL.white); line(tx, ty - 2, tx, ty + 2, PAL.white);
      }
      drawIncoming(atkKind, t, BEATS, tx, ty, af, dWater, shots, Math.round(H * 0.44), midX);
      for (let i = 0; i < results.length; i++) {
        const result = results[i], k = t - impactAt(i);
        if (k < 0 || k > 1.6) continue;
        const ix = tx + Math.round((result.x - 4.5) * 6), iy = ty + Math.round((result.y - 4.5) * 3);
        if (result.hit) {
          const sc = critical[i] ? 2 : result.sunk ? 0.85 : 1.4;
          explosion(ix, iy - 10, k, debris, FACTIONS[af], sc, { water: dWater, hull: FACTIONS[df].C });
          if (critical[i] && k >= 0.3) explosion(ix + 5, iy - 6, k - 0.3, debris.slice(0, 8), FACTIONS[af], 1.15);
          if (weather === 'ice') iceShards(ix, iy - 10, k, FACTIONS[af]);
        } else {
          if (result.near) drawNearHull(ix, dWater, t);
          splash(ix, dWater, k, result.near ? 1.2 : 1);
        }
      }
      if (sinkElapsed >= 0 && showType) {
        X.save(); X.beginPath(); X.rect(midX, 0, W - midX, dWater + 3); X.clip();
        drawSinking(showType, sideSprite(showType, df), targetX, targetY, sinkElapsed, dWater, FACTIONS[df], debris);
        X.restore();
      }
      X.restore();

      // Crisp vertical black center divider (classic GBA duel frame!)
      R(midX - 2, 0, 4, H, PAL.ol);
      R(midX - 1, 0, 2, H, '#242c54');

      // Outer top corner white-framed commander portraits + info pills
      const drawCornerFrame = (px0, cmdId, rightSide) => {
        const c = COMMANDERS[cmdId], f = FACTIONS[c.fac];
        R(px0 - 2, 6, 44, 44, PAL.white);
        R(px0 - 1, 7, 42, 42, PAL.ol);
        put(portrait(cmdId, rightSide && t > BEATS.reaction ? (outcome === 'miss' ? 'h' : 's') : 'n'), px0, 8);
        const tagX = rightSide ? px0 - 6 - 108 : px0 + 48;
        R(tagX, 8, 108, 30, PAL.ol);
        R(tagX + 1, 9, 106, 28, f.c);
        R(tagX + 1, 9, 106, 2, f.A);
        text(c.short, tagX + 6, 12, f.Y);
        const sub = rightSide ? (showType ? TYPE[showType].name : (def.known ? 'YOUR WATERS' : 'ENEMY ???')) : TYPE[atk.type].name;
        text(sub, tagX + 6, 23, PAL.white);
      };
      drawCornerFrame(8, atk.cmd, false);
      drawCornerFrame(W - 50, def.cmd, true);

      // Reaction speech bubble on defender side
      if (t > BEATS.reaction) {
        const k = ease((t - BEATS.reaction) / 0.2);
        if (k > 0.3) {
          const bw = tw(line1) + 12, bx = W - bw - 12, by = 58;
          R(bx, by, bw, 16, PAL.ol); R(bx + 1, by + 1, bw - 2, 14, PAL.white);
          text(line1, bx + 6, by + 4, PAL.ol);
        }
      }
      // Outcome banner centered over right half
      const banner = bannerAt(t);
      if (t > (results.length > 1 ? BEATS.impact + 0.05 : BANNER) && banner) {
        const k = ease((t - BANNER) / 0.18), s = banner.length > 5 ? 4 : 5;
        const bw = tw(banner, s), by = Math.round(H * 0.34) + Math.round((1 - k) * -20);
        const col = banner === 'MISS' || banner === 'CLOSE!' ? PAL.foam : banner === 'SUNK!' ? PAL.orng : PAL.yel;
        text(banner, Math.round(midX + (W - midX - bw) / 2), by, col, s, PAL.ol, PAL.ol);
      }
      if (S.t < 0.25) wipe(1 - S.t / 0.25);
      if (S.t > BEATS.wipe) wipe((S.t - BEATS.wipe) / (BEATS.end - BEATS.wipe));
      text('TAP TO SKIP', W - tw('TAP TO SKIP') - 6, H - 12, 'rgba(255,255,255,0.78)', 1, PAL.ol);
      if (S.flash) { X.fillStyle = PAL.white; X.fillRect(0, 0, W, H); }
      return;
    }

    /* ---------------- PORTRAIT SLANTED TOP/BOTTOM SPLIT ---------------- */
    /* ---------------- top half: attacker ---------------- */
    X.save(); X.beginPath(); X.moveTo(0, 0); X.lineTo(W, 0); X.lineTo(W, split - 10); X.lineTo(0, split + 8); X.closePath(); X.clip();
    if (topShake) X.translate(Math.round((Math.random() - 0.5) * topShake * 2), Math.round((Math.random() - 0.5) * topShake * 2));
    backdrop(opts.backdrops[0], 0, split + 10, topHz, t, 1);
    let shipX = -d.w + 18 + Math.round(ease(t / BEATS.lockOn) * (d.w + atkPad)) + atkMotion.drift - recoilPush;
    if (atkKind === 'rail') {
      shipX = -d.w + 8 + Math.round(ease(t / 1.05) * (d.w + 90 + atkPad)) + atkMotion.drift - recoilPush;
    }
    const shipY = topWater - d.water + bob + surf;
    if (atkKind === 'rail' && t < 2.0) {
      for (let i = 3; i > 0; i--) {
        X.globalAlpha = [0.2, 0.4, 0.7][i - 1];
        put(spr, shipX - i * 14, shipY);
      }
      X.globalAlpha = 1;
    }
    if (atkKind === 'torpedo' && t < 0.8) {
      const mastX = shipX + 44;
      R(mastX, topWater - 12, 3, 12, FACTIONS[af].D);
      R(mastX + 1, topWater - 12, 1, 4, FACTIONS[af].G);
      R(mastX + 3, topWater - 12, 5, 2, FACTIONS[af].C);
      bowWave(shipX + 20, topWater, 50, t, atkMotion.wake);
    } else {
      X.save(); X.beginPath(); X.rect(0, 0, W, topWater + 3); X.clip(); put(spr, shipX, shipY); X.restore();
      bowWave(shipX + 2, topWater, d.w - 4, t, atkMotion.wake);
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
    const tx = Math.round(W * 0.56), ty = botWater - 14;
    // target object
    let targetX = 0, targetY = 0;
    if (showType) {
      const ds = DESIGN[showType], ss = sideSprite(showType, df);
      const bx = targetX = Math.round(tx + shipDrift - ds.w / 2), by = targetY = botWater - ds.water + targetMotion.bob;
      X.save(); X.beginPath(); X.rect(0, 0, W, botWater + 3); X.clip();
      if (sinkElapsed < 0) putFlip(ss, bx, by);
      X.restore();
      if (sinkElapsed < 0) bowWave(bx + 2, botWater, ds.w - 4, t, targetMotion.wake, true);
      if (sinkElapsed >= 0) for (let i = 0; i < 8; i++) ring(bx + 10 + i * (ds.w / 8), botWater - 2 - ((t * 30 + i * 7) % 18), 2, PAL.foam);
      else if (damage[showType]?.length && t > BEATS.impact + 0.3) {
        const cells = damage[showType];
        for (let i = 0; i < cells.length; i++) {
          const fireX = bx + 8 + Math.round((ds.w - 16) * (i + 1) / (cells.length + 1));
          const fireY = by + ds.water - 12;
          disc(fireX, fireY - 5, 5, PAL.smoke);
          flame(fireX, fireY, t + i * 0.17);
        }
      }
    } else if (hits) {
      const ch = hullChunk(df);
      const cx = tx + shipDrift - 48, cy = botWater - 44 + targetMotion.bob;
      X.save(); X.beginPath(); X.rect(0, 0, W, botWater + 3); X.clip();
      putFlip(ch, cx, cy);
      X.restore();
      bowWave(cx + 2, botWater, 92, t, targetMotion.wake, true);
      // smoke hides the rest of the ship
      fogScreen(tx, botWater, t);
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
        explosion(ix, iy - 8, k, debris, FACTIONS[af], scale, { water: botWater, hull: FACTIONS[df].C });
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
  drawSinkingHull(type, s, x, y, elapsed, water, fac, debris);
  // Big ships break up under a chain of blasts along the hull.
  if (type === 'carrier' || type === 'battleship' || type === 'cruiser') sinkBlasts(x, s.width, water - 14, water, elapsed, debris, fac);
}
function drawSinkingHull(type, s, x, y, elapsed, water, fac, debris) {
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
    // Stern goes under first, the bow lifts, then the whole hull slides below the waves.
    const k = clamp01(elapsed / 1.6), tilt = Math.round(Math.min(1, k * 1.6) * 44), sink = Math.round(k * k * 78);
    for (let sx = 0; sx < w; sx += 4) {
      const sw = Math.min(4, w - sx), sternProgress = (sx + sw / 2) / w;
      drawSlice(s, sx, sw, x + w - sx - sw, y + sink + Math.round((0.35 - sternProgress) * -tilt), true);
    }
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
      explosion(cx, water + 2, boom, debris.slice(0, 7), fac, 1.1, { water, hull: fac.C });
      splash(cx, water + 4, boom, 0.9);
    }
    return;
  }
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  if (elapsed < 0.08) putFlip(s, x, y);
  const blast = Math.max(0, elapsed - 0.04);
  if (blast < 1.2) {
    explosion(cx, cy, blast, debris, fac, 1.9, { water, hull: fac.C });
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, d = Math.round(blast * (36 + (i % 3) * 8));
      R(cx + Math.cos(a) * d, cy + Math.sin(a) * d + Math.round(blast * blast * 26), 2, 2, i % 2 ? fac.C : fac.G);
    }
  }
}

// Bold classic starburst muzzle flash (white core -> yellow spikes -> outer glow).
function starburstFlash(x, y, k, col = PAL.yel, outer = PAL.orng, scale = 1) {
  if (k < 0 || k > 0.28) return;
  const p = 1 - k / 0.28;
  const r = Math.round((10 + p * 12) * scale);
  // Jagged radiating spikes
  for (let i = 0; i < 8; i++) {
    const a = i * (Math.PI / 4) + (i % 2 ? 0.15 : 0);
    const len = r * (i % 2 ? 0.8 : 1.35);
    line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, outer, Math.max(2, Math.round(3 * scale * p)));
  }
  disc(x, y, Math.round(r * 0.55), outer);
  disc(x, y, Math.round(r * 0.38), col);
  disc(x, y, Math.round(r * 0.22), PAL.white);
}

// Billowing white/grey gun smoke puffs drifting up & back after firing.
function muzzleSmoke(x, y, k, dir = -1) {
  if (k < 0 || k > 0.85) return;
  for (let i = 0; i < 5; i++) {
    const age = k - i * 0.05;
    if (age <= 0 || age > 0.7) continue;
    const p = age / 0.7;
    const sx = x + dir * (age * (16 + i * 7)) + (i % 2 ? 3 : -2);
    const sy = y - age * (14 + i * 4) + Math.sin(i * 2.1) * 3;
    const r = Math.round((3 + i % 3) * (1 - p * 0.4) + p * 5);
    disc(sx, sy, r + 1, PAL.smokeL);
    disc(sx - 1, sy - 1, Math.max(1, r - 1), PAL.white);
  }
}

function drawAttack(kind, t, beats, mx, my, fac, shipX, shipY, d, water, shots) {
  const f = FACTIONS[fac];
  if (kind === 'beam') {
    const m2x = d.muzzle2 ? shipX + d.muzzle2[0] : mx - 22;
    const m2y = d.muzzle2 ? shipY + d.muzzle2[1] : my - 12;
    const charge = clamp01((t - beats.charge) / (beats.fire - beats.charge));
    if (t >= beats.charge && t < beats.fire) {
      const r = Math.round(charge * 6);
      for (const [bx, by] of [[mx, my], [m2x, m2y]]) {
        for (let i = 0; i < 4; i++) {
          const kk = clamp01((t - beats.charge - i * 0.08) / 0.25);
          if (kk < 1) px(bx + 12 - Math.round(kk * 12), by - 6 + i * 4, i % 2 ? f.G : PAL.white);
        }
        disc(bx, by, r + 1, f.C); disc(bx, by, r, f.G); disc(bx, by, Math.max(1, r - 2), PAL.white);
      }
    }
    for (let n = 0; n < Math.max(1, Math.min(shots, 2)); n++) {
      const k = t - (beats.fire + n * 0.14);
      if (k <= 0) continue;
      const [bx, by] = n === 0 ? [mx, my] : [m2x, m2y];
      // Classic angled starburst muzzle flash + drifting gun-smoke!
      starburstFlash(bx + 2, by - 1, k, PAL.yel, PAL.orng, n === 0 ? 1.15 : 0.95);
      muzzleSmoke(bx, by, k, -1);
      // Heavy angled twin energy blast arcing up-right matching the -0.34 rad gun barrels!
      if (k < 0.36) {
        const dx = 180, dy = -64;
        line(bx, by, bx + dx, by + dy, f.C, 6);
        line(bx, by, bx + dx, by + dy, f.G, 4);
        line(bx, by, bx + dx, by + dy, PAL.white, 2);
      }
    }
  } else if (kind === 'rail') {
    if (t >= beats.charge && t < beats.fire) {
      for (let i = 0; i < 7; i++) {
        const x = shipX + 54 + ((i * 7 + Math.floor(t * 50)) % 24);
        px(x, shipY + 18 + (i % 3) * 3, i % 2 ? f.G : PAL.white);
      }
      disc(mx, my, Math.round(clamp01((t - beats.charge) / 0.5) * 4), f.G);
    }
    for (let n = 0; n < shots; n++) {
      const k = t - (beats.fire + n * 0.14);
      if (k <= 0) continue;
      starburstFlash(mx, my, k, PAL.white, f.G, 0.9);
      muzzleSmoke(mx, my, k, -1);
      if (k < 0.24) {
        line(mx, my, mx + 200, my - 66, f.C, 5);
        line(mx, my, mx + 200, my - 66, f.G, 3);
        line(mx, my, mx + 200, my - 66, PAL.white, 1);
      }
    }
  } else if (kind === 'missile') {
    const m = missileSprite(fac);
    const count = 4 * Math.min(shots, 2);
    // Tube cells inside the tilted cruiser launcher pod flash hot yellow/white before each launch!
    for (let i = 0; i < 6; i++) {
      const fireAt = beats.fire - 0.12 + (i % 3) * 0.08 + Math.floor(i / 3) * 0.1;
      const k = t - fireAt;
      if (k >= 0 && k < 0.22) {
        const tx = shipX + 64 + (i % 3) * 2.5, ty = shipY + 21 + (i % 3) * 2.2 + Math.floor(i / 3) * 4;
        disc(tx, ty, 3, k < 0.09 ? PAL.white : PAL.yel);
      }
    }
    for (let i = 0; i < count; i++) {
      const k = t - (beats.fire + i * 0.08);
      if (k <= 0) continue;
      const lx = mx + (i % 3) * 3, ly = my + (i % 2) * 4;
      // Launch burst flash + thick puffy white smoke cloud right off the pod!
      starburstFlash(lx, ly, k, PAL.yel, PAL.orng, 0.55);
      muzzleSmoke(lx, ly, k, -1);
      const x = lx + k * 210 + k * k * 140, y = ly - k * 135 + Math.sin(i * 1.4) * 5;
      if (k < 0.95) for (let j = 1; j < 8; j++) {
        const px0 = x - j * 6, py0 = y + j * 4;
        disc(px0, py0, 2 + (j > 4 ? 1 : 0), j % 2 ? PAL.white : PAL.smokeL);
      }
      if (k < 0.5 && y > -10) put(m, x, y);
    }
  } else if (kind === 'torpedo') {
    const surf = clamp01((t - 0.65) / 0.55);
    if (t >= 0.65 && t < 1.25) {
      const foam = Math.round((1 - Math.abs(surf - 0.5) * 2) * 10);
      for (let i = 0; i < 9; i++) {
        const x = shipX + 10 + i * 11, y = water + 1 - ((i % 2) * foam);
        R(x, y, 5, Math.max(2, foam), i % 2 ? PAL.white : '#9fd6ff');
      }
    }
    if (t >= beats.charge && t < beats.fire) {
      const glow = Math.floor(t * 20) % 2 ? f.G : PAL.white;
      disc(mx, my, 4, f.D); disc(mx, my, 3, glow);
    }
    for (let n = 0; n < shots; n++) {
      const k = t - (beats.fire + n * 0.12); if (k <= 0) continue;
      const x = mx + k * 290, y = water + 4 + n * 3;
      R(x - 16, y, 16, 3, f.C); R(x - 4, y, 7, 3, f.G); R(x - 1, y + 1, 3, 1, PAL.white);
      for (let j = 0; j < 7; j++) {
        const bx = x - 18 - j * 8, by = water - 1 - ((j * 5 + Math.floor(t * 30)) % 14);
        disc(bx, by, j % 3 === 0 ? 2 : 1, j % 2 ? PAL.white : '#9fd6ff');
      }
    }
  } else if (kind === 'drone') {
    const ds = droneSprite(fac);
    const charge = clamp01((t - beats.charge) / (beats.fire - beats.charge));
    R(shipX + 12, shipY + 34, Math.round((d.w - 30) * charge), 2, f.C);
    R(shipX + 12, shipY + 34, Math.round((d.w - 30) * charge), 1, f.G);
    for (let i = 0; i < 3; i++) {
      const launch = beats.fire + Math.floor(i / 3) * 0.12 + (i % 3) * 0.16;
      const elapsed = t - launch; if (elapsed < 0 || elapsed > 1.2) continue;
      const formX = shipX + d.w - 2 + (i % 3) * 12;
      const formY = water - 42 + (i % 3) * 5;
      let x, y;
      if (elapsed < 0.24) {
        x = mx - 24 + Math.round(elapsed * 120);
        y = my - 4 - Math.round(elapsed * elapsed * 140);
        muzzleSmoke(mx - 20, my - 2, elapsed, -1);
      } else if (elapsed < 0.46) {
        const bank = Math.round(Math.sin((elapsed - 0.24) * 18 + i) * 3);
        x = formX + Math.round(Math.sin((elapsed - 0.24) * 18 + i) * 2);
        y = formY + bank;
      } else {
        x = formX + Math.round((elapsed - 0.46) * 250);
        y = formY - Math.round((elapsed - 0.46) * 70) + Math.round(Math.sin((elapsed - 0.46) * 10 + i) * 2);
      }
      put(ds, x, y); px(x - 2, y + 3, f.G); px(x - 4, y + 3, PAL.white);
      if (elapsed < 0.46) line(x - 8, y + 5, x - 18, y + 9, PAL.white);
    }
  }
}

function drawIncoming(kind, t, beats, tx, ty, fac, water, shots, split, startX = W + 10) {
  const f = FACTIONS[fac];
  const k = (t - beats.travel) / (beats.impact - beats.travel);
  if (k < 0 || k > 1.05) return;
  // Smoothstep gives the projectile a readable launch, steady crossing, and
  // final approach instead of racing most of the way in at the start.
  const e = k * k * (3 - 2 * k);
  const fromLeft = startX < tx;
  if (kind === 'beam') {
    const sx = startX, sy = fromLeft ? ty - 50 : split - 30;
    const ex = sx + (tx - sx) * e, ey = sy + (ty - 8 - sy) * e;
    line(sx, sy, ex, ey, f.C, 6); line(sx, sy + 1, ex, ey + 1, f.G, 4); line(sx, sy + 2, ex, ey + 2, PAL.white, 2);
    disc(ex, ey, 4 + Math.floor((1 - e) * 2), f.G);
  } else if (kind === 'rail') {
    if (k > 0.08) {
      const p = clamp01((k - 0.08) / 0.92), ex = startX + (tx - startX) * p;
      const sy = fromLeft ? ty - 42 : split, ey = sy + (ty - 6 - sy) * p;
      line(startX, sy, ex, ey, f.C, 4); line(startX, sy + 1, ex, ey + 1, PAL.white, 2);
      disc(ex, ey, 3, f.G);
    }
  } else if (kind === 'missile') {
    const m = missileSprite(fac);
    for (let i = 0; i < 4; i++) {
      const kk = clamp01((e - i * 0.055) / 0.88);
      const sx = fromLeft ? startX - 10 : W + 20, sy = fromLeft ? ty - 68 : split - 20;
      const x = sx + (tx + (i - 1.5) * 6 - sx) * kk, y = sy + (ty - 8 - sy) * kk * kk;
      // Fine exhaust streak and a couple of tiny sparks. Large round smoke
      // puffs clustered at the target looked like hits before impact.
      const trailDir = fromLeft ? -1 : 1;
      line(x + trailDir * 2, y - 2, x + trailDir * 12, y - 7, PAL.smokeL);
      line(x + trailDir * 3, y - 1, x + trailDir * 9, y - 4, PAL.white);
      px(x + trailDir * 7, y - 5, f.G);
      px(x + trailDir * 13, y - 8, PAL.smokeL);
      if (fromLeft) put(m, x - 4, y); else putFlip(m, x - 4, y);
    }
  } else if (kind === 'torpedo') {
    const x = fromLeft ? startX + (tx - startX) * e : W + 10 - (W + 10 - tx) * e, y = water + 4;
    R(x, y, 14, 3, f.C); R(x + 2, y, 9, 2, f.G);
    for (let j = 0; j < 6; j++) disc(x + (fromLeft ? -1 : 1) * (10 + j * 8), y - 2 - ((j * 3 + t * 40) % 5), 1, j % 2 ? PAL.white : '#9fd6ff');
  } else if (kind === 'drone') {
    const ds = droneSprite(fac);
    for (let i = 0; i < 3; i++) {
      const sx = fromLeft ? startX - 10 : W + 10;
      const x = sx + (tx - 20 + i * 18 - sx) * e, y = (fromLeft ? 54 : split + 12) + i * 8 + Math.sin(e * 3) * 6;
      if (fromLeft) put(ds, x, y); else putFlip(ds, x, y);
      if (k > 0.6) { const bk = (k - 0.6) / 0.4; R(x + 4, y + 8 + bk * (ty - y - 8), 2, 3, f.C); }
    }
  }
}

// Fire cools from white-hot through yellow and orange to red, then smoke.
const FIRE = ['#fff8d8', '#ffd23f', '#ff8a1f', '#e0402a', '#9c2420', '#5a3a48', '#4a4658'];
// Pixel disc drawn on a checkerboard, for thinning smoke and heat haze.
function ditherDisc(cx, cy, r, c, phase = 0) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  X.fillStyle = c;
  for (let yy = -r; yy <= r; yy++) {
    const w = Math.floor(Math.sqrt(r * r + r * 0.6 - yy * yy));
    for (let xx = -w; xx <= w; xx++) if (((xx + yy + phase) & 1) === 0) X.fillRect(cx + xx, cy + yy, 1, 1);
  }
}
// One explosion, k seconds after impact. Built from puffs that each burn and cool on their
// own, so the fireball boils instead of growing as one ball. opt.water adds a shock ring
// and lets falling wreckage splash; opt.hull colours the wreckage.
function explosion(x, y, k, debris, f, scale = 1, opt = {}) {
  if (k < 0) return;
  const s = scale, water = opt.water, hull = opt.hull || PAL.greyD;
  const n = debris.length;
  // Smoke first, so the fire burns in front of it. It rises, spreads and thins out.
  if (k > 0.3) for (let i = 0; i < 6; i++) {
    const d = debris[(i * 5) % n], age = k - 0.3 - i * 0.06;
    if (age < 0 || age > 1.6) continue;
    const sx = x + Math.cos(d.a) * 7 * s + age * (i % 2 ? 6 : -4) * s;
    const sy = y - 4 * s - age * (16 + i * 3) * s;
    const r = Math.round((4 + age * 7 + (i % 3)) * s);
    if (age < 1) { disc(sx, sy, r, PAL.smoke); disc(sx - 1, sy - 2, Math.max(1, r - 2), PAL.smokeL); }
    else ditherDisc(sx, sy, r, PAL.smoke, i);
  }
  // Wreckage: armour chunks tumble on an arc and splash down.
  for (let i = 0; i < Math.min(6, n); i++) {
    const p = debris[(i * 7 + 1) % n], age = k - 0.04;
    if (age < 0 || age > 1.3) continue;
    const vx = Math.cos(p.a) * (18 + i * 4) * s, vy = -(46 + (i % 3) * 14) * s;
    const cx = x + vx * age, cy = y + vy * age + 95 * s * age * age;
    if (water !== undefined && cy > water) {
      const land = (vy * -1 + Math.sqrt(vy * vy + 4 * 95 * s * (water - y))) / (2 * 95 * s), since = age - land;
      if (since < 0.3) { const lx = x + vx * land; R(lx - 2, water - 3 - since * 10, 1, 3, PAL.foam); R(lx + 2, water - 3 - since * 10, 1, 3, PAL.foam); R(lx - 1, water, 3, 1, '#ffffff'); }
      continue;
    }
    const spin = Math.floor(age * 14 + i) % 2;
    R(cx - 1, cy - 1, spin ? 4 : 3, spin ? 3 : 4, PAL.ol);
    R(cx, cy, spin ? 2 : 1, spin ? 1 : 2, i % 2 ? hull : PAL.greyD);
    if (age < 0.5 && i % 2 === 0) px(cx - 2, cy + 2, PAL.orng); // burning trail
  }
  // White flash with short rays on the first frames.
  if (k < 0.09) {
    const r = Math.round((13 - k * 80) * s);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; line(x, y, x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.2, i % 2 ? PAL.yel : '#ffffff', 2); }
    disc(x, y, r, '#fff8d8');
  }
  // Fireball puffs: thrown outward fast, slowing, lifting as they cool.
  for (let i = 0; i < 10; i++) {
    const d = debris[(i * 3) % n], sp = 0.45 + ((d.v - 30) / 50) * 0.55;
    const age = k - i * 0.022, life = 0.62 + sp * 0.32;
    if (age < 0 || age > life) continue;
    const a = d.a + i * 0.9, reach = (1 - Math.exp(-age * 7)) * 19 * s * sp;
    const px0 = x + Math.cos(a) * reach, py0 = y + Math.sin(a) * reach * 0.75 - age * age * 22 * s;
    const grow = Math.min(1, age / 0.12), heat = age / life;
    const r = Math.max(1, Math.round((4 + 8 * sp) * s * grow * (1 - heat * 0.4)));
    const c = Math.min(FIRE.length - 1, Math.floor(Math.pow(heat, 0.75) * FIRE.length));
    disc(px0, py0, r + 1, FIRE[Math.min(FIRE.length - 1, c + 2)]);
    disc(px0 - 1, py0 - 1, r, FIRE[c]);
    if (c < 3) disc(px0 - 2, py0 - 2, Math.max(1, Math.round(r * 0.5)), FIRE[Math.max(0, c - 1)]);
  }
  // Shock ring skimming the water.
  if (water !== undefined && k > 0.02 && k < 0.7) {
    const rr = Math.round((10 + k * 70) * s), col = k < 0.35 ? PAL.foam : '#91c9f2';
    for (let i = 0; i < 20; i++) {
      if (i % 5 === 2) continue;
      const a = i * Math.PI / 10;
      R(x + Math.cos(a) * rr, water + Math.sin(a) * rr * 0.16, Math.max(1, Math.round(3 * s)), 1, col);
    }
  }
  // Hot sparks: short bright streaks.
  for (let i = 0; i < n; i++) {
    const p = debris[i], age = k - (i % 3) * 0.03;
    if (age < 0 || age > 0.55) continue;
    const dx = Math.cos(p.a) * p.v * 1.5 * age * s, dy = Math.sin(p.a) * p.v * 1.1 * age * s + age * age * 60 * s;
    const sx = Math.round(x + dx), sy = Math.round(y + dy);
    line(sx - Math.sign(dx) * 3, sy - Math.sign(dy) * 2, sx, sy, age < 0.25 ? PAL.yelL : PAL.orng, 1);
  }
}
// Drifting smoke that hides the parts of an enemy ship you haven't seen yet.
function fogScreen(tx, water, t) {
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
    const x = tx + side * (38 + row * 11) + Math.sin(t * 0.9 + i) * 3, y = water - 7 - (row % 2) * 6 + Math.sin(t * 1.3 + i * 2) * 1.5;
    const r = 11 - row;
    disc(x, y, r, PAL.smoke);
    disc(x - side, y - 2, r - 2, PAL.smokeL);
    ditherDisc(x + side * 3, y - 3, r + 2, PAL.smokeL, i);
  }
}
// Chain of blasts walking along a hull as it goes down, then foam where it sank.
function sinkBlasts(x, w, deckY, water, elapsed, debris, fac) {
  for (let j = 0; j < 3; j++) {
    const k = elapsed - j * 0.28;
    if (k >= 0 && k < 1.4) explosion(x + w * (0.25 + j * 0.25), deckY + (j % 2) * 6, k, debris.slice(j * 3), fac, 0.9, { water, hull: fac.C });
  }
  if (elapsed > 0.9) {
    const k = elapsed - 0.9, rr = Math.round(10 + k * 34);
    for (let i = 0; i < 16; i++) { if (i % 4 === 1) continue; const a = i * Math.PI / 8; R(x + w / 2 + Math.cos(a) * rr, water + Math.sin(a) * rr * 0.15, 3, 1, k < 0.6 ? PAL.foam : '#91c9f2'); }
    for (let i = 0; i < 6; i++) { const rise = (k * 30 + i * 9) % 20; ring(x + w / 2 + (i - 2.5) * 6, water - rise, 1, PAL.foam); }
  }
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
  if (k < 0) return;
  const rise = Math.min(1, k * 3.4) * scale;
  const fall = k > 0.58 ? Math.max(0, 1 - (k - 0.58) * 1.55) : 1;
  const h = Math.round(30 * rise * fall);
  // Dark blue shadow under the plume, then two separated white foam arms.
  if (h > 0) {
    poly([[x - 14 * scale, y], [x - 10 * scale, y - h * .45], [x - 5 * scale, y - h * .25], [x, y - h], [x + 5 * scale, y - h * .3], [x + 11 * scale, y - h * .55], [x + 15 * scale, y]], '#4778bd');
    poly([[x - 12 * scale, y], [x - 8 * scale, y - h * .42], [x - 4 * scale, y - h * .2], [x, y - h * .86], [x + 5 * scale, y - h * .24], [x + 10 * scale, y - h * .45], [x + 13 * scale, y]], PAL.foam);
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * 4 * scale, peak = (i % 3 === 0 ? 1 : i % 2 ? .68 : .42) * h;
      R(x + dx, y - peak, 3 * scale, Math.max(2, peak), i % 2 ? PAL.sea3 : '#c8ecff');
      R(x + dx, y - peak, 2 * scale, 2 * scale, PAL.white);
    }
  }
  // Broken, pixel-stepped ring of foam spreads along the waterline.
  if (k > 0.25) {
    const spread = Math.round((k - .25) * 48 * scale);
    for (let side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const xx = x + side * (spread + i * 3 * scale), yy = y + (i % 2) * 2 * scale;
      R(xx, yy, (i % 2 ? 3 : 5) * scale, 2 * scale, i % 2 ? '#91c9f2' : PAL.foam);
      if (i % 2 === 0) px(xx + 1, yy + 2 * scale, '#4778bd');
    }
  }
  // Low, broken wake ring remains after the tall spray has fallen.
  if (k > .42 && k < 1.45) {
    const rr = Math.round((9 + (k - .42) * 37) * scale), col = k > 1 ? '#4778bd' : '#91c9f2';
    for (let i = 0; i < 12; i++) {
      if (i % 4 === 0) continue;
      const a = i * Math.PI / 6;
      R(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .18, 2 * scale, 1 * scale, col);
    }
  }
  // Individual droplets rise, then fall back toward the sea.
  if (k < 1) for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * .25, v = 52 * scale;
    const dx = Math.cos(a) * v * k, dy = Math.sin(a) * v * k + 76 * k * k;
    R(x + dx, y - 8 * scale + dy, i % 3 ? 2 * scale : 3 * scale, i % 3 ? 2 * scale : 3 * scale, i % 2 ? PAL.white : '#c8ecff');
  }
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

// Ship special cutscene: a short banner with the firing ship and the name of its special.
export function specialScene(cmdId, type, name, mine, speed = 1, fac = COMMANDERS[cmdId].fac) {
  const f = FACTIONS[fac], d = DESIGN[type];
  const S = { t: 0, dur: 1.7, done: false, played: false };
  S.update = dt => { S.t += dt * speed; if (!S.played) { S.played = true; sfx('power'); buzz(25); } if (S.t >= S.dur) S.done = true; };
  S.skip = () => { S.t = Math.max(S.t, S.dur - 0.1); };
  S.draw = () => {
    const t = S.t, cy = Math.round(H * 0.42);
    const k = ease(Math.min(1, t / 0.25)), out = t > S.dur - 0.2 ? ease((t - (S.dur - 0.2)) / 0.2) : 0;
    X.fillStyle = 'rgba(10,12,30,' + (0.6 * k * (1 - out)).toFixed(2) + ')'; X.fillRect(0, 0, W, H);
    const h = Math.round(34 * k * (1 - out));
    R(0, cy - h - 2, W, h * 2 + 4, PAL.ol); R(0, cy - h, W, h * 2, f.c); R(0, cy - h + 2, W, Math.max(0, h * 2 - 4), f.C);
    for (let i = 0; i < 12; i++) { const ly = cy - 26 + (i % 9) * 6, lx = W - ((i * 47 + t * 320) % (W + 60)); if (Math.abs(ly - cy) < h - 3) R(lx, ly, 18 + (i % 3) * 8, 1, 'rgba(255,255,255,0.35)'); }
    if (h < 20) return;
    const sp = sideSprite(type, fac), wy = cy + 24;
    const sx = Math.round(-d.w + ease(Math.min(1, t / 0.5)) * (d.w + 8)) + Math.round(t * 6);
    put(sp, sx, wy - d.water);
    bowWave(sx + 2, wy, d.w - 4, t, 0.5);
    const tx = Math.max(sx + d.w + 8, Math.round(W * 0.45));
    if (t > 0.3) {
      text((mine ? 'YOUR ' : 'ENEMY ') + TYPE[type].name, Math.min(tx, W - 8 - tw(name, 2)), cy - 20, '#ffffff', 1, PAL.ol);
      text(name + '!', Math.min(tx, W - 8 - tw(name + '!', 2)), cy - 8, f.Y || PAL.yel, 2, PAL.ol, PAL.ol);
    }
    if (t > 0.45 && t < 0.52) { X.fillStyle = 'rgba(255,255,255,0.5)'; X.fillRect(0, 0, W, H); }
  };
  return S;
}
