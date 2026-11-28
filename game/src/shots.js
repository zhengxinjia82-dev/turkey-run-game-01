// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// an autopilot that plays like a careful player — it keeps out of the sight
// cones, slips into hay when the alert climbs, grabs corn when it is safe, and
// dashes for the exit — so the frame is what a short game really looks like and
// the same seed always gives the same frame.

import { STEP, KNIFE } from './config.js';
import { EVENT_OVER, EVENT_WIN, EVENT_CLEAR } from './world.js';

/** Is point (x,y) inside any hay bale of the stage? */
function inHay(state, x, y) {
  return state.stage.hay.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

/** Nearest hay bale centre to (x, y). */
function nearestHay(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const r of state.stage.hay) {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const d = Math.hypot(cx - x, cy - y);
    if (d < bestD) {
      bestD = d;
      best = { x: cx, y: cy };
    }
  }
  return best;
}

function dangerAt(state, x, y) {
  // Oven rings: dangerous when the point sits in the ring band.
  for (const ring of state.rings) {
    const d = Math.hypot(x - ring.x, y - ring.y);
    if (Math.abs(d - ring.r) < 50) return true;
  }
  // Knife: dangerous near the blade tip.
  if (state.stage.knife) {
    const tip = { x: KNIFE.pivotX + Math.sin(state.knifeAngle) * KNIFE.length, y: KNIFE.pivotY + Math.cos(state.knifeAngle) * KNIFE.length };
    if (Math.hypot(x - tip.x, y - tip.y) < 95) return true;
  }
  return false;
}

/** Nearest agent (farmer or dog) and its distance to (x, y). */
function nearestAgent(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const a of [...state.farmers, ...(state.dog ? [state.dog] : [])]) {
    const d = Math.hypot(a.x - x, a.y - y);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return { agent: best, dist: bestD };
}

/**
 * Pick a move direction from 8 candidates. Each candidate is scored: getting
 * closer to the goal helps, being seen or standing in danger hurts a lot, and
 * walking into a crate is forbidden — this is what routes Tom around the
 * crates instead of pinning him against one. `intoHay` allows stepping into a
 * hay bale (the goal is a hideout); otherwise hay costs a little.
 */
function steer(world, gx, gy, intoHay) {
  const s = world.state;
  const p = s.player;
  const dirs = [
    [1, 0], [0.707, 0.707], [0, 1], [-0.707, 0.707],
    [-1, 0], [-0.707, -0.707], [0, -1], [0.707, -0.707],
  ];
  let best = null;
  let bestScore = -Infinity;
  for (const [dx, dy] of dirs) {
    const nx = p.x + dx * 60;
    const ny = p.y + dy * 60;
    if (nx < 40 || nx > 1240 || ny < 96 || ny > 690) continue;
    const goalD = Math.hypot(gx - nx, gy - ny);
    let score = -goalD;
    if (world.isSeenAt(nx, ny)) score -= 500;
    if (dangerAt(s, nx, ny)) score -= 500;
    const near = nearestAgent(s, nx, ny);
    if (near.dist < 150) score -= (150 - near.dist) * 2;
    for (const r of s.stage.crates) {
      if (nx >= r.x - 20 && nx <= r.x + r.w + 20 && ny >= r.y - 20 && ny <= r.y + r.h + 20) score -= 1000;
    }
    if (!intoHay && inHay(s, nx, ny)) score -= 20;
    if (score > bestScore) {
      bestScore = score;
      best = { dx, dy };
    }
  }
  return best || { dx: 0, dy: 0 };
}

function autopilot(world) {
  const s = world.state;
  const p = s.player;
  const alert = world.maxAlert();
  const threat = world.threatState();
  const near = nearestAgent(s, p.x, p.y);

  // Hidden: sit tight until the alert cools, then slip out. The farmer cannot
  // see Tom inside the hay, so how close he walks does not matter.
  if (p.hidden) {
    if (alert < 20) return { gx: 1212, gy: 360, dash: false, intoHay: false };
    return { gx: p.x, gy: p.y, dash: false, intoHay: false };
  }
  // Hunted or nearly spotted: run for the nearest hay bale, dashing.
  if (threat === 'CHASE!' || alert > 60 || near.dist < 110) {
    const hay = nearestHay(s, p.x, p.y);
    if (hay) return { gx: hay.x, gy: hay.y, dash: true, intoHay: true };
  }
  // Close to the exit and not currently seen: commit and dash through — but
  // only when the lane to the gate is clear of oven rings and the knife.
  const exitD = Math.hypot(1212 - p.x, 360 - p.y);
  if (exitD < 420 && !world.isSeenAt(p.x, p.y)) {
    let laneClear = true;
    for (let t = 0.25; t <= 1; t += 0.25) {
      if (dangerAt(s, p.x + (1212 - p.x) * t, p.y + (360 - p.y) * t)) laneClear = false;
    }
    if (laneClear) return { gx: 1212, gy: 360, dash: true, intoHay: false };
  }
  // A corn cob nearby and safe to take: go and get it.
  let corn = null;
  let cornD = 400;
  for (const c of s.corn) {
    if (c.got) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < cornD && !dangerAt(s, c.x, c.y)) {
      cornD = d;
      corn = c;
    }
  }
  if (corn) return { gx: corn.x, gy: corn.y, dash: false, intoHay: false };
  // Otherwise: steer for the exit, dodging cones and danger on the way.
  return { gx: 1212, gy: 360, dash: false, intoHay: false };
}

function moveInput(world) {
  const plan = autopilot(world);
  const dir = steer(world, plan.gx, plan.gy, plan.intoHay);
  return { mx: dir.dx, my: dir.dy, dash: plan.dash, clickTarget: null };
}

function runSteps(world, seconds) {
  const n = Math.floor(seconds / STEP);
  let events = 0;
  for (let i = 0; i < n; i += 1) {
    events |= world.step(STEP, moveInput(world));
    if (events & (EVENT_OVER | EVENT_WIN | EVENT_CLEAR)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title over the farmyard, farmers patrolling, Tom waiting at the gate.
 * play: farmyard mid-run, 18 seconds in, Tom dashing with corn in the pocket.
 * kitchen: the kitchen stage, 16 seconds in, oven rings and knife swinging.
 * end: the kitchen played to the pardon, so the win screen shows.
 */
export function stageShot(name, world) {
  if (name === 'kitchen') {
    // Mid-kitchen, still playing: run 7 seconds, and if the run already ended
    // (won or caught) stage it again shorter, so the frame shows a live run.
    world.reset(2, true);
    let events = runSteps(world, 7);
    if (events & (EVENT_OVER | EVENT_WIN | EVENT_CLEAR)) {
      world.reset(2, true);
      runSteps(world, 4);
    }
    return { screen: 'play' };
  }
  if (name === 'end') {
    world.reset(2, true);
    let events = 0;
    for (let i = 0; i < 600 / STEP; i += 1) {
      events |= world.step(STEP, moveInput(world));
      if (events & (EVENT_OVER | EVENT_WIN | EVENT_CLEAR)) break;
    }
    return { screen: world.state.escaped ? 'win' : 'over' };
  }
  if (name === 'play') {
    world.reset(0, true);
    let events = runSteps(world, 5);
    if (events & (EVENT_OVER | EVENT_WIN | EVENT_CLEAR)) {
      world.reset(0, true);
      runSteps(world, 3);
    }
    return { screen: 'play' };
  }
  // Title: let the farmers patrol for 2 seconds with Tom standing still at the
  // start — he is out of every sight line there, so the frame stays clean.
  world.reset(0, true);
  for (let i = 0; i < 2 / STEP; i += 1) {
    world.step(STEP, { mx: 0, my: 0, dash: false, clickTarget: null });
  }
  world.state.banner = null;
  return { screen: 'title' };
}
