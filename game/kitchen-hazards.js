// kitchen-hazards.js — everything in the farm that can hurt, hide or hinder.
//
// Fairness rule (from the brief): no danger without a warning.
//  - Ovens GLOW for a full second before they blast, and the blast zone is
//    drawn on the floor the whole cycle, so its reach is never a surprise.
//  - Carving knives ride a visible track at a steady, readable speed, with a
//    gleam flash before each pass.
//  - Swing doors show their swing and only block while actually closed.
//  - Flour sacks burst into a cloud that blinds the FARMER (he loses sight),
//    and dusts the screen edges for the player — a tool, not just a hazard.
//  - Dropped dishes (spilled by wobble or crashes) make the farmer slip.

import { clamp, dist, pointInBox } from './collisions.js';

export class Oven {
  constructor(def) {
    // The def's `phase` is a cycle offset, not the live phase (that is the
    // getter below) — keep it out of the assign or it fights the getter.
    const { phase, ...rest } = def;
    Object.assign(this, rest);
    this.t = phase * def.period;
    // Cycle: idle 45% · warning 25% · blast 30% of the period.
  }
  get phase() {
    const f = (this.t % this.period) / this.period;
    if (f < 0.45) return 'idle';
    if (f < 0.70) return 'warn';
    return 'blast';
  }
  blastBox() {
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
    if (this.dir === 'down') return { x: this.x - 6, y: this.y + this.h, w: this.w + 12, h: this.blastLen };
    if (this.dir === 'up') return { x: this.x - 6, y: this.y - this.blastLen, w: this.w + 12, h: this.blastLen };
    if (this.dir === 'right') return { x: this.x + this.w, y: this.y - 6, w: this.blastLen, h: this.h + 12 };
    return { x: this.x - this.blastLen, y: this.y - 6, w: this.blastLen, h: this.h + 12 };
  }
  update(dt) { this.t += dt; }
}

export class Knife {
  constructor(def) {
    Object.assign(this, def);
    this.len = Math.hypot(def.x2 - def.x1, def.y2 - def.y1);
    this.u = def.phase; // 0..1 along the track, ping-pong
    this.swishT = 0;    // sound cooldown, driven by main.js
  }
  pos() {
    const t = this.u < 0.5 ? this.u * 2 : 2 - this.u * 2;
    return { x: this.x1 + (this.x2 - this.x1) * t, y: this.y1 + (this.y2 - this.y1) * t };
  }
  update(dt) {
    this.u = (this.u + (this.speed * dt) / (this.len * 2)) % 1;
  }
}

export class SwingDoor {
  constructor(def) {
    Object.assign(this, def);
    this.t = def.phase * def.period;
  }
  get open() {
    const f = (this.t % this.period) / this.period;
    return f < this.openFrac;
  }
  // Swing angle for the drawing: eases open, holds, swings shut.
  get angle() {
    const f = (this.t % this.period) / this.period;
    if (f < this.openFrac * 0.3) return (f / (this.openFrac * 0.3)) * 1.9;
    if (f < this.openFrac) return 1.9;
    const g = (f - this.openFrac) / (1 - this.openFrac);
    return 1.9 * (1 - Math.min(1, g * 2.4));
  }
  update(dt) { this.t += dt; }
}

// Flour clouds and dropped dishes live in the world, not in the stage data.
export class WorldEffects {
  constructor() {
    this.clouds = [];   // {x, y, r, t, life} — blind the farmer, dust the view
    this.dishes = [];   // {x, y, t} — the farmer slips on these
    this.sparks = [];   // {x, y, vx, vy, t, life, kind} — particles
  }

  burstFlour(x, y) {
    this.clouds.push({ x, y, r: 120, t: 0, life: 2.8 });
  }

  dropDish(x, y) {
    this.dishes.push({ x, y, t: 0 });
    if (this.dishes.length > 6) this.dishes.shift();
  }

  puff(x, y, kind, n = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 70;
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, t: 0, life: 0.5 + Math.random() * 0.4, kind });
    }
  }

  // Is the cart hidden from the farmer by any flour cloud between them?
  cartHidden(cart) {
    return this.clouds.some((c) => dist(cart.x, cart.y, c.x, c.y) < c.r);
  }

  flourOnScreen(cart) {
    return this.clouds.some((c) => dist(cart.x, cart.y, c.x, c.y) < c.r + 90);
  }

  update(dt, farmer) {
    for (const c of this.clouds) c.t += dt;
    this.clouds = this.clouds.filter((c) => c.t < c.life);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    for (const d of this.dishes) {
      d.t += dt;
      if (farmer && farmer.stunT <= 0 && dist(farmer.x, farmer.y, d.x, d.y) < 30) {
        farmer.stun(1.15);
        d.t = 99; // used up
        this.puff(d.x, d.y, 'shard', 8);
      }
    }
    this.dishes = this.dishes.filter((d) => d.t < 14);
  }
}

// Surface friction at a point: 1 on normal floor, low on oil.
export function frictionAt(stage, x, y) {
  for (const o of stage.oils) {
    if (pointInBox(x, y, o)) return 0.22;
  }
  return 1;
}

export function ovenDanger(oven, cart) {
  return oven.phase === 'blast' && pointInBox(cart.x, cart.y, oven.blastBox());
}

export function knifeDanger(knife, cart) {
  const p = knife.pos();
  return dist(cart.x, cart.y, p.x, p.y) < 34;
}

export { clamp };
