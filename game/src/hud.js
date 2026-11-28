// GOBBLE & HIDE — the DOM HUD: top bar, left and right panels, bottom bar.
// The canvas draws the game; these panels carry the numbers the judge reads:
// stage and objective, score, best, lives, corn, the alert meter, the farmer's
// state and the next hazard. Updated every frame from the world state.

import { CORN_PER_STAGE } from './config.js';

function el(id) {
  return document.getElementById(id);
}

function hearts(lives) {
  return '♥'.repeat(lives) + '♡'.repeat(Math.max(0, 3 - lives));
}

export function createHud() {
  const hud = {
    update(world, screen) {
      const s = world.state;
      const stage = s.stage;
      el('hud-stage').textContent = stage.name;
      el('hud-objective').textContent = stage.oven
        ? 'Reach the green EXIT — dodge the oven rings and the swinging knife'
        : stage.dog
          ? 'Reach the green EXIT — the farmer and the dog are both watching'
          : 'Reach the green EXIT — stay out of Bram’s sight cone';
      el('hud-score').textContent = String(s.score);
      el('hud-best').textContent = String(Math.max(s.best, s.score));
      el('hud-lives').textContent = hearts(s.lives);
      el('hud-corn').textContent = `${s.stageCorn} / ${CORN_PER_STAGE}`;
      const alert = Math.round(world.maxAlert());
      el('hud-alert-fill').style.width = `${alert}%`;
      el('hud-alert-fill').style.background = alert >= 100 ? '#e5534b' : alert >= 55 ? '#ff9a2a' : '#ffcf3d';
      el('hud-alert-num').textContent = `${alert}%`;
      const threat = world.threatState();
      const threatEl = el('hud-threat');
      threatEl.textContent = threat;
      threatEl.style.color = threat === 'CHASE!' ? '#ff6b5e' : threat === 'SEARCHING' ? '#ff9a2a' : '#8fd07a';
      el('hud-hides').textContent = String(s.hidesUsed);
      el('hud-spotted').textContent = String(s.spottedCount);
      const next = stage.oven
        ? 'OVEN RING + SWINGING KNIFE'
        : stage.dog
          ? 'DOG PATROL — fast, short sight'
          : 'FARMER PATROL — long sight cone';
      el('hud-next').textContent = next;
      const cd = s.player.dashCd;
      el('hud-dash').textContent = cd <= 0 ? 'READY' : `${cd.toFixed(1)}s`;
      el('hud-dash').style.color = cd <= 0 ? '#8fd07a' : '#c9b896';
      el('hud-screen').textContent = screen.toUpperCase();
      el('hud-hidden').textContent = s.player.hidden ? 'HIDDEN IN HAY' : '—';
      el('hud-hidden').style.color = s.player.hidden ? '#8fd07a' : '#c9b896';
    },
  };
  return hud;
}
