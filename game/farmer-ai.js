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
//
// Navigation: he pathfinds to his intent point over a coarse grid (A* over
// cells whose centres clear every solid by his own radius), re-planning a few
// times a second and whenever the goal moves. He never teleports and never
// crosses a wall — and the goal is only ever a point he is fairly allowed:
// the turkey he can see, or the last place he saw it.

import { clamp, dist, lineOfSight, pointInBox } from './collisions.js';

const CELL = 36;

// A* over the stage grid. Returns a list of waypoints (cell centres) from
// `from` to `to`, or [] when the straight line is already clear / no path.
export function findPath(solids, worldW, worldH, from, to) {
  if (lineOfSight(from.x, from.y, to.x, to.y, solids)) return [];
  const gw = Math.ceil(worldW / CELL), gh = Math.ceil(worldH / CELL);
  const inflated = solids.map((b) => ({
    x: b.x - FARMER_R - 2, y: b.y - FARMER_R - 2,
    w: b.w + (FARMER_R + 2) * 2, h: b.h + (FARMER_R + 2) * 2,
  }));
  const walkable = new Uint8Array(gw * gh).fill(1);
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
      for (const b of inflated) {
        if (pointInBox(cx, cy, b)) { walkable[gy * gw + gx] = 0; break; }
      }
    }
  }
  const cellOf = (p) => ({
    x: clamp(Math.floor(p.x / CELL), 0, gw - 1),
    y: clamp(Math.floor(p.y / CELL), 0, gh - 1),
  });
  const start = cellOf(from), goal = cellOf(to);
  walkable[start.y * gw + start.x] = 1;
  if (!walkable[goal.y * gw + goal.x]) {
    // Spiral out to the nearest walkable cell for the goal.
    let found = null;
    for (let r = 1; r <= 3 && !found; r++) {
      for (let dy = -r; dy <= r && !found; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = goal.x + dx, ny = goal.y + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          if (walkable[ny * gw + nx]) { found = { x: nx, y: ny }; break; }
        }
      }
    }
    if (!found) return [];
    goal.x = found.x; goal.y = found.y;
  }
  const key = (x, y) => y * gw + x;
  const open = new Map();
  const came = new Map();
  const gScore = new Map([[key(start.x, start.y), 0]]);
  const h = (x, y) => (Math.abs(x - goal.x) + Math.abs(y - goal.y)) * CELL;
  open.set(key(start.x, start.y), h(start.x, start.y));
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];
  let endKey = null;
  while (open.size) {
    let curKey = null, curF = Infinity;
    for (const [k, f] of open) if (f < curF) { curF = f; curKey = k; }
    open.delete(curKey);
    const cx = curKey % gw, cy = Math.floor(curKey / gw);
    if (cx === goal.x && cy === goal.y) { endKey = curKey; break; }
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      if (!walkable[key(nx, ny)]) continue;
      if (dx !== 0 && dy !== 0 && (!walkable[key(cx + dx, cy)] || !walkable[key(cx, cy + dy)])) continue; // no corner cutting
      const nk = key(nx, ny);
      const ng = (gScore.get(curKey) ?? Infinity) + cost * CELL;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng);
        came.set(nk, curKey);
        open.set(nk, ng + h(nx, ny));
      }
    }
  }
  if (endKey === null) return [];
  const cells = [];
  let k = endKey;
  while (k !== undefined) {
    cells.push({ x: (k % gw) * CELL + CELL / 2, y: Math.floor(k / gw) * CELL + CELL / 2 });
    k = came.get(k);
  }
  cells.reverse();
  cells.shift(); // the cell he is standing in
  // Finish exactly on the goal point, not just its cell centre.
  cells.push({ x: to.x, y: to.y });
  return cells;
}

// Distance from a point to a segment — used for flour clouds blocking sight.
function segmentPointDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = clamp(t, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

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
    this.path = [];                // current A* waypoints toward the intent
    this.pathGoal = null;          // the intent point the path was built for
    this.pathT = 0;                // replan cadence timer
    this.stuckT = 0;               // progress watchdog timer
    this.sampleX = x; this.sampleY = y;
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

  update(dt, cart, solids, exit, time, clouds = [], world = { w: 1760, h: 990 }) {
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
    // Sight is blocked by walls — and by a flour cloud anywhere along the
    // line between his eyes and the turkey, not only around the turkey.
    const flourBlocks = clouds.some((c) => segmentPointDist(c.x, c.y, this.x, this.y, cart.x, cart.y) < c.r * 0.85);
    const visible = d < SEE_RANGE && lineOfSight(this.x, this.y, cart.x, cart.y, solids) && !cart.hiddenByFlour && !flourBlocks;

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
      // Follow the A* path to the intent point; replan on a cadence, when
      // the goal has moved, or when the watchdog smells a standstill.
      this.pathT -= dt;
      const goalMoved = !this.pathGoal || dist(target.x, target.y, this.pathGoal.x, this.pathGoal.y) > 70;
      if (goalMoved || this.pathT <= 0) {
        this.path = findPath(solids, world.w, world.h, this, target);
        this.pathGoal = { x: target.x, y: target.y };
        this.pathT = 0.5;
      }
      while (this.path.length && dist(this.x, this.y, this.path[0].x, this.path[0].y) < 20) this.path.shift();
      const steer = this.path.length ? this.path[0] : target;
      const ang = Math.atan2(steer.y - this.y, steer.x - this.x);
      let diff = ang - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += clamp(diff, -3.4 * dt, 3.4 * dt);
      const sp = this.speedNow;
      this.x += Math.cos(this.heading) * sp * dt;
      this.y += Math.sin(this.heading) * sp * dt;
      this.walkPhase += dt * (4 + sp * 0.03);

      // Stuck watchdog: trying to move but barely moving — drop the path
      // and replan from here on the next frame.
      this.stuckT += dt;
      if (this.stuckT > 0.7) {
        const moved = dist(this.x, this.y, this.sampleX, this.sampleY);
        if (moved < 10 && sp > 0) { this.path = []; this.pathT = 0; }
        this.stuckT = 0;
        this.sampleX = this.x; this.sampleY = this.y;
      }
    }

    this.reaching = d < REACH_RANGE && visible;
  }
}
