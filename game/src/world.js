// GOBBLE & HIDE — the simulation. One fixed-step update, no rendering here.
// Tom dashes between hay-bale hideouts; Farmer Bram (and, in the barn, the dog)
// patrols with a sight cone. Seen -> alert rises -> chase. Hidden in hay -> the
// farmer loses the trail and searches the last-seen spot. The kitchen adds the
// oven's heat rings and a swinging carving knife. Reach the gate to clear a stage.

import {
  FIELD, STEP, PLAYER, FARMER, LIVES, CORN_PER_STAGE, CORN_POINTS,
  STAGE_CLEAR_POINTS, PARDON_BONUS, LIFE_BONUS, OVEN, KNIFE, STAGES,
} from './config.js';
import { mulberry32, clamp, dist, segmentHitsRect, pointInRect } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_CAUGHT = 1; // lost a life (caught, burned or cut)
export const EVENT_OVER = 2; // no lives left
export const EVENT_CLEAR = 4; // stage cleared
export const EVENT_WIN = 8; // pardoned — escaped the kitchen
export const EVENT_SPOTTED = 16; // a farmer just went to chase
export const EVENT_HIDDEN = 32; // Tom just slipped into a hay bale
export const EVENT_CORN = 64;

const PLAY = { x0: 30, x1: 1250, y0: 86, y1: 700 };
const START = { x: 64, y: 620 };
const EXIT = { x: 1212, y: 300, w: 44, h: 120 };

function coverOf(stage) {
  return stage.hay.concat(stage.crates);
}

function blocksSight(x, y, tx, ty, stage) {
  for (const r of coverOf(stage)) {
    if (segmentHitsRect(x, y, tx, ty, r)) return true;
  }
  return false;
}

/** Push a circle out of solid rectangles (crates for everyone, hay for farmers). */
function collideCircle(p, r, rects) {
  for (const rc of rects) {
    const cx = clamp(p.x, rc.x, rc.x + rc.w);
    const cy = clamp(p.y, rc.y, rc.y + rc.h);
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      if (d2 < 0.0001) {
        p.y = rc.y - r;
        continue;
      }
      const d = Math.sqrt(d2);
      p.x = cx + (dx / d) * r;
      p.y = cy + (dy / d) * r;
    }
  }
}

function makeAgent(kind, x, y, waypoints, patrolSpeed, chaseSpeed, sightLength, catchRadius) {
  return {
    kind, x, y, waypoints, wp: 0,
    patrolSpeed, chaseSpeed, sightLength, catchRadius,
    face: 0, alert: 0, mode: 'patrol', // patrol | chase | search
    lastSeen: null, lostTimer: 0, searchTimer: 0, spotted: false,
  };
}

export function createWorld(seed = 1) {
  const state = {
    seed, stageIndex: 0, stage: STAGES[0],
    player: null, farmers: [], dog: null,
    corn: [], rings: [], knifeAngle: 0, knifeDir: 1, ovenTimer: 0,
    lives: LIVES, score: 0, cornGot: 0, stageCorn: 0,
    time: 0, stageTime: 0, best: 0,
    banner: null, floats: [],
    hidesUsed: 0, spottedCount: 0, escaped: false, over: false,
  };

  function scatterCorn(stage, rand) {
    const spots = [];
    let guard = 0;
    while (spots.length < CORN_PER_STAGE && guard < 400) {
      guard += 1;
      const x = 120 + rand() * 1040;
      const y = 120 + rand() * 540;
      if (pointInRect(x, y, EXIT, 30)) continue;
      if (dist(x, y, START.x, START.y) < 90) continue;
      let bad = false;
      for (const r of coverOf(stage)) if (pointInRect(x, y, r, 14)) { bad = true; break; }
      if (bad) continue;
      if (spots.some((s) => dist(s.x, s.y, x, y) < 110)) continue;
      spots.push({ x, y, got: false, bob: rand() * 6.28 });
    }
    return spots;
  }

  function reset(stageIndex, fresh = false) {
    const stage = STAGES[stageIndex];
    const rand = mulberry32(state.seed + stageIndex * 97 + stage.cornSeed);
    state.stageIndex = stageIndex;
    state.stage = stage;
    if (fresh) {
      state.lives = LIVES;
      state.score = 0;
      state.cornGot = 0;
      state.hidesUsed = 0;
      state.spottedCount = 0;
      state.time = 0;
    }
    state.player = {
      x: START.x, y: START.y, vx: 0, vy: 0, face: 0,
      hidden: false, dashTime: 0, dashCd: 0, invuln: 0, dashDir: null,
    };
    state.farmers = [];
    for (let i = 0; i < stage.farmerCount; i += 1) {
      const [x, y] = stage.patrol[i % stage.patrol.length];
      const a = makeAgent('farmer', x, y, stage.patrol, FARMER.patrolSpeed[stageIndex], FARMER.chaseSpeed[stageIndex], FARMER.sightLength, FARMER.catchRadius);
      a.wp = (i + 1) % stage.patrol.length;
      state.farmers.push(a);
    }
    state.dog = stage.dog
      ? makeAgent('dog', stage.dogPatrol[0][0], stage.dogPatrol[0][1], stage.dogPatrol, 150, 285, 210, 30)
      : null;
    state.corn = scatterCorn(stage, rand);
    state.stageCorn = 0;
    state.rings = [];
    state.knifeAngle = 0;
    state.knifeDir = 1;
    state.ovenTimer = 1.2;
    state.stageTime = 0;
    state.banner = null;
    state.floats = [];
    state.escaped = false;
    state.over = false;
  }

  function setBanner(text, sub, life = 1.6) {
    state.banner = { text, sub: sub || '', t: 0, life };
  }

  function addFloat(x, y, text) {
    state.floats.push({ x, y, text, t: 0, life: 0.9 });
  }

  function loseLife(cause) {
    state.lives -= 1;
    const p = state.player;
    if (state.lives <= 0) {
      state.over = true;
      state.banner = null; // the end screen carries the message, not a banner
      return EVENT_OVER;
    }
    p.x = START.x;
    p.y = START.y;
    p.hidden = false;
    p.invuln = PLAYER.invulnerable;
    p.dashTime = 0;
    p.dashCd = 0;
    for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) {
      a.mode = 'patrol';
      a.alert = 0;
      a.lastSeen = null;
    }
    setBanner(cause, 'Back to the start — one life down', 1.8);
    return EVENT_CAUGHT;
  }

  function canSee(a, px, py, stage) {
    const d = dist(a.x, a.y, px, py);
    if (d > a.sightLength) return false;
    let ang = Math.atan2(py - a.y, px - a.x) - a.face;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    if (Math.abs(ang) > FARMER.sightHalfAngle) return false;
    if (blocksSight(a.x, a.y, px, py, stage)) return false;
    return true;
  }

  function updateAgent(a, dt, px, py, hidden, invuln) {
    const p = state.player;
    const seen = !hidden && invuln <= 0 && canSee(a, px, py, state.stage);
    if (seen) {
      a.alert = Math.min(100, a.alert + FARMER.alertRise * dt);
      a.lastSeen = { x: px, y: py };
      a.lostTimer = 0;
      if (a.alert >= 100 && a.mode !== 'chase') {
        a.mode = 'chase';
        a.spotted = true;
      }
    } else {
      a.alert = Math.max(0, a.alert - FARMER.alertFall * dt);
      if (a.mode === 'chase') {
        a.lostTimer += dt;
        if (a.lostTimer >= FARMER.memoryTime) {
          a.mode = 'search';
          a.searchTimer = 0;
        }
      }
    }

    let tx = a.x;
    let ty = a.y;
    let speed = a.patrolSpeed;
    if (a.mode === 'patrol') {
      const wp = a.waypoints[a.wp];
      tx = wp[0];
      ty = wp[1];
      if (dist(a.x, a.y, tx, ty) < 14) a.wp = (a.wp + 1) % a.waypoints.length;
    } else if (a.mode === 'chase') {
      tx = px;
      ty = py;
      speed = a.chaseSpeed;
    } else {
      if (a.lastSeen) {
        tx = a.lastSeen.x;
        ty = a.lastSeen.y;
      }
      speed = a.patrolSpeed * 1.25;
      if (a.lastSeen && dist(a.x, a.y, tx, ty) < 20) {
        a.searchTimer += dt;
        if (a.searchTimer >= FARMER.searchTime) {
          a.mode = 'patrol';
          a.alert = 30;
          a.lastSeen = null;
        }
      }
    }
    const dx = tx - a.x;
    const dy = ty - a.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 0.5) {
      const vx = (dx / d) * speed;
      const vy = (dy / d) * speed;
      a.x += vx * dt;
      a.y += vy * dt;
      a.face = Math.atan2(vy, vx);
    }
    a.x = clamp(a.x, PLAY.x0, PLAY.x1);
    a.y = clamp(a.y, PLAY.y0, PLAY.y1);
    collideCircle(a, a.kind === 'dog' ? 20 : 24, state.stage.crates.concat(state.stage.hay));
    return seen;
  }

  function knifeTip() {
    const px = KNIFE.pivotX;
    const py = KNIFE.pivotY;
    return {
      x: px + Math.sin(state.knifeAngle) * KNIFE.length,
      y: py + Math.cos(state.knifeAngle) * KNIFE.length,
      px, py,
    };
  }

  function step(dt, input) {
    if (state.over || state.escaped) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;
    state.stageTime += dt;
    const p = state.player;
    const stage = state.stage;

    // --- player movement ---
    let mx = input.mx;
    let my = input.my;
    if (input.clickTarget && (mx === 0 && my === 0)) {
      const dx = input.clickTarget.x - p.x;
      const dy = input.clickTarget.y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 14) {
        mx = dx / d;
        my = dy / d;
      } else {
        input.clickTarget = null;
      }
    }
    if (input.dash && p.dashCd <= 0 && !p.hidden && (mx !== 0 || my !== 0)) {
      p.dashTime = PLAYER.dashTime;
      p.dashCd = PLAYER.dashCooldown;
      p.dashDir = { x: mx, y: my };
    }
    let speed = PLAYER.speed;
    if (p.hidden) speed *= 0.5;
    if (p.dashTime > 0) {
      speed = PLAYER.dashSpeed;
      p.dashTime -= dt;
      mx = p.dashDir.x;
      my = p.dashDir.y;
    }
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.x += mx * speed * dt;
    p.y += my * speed * dt;
    if (mx !== 0 || my !== 0) p.face = Math.atan2(my, mx);
    p.x = clamp(p.x, PLAY.x0, PLAY.x1);
    p.y = clamp(p.y, PLAY.y0, PLAY.y1);
    collideCircle(p, PLAYER.radius, stage.crates);

    // --- hiding in hay ---
    const inHay = stage.hay.some((r) => pointInRect(p.x, p.y, r, 4));
    if (inHay && !p.hidden) {
      p.hidden = true;
      state.hidesUsed += 1;
      events |= EVENT_HIDDEN;
      setBanner('HIDDEN!', 'Bram walks on by…', 1.1);
    } else if (!inHay && p.hidden) {
      p.hidden = false;
    }

    // --- corn ---
    for (const c of state.corn) {
      if (c.got) continue;
      if (dist(p.x, p.y, c.x, c.y) < PLAYER.radius + 16) {
        c.got = true;
        state.score += CORN_POINTS;
        state.cornGot += 1;
        state.stageCorn += 1;
        events |= EVENT_CORN;
        addFloat(c.x, c.y - 18, '+10');
      }
    }

    // --- agents ---
    for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) {
      const wasChase = a.mode === 'chase';
      updateAgent(a, dt, p.x, p.y, p.hidden, p.invuln);
      if (!wasChase && a.mode === 'chase' && a.spotted) {
        a.spotted = false;
        state.spottedCount += 1;
        events |= EVENT_SPOTTED;
        setBanner('SPOTTED!', 'Run! Hide in the hay!', 1.2);
      }
      if (p.invuln <= 0 && !p.hidden && dist(a.x, a.y, p.x, p.y) < a.catchRadius + PLAYER.radius - 6) {
        events |= loseLife(a.kind === 'dog' ? 'THE DOG GOT YOU!' : 'BRAM CAUGHT YOU!');
        if (events & EVENT_OVER) return events;
      }
    }

    // --- oven heat rings (kitchen) ---
    if (stage.oven) {
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0) {
        state.ovenTimer = OVEN.ringInterval;
        state.rings.push({ x: 640, y: 150, r: 30 });
      }
      for (const ring of state.rings) ring.r += OVEN.ringSpeed * dt;
      state.rings = state.rings.filter((ring) => ring.r < OVEN.ringMax);
      if (p.invuln <= 0 && !p.hidden) {
        for (const ring of state.rings) {
          const d = dist(p.x, p.y, ring.x, ring.y);
          if (Math.abs(d - ring.r) < OVEN.ringWidth / 2 + PLAYER.radius - 8) {
            events |= loseLife('BURNED BY THE OVEN!');
            if (events & EVENT_OVER) return events;
            break;
          }
        }
      }
    }

    // --- swinging carving knife (kitchen) ---
    if (stage.knife) {
      state.knifeAngle += state.knifeDir * KNIFE.swingSpeed * dt;
      if (state.knifeAngle > KNIFE.swing) state.knifeDir = -1;
      if (state.knifeAngle < -KNIFE.swing) state.knifeDir = 1;
      if (p.invuln <= 0 && !p.hidden) {
        const tip = knifeTip();
        // Distance from player to the blade segment (pivot -> tip).
        const dx = tip.x - tip.px;
        const dy = tip.y - tip.py;
        const len2 = dx * dx + dy * dy;
        let t = ((p.x - tip.px) * dx + (p.y - tip.py) * dy) / len2;
        t = clamp(t, 0.25, 1);
        const cx = tip.px + dx * t;
        const cy = tip.py + dy * t;
        if (dist(p.x, p.y, cx, cy) < KNIFE.hitRadius + PLAYER.radius - 10) {
          events |= loseLife('SLICED BY THE CARVING KNIFE!');
          if (events & EVENT_OVER) return events;
        }
      }
    }

    // --- exit gate ---
    if (pointInRect(p.x, p.y, EXIT, 0)) {
      state.score += STAGE_CLEAR_POINTS;
      if (state.stageIndex >= STAGES.length - 1) {
        state.score += PARDON_BONUS + state.lives * LIFE_BONUS;
        state.escaped = true;
        state.banner = null; // the win screen carries the message, not a banner
        return events | EVENT_WIN;
      }
      return events | EVENT_CLEAR;
    }

    // --- banners and floats age ---
    if (state.banner) {
      state.banner.t += dt;
      if (state.banner.t > state.banner.life) state.banner = null;
    }
    for (const f of state.floats) f.t += dt;
    state.floats = state.floats.filter((f) => f.t < f.life);

    return events;
  }

  function maxAlert() {
    let m = 0;
    for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) m = Math.max(m, a.alert);
    return m;
  }

  function threatState() {
    for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) {
      if (a.mode === 'chase') return 'CHASE!';
    }
    for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) {
      if (a.mode === 'search') return 'SEARCHING';
    }
    return 'PATROL';
  }

  /** Would Tom be seen standing at (x, y) right now (not hidden)? */
  function isSeenAt(x, y) {
    for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) {
      if (canSee(a, x, y, state.stage)) return true;
    }
    return false;
  }

  reset(0);
  return {
    state, reset, step, maxAlert, threatState, knifeTip, isSeenAt,
    get screen() {
      return state;
    },
  };
}
