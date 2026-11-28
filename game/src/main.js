// GOBBLE & HIDE — entry point. Owns the screen state machine (title, play,
// stage-clear, caught, pardoned), the fixed-step loop, the ?shot= staging used
// for screenshots, and the wiring between world, renderer, HUD, input and sound.

import { FIELD, STEP, BEST_KEY, STAGES } from './config.js';
import { createWorld, EVENT_CAUGHT, EVENT_OVER, EVENT_CLEAR, EVENT_WIN, EVENT_SPOTTED, EVENT_HIDDEN, EVENT_CORN } from './world.js';
import { draw } from './render.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { audio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

const world = createWorld(seed);
const hud = createHud();
const input = createInput(canvas);

let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || 0);
} catch {
  best = 0;
}
world.state.best = best;

let screen = 'title';
let clearTimer = 0;
let clearLine1 = '';
let clearLine2 = '';
let last = performance.now();
let acc = 0;

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the score just lives for the session.
    }
    world.state.best = best;
  }
}

function startRun() {
  world.reset(0, true);
  world.state.best = best;
  screen = 'play';
  audio.unlock();
}

function nextStage() {
  const idx = world.state.stageIndex + 1;
  world.reset(idx);
  world.state.best = best;
  screen = 'play';
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  if (screen === 'title') {
    if (input.pressed('Enter')) startRun();
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP, { mx: 0, my: 0, dash: false, clickTarget: null });
      acc -= STEP;
    }
  } else if (screen === 'play') {
    const axis = input.axis();
    const move = {
      mx: axis.x,
      my: axis.y,
      dash: input.dash(),
      clickTarget: input.clickTarget,
    };
    if (input.click) input.click = null;
    acc += dt;
    while (acc >= STEP) {
      const events = world.step(STEP, move);
      if (events & EVENT_CORN) audio.gobble();
      if (events & EVENT_SPOTTED) audio.alarm();
      if (events & EVENT_HIDDEN) audio.hide();
      if (events & EVENT_CAUGHT) audio.thud();
      if (events & EVENT_OVER) {
        saveBest();
        screen = 'over';
        break;
      }
      if (events & EVENT_WIN) {
        saveBest();
        audio.fanfare();
        screen = 'win';
        break;
      }
      if (events & EVENT_CLEAR) {
        const s = world.state;
        clearLine1 = `${s.stage.name} clear — +200 points, corn ${s.stageCorn} / 8`;
        clearLine2 = `Next: ${STAGES[s.stageIndex + 1].name} — ${STAGES[s.stageIndex + 1].subtitle}`;
        clearTimer = 0;
        audio.jingle();
        screen = 'clear';
        break;
      }
      acc -= STEP;
    }
    if (input.pressed('m') || input.pressed('M')) audio.toggleMute();
  } else if (screen === 'clear') {
    clearTimer += dt;
    if (input.pressed('Enter') || clearTimer > 6) nextStage();
  } else if (screen === 'over' || screen === 'win') {
    if (input.pressed('Enter')) startRun();
  }

  hud.update(world, screen);
  draw(ctx, world, screen, {
    best,
    line1: clearLine1,
    line2: clearLine2,
  });
}

// Screenshot mode: stage the named scene once, draw it, and stop the loop.
// The score shown is the one the autopilot really earned; best follows it.
if (shotName) {
  const staged = stageShot(shotName, world);
  world.state.best = world.state.score;
  screen = staged.screen;
  hud.update(world, screen);
  draw(ctx, world, screen, { best: world.state.score, line1: '', line2: '' });
  document.title = `GOBBLE & HIDE — shot ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
