// GOBBLE & HIDE — all canvas drawing. One draw() per frame: the floor, cover,
// corn, exit, oven, knife, farmer sight cones, Tom, floating text, banners and
// the title / stage-clear / caught / pardoned screens. No DOM here except the
// canvas itself; the HUD panels live in hud.js.

import { FIELD, PLAYER, STAGES, PALETTE, FONT, OVEN, KNIFE } from './config.js';
import { clamp } from './random.js';

const EXIT_RECT = { x: 1212, y: 300, w: 44, h: 120 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFloor(ctx, stage, time) {
  const tile = 80;
  for (let y = 0; y < FIELD.height; y += tile) {
    for (let x = 0; x < FIELD.width; x += tile) {
      const odd = ((x + y) / tile) % 2 === 0;
      ctx.fillStyle = odd ? stage.floor : stage.floorAlt;
      ctx.fillRect(x, y, tile, tile);
    }
  }
  // Stage flavour: farmyard dirt patches, barn planks, kitchen tiles.
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  if (stage.dark) {
    for (let y = 0; y < FIELD.height; y += tile) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(FIELD.width, y + 0.5);
      ctx.stroke();
    }
  } else if (stage.knife) {
    for (let x = 0; x < FIELD.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, FIELD.height);
      ctx.stroke();
    }
  }
  // Border walls.
  ctx.fillStyle = stage.wall;
  ctx.fillRect(0, 0, FIELD.width, 26);
  ctx.fillRect(0, FIELD.height - 14, FIELD.width, 14);
  ctx.fillRect(0, 0, 14, FIELD.height);
  ctx.fillRect(FIELD.width - 14, 0, 14, FIELD.height);
}

function drawHay(ctx, r, time) {
  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = PALETTE.hay;
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 84, 20, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = r.y + 14 + (i * (r.h - 28)) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y + ((i % 2) * 6 - 3));
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrate(ctx, r) {
  ctx.fillStyle = PALETTE.crate;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
  ctx.beginPath();
  ctx.moveTo(r.x, r.y);
  ctx.lineTo(r.x + r.w, r.y + r.h);
  ctx.moveTo(r.x + r.w, r.y);
  ctx.lineTo(r.x, r.y + r.h);
  ctx.stroke();
}

function drawCorn(ctx, c, time) {
  const bob = Math.sin(time * 3 + c.bob) * 3;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-12, 6);
  ctx.lineTo(0, -12);
  ctx.lineTo(12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, -2, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 130, 20, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(-4, 8);
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 9);
  ctx.moveTo(4, -12);
  ctx.lineTo(4, 8);
  ctx.stroke();
  ctx.restore();
}

function drawExit(ctx, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.exit;
  roundRect(ctx, EXIT_RECT.x, EXIT_RECT.y, EXIT_RECT.w, EXIT_RECT.h, 8);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', EXIT_RECT.x + EXIT_RECT.w / 2, EXIT_RECT.y + 52);
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('→', EXIT_RECT.x + EXIT_RECT.w / 2, EXIT_RECT.y + 88);
  ctx.restore();
  ctx.fillStyle = '#2c6b34';
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('BACK DOOR', EXIT_RECT.x + EXIT_RECT.w / 2, EXIT_RECT.y + EXIT_RECT.h + 18);
}

function drawOven(ctx, time) {
  const x = 565;
  const y = 66;
  const w = 150;
  const h = 84;
  ctx.fillStyle = PALETTE.oven;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#241d1a';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Glowing mouth with flickering fire.
  const flick = 0.75 + 0.25 * Math.sin(time * 9) * Math.sin(time * 5.3);
  ctx.fillStyle = `rgba(255, 122, 42, ${flick})`;
  roundRect(ctx, x + 18, y + 34, w - 36, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath();
  ctx.moveTo(x + 55, y + 70);
  ctx.quadraticCurveTo(x + 65, y + 44, x + 75, y + 70);
  ctx.quadraticCurveTo(x + 85, y + 48, x + 95, y + 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', x + w / 2, y + 24);
}

function drawRings(ctx, rings) {
  for (const ring of rings) {
    const alpha = Math.max(0, 0.55 * (1 - ring.r / 280));
    ctx.strokeStyle = `rgba(255, 110, 30, ${alpha})`;
    ctx.lineWidth = OVEN.ringWidth;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 210, 61, ${alpha})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawKnife(ctx, world) {
  const tip = world.knifeTip();
  ctx.strokeStyle = '#8a8f98';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(KNIFE.pivotX, 26);
  ctx.lineTo(tip.px, tip.py);
  ctx.stroke();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.beginPath();
  ctx.arc(tip.px, tip.py, 7, 0, Math.PI * 2);
  ctx.fill();
  // Blade from the pivot toward the tip.
  const dx = tip.x - tip.px;
  const dy = tip.y - tip.py;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const bx = tip.px + ux * 34;
  const by = tip.py + uy * 34;
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(bx + nx * 12, by + ny * 12);
  ctx.lineTo(tip.x + nx * 3, tip.y + ny * 3);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(tip.x - nx * 3, tip.y - ny * 3);
  ctx.lineTo(bx - nx * 12, by - ny * 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.font = 'bold 14px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('CARVING KNIFE', KNIFE.pivotX, KNIFE.pivotY - 14);
}

function drawCone(ctx, a) {
  const chasing = a.mode === 'chase';
  ctx.fillStyle = chasing ? 'rgba(229, 83, 75, 0.40)' : 'rgba(232, 201, 106, 0.26)';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.arc(a.x, a.y, a.sightLength, a.face - 0.61, a.face + 0.61);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = chasing ? 'rgba(229, 83, 75, 0.55)' : 'rgba(232, 201, 106, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawFarmer(ctx, a, time) {
  drawCone(ctx, a);
  const r = a.kind === 'dog' ? 20 : 26;
  ctx.save();
  ctx.translate(a.x, a.y);
  if (a.kind === 'dog') {
    ctx.fillStyle = PALETTE.dog;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.6, -r * 0.7, 7, 0, Math.PI * 2);
    ctx.arc(r * 0.6, -r * 0.7, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e6cf';
    ctx.beginPath();
    ctx.arc(Math.cos(a.face) * r * 0.5, Math.sin(a.face) * r * 0.5, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241d1a';
    ctx.beginPath();
    ctx.arc(Math.cos(a.face) * (r + 2), Math.sin(a.face) * (r + 2), 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Body: red shirt, blue overalls on the lower half.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.beginPath();
    ctx.arc(0, 7, r * 0.72, 0, Math.PI);
    ctx.fill();
    // Head in the middle, straw hat on top — small enough to see the face.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(0, -2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -8, 19, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -12, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes look where he walks.
    ctx.fillStyle = '#241d1a';
    ctx.beginPath();
    ctx.arc(Math.cos(a.face) * 6, -2 + Math.sin(a.face) * 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (a.mode === 'chase') {
      ctx.fillStyle = '#e5534b';
      ctx.font = 'bold 24px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -r - 12);
    }
  }
  ctx.restore();
}

function drawTom(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const blink = p.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.globalAlpha = p.hidden ? 0.45 : blink ? 0.35 : 1;
  ctx.rotate(p.face);
  // Tail fan.
  for (let i = -1; i <= 1; i += 1) {
    ctx.fillStyle = PALETTE.tomTail[i + 1];
    ctx.beginPath();
    ctx.ellipse(-16, i * 10, 16, 8, i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = PALETTE.tomBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle.
  ctx.fillStyle = PALETTE.tomHead;
  ctx.beginPath();
  ctx.arc(16, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(24, -3);
  ctx.lineTo(32, 0);
  ctx.lineTo(24, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.arc(20, 7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241d1a';
  ctx.beginPath();
  ctx.arc(18, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Dash streaks.
  if (p.dashTime > 0) {
    ctx.strokeStyle = 'rgba(253, 246, 227, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x - Math.cos(p.face) * (26 + i * 10), p.y - Math.sin(p.face) * (26 + i * 10) + (i - 1) * 8);
      ctx.lineTo(p.x - Math.cos(p.face) * (44 + i * 10), p.y - Math.sin(p.face) * (44 + i * 10) + (i - 1) * 8);
      ctx.stroke();
    }
  }
}

function drawFloats(ctx, floats) {
  ctx.font = 'bold 20px ' + FONT;
  ctx.textAlign = 'center';
  for (const f of floats) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffcf3d';
    ctx.fillText(f.text, f.x, f.y - f.t * 40);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const a = banner.life > 90 ? 1 : clamp(1.2 - banner.t / banner.life, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = 'bold 64px ' + FONT;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(60, 30, 5, 0.9)';
  ctx.strokeText(banner.text, FIELD.width / 2, 250);
  ctx.fillText(banner.text, FIELD.width / 2, 250);
  if (banner.sub) {
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 22px ' + FONT;
    ctx.lineWidth = 5;
    ctx.strokeText(banner.sub, FIELD.width / 2, 292);
    ctx.fillText(banner.sub, FIELD.width / 2, 292);
  }
  ctx.restore();
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(12, 8, 4, ${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function panelText(ctx, lines, y0) {
  // Each line's `gap` is the distance to the next line down.
  ctx.textAlign = 'center';
  let y = y0;
  lines.forEach((line) => {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    if (line.stroke) {
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(40, 20, 5, 0.9)';
      ctx.strokeText(line.text, FIELD.width / 2, y);
    }
    ctx.fillText(line.text, FIELD.width / 2, y);
    y += line.gap;
  });
}

export function draw(ctx, world, screen, extra) {
  const s = world.state;
  const stage = s.stage;
  const time = s.time;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawFloor(ctx, stage, time);
  if (stage.dark) {
    ctx.fillStyle = 'rgba(10, 6, 3, 0.25)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  for (const r of stage.hay) drawHay(ctx, r, time);
  for (const r of stage.crates) drawCrate(ctx, r);
  drawExit(ctx, time);
  if (stage.oven) {
    drawOven(ctx, time);
    drawRings(ctx, s.rings);
  }
  if (stage.knife) drawKnife(ctx, world);
  for (const c of s.corn) if (!c.got) drawCorn(ctx, c, time);
  for (const a of s.farmers) drawFarmer(ctx, a, time);
  if (s.dog) drawFarmer(ctx, s.dog, time);
  drawTom(ctx, s.player, time);
  drawFloats(ctx, s.floats);
  drawBanner(ctx, s.banner);

  if (screen === 'title') {
    dim(ctx, 0.62);
    panelText(ctx, [
      { text: 'GOBBLE & HIDE', font: 'bold 84px ' + FONT, color: '#ffcf3d', gap: 76, stroke: true },
      { text: "TOM'S GREAT TURKEY ESCAPE", font: 'bold 30px ' + FONT, color: '#fdf6e3', gap: 56, stroke: true },
      { text: 'Thanksgiving is coming. Bram is coming faster.', font: '24px ' + FONT, color: '#c9b896', gap: 46 },
      { text: 'Hide in the hay · Dash between cover · Grab corn · Reach the green EXIT', font: 'bold 22px ' + FONT, color: '#fdf6e3', gap: 38 },
      { text: '3 stages: Farmyard → Barn → Kitchen — the oven breathes fire, the knife swings', font: '20px ' + FONT, color: '#c9b896', gap: 38 },
      { text: 'Move WASD / arrows or click · Dash SHIFT / SPACE · Hide by walking into hay', font: '20px ' + FONT, color: '#fdf6e3', gap: 60 },
      { text: 'PRESS ENTER TO RUN', font: 'bold 30px ' + FONT, color: '#ffcf3d', gap: 48, stroke: true },
      { text: `Best score ${extra.best} · 3 lives · A turkey, a farmer, three rooms and one pardon`, font: '18px ' + FONT, color: '#c9b896', gap: 0 },
    ], 185);
  } else if (screen === 'clear') {
    dim(ctx, 0.45);
    panelText(ctx, [
      { text: 'STAGE CLEAR!', font: 'bold 72px ' + FONT, color: '#ffcf3d', gap: 78, stroke: true },
      { text: extra.line1, font: 'bold 26px ' + FONT, color: '#fdf6e3', gap: 48, stroke: true },
      { text: extra.line2, font: '22px ' + FONT, color: '#c9b896', gap: 60 },
      { text: 'PRESS ENTER FOR THE NEXT STAGE', font: 'bold 26px ' + FONT, color: '#ffcf3d', gap: 0, stroke: true },
    ], 260);
  } else if (screen === 'over') {
    dim(ctx, 0.68);
    panelText(ctx, [
      { text: 'CAUGHT!', font: 'bold 84px ' + FONT, color: '#e5534b', gap: 76, stroke: true },
      { text: 'Thanksgiving dinner is served. Tom is the main course.', font: '24px ' + FONT, color: '#fdf6e3', gap: 52 },
      { text: `Score ${s.score} · Corn ${s.cornGot} · Best ${extra.best}`, font: 'bold 26px ' + FONT, color: '#ffcf3d', gap: 60, stroke: true },
      { text: 'PRESS ENTER TO RUN AGAIN', font: 'bold 28px ' + FONT, color: '#fdf6e3', gap: 0, stroke: true },
    ], 250);
  } else if (screen === 'win') {
    dim(ctx, 0.55);
    panelText(ctx, [
      { text: 'PARDONED!', font: 'bold 84px ' + FONT, color: '#ffcf3d', gap: 76, stroke: true },
      { text: 'Tom slipped out the back door — Thanksgiving is saved.', font: '24px ' + FONT, color: '#fdf6e3', gap: 52 },
      { text: `Score ${s.score} · Corn ${s.cornGot} · Lives left ${s.lives} · Best ${extra.best}`, font: 'bold 26px ' + FONT, color: '#ffcf3d', gap: 60, stroke: true },
      { text: 'PRESS ENTER TO RUN AGAIN', font: 'bold 28px ' + FONT, color: '#fdf6e3', gap: 0, stroke: true },
    ], 250);
  }
}
