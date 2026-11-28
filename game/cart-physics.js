// cart-physics.js — the serving trolley: pushed by turkey feet, never by an engine.
//
// The one idea of the game lives here: SPEED versus STABILITY.
//  - Pushing (holding up) pedals the cart faster; release and it coasts, feet up.
//  - Steering bites harder the faster you go — and hard steering at speed builds
//    WOBBLE. A full wobble meter spills the dishes riding on the cart.
//  - Braking scrubs speed fast and steadies the cart, at the cost of the farmer
//    gaining on you. Oil removes friction: slides run long and steering goes vague.
//  - A short hop clears low obstacles and floor seams, but lands with a wobble.

import { clamp } from './collisions.js';

export const CART_R = 26;            // collision radius of cart + turkey
const PEDAL_ACCEL = 340;             // px/s^2 while pushing
const MAX_SPEED = 335;               // px/s, flat out with feet flying
const COAST_DRAG = 60;               // px/s^2 of rolling drag
const OIL_DRAG = 14;                 // oil barely slows you at all
const BRAKE_DECEL = 520;             // px/s^2 while braking
const STEER_RATE = 2.65;             // rad/s at full lock, low speed
const HOP_TIME = 0.42;               // seconds airborne

export class Cart {
  constructor(x, y, heading) {
    this.x = x; this.y = y;
    this.heading = heading;
    this.vx = 0; this.vy = 0;
    this.wobble = 0;          // 0 calm .. 1 about to spill
    this.hopT = 0;            // >0 while airborne
    this.pedalPhase = 0;      // leg animation driver
    this.pedaling = false;
    this.braking = false;
    this.onOil = false;
    this.crashFlash = 0;      // feedback timer after a hit
  }

  get speed() { return Math.hypot(this.vx, this.vy); }
  get airborne() { return this.hopT > 0; }

  // Surface friction multiplier at a point, supplied by the stage (oil = slippery).
  update(dt, input, frictionAt) {
    const fric = frictionAt(this.x, this.y); // 1 normal, ~0.25 on oil
    this.onOil = fric < 0.6;
    this.pedaling = input.push && !this.airborne;
    this.braking = input.brake;

    // Steering: one axis, scaled by speed so a parked cart cannot spin in place.
    const spd = this.speed;
    const steerInput = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    // A load near its limit makes the steering vague — the risk side of the
    // speed-versus-stability bargain (the reward side is the spilled dish).
    const loadDrag = 1 - 0.3 * clamp((this.wobble - 0.6) / 0.4, 0, 1);
    const steerAuthority = clamp(spd / 120, 0, 1) * (this.onOil ? 0.55 : 1) * loadDrag;
    if (steerInput !== 0 && !this.airborne) {
      this.heading += steerInput * STEER_RATE * steerAuthority * dt;
      // Hard steering at speed is what shakes the dishes loose.
      const violence = Math.abs(steerInput) * clamp((spd - 170) / 165, 0, 1);
      this.wobble = clamp(this.wobble + violence * dt * 1.15, 0, 1);
    }

    // Thrust along the heading while pedalling.
    const fx = Math.cos(this.heading), fy = Math.sin(this.heading);
    if (this.pedaling) {
      this.vx += fx * PEDAL_ACCEL * dt;
      this.vy += fy * PEDAL_ACCEL * dt;
      this.pedalPhase += dt * (6 + spd * 0.045);
    }

    // Velocity leans toward the heading (the wheels roll where they point),
    // more weakly on oil, where the slide keeps its own direction.
    const align = this.airborne ? 0 : (this.onOil ? 2.2 : 7.5) * dt;
    const tx = fx * spd, ty = fy * spd;
    this.vx += (tx - this.vx) * Math.min(1, align);
    this.vy += (ty - this.vy) * Math.min(1, align);

    // Drag and braking.
    const drag = (this.onOil ? OIL_DRAG : COAST_DRAG) * fric * dt;
    const s2 = Math.max(0, this.speed - drag);
    if (this.speed > 0.01) { const k = s2 / this.speed; this.vx *= k; this.vy *= k; }
    if (this.braking && this.speed > 0.01) {
      const s3 = Math.max(0, this.speed - BRAKE_DECEL * dt);
      const k = s3 / this.speed; this.vx *= k; this.vy *= k;
      this.wobble = clamp(this.wobble - dt * 0.9, 0, 1); // braking steadies the load
    }
    if (this.speed > MAX_SPEED) {
      const k = MAX_SPEED / this.speed; this.vx *= k; this.vy *= k;
    }

    // Wobble settles on its own when you run straight and true.
    if (steerInput === 0) this.wobble = clamp(this.wobble - dt * 0.55, 0, 1);

    // Hop: brief, fixed arc; steering and pedal are dead in the air.
    if (this.hopT > 0) this.hopT -= dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.crashFlash > 0) this.crashFlash -= dt;
  }

  tryHop() {
    if (this.hopT <= 0 && this.speed > 60) {
      this.hopT = HOP_TIME;
      this.wobble = clamp(this.wobble + 0.12, 0, 1); // landings are never graceful
      return true;
    }
    return false;
  }

  // A wall or prop stopped us: bounce off, lose speed, take the wobble.
  registerCrash(strength) {
    const keep = clamp(1 - 0.45 * strength, 0.25, 0.8);
    this.vx *= -keep * 0.4; this.vy *= -keep * 0.4;
    this.wobble = clamp(this.wobble + 0.34 * strength, 0, 1);
    this.crashFlash = 0.25;
  }

  // Height of the hop arc, 0..1, for the renderer.
  hopHeight() {
    if (this.hopT <= 0) return 0;
    const t = 1 - this.hopT / HOP_TIME;
    return Math.sin(t * Math.PI);
  }
}
