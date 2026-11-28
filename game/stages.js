// stages.js — the four escape stages of Dinner on Wheels, as data.
//
// Every stage is one room of the farm, drawn top-down. Layouts are hand-authored:
// walls and furniture are axis-aligned boxes, hazards carry their own timing, and
// each stage offers a short risky way and a long safe way to the exit door.
// Coordinates are world pixels; the camera viewport is 1280x720.
//
// Box kinds (drawn by renderer.js, collided by collisions.js):
//   wall, fence, crate, hay, table, counter, shelf, barrel, doorframe
// Prop kinds (collide): sack (flour — bursts), cart2 (a parked serving trolley)
// Ground kinds (no collide): oil (low friction), rug, tiles, dirt patch

export const VIEW_W = 1280;
export const VIEW_H = 720;

function box(x, y, w, h, kind) { return { x, y, w, h, kind }; }

export const STAGES = [
  {
    id: 'farmyard',
    name: 'STAGE 1 · THE FARMYARD',
    sub: 'Learn the trolley: push, steer, brake.',
    w: 1760, h: 990,
    start: { x: 150, y: 800, heading: -0.5 },
    farmerStart: { x: 90, y: 110 },
    farmerDelay: 2.0,
    exit: { x: 1620, y: 60, w: 110, h: 84, label: 'TO THE FARMHOUSE' },
    walls: [
      box(0, 0, 1760, 28, 'fence'), box(0, 962, 1760, 28, 'fence'),
      box(0, 0, 28, 990, 'fence'), box(1732, 0, 28, 990, 'fence'),
      box(420, 300, 26, 380, 'fence'), box(420, 300, 320, 26, 'fence'),
      box(880, 620, 26, 342, 'fence'), box(880, 620, 300, 26, 'fence'),
      box(1240, 180, 26, 400, 'fence'),
    ],
    props: [
      box(240, 520, 64, 64, 'hay'), box(312, 520, 64, 64, 'hay'), box(276, 452, 64, 64, 'hay'),
      box(620, 760, 64, 64, 'crate'), box(692, 760, 64, 64, 'crate'),
      box(1020, 300, 64, 64, 'hay'), box(1092, 300, 64, 64, 'hay'),
      box(1420, 700, 64, 64, 'crate'), box(1420, 628, 64, 64, 'crate'),
      box(700, 120, 56, 56, 'sack'), box(1330, 420, 56, 56, 'sack'),
      box(1130, 500, 130, 52, 'trough'),
      box(1010, 790, 46, 46, 'pumpkin'), box(1070, 812, 38, 38, 'pumpkin'),
      box(1520, 300, 46, 46, 'pumpkin'), box(1560, 830, 64, 64, 'crate'),
      box(830, 130, 64, 64, 'hay'), box(560, 880, 46, 46, 'pumpkin'),
    ],
    grounds: [
      { x: 60, y: 60, w: 700, h: 380, kind: 'dirt' },
      { x: 1000, y: 640, w: 660, h: 280, kind: 'dirt' },
    ],
    ovens: [],
    knives: [],
    doors: [],
    oils: [],
    hint: 'Push with ↑ · steer with ← → · brake with ↓ · hop with SPACE',
  },
  {
    id: 'shed',
    name: 'STAGE 2 · THE SERVICE SHED',
    sub: 'Crates, corners and a choice of ways through.',
    w: 1760, h: 990,
    start: { x: 140, y: 490, heading: 0 },
    farmerStart: { x: 80, y: 120 },
    farmerDelay: 1.2,
    exit: { x: 1620, y: 440, w: 110, h: 110, label: 'TO THE KITCHEN' },
    walls: [
      box(0, 0, 1760, 28, 'wall'), box(0, 962, 1760, 28, 'wall'),
      box(0, 0, 28, 990, 'wall'), box(1732, 0, 28, 990, 'wall'),
      // the long way winds around the crate stacks; the short way threads the middle
      box(430, 180, 300, 26, 'shelf'), box(430, 784, 300, 26, 'shelf'),
      box(430, 180, 26, 220, 'shelf'), box(430, 590, 26, 220, 'shelf'),
      box(900, 380, 26, 230, 'wall'), box(1150, 180, 340, 26, 'shelf'),
      box(1150, 784, 340, 26, 'shelf'), box(1464, 180, 26, 220, 'shelf'),
      box(1464, 590, 26, 220, 'shelf'),
    ],
    props: [
      box(520, 300, 64, 64, 'crate'), box(592, 300, 64, 64, 'crate'), box(556, 372, 64, 64, 'crate'),
      box(520, 620, 64, 64, 'crate'), box(592, 620, 64, 64, 'crate'),
      box(1010, 700, 56, 56, 'sack'), box(1010, 240, 56, 56, 'sack'),
      box(1260, 470, 70, 50, 'cart2'), box(760, 120, 56, 56, 'barrel'),
      box(760, 820, 56, 56, 'barrel'),
    ],
    grounds: [
      { x: 880, y: 420, w: 220, h: 160, kind: 'oil' },
    ],
    ovens: [],
    knives: [],
    doors: [
      { x: 880, y: 180, w: 26, h: 200, period: 3.6, openFrac: 0.45, phase: 0.4, label: 'SWING DOOR' },
    ],
    oils: [
      { x: 880, y: 420, w: 220, h: 160 },
    ],
    hint: 'Short way: through the middle, past the swing door. Long way: around the shelves.',
  },
  {
    id: 'kitchen',
    name: 'STAGE 3 · THE KITCHEN',
    sub: 'Ovens breathe fire. Knives ride the conveyor. Mind the oil.',
    w: 1760, h: 990,
    start: { x: 140, y: 490, heading: 0 },
    farmerStart: { x: 80, y: 880 },
    farmerDelay: 1.2,
    exit: { x: 1620, y: 440, w: 110, h: 110, label: 'THE WAY OUT' },
    walls: [
      box(0, 0, 1760, 28, 'wall'), box(0, 962, 1760, 28, 'wall'),
      box(0, 0, 28, 990, 'wall'), box(1732, 0, 28, 990, 'wall'),
      box(400, 300, 420, 30, 'counter'), box(400, 660, 420, 30, 'counter'),
      box(1080, 300, 420, 30, 'counter'), box(1080, 660, 420, 30, 'counter'),
      box(400, 300, 30, 160, 'counter'), box(400, 530, 30, 160, 'counter'),
      box(1470, 300, 30, 160, 'counter'), box(1470, 530, 30, 160, 'counter'),
    ],
    props: [
      box(560, 470, 90, 50, 'table'), box(1150, 470, 90, 50, 'table'),
      box(620, 130, 56, 56, 'sack'), box(1080, 800, 56, 56, 'sack'),
      box(240, 200, 56, 56, 'barrel'), box(240, 740, 56, 56, 'barrel'),
      box(1330, 150, 56, 56, 'barrel'), box(250, 470, 70, 50, 'cart2'),
    ],
    grounds: [
      { x: 840, y: 360, w: 260, h: 270, kind: 'oil' },
      { x: 60, y: 380, w: 260, h: 240, kind: 'rug' },
    ],
    // Ovens sit in the counter gaps; their blast crosses the corridor in front of them.
    ovens: [
      { x: 846, y: 316, w: 88, h: 62, dir: 'down', blastLen: 210, period: 4.4, phase: 0.0 },
      { x: 846, y: 612, w: 88, h: 62, dir: 'up', blastLen: 210, period: 4.4, phase: 2.2 },
    ],
    // Carving knives ride the two long counters, sliding along them.
    knives: [
      { x1: 440, y1: 282, x2: 780, y2: 282, speed: 92, phase: 0.0 },
      { x1: 1120, y1: 282, x2: 1460, y2: 282, speed: 92, phase: 0.5 },
      { x1: 440, y1: 708, x2: 780, y2: 708, speed: 92, phase: 0.5 },
      { x1: 1120, y1: 708, x2: 1460, y2: 708, speed: 92, phase: 0.0 },
    ],
    doors: [],
    oils: [
      { x: 840, y: 360, w: 260, h: 270 },
    ],
    hint: 'Short way: straight past the ovens — watch their glow. Long way: around the counters.',
  },
  {
    id: 'escape',
    name: 'STAGE 4 · THE FRONT DOOR',
    sub: 'Everything you have learned. The door is open — go!',
    w: 1760, h: 990,
    start: { x: 140, y: 490, heading: 0 },
    farmerStart: { x: 90, y: 880 },
    farmerDelay: 0.8,
    exit: { x: 1600, y: 415, w: 132, h: 160, label: 'FREEDOM' },
    walls: [
      box(0, 0, 1760, 28, 'wall'), box(0, 962, 1760, 28, 'wall'),
      box(0, 0, 28, 990, 'wall'), box(1732, 0, 28, 990, 'wall'),
      box(430, 140, 26, 300, 'wall'), box(430, 550, 26, 300, 'wall'),
      box(820, 300, 26, 390, 'wall'), box(1180, 140, 26, 300, 'wall'),
      box(1180, 550, 26, 300, 'wall'),
    ],
    props: [
      box(560, 460, 64, 64, 'crate'), box(960, 120, 56, 56, 'sack'),
      box(960, 820, 56, 56, 'sack'), box(1330, 460, 90, 50, 'table'),
      box(620, 800, 64, 64, 'hay'), box(620, 130, 64, 64, 'hay'),
    ],
    grounds: [
      { x: 1240, y: 380, w: 300, h: 230, kind: 'oil' },
    ],
    ovens: [
      { x: 1450, y: 415, w: 88, h: 62, dir: 'left', blastLen: 170, period: 4.4, phase: 1.0 },
    ],
    knives: [
      { x1: 1240, y1: 282, x2: 1560, y2: 282, speed: 105, phase: 0.2 },
      { x1: 1240, y1: 708, x2: 1560, y2: 708, speed: 105, phase: 0.7 },
    ],
    doors: [
      { x: 820, y: 60, w: 26, h: 180, period: 3.2, openFrac: 0.5, phase: 0.1, label: 'SWING DOOR' },
    ],
    oils: [
      { x: 1240, y: 380, w: 300, h: 230 },
    ],
    hint: 'One last dash. Do not let him grab your tail feathers.',
  },
];
