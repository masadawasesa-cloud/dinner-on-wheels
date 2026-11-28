// main.js — Dinner on Wheels: boot, the state machine, and the rules of the run.
//
// States: title → play (with a short stage intro) → stageclear → play … →
// caught | escaped, with pause over play. One update path, one render path;
// the renderer and UI only ever read the game object assembled here.
//
// The rules of the run, in one place:
//  - The farmer grabbing the turkey (or the third hard crash) ends the run.
//  - Ovens and knives cost a life when they connect; a second of mercy
//    invulnerability follows every hit, so nothing can drain you per-frame.
//  - A full wobble spills a dish: it lands behind you and trips the farmer.
//  - Flour sacks burst into a cloud the farmer cannot see through.

import { STAGES, VIEW_W, VIEW_H } from './stages.js';
import { Input } from './input.js';
import { Cart, CART_R } from './cart-physics.js';
import { Farmer, FARMER_R, GRAB_RANGE, REACH_RANGE } from './farmer-ai.js';
import { Oven, Knife, SwingDoor, WorldEffects, frictionAt, ovenDanger, knifeDanger } from './kitchen-hazards.js';
import { resolveCircleBoxes, dist } from './collisions.js';
import { drawWorld } from './renderer.js';
import { drawHUD, drawBanner, drawStageIntro, drawTitle, drawEnd, drawPause } from './ui.js';
import { GameAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
const audio = new GameAudio();

const LOW_KINDS = new Set(['hay', 'crate', 'sack', 'barrel', 'cart2']);

const game = {
  state: 'title',
  stageIdx: 0,
  stage: STAGES[0],
  cart: null, farmer: null,
  ovens: [], knives: [], doors: [],
  effects: new WorldEffects(),
  dishes: 2, lives: 3,
  score: 0, best: 0, newBest: false, runTime: 0, stageTime: 0,
  stats: { crashes: 0, closeCalls: 0, spills: 0 },
  banner: null, introT: 0, clearT: 0,
  invulnT: 0, caughtBy: null, time: 0,
  camX: 0, camY: 0,
  get timeStr() {
    const t = this.runTime;
    return String((t / 60) | 0).padStart(2, '0') + ':' + String((t % 60) | 0).padStart(2, '0');
  },
};

function setBanner(text, color, life = 1.5) {
  game.banner = { text, color, t: 0, life };
}

function loadStage(idx, keepRun = true) {
  const stage = STAGES[idx];
  game.stageIdx = idx;
  game.stage = stage;
  game.cart = new Cart(stage.start.x, stage.start.y, stage.start.heading);
  game.farmer = new Farmer(stage.farmerStart.x, stage.farmerStart.y);
  game.farmer.delayT = stage.farmerDelay ?? 0;
  game.farmer.entered = game.farmer.delayT <= 0;
  game.ovens = stage.ovens.map((d) => new Oven(d));
  game.knives = stage.knives.map((d) => new Knife(d));
  game.doors = stage.doors.map((d) => new SwingDoor(d));
  game.effects = new WorldEffects();
  game.dishes = 2;
  game.stageTime = 0;
  game.invulnT = 0;
  game.introT = 2.6;
  game.banner = null;      // no event may leak across a stage or a restart
  nearGrabArmed = false;
  for (const p of stage.props) p.burst = false;
  if (!keepRun) {
    game.lives = 3; game.score = 0; game.runTime = 0;
    game.stats = { crashes: 0, closeCalls: 0, spills: 0 };
    game.caughtBy = null;
    game.newBest = false;
  }
}

function solidsFor(cart) {
  const solids = [...game.stage.walls];
  for (const p of game.stage.props) {
    if (p.burst) continue;
    if (cart.airborne && LOW_KINDS.has(p.kind)) continue;
    solids.push(p);
  }
  for (const d of game.doors) if (!d.open) solids.push(d);
  for (const o of game.ovens) solids.push(o); // an oven is a solid appliance
  return solids;
}

function startRun() {
  loadStage(0, false);
  game.state = 'play';
  audio.init(); audio.click();
}

// Settle the personal best exactly once, whichever way the run ends.
function finishRun() {
  game.newBest = game.score > game.best && game.score > 0;
  game.best = Math.max(game.best, game.score);
}

function hitTurkey(source) {
  if (game.invulnT > 0 || game.state !== 'play') return;
  game.lives -= 1;
  game.invulnT = 1.6;
  game.effects.puff(game.cart.x, game.cart.y, 'feather', 10);
  audio.crash();
  audio.gobble(); // a startled turkey is a loud turkey
  if (game.lives <= 0) {
    game.caughtBy = source === 'crash' ? 'wreck' : source;
    game.state = 'caught';
    finishRun();
    audio.caught();
  } else {
    setBanner(source === 'oven' ? 'SINGED!' : source === 'knife' ? 'SLICED!' : 'CRASH!', '#e05656', 1.1);
    game.cart.wobble = Math.min(game.cart.wobble, 0.4);
  }
}

let nearGrabArmed = false;

function update(dt) {
  game.time += dt;
  if (game.banner) { game.banner.t += dt; if (game.banner.t > game.banner.life) game.banner = null; }
  const pressed = input.takePressed();
  if (pressed.has('KeyM')) { const m = audio.toggleMute(); setBanner(m ? 'SOUND OFF' : 'SOUND ON', '#f6ead2', 0.8); }

  if (game.state === 'title') {
    if (pressed.has('Enter') || pressed.has('NumpadEnter')) startRun();
    return;
  }
  if (game.state === 'caught' || game.state === 'escaped') {
    if (pressed.has('Enter') || pressed.has('NumpadEnter')) startRun();
    return;
  }
  if (game.state === 'pause') {
    if (pressed.has('KeyP') || pressed.has('Escape')) game.state = 'play';
    return;
  }
  if (game.state === 'stageclear') {
    game.clearT -= dt;
    if (game.clearT <= 0) {
      if (game.stageIdx >= STAGES.length - 1) {
        game.score += Math.max(0, Math.round(600 - game.runTime * 1.5));
        game.state = 'escaped';
        finishRun();
        audio.escaped();
      } else {
        loadStage(game.stageIdx + 1);
        game.state = 'play';
      }
    }
    return;
  }

  // --- play ---
  if (pressed.has('KeyP') || pressed.has('Escape')) { game.state = 'pause'; return; }
  if (game.introT > 0) game.introT -= dt;
  game.runTime += dt;
  game.stageTime += dt;
  if (game.invulnT > 0) game.invulnT -= dt;

  const { cart, farmer, stage } = game;
  if (pressed.has('Space') && cart.tryHop()) audio.hop();

  const speedBefore = cart.speed;
  cart.update(dt, input, (x, y) => frictionAt(stage, x, y));
  if (cart.pedaling && (game.stageTime * 10 | 0) !== ((game.stageTime - dt) * 10 | 0)) audio.pedal();
  if (input.brake && speedBefore > 140 && cart.speed < speedBefore - 4) audio.brake();

  // Collisions: forgiving push-out; only a fast impact costs a life.
  const solids = solidsFor(cart);
  const px = cart.x, py = cart.y;
  const hitWall = resolveCircleBoxes(cart, CART_R, solids);
  if (hitWall) {
    const moved = Math.hypot(cart.x - px, cart.y - py);
    if (speedBefore > 205 && moved > 2 && !cart.airborne) {
      cart.registerCrash(1);
      game.stats.crashes += 1;
      game.effects.puff(cart.x, cart.y, 'dust', 8);
      hitTurkey('crash');
    } else if (speedBefore > 90) {
      cart.registerCrash(0.4);
      audio.crash();
      game.effects.puff(cart.x, cart.y, 'dust', 4);
    }
  }
  resolveCircleBoxes(farmer, FARMER_R, solidsFor(farmer));

  // Flour sacks burst on contact: a tool that blinds the farmer.
  for (const p of stage.props) {
    if (p.kind !== 'sack' || p.burst) continue;
    if (Math.abs(cart.x - (p.x + p.w / 2)) < p.w / 2 + CART_R + 2 && Math.abs(cart.y - (p.y + p.h / 2)) < p.h / 2 + CART_R + 2) {
      p.burst = true;
      game.effects.burstFlour(p.x + p.w / 2, p.y + p.h / 2);
      game.effects.puff(p.x + p.w / 2, p.y + p.h / 2, 'dust', 10);
      cart.vx *= 0.72; cart.vy *= 0.72;
      setBanner('FLOUR BURST — HE CAN\'T SEE YOU!', '#f6ead2', 1.3);
      audio.spill();
    }
  }
  cart.hiddenByFlour = game.effects.cartHidden(cart);

  // Hazards update and bite.
  for (const o of game.ovens) {
    const wasPhase = o.phase;
    o.update(dt);
    if (o.phase === 'warn' && wasPhase === 'idle') audio.ovenWarn();
    if (o.phase === 'blast' && wasPhase === 'warn') {
      audio.ovenBlast();
      if (o.grazed && !ovenDanger(o, cart)) {
        game.stats.closeCalls += 1; game.score += 40;
        setBanner('CLOSE CALL! +40', '#e8b64c', 1.1);
      }
      o.grazed = false;
    }
    if (o.phase === 'warn' && dist(cart.x, cart.y, o.x + o.w / 2, o.y + o.h / 2) < 999 && isIn(o.blastBox(), cart)) o.grazed = true;
    if (ovenDanger(o, cart) && !cart.airborne) hitTurkey('oven');
  }
  for (const k of game.knives) {
    k.update(dt);
    if (k.swishT > 0) k.swishT -= dt;
    const kp = k.pos();
    if (k.swishT <= 0 && dist(cart.x, cart.y, kp.x, kp.y) < 130) {
      k.swishT = 0.8; // a blade passing close sings — once per pass, not per frame
      audio.knife();
    }
    if (knifeDanger(k, cart) && !cart.airborne) hitTurkey('knife');
  }
  for (const d of game.doors) {
    const wasOpen = d.open;
    d.update(dt);
    if (wasOpen && !d.open) audio.door();
  }

  // The wobble spills a dish at its peak — and the dish trips the farmer.
  // (Threshold just under the cap: the meter decays the moment you straighten
  // out, so a spill must trigger on the frame the load tops out.)
  if (cart.wobble >= 0.98) {
    cart.wobble = 0.45;
    if (game.dishes > 0) {
      game.dishes -= 1;
      game.stats.spills += 1;
      const bx = cart.x - Math.cos(cart.heading) * 34, by = cart.y - Math.sin(cart.heading) * 34;
      game.effects.dropDish(bx, by);
      game.effects.puff(bx, by, 'shard', 7);
      setBanner('DISH DOWN!', '#e8b64c', 1.0);
      audio.spill();
    }
  }

  // Farmer.
  const farmerSolids = solidsFor(farmer);
  const wasOut = !farmer.entered;
  farmer.update(dt, cart, farmerSolids, stage.exit, game.stageTime, game.effects.clouds, stage);
  if (wasOut && farmer.entered) { setBanner('HERE HE COMES!', '#e05656', 1.2); audio.spotted(); }
  resolveCircleBoxes(farmer, FARMER_R, farmerSolids);
  if (farmer.sawYou) { farmer.sawYou = false; setBanner('SPOTTED!', '#e05656', 1.0); audio.spotted(); }
  const fd = dist(farmer.x, farmer.y, cart.x, cart.y);
  cart.panic = Math.max(0, Math.min(1, 1 - (fd - 40) / 170));
  if (farmer.reaching) nearGrabArmed = true;
  else if (nearGrabArmed && fd > REACH_RANGE + 80) {
    nearGrabArmed = false;
    game.stats.closeCalls += 1; game.score += 40;
    setBanner('CLOSE CALL! +40', '#e8b64c', 1.1);
  }
  if (fd < GRAB_RANGE && farmer.stunT <= 0) {
    game.caughtBy = 'farmer';
    game.state = 'caught';
    finishRun();
    game.effects.puff(cart.x, cart.y, 'feather', 12);
    audio.caught();
    return;
  }

  game.effects.update(dt, farmer);
  // Movement score accrues as a fraction — rounding per frame would make the
  // score depend on the frame rate (at 60 fps the drip rounds away to zero).
  game.score += cart.speed * dt * 0.055;

  // The door.
  if (isIn(stage.exit, cart)) {
    game.score += 300;
    game.state = 'stageclear';
    game.clearT = 1.5;
    setBanner('THROUGH! +300', '#7a8c3f', 1.4);
    audio.stageClear();
  }
}

function isIn(box, p) {
  return p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.state === 'title') {
    drawWorld(ctx, game);
    drawTitle(ctx, game, () => {});
    return;
  }
  drawWorld(ctx, game);
  if (game.state === 'play' || game.state === 'pause' || game.state === 'stageclear') {
    drawHUD(ctx, game);
    drawBanner(ctx, game);
    drawStageIntro(ctx, game);
    if (game.state === 'pause') drawPause(ctx);
  } else {
    drawEnd(ctx, game);
  }
}

// ---------- staged scenes for the screenshots (?shot=...) ----------

function stageShot(name) {
  const showFarmer = () => { game.farmer.delayT = 0; game.farmer.entered = true; };
  if (name === 'title') {
    loadStage(0, false);
    // Posed in the left margin, clear of the title panels: the chase, visible.
    game.cart.x = 185; game.cart.y = 615; game.cart.heading = -0.55;
    game.cart.vx = 120; game.cart.vy = -70; game.cart.panic = 0.8;
    game.farmer.x = 100; game.farmer.y = 672; game.farmer.heading = -0.5;
    game.farmer.reaching = true;
    showFarmer();
    game.state = 'title';
  } else if (name === 'farmyard') {
    loadStage(0, false);
    showFarmer();
    game.state = 'play';
    game.cart.x = 600; game.cart.y = 590; game.cart.heading = -0.55;
    game.cart.vx = 150; game.cart.vy = -90; game.cart.wobble = 0.3;
    game.farmer.x = 448; game.farmer.y = 690; game.farmer.heading = -0.6;
    game.farmer.mode = 'chase'; game.farmer.reaching = false;
    game.score = 140; game.runTime = 11;
    game.introT = 0;
  } else if (name === 'cover') {
    loadStage(2, false);
    showFarmer();
    game.state = 'play';
    game.cart.x = 762; game.cart.y = 522; game.cart.heading = -0.85;
    game.cart.vx = 130; game.cart.vy = -150; game.cart.wobble = 0.78;
    game.cart.panic = 1;
    game.farmer.x = 668; game.farmer.y = 556; game.farmer.heading = -0.5;
    game.farmer.mode = 'chase'; game.farmer.reaching = true;
    game.ovens[0].t = game.ovens[0].period * 0.78; // mid-blast: fire in the corridor
    game.ovens[1].t = game.ovens[1].period * 0.1;
    game.score = 1240; game.runTime = 97; game.lives = 3;
    game.introT = 0;
  } else if (name === 'escaped') {
    loadStage(3, false);
    showFarmer();
    game.state = 'escaped';
    game.stageIdx = 3;
    game.cart.x = 1470; game.cart.y = 495; game.cart.heading = 0.1;
    game.farmer.x = 1290; game.farmer.y = 520;
    game.score = 2210; game.runTime = 161;
    game.stats = { crashes: 3, closeCalls: 5, spills: 2 };
    game.best = 2210;
  }
}

// ---------- boot ----------

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);
else {
  loadStage(0, false);
  game.cart.x = 185; game.cart.y = 615; game.cart.heading = -0.55;
  game.cart.panic = 0.8;
  game.farmer.x = 100; game.farmer.y = 672; game.farmer.heading = -0.5;
  game.farmer.reaching = true;
  game.farmer.delayT = 0; game.farmer.entered = true;
  game.state = 'title';
}

canvas.addEventListener('pointerdown', () => {
  audio.init();
  if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') startRun();
});
input.onKey(() => audio.init());

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Dev hooks: scripted playthrough and state readout for automated checks.
window.__dow = {
  state() {
    return JSON.stringify({
      state: game.state, stage: game.stage.id, lives: game.lives,
      score: game.score, cart: [Math.round(game.cart.x), Math.round(game.cart.y)],
      farmer: [Math.round(game.farmer.x), Math.round(game.farmer.y)],
      farmerMode: game.farmer.mode, wobble: +game.cart.wobble.toFixed(2),
    });
  },
  step(n = 60) { for (let i = 0; i < n; i++) update(1 / 60); render(); },
  start() { startRun(); },
  game,
};
