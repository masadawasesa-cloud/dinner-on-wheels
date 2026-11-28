// renderer.js — all drawing. Code-drawn art only: no image files, no requests.
//
// The look: a warm autumn palette (pumpkin orange, straw yellow, wood brown,
// cranberry red, blue-purple shadow) held across the farmyard, the shed, the
// kitchen's steel and tile, and the front hall. Floors are pre-rendered once
// per stage to an offscreen canvas in three texture layers — broad value
// patches, mid speckle, fine strokes — so no surface ever reads as flat fill.

import { makeRng } from './collisions.js';
import { VIEW_W, VIEW_H } from './stages.js';

export const PAL = {
  pumpkin: '#e07b2a', straw: '#e8b64c', wood: '#8a5a33', woodDark: '#6b4226',
  cranberry: '#b03046', shadow: '#3d3a5c', cream: '#f6ead2', ink: '#2e2118',
  leaf: '#7a8c3f', steel: '#9fb2bd', steelDark: '#5f7280',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function shadowEllipse(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,25,50,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- floors (pre-rendered per stage) ----------

const floorCache = new Map();

export function getFloor(stage) {
  if (floorCache.has(stage.id)) return floorCache.get(stage.id);
  const c = document.createElement('canvas');
  c.width = stage.w; c.height = stage.h;
  const g = c.getContext('2d');
  const rng = makeRng(stage.id.length * 7919 + 13);

  if (stage.id === 'farmyard') paintFarmyard(g, stage, rng);
  else if (stage.id === 'shed') paintWood(g, stage, rng, '#9a6b3d', '#7d552e');
  else if (stage.id === 'kitchen') paintTiles(g, stage, rng);
  else paintWood(g, stage, rng, '#a4713f', '#875c31');

  // Ground decals from the stage data (dirt, rug, oil base).
  for (const gr of stage.grounds) {
    if (gr.kind === 'dirt') {
      // A worn patch: overlapping soft ellipses, never a hard-edged rectangle.
      for (let i = 0; i < 16; i++) {
        g.fillStyle = 'rgba(146,104,58,0.30)';
        g.beginPath();
        g.ellipse(gr.x + gr.w * (0.15 + rng() * 0.7), gr.y + gr.h * (0.15 + rng() * 0.7), gr.w * (0.16 + rng() * 0.2), gr.h * (0.16 + rng() * 0.2), rng() * 3, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < gr.w * gr.h / 2600; i++) {
        g.fillStyle = `rgba(${110 + rng() * 40 | 0},${76 + rng() * 26 | 0},40,0.25)`;
        g.beginPath(); g.ellipse(gr.x + rng() * gr.w, gr.y + rng() * gr.h, 3 + rng() * 7, 2 + rng() * 4, rng() * 3, 0, Math.PI * 2); g.fill();
      }
    } else if (gr.kind === 'rug') {
      g.fillStyle = PAL.cranberry;
      rr(g, gr.x, gr.y, gr.w, gr.h, 10); g.fill();
      g.strokeStyle = PAL.straw; g.lineWidth = 5;
      rr(g, gr.x + 12, gr.y + 12, gr.w - 24, gr.h - 24, 8); g.stroke();
      g.strokeStyle = 'rgba(246,234,210,0.5)'; g.lineWidth = 2;
      rr(g, gr.x + 24, gr.y + 24, gr.w - 48, gr.h - 48, 6); g.stroke();
    } else if (gr.kind === 'oil') {
      // A spill, not a slab: dark ellipses blurred into one wet patch.
      g.save();
      g.filter = 'blur(7px)';
      for (let i = 0; i < 7; i++) {
        g.fillStyle = 'rgba(38,34,54,0.34)';
        g.beginPath();
        g.ellipse(gr.x + gr.w * (0.2 + rng() * 0.6), gr.y + gr.h * (0.2 + rng() * 0.6), gr.w * (0.13 + rng() * 0.16), gr.h * (0.13 + rng() * 0.16), rng() * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(170,190,230,${0.06 + rng() * 0.12})`;
        g.beginPath(); g.ellipse(gr.x + rng() * gr.w, gr.y + rng() * gr.h, 14 + rng() * 34, 6 + rng() * 12, rng() * 3, 0, Math.PI * 2); g.fill();
      }
    }
  }
  floorCache.set(stage.id, c);
  return c;
}

function speckle(g, w, h, rng, n, colors, s0, s1) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(rng() * colors.length) | 0];
    g.globalAlpha = 0.10 + rng() * 0.16;
    g.beginPath();
    g.ellipse(rng() * w, rng() * h, s0 + rng() * (s1 - s0), (s0 + rng() * (s1 - s0)) * 0.6, rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function paintFarmyard(g, stage, rng) {
  g.fillStyle = '#b98d4f'; g.fillRect(0, 0, stage.w, stage.h);
  speckle(g, stage.w, stage.h, rng, 240, ['#a37c40', '#cfa65c', '#9c743a'], 18, 60);
  speckle(g, stage.w, stage.h, rng, 900, ['#8a6533', '#d9b96e', '#77572c'], 2, 6);
  // Straw strokes.
  g.strokeStyle = 'rgba(232,182,76,0.5)'; g.lineWidth = 2;
  for (let i = 0; i < 420; i++) {
    const x = rng() * stage.w, y = rng() * stage.h, a = rng() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke();
  }
  // Grass tufts around the edges: fanned blades from one base, jagged tips.
  for (let i = 0; i < 240; i++) {
    const edge = rng();
    const x = edge < 0.5 ? rng() * stage.w : (rng() < 0.5 ? 30 + rng() * 40 : stage.w - 70 + rng() * 40);
    const y = edge < 0.5 ? (rng() < 0.5 ? 30 + rng() * 40 : stage.h - 70 + rng() * 40) : rng() * stage.h;
    drawTuft(g, x, y, 0.7 + rng() * 0.7, rng);
  }
}

export function drawTuft(g, x, y, s, rng) {
  const blades = 7 + (rng() * 5 | 0);
  for (let i = 0; i < blades; i++) {
    const t = i / (blades - 1) - 0.5;
    const h = (16 - Math.abs(t) * 7) * s;
    const lean = t * 12 * s;
    const hue = 68 + rng() * 22;
    g.strokeStyle = `hsl(${hue},42%,${26 + rng() * 14}%)`;
    g.lineWidth = 2.2 * s;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h);
    g.stroke();
  }
}

function paintWood(g, stage, rng, base, dark) {
  g.fillStyle = base; g.fillRect(0, 0, stage.w, stage.h);
  const plank = 46;
  for (let y = 0; y < stage.h; y += plank) {
    g.fillStyle = (y / plank) % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)';
    g.fillRect(0, y, stage.w, plank);
    g.fillStyle = dark; g.fillRect(0, y, stage.w, 3);
    // Grain strokes.
    g.strokeStyle = 'rgba(70,45,20,0.18)'; g.lineWidth = 1.4;
    for (let i = 0; i < 22; i++) {
      const gx = rng() * stage.w, gy = y + 6 + rng() * (plank - 12);
      g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + 30 + rng() * 60, gy + (rng() - 0.5) * 3); g.stroke();
    }
  }
  speckle(g, stage.w, stage.h, rng, 200, ['#00000022', '#ffffff22'], 8, 26);
}

function paintTiles(g, stage, rng) {
  g.fillStyle = '#cfd6cf'; g.fillRect(0, 0, stage.w, stage.h);
  const t = 62;
  for (let y = 0; y < stage.h / t; y++) {
    for (let x = 0; x < stage.w / t; x++) {
      const odd = (x + y) % 2;
      g.fillStyle = odd ? '#bccbc4' : '#d9ded2';
      g.fillRect(x * t + 2, y * t + 2, t - 4, t - 4);
      if (rng() < 0.10) { g.fillStyle = 'rgba(224,123,42,0.16)'; g.fillRect(x * t + 2, y * t + 2, t - 4, t - 4); }
    }
  }
  speckle(g, stage.w, stage.h, rng, 260, ['#8fa39a', '#e8e4d2'], 2, 5);
}

// ---------- world objects ----------

function drawBoxProp(g, b) {
  const { x, y, w, h } = b;
  shadowEllipse(g, x + w / 2, y + h - 2, w * 0.55, 8);
  switch (b.kind) {
    case 'fence': {
      g.fillStyle = PAL.wood; g.fillRect(x, y, w, h);
      g.fillStyle = PAL.woodDark;
      const step = 44;
      if (w > h) { for (let px = x + 8; px < x + w; px += step) g.fillRect(px, y - 4, 7, h + 8); g.fillRect(x, y + h * 0.3, w, 5); g.fillRect(x, y + h * 0.68, w, 5); }
      else { for (let py = y + 8; py < y + h; py += step) g.fillRect(x - 4, py, w + 8, 7); g.fillRect(x + w * 0.3, y, 5, h); g.fillRect(x + w * 0.68, y, 5, h); }
      break;
    }
    case 'wall': {
      g.fillStyle = '#cdbb9d'; g.fillRect(x, y, w, h);
      g.fillStyle = PAL.wood; g.fillRect(x, y + h - 8, w, 8);
      g.fillStyle = 'rgba(0,0,0,0.10)';
      for (let px = x + 26; px < x + w; px += 52) g.fillRect(px, y + 4, 2, h - 14);
      break;
    }
    case 'shelf': {
      g.fillStyle = PAL.woodDark; g.fillRect(x, y, w, h);
      g.fillStyle = PAL.wood; g.fillRect(x + 3, y + 3, w - 6, h - 6);
      const rng = makeRng(x * 3 + y);
      const n = Math.max(2, (Math.max(w, h) / 34) | 0);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const jx = w > h ? x + t * w : x + w / 2;
        const jy = w > h ? y + h / 2 : y + t * h;
        g.fillStyle = ['#b03046', '#e8b64c', '#7a8c3f', '#9fb2bd'][(rng() * 4) | 0];
        g.beginPath(); g.arc(jx, jy, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(jx - 5, jy - 10, 10, 4);
      }
      break;
    }
    case 'counter': {
      g.fillStyle = PAL.steelDark; g.fillRect(x, y, w, h);
      g.fillStyle = PAL.steel; g.fillRect(x + 3, y + 3, w - 6, h - 6);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, y + 3, w - 6, 5);
      break;
    }
    case 'crate': {
      g.fillStyle = PAL.wood; g.fillRect(x, y, w, h);
      g.strokeStyle = PAL.woodDark; g.lineWidth = 4; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
      g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + w - 4, y + h - 4); g.moveTo(x + w - 4, y + 4); g.lineTo(x + 4, y + h - 4); g.stroke();
      break;
    }
    case 'hay': {
      g.fillStyle = PAL.straw; rr(g, x, y, w, h, 12); g.fill();
      g.strokeStyle = '#c1913a'; g.lineWidth = 3;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (w / 4) * i, y + 4); g.lineTo(x + (w / 4) * i, y + h - 4); g.stroke(); }
      g.strokeStyle = 'rgba(120,84,30,0.5)'; g.lineWidth = 1.4;
      const rng = makeRng(x + y * 7);
      for (let i = 0; i < 14; i++) { const sx = x + rng() * w, sy = y + rng() * h; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8, sy + 2); g.stroke(); }
      break;
    }
    case 'table': {
      g.fillStyle = '#e8e0cc'; rr(g, x, y, w, h, 8); g.fill();
      g.strokeStyle = PAL.woodDark; g.lineWidth = 3; rr(g, x, y, w, h, 8); g.stroke();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x + w * 0.3, y + h / 2, 10, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + w * 0.68, y + h / 2, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c8bfa8'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(x + w * 0.3, y + h / 2, 10, 0, Math.PI * 2); g.stroke();
      break;
    }
    case 'barrel': {
      g.fillStyle = PAL.wood; g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = PAL.woodDark; g.lineWidth = 4;
      g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 3, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.28, 0, Math.PI * 2); g.stroke();
      break;
    }
    case 'sack': {
      g.fillStyle = '#e6dbc2'; rr(g, x + 4, y + 6, w - 8, h - 8, 14); g.fill();
      g.strokeStyle = '#b8a67e'; g.lineWidth = 2.5; rr(g, x + 4, y + 6, w - 8, h - 8, 14); g.stroke();
      g.fillStyle = PAL.cranberry;
      g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center';
      g.fillText('FLOUR', x + w / 2, y + h / 2 + 4);
      break;
    }
    case 'pumpkin': {
      g.fillStyle = PAL.pumpkin;
      g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b85f1c'; g.lineWidth = 2.4;
      for (let i = -1; i <= 1; i++) {
        g.beginPath(); g.ellipse(x + w / 2 + i * w * 0.22, y + h / 2, w * 0.16, h / 2 - 4, 0, 0, Math.PI * 2); g.stroke();
      }
      g.fillStyle = '#5d7031'; g.fillRect(x + w / 2 - 3, y + 1, 6, 8);
      break;
    }
    case 'trough': {
      g.fillStyle = PAL.woodDark; rr(g, x, y, w, h, 8); g.fill();
      g.fillStyle = '#7fa8bd'; rr(g, x + 6, y + 6, w - 12, h - 12, 6); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.4)'; rr(g, x + 12, y + 9, w * 0.4, 5, 3); g.fill();
      break;
    }
    case 'cart2': {
      g.save();
      g.translate(x + w / 2, y + h / 2);
      g.fillStyle = PAL.steelDark; rr(g, -w / 2, -h / 2, w, h, 6); g.fill();
      g.fillStyle = PAL.steel; rr(g, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 5); g.fill();
      g.fillStyle = '#dfe6ea';
      g.beginPath(); g.arc(0, 0, 13, Math.PI, 0); g.fill();
      g.fillRect(-15, 0, 30, 4);
      g.restore();
      break;
    }
    default: {
      g.fillStyle = PAL.wood; g.fillRect(x, y, w, h);
    }
  }
}

// ---------- hazards and actors ----------

function drawExit(g, ex, time) {
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  const grad = g.createRadialGradient(ex.x + ex.w / 2, ex.y + ex.h / 2, 8, ex.x + ex.w / 2, ex.y + ex.h / 2, ex.w * 1.15);
  grad.addColorStop(0, `rgba(255,214,110,${0.55 * pulse})`);
  grad.addColorStop(1, 'rgba(255,214,110,0)');
  g.fillStyle = grad;
  g.fillRect(ex.x - ex.w * 0.7, ex.y - ex.h * 0.7, ex.w * 2.4, ex.h * 2.4);
  // Doorway: bright opening with light spilling out.
  g.fillStyle = '#4a3826'; g.fillRect(ex.x - 6, ex.y - 6, ex.w + 12, ex.h + 12);
  g.fillStyle = '#ffe9ad'; g.fillRect(ex.x, ex.y, ex.w, ex.h);
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.beginPath();
  g.moveTo(ex.x + 8, ex.y + ex.h); g.lineTo(ex.x + ex.w - 8, ex.y + ex.h);
  g.lineTo(ex.x + ex.w - 26, ex.y); g.lineTo(ex.x + 26, ex.y); g.closePath(); g.fill();
  // Sign board with the destination.
  g.fillStyle = PAL.cranberry;
  rr(g, ex.x - 14, ex.y - 40, ex.w + 28, 30, 6); g.fill();
  g.fillStyle = PAL.cream;
  g.font = 'bold 14px Georgia, serif'; g.textAlign = 'center';
  g.fillText(ex.label, ex.x + ex.w / 2, ex.y - 19);
  // Chevrons pointing in.
  g.strokeStyle = `rgba(176,48,70,${pulse})`; g.lineWidth = 4;
  for (let i = 0; i < 2; i++) {
    const cx = ex.x + ex.w / 2, cy = ex.y + ex.h / 2 + (i - 0.5) * 22;
    g.beginPath(); g.moveTo(cx - 12, cy - 7); g.lineTo(cx, cy + 3); g.lineTo(cx + 12, cy - 7); g.stroke();
  }
}

function drawOven(g, oven, time) {
  const { x, y, w, h } = oven;
  const phase = oven.phase;
  shadowEllipse(g, x + w / 2, y + h + 2, w * 0.55, 7);
  g.fillStyle = '#3c3a44'; rr(g, x, y, w, h, 8); g.fill();
  g.fillStyle = PAL.steelDark; rr(g, x + 5, y + 5, w - 10, 12, 5); g.fill();
  // The mouth: dark when idle, glowing on warning, alight on blast.
  const glow = phase === 'idle' ? 0.12 : phase === 'warn' ? 0.55 + Math.sin(time * 16) * 0.25 : 1;
  const mg = g.createRadialGradient(x + w / 2, y + h * 0.62, 3, x + w / 2, y + h * 0.62, w * 0.5);
  mg.addColorStop(0, `rgba(255,190,70,${glow})`);
  mg.addColorStop(0.6, `rgba(230,90,30,${glow * 0.8})`);
  mg.addColorStop(1, 'rgba(60,20,10,0.9)');
  g.fillStyle = mg;
  rr(g, x + 10, y + h * 0.34, w - 20, h * 0.5, 6); g.fill();
  g.fillStyle = PAL.cream;
  g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center';
  g.fillText('OVEN', x + w / 2, y + 14);
  // Blast: floor zone first (always drawn faintly), flames while blasting.
  const bb = oven.blastBox();
  g.fillStyle = phase === 'blast' ? 'rgba(255,110,30,0.30)' : phase === 'warn' ? 'rgba(255,110,30,0.16)' : 'rgba(255,110,30,0.07)';
  g.fillRect(bb.x, bb.y, bb.w, bb.h);
  g.strokeStyle = 'rgba(255,120,40,0.5)'; g.lineWidth = 2; g.setLineDash([8, 7]);
  g.strokeRect(bb.x, bb.y, bb.w, bb.h); g.setLineDash([]);
  if (phase === 'warn') {
    g.fillStyle = '#ffb03a';
    g.font = 'bold 17px Georgia, serif';
    g.fillText('!', x + w / 2, y - 8 + Math.sin(time * 10) * 2);
  }
  if (phase === 'blast') {
    const rng = makeRng((time * 12 | 0) + x);
    g.fillStyle = 'rgba(255,150,40,0.85)';
    const n = Math.max(bb.w, bb.h) / 26;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const fx = bb.x + (oven.dir === 'down' || oven.dir === 'up' ? t * bb.w : (oven.dir === 'right' ? rng() * bb.w : bb.w - rng() * bb.w));
      const fy = bb.y + (oven.dir === 'left' || oven.dir === 'right' ? t * bb.h : (oven.dir === 'down' ? rng() * bb.h : bb.h - rng() * bb.h));
      const s = 13 + rng() * 15;
      g.beginPath();
      g.moveTo(fx - s * 0.5, fy); g.lineTo(fx, fy - s); g.lineTo(fx + s * 0.5, fy);
      g.closePath(); g.fill();
    }
  }
}

function drawKnife(g, knife, time) {
  const p = knife.pos();
  // The track it rides.
  g.strokeStyle = 'rgba(46,33,24,0.35)'; g.lineWidth = 3; g.setLineDash([6, 6]);
  g.beginPath(); g.moveTo(knife.x1, knife.y1); g.lineTo(knife.x2, knife.y2); g.stroke();
  g.setLineDash([]);
  const dirx = Math.sign(knife.x2 - knife.x1) || 1;
  const moving = Math.sin(knife.u * Math.PI * 2) > 0 ? 1 : -1;
  shadowEllipse(g, p.x, p.y + 8, 22, 5);
  g.save();
  g.translate(p.x, p.y);
  g.scale(dirx * moving, 1);
  // Blade: long carving knife, steel with a cranberry handle.
  g.fillStyle = '#e8eef2';
  g.beginPath();
  g.moveTo(-26, 0); g.lineTo(8, -6); g.lineTo(26, -2); g.lineTo(26, 3); g.lineTo(6, 6);
  g.closePath(); g.fill();
  g.strokeStyle = PAL.steelDark; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = PAL.cranberry;
  rr(g, -38, -4.5, 13, 9, 4); g.fill();
  // Gleam that sweeps — the telegraph that it is live.
  const gl = (time * 60 + p.x) % 44;
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(-20 + gl, -4); g.lineTo(-14 + gl, 4); g.stroke();
  g.restore();
  g.fillStyle = PAL.cranberry;
  g.font = 'bold 10px Georgia, serif'; g.textAlign = 'center';
  g.fillText('CARVING KNIFE', p.x, p.y - 16);
}

function drawSwingDoor(g, door) {
  const { x, y, w, h } = door;
  g.fillStyle = 'rgba(46,33,24,0.18)';
  g.fillRect(x, y, w, h);
  g.save();
  g.translate(x + w / 2, y);
  g.rotate(door.angle * 0.9);
  g.fillStyle = PAL.wood;
  g.fillRect(-w / 2, 0, w, h * 0.96);
  g.fillStyle = PAL.woodDark;
  g.fillRect(-w / 2, h * 0.44, w, 6);
  g.fillStyle = PAL.straw;
  g.beginPath(); g.arc(0, h * 0.5, 4, 0, Math.PI * 2); g.fill();
  g.restore();
  if (!door.open) {
    g.fillStyle = PAL.cranberry;
    g.font = 'bold 10px Georgia, serif'; g.textAlign = 'center';
    g.fillText('SWING DOOR', x + w / 2, y - 8);
  }
}

// ---------- the turkey and its trolley ----------

export function drawCartTurkey(g, cart, dishes, time) {
  const hop = cart.hopHeight();
  const lift = hop * 26;
  shadowEllipse(g, cart.x, cart.y + 18, 40 - hop * 8, 10 - hop * 3);
  g.save();
  g.translate(cart.x, cart.y - lift);
  g.scale(1.34, 1.34); // the hero reads at thumbnail size or the game does not
  g.rotate(cart.heading);
  const wob = Math.sin(time * 30) * cart.wobble * 0.10;
  g.rotate(wob);

  // Wheels: front pair steers a touch with the heading change.
  g.fillStyle = '#2c2622';
  for (const [wx, wy] of [[-20, -20], [-20, 20], [20, -20], [20, 20]]) {
    g.beginPath(); g.arc(wx, wy, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8d99a4'; g.beginPath(); g.arc(wx, wy, 2.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2c2622';
  }
  // Trolley body: two steel shelves.
  g.fillStyle = PAL.steelDark; rr(g, -30, -22, 60, 44, 7); g.fill();
  g.fillStyle = PAL.steel; rr(g, -27, -19, 54, 38, 6); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-27, -19, 54, 5);
  // Handle at the back.
  g.strokeStyle = PAL.steelDark; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-30, -14); g.lineTo(-38, -14); g.moveTo(-30, 14); g.lineTo(-38, 14); g.stroke();

  // Dishes riding on top — they are what the wobble spills.
  if (dishes > 0) {
    g.fillStyle = '#dfe6ea';
    g.beginPath(); g.arc(2, 0, 14, Math.PI, 0); g.fill(); // cloche dome
    g.fillRect(-13, 0, 30, 3.5);
    g.fillStyle = PAL.straw; g.beginPath(); g.arc(2, -14, 3, 0, Math.PI * 2); g.fill();
  }
  if (dishes > 1) {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(-14, 11, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c8bfa8'; g.lineWidth = 1.2; g.stroke();
  }

  // Turkey legs: pedalling in circles when pushing, tucked up while coasting.
  const legSwing = cart.pedaling ? Math.sin(cart.pedalPhase) * 9 : 0;
  g.strokeStyle = '#e8a13c'; g.lineWidth = 4; g.lineCap = 'round';
  if (cart.pedaling) {
    g.beginPath(); g.moveTo(2, 8); g.lineTo(10 + legSwing, 20); g.stroke();
    g.beginPath(); g.moveTo(2, -8); g.lineTo(10 - legSwing, -20); g.stroke();
  } else {
    g.beginPath(); g.moveTo(2, 8); g.lineTo(14, 13); g.stroke();
    g.beginPath(); g.moveTo(2, -8); g.lineTo(14, -13); g.stroke();
  }

  // Tail fan at the back: five feathers, spread wider the faster he goes.
  const spread = 0.55 + Math.min(0.5, cart.speed / 700);
  for (let i = -2; i <= 2; i++) {
    const a = Math.PI + i * spread * 0.42;
    const fx = -16 + Math.cos(a) * 6, fy = Math.sin(a) * 6;
    g.save();
    g.translate(fx, fy); g.rotate(a);
    g.fillStyle = i % 2 ? '#a5662c' : '#8a4f22';
    g.beginPath(); g.ellipse(-13, 0, 15, 5.4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = PAL.pumpkin;
    g.beginPath(); g.ellipse(-24, 0, 5, 4.4, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Body.
  const bob = cart.pedaling ? Math.sin(cart.pedalPhase * 2) * 1.6 : Math.sin(time * 2.4) * 0.8;
  g.fillStyle = '#9c6630';
  g.beginPath(); g.ellipse(-2, bob, 21, 15.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b57a3a';
  g.beginPath(); g.ellipse(-2, bob - 2, 16, 11, 0, 0, Math.PI * 2); g.fill();
  // Wing, out for balance.
  g.fillStyle = '#8a5527';
  g.beginPath(); g.ellipse(-4, bob + 9, 12, 5.5, 0.5 + cart.wobble * 0.4, 0, Math.PI * 2); g.fill();

  // Neck and head at the front, looking where he is going.
  g.strokeStyle = '#a8a29a'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(12, bob - 4); g.quadraticCurveTo(20, bob - 10, 24, bob - 8); g.stroke();
  g.fillStyle = '#b8b2a6';
  g.beginPath(); g.arc(26, bob - 8, 7.6, 0, Math.PI * 2); g.fill();
  // Wattle and beak.
  g.fillStyle = PAL.cranberry;
  g.beginPath(); g.ellipse(29, bob - 3, 3, 5, 0.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f0a13c';
  g.beginPath(); g.moveTo(31, bob - 10); g.lineTo(40, bob - 7); g.lineTo(31, bob - 4.6); g.closePath(); g.fill();
  // Eye: wide when the farmer is close (the renderer sets cart.panic 0..1).
  g.fillStyle = '#221a12';
  const eyeR = 1.7 + (cart.panic || 0) * 0.9;
  g.beginPath(); g.arc(27, bob - 10, eyeR, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(27.7, bob - 10.7, 0.7, 0, Math.PI * 2); g.fill();

  if (cart.crashFlash > 0) {
    g.fillStyle = `rgba(255,60,40,${cart.crashFlash * 1.6})`;
    g.beginPath(); g.ellipse(-2, bob, 24, 18, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  // Wobble warning: the load visibly shakes before it spills.
  if (cart.wobble > 0.62 && dishes > 0) {
    g.fillStyle = PAL.cranberry;
    g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center';
    g.fillText('!', cart.x + Math.sin(time * 34) * 3, cart.y - 46 - lift);
  }
}

// ---------- the farmer ----------

export function drawFarmer(g, farmer, time) {
  shadowEllipse(g, farmer.x, farmer.y + 17, 28, 9);
  g.save();
  g.translate(farmer.x, farmer.y);
  g.scale(1.3, 1.3);
  g.rotate(farmer.heading);
  const bob = Math.sin(farmer.walkPhase * 2) * 1.8;
  const legSwing = Math.sin(farmer.walkPhase) * 8;
  // Legs in boots.
  g.strokeStyle = '#4a3826'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-2, 6); g.lineTo(-4 + legSwing, 16); g.stroke();
  g.beginPath(); g.moveTo(-2, -6); g.lineTo(-4 - legSwing, -16); g.stroke();
  // Body: checked shirt and overalls.
  g.fillStyle = '#31527a';
  g.beginPath(); g.ellipse(0, bob, 17, 14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b03046';
  g.beginPath(); g.ellipse(2, bob, 12.5, 10, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.4;
  for (let i = -1; i <= 1; i++) {
    g.beginPath(); g.moveTo(2 - 10, bob + i * 6); g.lineTo(2 + 10, bob + i * 6); g.stroke();
    g.beginPath(); g.moveTo(2 + i * 6, bob - 9); g.lineTo(2 + i * 6, bob + 9); g.stroke();
  }
  // Arms: swinging at his sides, or BOTH reaching for the turkey.
  g.strokeStyle = '#d9a06a'; g.lineWidth = 6;
  if (farmer.reaching) {
    const grab = Math.sin(time * 18) * 3;
    g.beginPath(); g.moveTo(8, -8); g.lineTo(26, -10 - grab); g.stroke();
    g.beginPath(); g.moveTo(8, 8); g.lineTo(26, 10 + grab); g.stroke();
    g.fillStyle = '#d9a06a';
    g.beginPath(); g.arc(28, -11 - grab, 4.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(28, 11 + grab, 4.4, 0, Math.PI * 2); g.fill();
  } else {
    const sw = Math.sin(farmer.walkPhase) * 6;
    g.beginPath(); g.moveTo(4, -11); g.lineTo(10 + sw, -17); g.stroke();
    g.beginPath(); g.moveTo(4, 11); g.lineTo(10 - sw, 17); g.stroke();
  }
  // Head with a straw hat.
  g.fillStyle = '#d9a06a';
  g.beginPath(); g.arc(6, bob, 8.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAL.straw;
  g.beginPath(); g.ellipse(6, bob, 13.5, 10.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d9a444';
  g.beginPath(); g.arc(6, bob, 7.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAL.cranberry; g.fillRect(0, bob - 2.4, 12, 3.4);
  g.restore();

  if (farmer.mode === 'search') {
    g.fillStyle = PAL.ink;
    g.font = 'bold 17px Georgia, serif'; g.textAlign = 'center';
    g.fillText('?', farmer.x, farmer.y - 34 + Math.sin(time * 3) * 2);
  }
  if (farmer.stunT > 0) {
    g.fillStyle = PAL.straw;
    g.font = 'bold 14px Georgia, serif'; g.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = time * 5 + (i * Math.PI * 2) / 3;
      g.fillText('✦', farmer.x + Math.cos(a) * 16, farmer.y - 26 + Math.sin(a) * 5);
    }
  }
  if (farmer.reaching) {
    g.fillStyle = PAL.cranberry;
    g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center';
    g.fillText('ALMOST GOT YOU!', farmer.x, farmer.y - 48);
  }
}

// ---------- the whole world ----------

export function drawWorld(g, game) {
  const { stage, cart, farmer, effects, time } = game;
  const camX = Math.max(0, Math.min(stage.w - VIEW_W, cart.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(stage.h - VIEW_H, cart.y - VIEW_H / 2));
  game.camX = camX; game.camY = camY;

  g.save();
  g.translate(-camX, -camY);
  g.drawImage(getFloor(stage), 0, 0);

  // Exit first (it glows under everything else).
  drawExit(g, stage.exit, time);

  // Hazards' floor telegraphs, then the props themselves.
  for (const o of game.ovens) drawOven(g, o, time);
  for (const b of stage.walls) drawBoxProp(g, b);
  for (const b of stage.props) if (!b.burst) drawBoxProp(g, b);
  for (const d of game.doors) drawSwingDoor(g, d);
  for (const k of game.knives) drawKnife(g, k, time);

  // Dropped dishes waiting to trip the farmer.
  for (const d of effects.dishes) {
    g.fillStyle = '#f4f6f7';
    g.beginPath(); g.arc(d.x, d.y, 9, 0, Math.PI * 2); g.fill();
    g.strokeStyle = PAL.cranberry; g.lineWidth = 2;
    g.beginPath(); g.moveTo(d.x - 7, d.y - 5); g.lineTo(d.x + 6, d.y + 6); g.stroke();
  }

  if (farmer.delayT <= 0) drawFarmer(g, farmer, time);
  drawCartTurkey(g, cart, game.dishes, time);

  // Particles.
  for (const s of effects.sparks) {
    const a = 1 - s.t / s.life;
    if (s.kind === 'feather') {
      g.fillStyle = `rgba(246,234,210,${a})`;
      g.beginPath(); g.ellipse(s.x, s.y, 5, 2.6, s.t * 3, 0, Math.PI * 2); g.fill();
    } else if (s.kind === 'shard') {
      g.fillStyle = `rgba(230,238,242,${a})`;
      g.fillRect(s.x - 2, s.y - 2, 4, 4);
    } else {
      g.fillStyle = `rgba(214,196,160,${a * 0.7})`;
      g.beginPath(); g.arc(s.x, s.y, 3.4, 0, Math.PI * 2); g.fill();
    }
  }
  // Flour clouds (drawn over actors — they are the point of the tool).
  for (const c of effects.clouds) {
    const a = 0.55 * (1 - c.t / c.life);
    const grad = g.createRadialGradient(c.x, c.y, 6, c.x, c.y, c.r);
    grad.addColorStop(0, `rgba(250,246,235,${a})`);
    grad.addColorStop(1, 'rgba(250,246,235,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(c.x, c.y, c.r, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  // Lamp pools and a soft vignette, in screen space.
  if (stage.id === 'kitchen') {
    for (const [lx, ly] of [[500, 300], [1250, 620]]) {
      const sx = lx - camX, sy = ly - camY;
      const grad = g.createRadialGradient(sx, sy, 10, sx, sy, 300);
      grad.addColorStop(0, 'rgba(255,196,90,0.13)');
      grad.addColorStop(1, 'rgba(255,196,90,0)');
      g.fillStyle = grad; g.fillRect(sx - 300, sy - 300, 600, 600);
    }
  }
  const vg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.86);
  vg.addColorStop(0, 'rgba(30,24,54,0)');
  vg.addColorStop(1, 'rgba(30,24,54,0.30)');
  g.fillStyle = vg; g.fillRect(0, 0, VIEW_W, VIEW_H);

  // Flour dust on the screen edges after a burst — you taste the escape too.
  if (effects.flourOnScreen(cart)) {
    g.fillStyle = 'rgba(250,246,235,0.20)';
    g.fillRect(0, 0, VIEW_W, 26); g.fillRect(0, VIEW_H - 26, VIEW_W, 26);
    g.fillRect(0, 0, 26, VIEW_H); g.fillRect(VIEW_W - 26, 0, 26, VIEW_H);
  }
}
