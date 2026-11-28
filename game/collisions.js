// collisions.js — small geometry kit shared by the cart, the farmer and the hazards.
// Circles against axis-aligned boxes, with a forgiving push-out so nothing ever sticks.

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

export function pointInBox(px, py, b) {
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}

// Push a circle out of every box it overlaps. Returns true if any contact happened.
// The push is along the smallest exit axis, and the caller's velocity is damped by
// the caller — this function only fixes position, so corners can never trap anyone.
export function resolveCircleBoxes(p, r, boxes) {
  let hit = false;
  for (const b of boxes) {
    const nx = clamp(p.x, b.x, b.x + b.w);
    const ny = clamp(p.y, b.y, b.y + b.h);
    let dx = p.x - nx;
    let dy = p.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 > r * r) continue;
    hit = true;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2);
      p.x = nx + (dx / d) * r;
      p.y = ny + (dy / d) * r;
    } else {
      // Centre is inside the box: leave by the nearest face.
      const left = p.x - b.x, right = b.x + b.w - p.x;
      const top = p.y - b.y, bottom = b.y + b.h - p.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) p.x = b.x - r;
      else if (m === right) p.x = b.x + b.w + r;
      else if (m === top) p.y = b.y - r;
      else p.y = b.y + b.h + r;
    }
  }
  return hit;
}

// Line of sight: true when the segment a->b crosses no box.
export function lineOfSight(ax, ay, bx, by, boxes) {
  for (const b of boxes) {
    if (segmentHitsBox(ax, ay, bx, by, b)) return false;
  }
  return true;
}

export function segmentHitsBox(x1, y1, x2, y2, b) {
  // Slab test against the box.
  const dx = x2 - x1, dy = y2 - y1;
  let t0 = 0, t1 = 1;
  if (Math.abs(dx) < 1e-9) {
    if (x1 < b.x || x1 > b.x + b.w) return false;
  } else {
    let ta = (b.x - x1) / dx, tb = (b.x + b.w - x1) / dx;
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  if (Math.abs(dy) < 1e-9) {
    if (y1 < b.y || y1 > b.y + b.h) return false;
  } else {
    let ta = (b.y - y1) / dy, tb = (b.y + b.h - y1) / dy;
    if (ta > tb) { const t = ta; ta = tb; tb = t; }
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}

// Seeded RNG so staged screenshots and stage dressing are deterministic.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
