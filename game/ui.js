// ui.js — everything drawn over the world: HUD, title screen, banners,
// stage intros, pause, and the caught / escaped end screens.
//
// The HUD stays a single slim bar: lives, score, time, a progress line to the
// exit, the load-stability meter, and a farmer-distance readout. Feedback for
// events (SPOTTED, CLOSE CALL, DISH DOWN) arrives as short centre banners so a
// player always knows what just happened — and a screenshot can prove it.

import { PAL } from './renderer.js';
import { VIEW_W, VIEW_H, STAGES } from './stages.js';

function panel(g, x, y, w, h, fill = 'rgba(38,28,20,0.82)') {
  g.fillStyle = fill;
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.strokeStyle = 'rgba(246,234,210,0.35)'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.stroke();
}

function turkeyIcon(g, x, y, s, alive) {
  g.save();
  g.translate(x, y);
  g.globalAlpha = alive ? 1 : 0.25;
  g.fillStyle = '#9c6630';
  g.beginPath(); g.ellipse(0, 0, 9 * s, 7 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b8b2a6';
  g.beginPath(); g.arc(8 * s, -4 * s, 4.4 * s, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAL.cranberry;
  g.beginPath(); g.ellipse(10 * s, -1 * s, 1.8 * s, 3 * s, 0.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAL.pumpkin;
  g.beginPath(); g.ellipse(-9 * s, 0, 4.6 * s, 2.6 * s, 0.5, 0, Math.PI * 2); g.fill();
  g.restore();
}

export function drawHUD(g, game) {
  const { cart, farmer, stage } = game;
  panel(g, 14, 12, VIEW_W - 28, 56);

  g.fillStyle = PAL.cream;
  g.font = 'bold 17px Georgia, serif'; g.textAlign = 'left';
  g.fillText(stage.name, 30, 38);
  g.font = '12.5px Georgia, serif'; g.fillStyle = 'rgba(246,234,210,0.75)';
  g.fillText(stage.sub, 30, 58);

  // Lives.
  for (let i = 0; i < 3; i++) turkeyIcon(g, 560 + i * 34, 40, 1.15, i < game.lives);

  // Score and time.
  g.fillStyle = PAL.cream; g.font = 'bold 17px Georgia, serif'; g.textAlign = 'right';
  g.fillText('SCORE ' + game.score, VIEW_W - 330, 38);
  const t = game.runTime;
  const mm = String((t / 60) | 0).padStart(2, '0'), ss = String((t % 60) | 0).padStart(2, '0');
  g.font = '13px Georgia, serif'; g.fillStyle = 'rgba(246,234,210,0.8)';
  g.fillText(mm + ':' + ss, VIEW_W - 330, 58);

  // Load stability: the wobble meter, with the dishes it protects.
  g.textAlign = 'left'; g.font = 'bold 11.5px Georgia, serif'; g.fillStyle = PAL.cream;
  g.fillText('LOAD', VIEW_W - 296, 31);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.roundRect(VIEW_W - 296, 38, 128, 11, 5); g.fill();
  g.fillStyle = cart.wobble > 0.75 ? PAL.cranberry : cart.wobble > 0.45 ? PAL.pumpkin : PAL.straw;
  if (cart.wobble > 0.02) { g.beginPath(); g.roundRect(VIEW_W - 296, 38, 128 * cart.wobble, 11, 5); g.fill(); }
  for (let i = 0; i < 2; i++) {
    g.fillStyle = i < game.dishes ? '#dfe6ea' : 'rgba(255,255,255,0.15)';
    g.beginPath(); g.arc(VIEW_W - 152 + i * 20, 44, 7, Math.PI, 0); g.fill();
  }

  // Farmer pressure: a simple, honest distance readout.
  const d = Math.hypot(farmer.x - cart.x, farmer.y - cart.y);
  g.font = 'bold 11.5px Georgia, serif'; g.fillStyle = PAL.cream;
  g.fillText('FARMER', VIEW_W - 296, 63);
  g.fillStyle = d < 110 ? PAL.cranberry : d < 240 ? PAL.pumpkin : 'rgba(246,234,210,0.55)';
  g.font = 'bold 12.5px Georgia, serif';
  g.fillText(d < 110 ? 'RIGHT BEHIND YOU!' : Math.round(d / 10) + ' m', VIEW_W - 232, 63);

  // Progress: four stage pips and a line to the door.
  const y = VIEW_H - 26;
  g.fillStyle = 'rgba(38,28,20,0.72)';
  g.beginPath(); g.roundRect(14, y - 14, 330, 26, 8); g.fill();
  STAGES.forEach((s, i) => {
    const x = 36 + i * 30;
    g.fillStyle = i < game.stageIdx ? PAL.leaf : i === game.stageIdx ? PAL.straw : 'rgba(246,234,210,0.3)';
    g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = PAL.ink; g.font = 'bold 9.5px Georgia, serif'; g.textAlign = 'center';
    g.fillText(String(i + 1), x, y + 3.4);
  });
  const prog = Math.max(0, Math.min(1, (cart.x - 60) / (stage.exit.x - 60)));
  g.fillStyle = 'rgba(255,255,255,0.2)';
  g.beginPath(); g.roundRect(160, y - 3, 160, 6, 3); g.fill();
  g.fillStyle = PAL.straw;
  g.beginPath(); g.roundRect(160, y - 3, 160 * prog, 6, 3); g.fill();
  g.fillStyle = PAL.cream; g.font = '11px Georgia, serif'; g.textAlign = 'left';
  g.fillText('to the door', 160, y - 9 + 26);
}

export function drawBanner(g, game) {
  if (!game.banner) return;
  const a = Math.min(1, game.banner.t / 0.18, (game.banner.life - game.banner.t) / 0.3);
  if (a <= 0) return;
  g.save();
  g.globalAlpha = Math.max(0, a);
  g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center';
  g.lineWidth = 7; g.strokeStyle = 'rgba(38,28,20,0.85)';
  const y = 128 + Math.sin(Math.min(1, game.banner.t / 0.18) * Math.PI * 0.5) * 6;
  g.strokeText(game.banner.text, VIEW_W / 2, y);
  g.fillStyle = game.banner.color || PAL.straw;
  g.fillText(game.banner.text, VIEW_W / 2, y);
  g.restore();
}

export function drawStageIntro(g, game) {
  if (game.introT <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, game.introT);
  panel(g, VIEW_W / 2 - 330, VIEW_H - 150, 660, 74, 'rgba(38,28,20,0.88)');
  g.fillStyle = PAL.straw; g.font = 'bold 21px Georgia, serif'; g.textAlign = 'center';
  g.fillText(game.stage.name, VIEW_W / 2, VIEW_H - 118);
  g.fillStyle = PAL.cream; g.font = '14.5px Georgia, serif';
  g.fillText(game.stage.hint, VIEW_W / 2, VIEW_H - 92);
  g.restore();
}

export function drawTitle(g, game, drawScene) {
  drawScene(); // the farmyard, alive behind the title
  g.fillStyle = 'rgba(34,24,44,0.42)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);

  panel(g, VIEW_W / 2 - 400, 74, 800, 300, 'rgba(38,28,20,0.90)');
  g.textAlign = 'center';
  g.fillStyle = PAL.straw;
  g.font = 'bold 64px Georgia, serif';
  g.fillText('DINNER ON WHEELS', VIEW_W / 2, 152);
  g.fillStyle = PAL.cream; g.font = 'italic 19px Georgia, serif';
  g.fillText('He was supposed to be served at six. He had other plans.', VIEW_W / 2, 190);
  g.font = '16.5px Georgia, serif';
  g.fillText('Steal the serving trolley. Outrun the farmer. Dodge the ovens and the carving knives.', VIEW_W / 2, 224);
  g.fillText('Cross the farmyard, the shed and the kitchen — and be out the front door before you are dinner.', VIEW_W / 2, 248);

  // The route, as four named stops.
  const names = ['FARMYARD', 'SERVICE SHED', 'THE KITCHEN', 'FRONT DOOR'];
  names.forEach((n, i) => {
    const x = VIEW_W / 2 - 300 + i * 200;
    g.fillStyle = i === 3 ? PAL.leaf : PAL.pumpkin;
    g.beginPath(); g.arc(x, 292, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = PAL.cream; g.font = 'bold 13px Georgia, serif';
    g.fillText(String(i + 1), x, 297);
    g.font = 'bold 12px Georgia, serif';
    g.fillText(n, x, 326);
    if (i < 3) {
      g.strokeStyle = 'rgba(246,234,210,0.6)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + 22, 292); g.lineTo(x + 178, 292); g.stroke();
    }
  });
  g.fillStyle = PAL.straw; g.font = 'bold 21px Georgia, serif';
  const blink = Math.sin(game.time * 3.4) > -0.2;
  if (blink) g.fillText('PRESS ENTER — OR CLICK — TO STEAL THE TROLLEY', VIEW_W / 2, 356);

  panel(g, VIEW_W / 2 - 400, 404, 800, 128, 'rgba(38,28,20,0.85)');
  g.fillStyle = PAL.cream; g.font = '15.5px Georgia, serif'; g.textAlign = 'left';
  const cx = VIEW_W / 2 - 372;
  g.fillText('↑ / W — push with your feet (release to coast, feet up)', cx, 436);
  g.fillText('← → / A D — steer · the faster you go, the harder the trolley wobbles', cx, 462);
  g.fillText('↓ / S — brake before corners · SPACE — hop low obstacles', cx, 488);
  g.fillText('P — pause · M — mute · Dishes that spill will trip the farmer. Use them well.', cx, 514);
}

export function drawEnd(g, game) {
  g.fillStyle = game.state === 'escaped' ? 'rgba(46,64,26,0.38)' : 'rgba(70,22,26,0.45)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = game.state === 'escaped';
  panel(g, VIEW_W / 2 - 350, 110, 700, 420, 'rgba(38,28,20,0.92)');
  g.textAlign = 'center';
  g.fillStyle = won ? PAL.straw : PAL.cranberry;
  g.font = 'bold 52px Georgia, serif';
  g.fillText(won ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 196);
  g.fillStyle = PAL.cream; g.font = 'italic 17.5px Georgia, serif';
  g.fillText(
    won
      ? 'Out the front door and gone — the farmer serves vegetables tonight.'
      : game.caughtBy === 'farmer'
        ? 'The farmer finally got a hand on those tail feathers.'
        : 'The trolley gave out under him. Dinner is back on.',
    VIEW_W / 2, 232);

  const rows = [
    ['Time on the run', game.timeStr],
    ['Stages cleared', game.stageIdx + (won ? 1 : 0) + ' of 4'],
    ['Crashes', String(game.stats.crashes)],
    ['Close calls', String(game.stats.closeCalls)],
    ['Dishes spilled', String(game.stats.spills)],
    ['SCORE', String(game.score)],
  ];
  g.font = '17px Georgia, serif';
  rows.forEach(([k, v], i) => {
    const y = 276 + i * 30;
    g.textAlign = 'left'; g.fillStyle = 'rgba(246,234,210,0.8)';
    g.fillText(k, VIEW_W / 2 - 240, y);
    g.textAlign = 'right'; g.fillStyle = PAL.cream; g.font = 'bold 17px Georgia, serif';
    g.fillText(v, VIEW_W / 2 + 240, y);
    g.font = '17px Georgia, serif';
  });
  if (game.score >= game.best && game.score > 0) {
    g.fillStyle = PAL.straw; g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center';
    g.fillText('★ A new personal best ★', VIEW_W / 2, 276 + rows.length * 30 + 12);
  }
  g.fillStyle = PAL.straw; g.font = 'bold 20px Georgia, serif'; g.textAlign = 'center';
  g.fillText('PRESS ENTER — OR CLICK — TO RUN AGAIN', VIEW_W / 2, 502);
}

export function drawPause(g) {
  g.fillStyle = 'rgba(30,24,44,0.55)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.fillStyle = PAL.cream; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center';
  g.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 8);
  g.font = '16px Georgia, serif';
  g.fillText('P or Esc to roll on · M to mute', VIEW_W / 2, VIEW_H / 2 + 26);
}
