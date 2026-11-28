// farmer-ai.js — the farmer: he chases, he searches, he cuts corners.
//
// He is fair by construction: he only knows where the turkey is when he can
// actually see it (range + line of sight, and never through a flour cloud).
// Lose his sight and he runs to the last place he saw you, looks around, then
// gives the stage a slow patrol. When you make a loud dash for the exit he
// heads for the doorway to cut you off — the intercept — but he commits to it,
// so a feint the other way genuinely beats him.
//
// Speed: slower than a flat-out trolley, faster than a careful one, and he
// turns tighter than the cart. Pressure comes from geometry, not magic speed.

import { clamp, dist, lineOfSight } from './collisions.js';

export const FARMER_R = 24;
const SEE_RANGE = 460;
const SPEED_CHASE = 252;
const SPEED_SEARCH = 196;
const SPEED_INTERCEPT = 262;
const SPEED_PATROL = 120;
export const GRAB_RANGE = 44;    // he has you
export const REACH_RANGE = 96;   // his hand is out — warning zone

export class Farmer {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.heading = 0;
    this.mode = 'chase';           // chase | search | intercept | patrol | stunned
    this.lastSeen = null;          // {x, y, t}
    this.loseT = 0;                // time since he last saw the turkey
    this.searchT = 0;              // time spent looking around the last-seen point
    this.stunT = 0;                // slipped on a dropped dish / oil
    this.walkPhase = 0;
    this.reaching = false;
    this.sawYou = false;           // feedback flag for the UI ("SPOTTED!")
    this.patrolIdx = 0;
    this.delayT = 0;               // head start: he bursts in when this runs out
    this.entered = true;           // set false while delayed, for the banner
  }

  get speedNow() {
    if (this.mode === 'chase') return SPEED_CHASE;
    if (this.mode === 'intercept') return SPEED_INTERCEPT;
    if (this.mode === 'search') return SPEED_SEARCH;
    if (this.mode === 'patrol') return SPEED_PATROL;
    return 0;
  }

  stun(seconds) {
    this.mode = 'stunned';
    this.stunT = Math.max(this.stunT, seconds);
  }

  update(dt, cart, solids, exit, time) {
    if (this.delayT > 0) {
      this.delayT -= dt;
      if (this.delayT <= 0) this.entered = true;
      return;
    }
    if (this.stunT > 0) {
      this.stunT -= dt;
      this.walkPhase += dt * 2;
      if (this.stunT <= 0) this.mode = this.lastSeen ? 'search' : 'patrol';
      return;
    }

    const d = dist(this.x, this.y, cart.x, cart.y);
    const visible = d < SEE_RANGE && lineOfSight(this.x, this.y, cart.x, cart.y, solids) && !cart.hiddenByFlour;

    if (visible) {
      if (!this.sawYou && this.mode !== 'chase') this.sawYou = true;
      this.lastSeen = { x: cart.x, y: cart.y, t: time };
      this.loseT = 0;
      // Intercept when the turkey commits to the exit half of the room and is
      // moving toward it; otherwise run the turkey down directly.
      const toExit = dist(cart.x, cart.y, exit.x + exit.w / 2, exit.y + exit.h / 2);
      const myToExit = dist(this.x, this.y, exit.x + exit.w / 2, exit.y + exit.h / 2);
      const headingToExit = Math.cos(cart.heading) * (exit.x - cart.x) + Math.sin(cart.heading) * (exit.y - cart.y) > 0;
      if (toExit < 430 && headingToExit && myToExit < toExit + 160) this.mode = 'intercept';
      else this.mode = 'chase';
    } else {
      this.loseT += dt;
      if (this.mode === 'chase' || this.mode === 'intercept') {
        this.mode = this.lastSeen ? 'search' : 'patrol';
        this.searchT = 0;
      }
    }

    let target = null;
    if (this.mode === 'chase') {
      // Aim a little ahead of the cart — he is cutting the corner, not following it.
      const lead = clamp(d / SPEED_CHASE, 0, 0.55);
      target = { x: cart.x + cart.vx * lead, y: cart.y + cart.vy * lead };
    } else if (this.mode === 'intercept') {
      target = { x: exit.x + exit.w / 2, y: exit.y + exit.h / 2 };
      if (d < REACH_RANGE * 1.4) this.mode = 'chase';
    } else if (this.mode === 'search' && this.lastSeen) {
      target = this.lastSeen;
      if (dist(this.x, this.y, target.x, target.y) < 30) {
        this.searchT += dt;
        // Look around: slow rotation, no movement — a real chance to slip away.
        this.heading += dt * 1.7;
        if (this.searchT > 2.6) { this.mode = 'patrol'; this.lastSeen = null; }
        return;
      }
    } else if (this.mode === 'patrol') {
      const pts = [
        { x: exit.x + exit.w / 2, y: exit.y + exit.h / 2 },
        { x: 880, y: 495 }, { x: 300, y: 300 }, { x: 300, y: 700 },
      ];
      target = pts[this.patrolIdx % pts.length];
      if (dist(this.x, this.y, target.x, target.y) < 40) this.patrolIdx++;
    }

    if (target) {
      const ang = Math.atan2(target.y - this.y, target.x - this.x);
      let diff = ang - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += clamp(diff, -3.4 * dt, 3.4 * dt);
      const sp = this.speedNow;
      this.x += Math.cos(this.heading) * sp * dt;
      this.y += Math.sin(this.heading) * sp * dt;
      this.walkPhase += dt * (4 + sp * 0.03);
    }

    this.reaching = d < REACH_RANGE && visible;
  }
}
