// All artwork is drawn in code with PixiJS Graphics: gradient sky and water
// (canvas-generated textures), layered mountains, a lantern dock, the angler,
// and nine patterned fish. No image assets anywhere.
import { W, H, HORIZON, DOCK_Y, ANGLER_X } from './config.js';
import { hash01, clamp, lerp } from './random.js';

/* ---------- small Graphics helpers ---------- */
export function poly(g, pts, color, alpha = 1) {
  g.beginFill(color, alpha);
  g.drawPolygon(pts.flatMap((p) => [p[0], p[1]]));
  g.endFill();
}
export function circ(g, x, y, r, color, alpha = 1) {
  g.beginFill(color, alpha); g.drawCircle(x, y, r); g.endFill();
}
export function ell(g, x, y, rx, ry, color, alpha = 1) {
  g.beginFill(color, alpha); g.drawEllipse(x, y, rx, ry); g.endFill();
}
export function rrect(g, x, y, w, h, r, color, alpha = 1) {
  g.beginFill(color, alpha); g.drawRoundedRect(x, y, w, h, r); g.endFill();
}
export function line(g, x1, y1, x2, y2, width, color, alpha = 1) {
  g.lineStyle(width, color, alpha); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineStyle(0);
}
export function curve(g, x1, y1, cx, cy, x2, y2, width, color, alpha = 1) {
  g.lineStyle(width, color, alpha); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.lineStyle(0);
}
export function ring(g, x, y, rx, ry, width, color, alpha = 1) {
  g.lineStyle(width, color, alpha); g.drawEllipse(x, y, rx, ry); g.lineStyle(0);
}

/* ---------- gradient textures (sky, water, glows, vignette) ---------- */
function gradientTexture(w, h, stops, radial = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const grad = radial
    ? ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    : ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  return PIXI.Texture.from(c);
}

export const LANTERN_POS = [
  { x: 74, y: 356 }, { x: 196, y: 330 }, { x: 452, y: 366 },
];

export function createBackdrop() {
  const back = new PIXI.Container();
  const sky = new PIXI.Sprite(gradientTexture(64, 512, [
    [0, '#141d3d'], [0.34, '#2c2a55'], [0.58, '#5b3a63'],
    [0.78, '#a8545e'], [0.92, '#e07f52'], [1, '#f2a65a'],
  ]));
  sky.width = W; sky.height = HORIZON + 2;
  const water = new PIXI.Sprite(gradientTexture(64, 512, [
    [0, '#7a5a6e'], [0.08, '#4a4a72'], [0.3, '#2c3a63'],
    [0.65, '#1d2c50'], [1, '#12203e'],
  ]));
  water.y = HORIZON; water.width = W; water.height = H - HORIZON;
  const glowTex = gradientTexture(256, 256, [
    [0, 'rgba(255,255,255,0.85)'], [0.35, 'rgba(255,255,255,0.32)'], [1, 'rgba(255,255,255,0)'],
  ], true);
  const moonGlow = new PIXI.Sprite(glowTex);
  moonGlow.anchor.set(0.5); moonGlow.position.set(1052, 108);
  moonGlow.width = moonGlow.height = 340; moonGlow.tint = 0xcfd8ff; moonGlow.alpha = 0.5;
  back.addChild(sky, water, moonGlow);

  const glowLayer = new PIXI.Container();
  const lanternGlows = LANTERN_POS.map((p) => {
    const s = new PIXI.Sprite(glowTex);
    s.anchor.set(0.5); s.position.set(p.x, p.y);
    s.width = s.height = 190; s.tint = 0xffb35c; s.alpha = 0.55;
    glowLayer.addChild(s);
    return s;
  });
  const vignette = new PIXI.Sprite(gradientTexture(512, 288, [
    [0.55, 'rgba(6,10,24,0)'], [1, 'rgba(6,10,24,0.42)'],
  ], true));
  vignette.width = W; vignette.height = H;
  glowLayer.addChild(vignette);
  return { back, glowLayer, sky, water, lanternGlows, moonGlow };
}

/* ---------- sky, mountains, distant shore ---------- */
export function drawSkyDetails(g, t) {
  for (let i = 0; i < 150; i++) {
    const x = hash01(i * 3 + 1) * W;
    const y = hash01(i * 3 + 2) * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + hash01(i) * 1.4) + i));
    const fade = clamp(1 - y / 330, 0.12, 1);
    circ(g, x, y, hash01(i * 7) < 0.12 ? 1.9 : 1.1, 0xf4ecff, tw * fade * 0.9);
  }
  // Crescent moon with a soft rim.
  const mx = 1052, my = 108;
  circ(g, mx, my, 34, 0xf6ecd2, 0.96);
  circ(g, mx - 3, my - 4, 30, 0xfff8e2, 0.9);
  circ(g, mx + 17, my - 9, 29, 0x2c2a55, 0.94);
  circ(g, mx - 14, my + 12, 4.5, 0xe3d3ac, 0.7);
  circ(g, mx - 20, my - 6, 3, 0xe3d3ac, 0.6);
  // Drifting dusk clouds, warm underneath.
  for (let i = 0; i < 6; i++) {
    const cx = ((hash01(i * 11 + 5) * (W + 420) + t * (4 + i * 1.6)) % (W + 420)) - 210;
    const cy = 56 + hash01(i * 13 + 2) * 210;
    const s = 0.7 + hash01(i * 17) * 0.9;
    const warm = cy > 190;
    ell(g, cx, cy, 84 * s, 15 * s, warm ? 0x8a5570 : 0x3a3768, 0.42);
    ell(g, cx - 44 * s, cy + 6 * s, 52 * s, 11 * s, warm ? 0xa86874 : 0x46427a, 0.4);
    ell(g, cx + 46 * s, cy + 5 * s, 58 * s, 10 * s, warm ? 0x7c4d68 : 0x333160, 0.4);
    ell(g, cx - 14 * s, cy - 9 * s, 42 * s, 12 * s, warm ? 0x9a5f76 : 0x403c72, 0.38);
    ell(g, cx + 26 * s, cy - 7 * s, 34 * s, 10 * s, warm ? 0x8a5570 : 0x383568, 0.36);
    ell(g, cx, cy + 12 * s, 66 * s, 6.5 * s, 0xf2a65a, warm ? 0.2 : 0.09);
  }
  // A few homeward birds.
  g.lineStyle(2, 0x1d2142, 0.75);
  for (let i = 0; i < 5; i++) {
    const bx = 240 + i * 56 + Math.sin(t * 0.4 + i) * 8;
    const by = 128 + (i % 3) * 22 + Math.cos(t * 0.9 + i * 2) * 4;
    const flap = Math.sin(t * 6 + i * 1.7) * 4;
    g.moveTo(bx - 9, by + flap); g.quadraticCurveTo(bx - 3, by - 4, bx, by);
    g.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
  }
  g.lineStyle(0);
}

function ridge(g, baseY, amp, color, alpha, seed) {
  const pts = [[-20, HORIZON + 4]];
  for (let x = -20; x <= W + 40; x += 64) {
    const n = hash01(seed + Math.round(x / 64) * 31);
    const n2 = hash01(seed + Math.round(x / 64) * 57 + 9);
    pts.push([x, baseY - amp * (0.35 + n * 0.75) - n2 * 14]);
  }
  pts.push([W + 20, HORIZON + 4]);
  poly(g, pts, color, alpha);
}

export function drawMountains(g, t) {
  ridge(g, HORIZON - 58, 128, 0x4a3a63, 0.75, 101);
  ridge(g, HORIZON - 26, 92, 0x372c52, 0.9, 307);
  // Snowy catch-light on the far ridge.
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 138 + hash01(i * 41) * 50;
    const y = HORIZON - 150 - hash01(i * 43) * 52;
    poly(g, [[x - 17, y + 15], [x, y], [x + 18, y + 16], [x + 6, y + 11], [x, y + 17], [x - 7, y + 10]], 0xf6d9c8, 0.5);
  }
  // Near headland right, with a lighthouse.
  poly(g, [[952, HORIZON + 4], [1010, 372], [1096, 344], [1190, 356], [1300, 398], [1300, HORIZON + 4]], 0x232046, 1);
  for (let i = 0; i < 26; i++) { // pines on the headland
    const x = 990 + hash01(i * 61) * 290;
    const y = 356 + hash01(i * 67) * 66 + (x - 990) * 0.06;
    const s = 0.7 + hash01(i * 71) * 0.9;
    poly(g, [[x, y - 26 * s], [x - 8 * s, y], [x + 8 * s, y]], 0x171736, 0.95);
    poly(g, [[x, y - 34 * s], [x - 6 * s, y - 12 * s], [x + 6 * s, y - 12 * s]], 0x1d1d42, 0.95);
  }
  const lx = 1128, ly = 348;
  const beamA = Math.sin(t * 0.35) * 0.5;
  poly(g, [[lx, ly - 62], [lx - 330, ly - 62 + Math.sin(beamA) * 120 - 26], [lx - 330, ly - 62 + Math.sin(beamA) * 120 + 30]], 0xffe9b0, 0.10);
  poly(g, [[lx - 11, ly], [lx - 7, ly - 58], [lx + 7, ly - 58], [lx + 11, ly]], 0xe8e2d4, 1);
  poly(g, [[lx - 9.4, ly - 20], [lx + 9.4, ly - 20], [lx + 8.2, ly - 36], [lx - 8.2, ly - 36]], 0xc94f42, 1);
  rrect(g, lx - 8, ly - 70, 16, 13, 2, 0x2a2a44, 1);
  circ(g, lx, ly - 63, 4.6, 0xffdf8a, 1);
  poly(g, [[lx - 10, ly - 70], [lx, ly - 80], [lx + 10, ly - 70]], 0x8a3a34, 1);
  // Distant fishing boat with its own lantern.
  const bx = 742 + Math.sin(t * 0.22) * 16, by = HORIZON - 6 + Math.sin(t * 1.3) * 1.6;
  poly(g, [[bx - 34, by], [bx + 36, by], [bx + 24, by + 11], [bx - 22, by + 11]], 0x1d1d3d, 0.95);
  line(g, bx + 2, by, bx + 2, by - 34, 2.4, 0x1d1d3d, 0.95);
  poly(g, [[bx + 4, by - 33], [bx + 4, by - 4], [bx + 26, by - 4]], 0xe8dcc4, 0.55);
  circ(g, bx - 20, by - 9, 3.4, 0xffc46b, 0.95);
  circ(g, bx - 20, by + 16, 2.4, 0xffc46b, 0.35);
}

/* ---------- water surface detail ---------- */
export function drawWaterDetail(g, t, spot) {
  // Horizon glow line.
  line(g, 0, HORIZON + 1, W, HORIZON + 1, 2, 0xf2a65a, 0.4);
  // Shimmer strokes, denser and longer near the horizon.
  for (let i = 0; i < 140; i++) {
    const row = hash01(i * 3 + 21);
    const y = HORIZON + 8 + Math.pow(row, 1.5) * (H - HORIZON - 26);
    const speed = 6 + row * 22;
    const x = 452 + ((hash01(i * 5 + 7) * (W - 292) + t * speed) % (W - 292)) - 40;
    const len = 14 + hash01(i * 7 + 3) * (26 + row * 64);
    const warm = hash01(i * 11) < 0.3;
    const a = (0.05 + hash01(i * 13) * 0.16) * (0.7 + 0.3 * Math.sin(t * 2 + i));
    line(g, x, y, x + len, y, row > 0.75 ? 2.4 : 1.6, warm ? 0xf7b06a : 0xaac4e8, a);
  }
  // Moon reflection column.
  for (let i = 0; i < 42; i++) {
    const y = HORIZON + 10 + i * 6.4;
    const spread = 12 + i * 1.7;
    const x = 1052 + (hash01(i * 19 + Math.floor(t * 2)) - 0.5) * spread * 2;
    const len = 16 + hash01(i * 23) * 34;
    line(g, x - len / 2, y, x + len / 2, y, 2.2, 0xf6ecd2, 0.13 + hash01(i * 29) * 0.16);
  }
  // Lantern reflections under the dock lanterns.
  LANTERN_POS.forEach((p, li) => {
    if (li >= spot.lanterns && li > 0) return;
    for (let i = 0; i < 20; i++) {
      const y = DOCK_Y + 46 + i * 8.6;
      const x = p.x + Math.sin(t * 2.2 + i * 1.3 + li * 4) * (3 + i * 0.55);
      const len = 20 - i * 0.55 + hash01(i * 31 + li) * 12;
      line(g, x - len / 2, y, x + len / 2, y, 2.6, 0xffb35c, 0.30 - i * 0.012);
    }
  });
  if (spot.id === 'shallows') {
    for (let i = 0; i < 9; i++) {
      const x = 560 + hash01(i * 37) * 640, y = 520 + hash01(i * 41) * 150;
      const r = 15 + hash01(i * 43) * 17;
      ell(g, x, y + Math.sin(t * 1.4 + i * 2) * 1.6, r, r * 0.36, 0x2f6b4a, 0.85);
      ell(g, x - r * 0.25, y - 2, r * 0.55, r * 0.2, 0x3f8a5c, 0.8);
      if (i % 3 === 0) { circ(g, x + r * 0.4, y - 5, 4.6, 0xf2a7c3, 0.95); circ(g, x + r * 0.4, y - 5, 2, 0xffe9a8, 1); }
    }
  }
  if (spot.id === 'channel') {
    const bx = 1150, by = 512 + Math.sin(t * 1.7) * 4;
    poly(g, [[bx - 13, by + 12], [bx + 13, by + 12], [bx + 7, by - 12], [bx - 7, by - 12]], 0xc94f42, 1);
    rrect(g, bx - 10, by - 3, 20, 6, 2, 0xf3ead8, 1);
    circ(g, bx, by - 17, 4, Math.sin(t * 3) > 0 ? 0xffdf8a : 0x8a6a3a, 1);
    ring(g, bx, by + 15, 24 + Math.sin(t * 2) * 4, 6, 1.6, 0xaac4e8, 0.35);
  }
}

/* ---------- reeds, dock, props ---------- */
export function drawReeds(g, xBase, yBase, count, height, t, seed) {
  for (let i = 0; i < count; i++) {
    const x = xBase + (hash01(seed + i * 3) - 0.5) * 90;
    const h = height * (0.65 + hash01(seed + i * 5) * 0.6);
    const sway = Math.sin(t * 1.2 + i * 1.7 + seed) * 7;
    const lean = (hash01(seed + i * 7) - 0.5) * 36;
    const shade = [0x24483a, 0x2f5c46, 0x3a7050, 0x1d3c30][i % 4];
    curve(g, x, yBase, x + lean * 0.4, yBase - h * 0.6, x + lean + sway, yBase - h, 3.2, shade, 0.95);
    if (hash01(seed + i * 11) < 0.3) { // cattail head
      const hx = x + lean + sway, hy = yBase - h;
      line(g, hx, hy + 4, hx + sway * 0.2, hy - 22, 6, 0x6b4a2e, 1);
      line(g, hx + sway * 0.2, hy - 22, hx + sway * 0.35, hy - 36, 2, 0x8a6a44, 1);
    }
  }
}

function drawLantern(g, x, y, t, phase) {
  const flicker = 0.9 + 0.1 * Math.sin(t * 9 + phase * 7) * Math.sin(t * 3.7 + phase);
  line(g, x, y - 30, x, y - 16, 2.4, 0x3a2c20, 1);
  poly(g, [[x - 13, y - 14], [x + 13, y - 14], [x + 9, y - 22], [x - 9, y - 22]], 0x4a3626, 1);
  rrect(g, x - 11, y - 14, 22, 30, 5, 0xffc46b, 0.95 * flicker);
  rrect(g, x - 7, y - 10, 14, 22, 4, 0xffe3a0, 0.95 * flicker);
  circ(g, x, y + 1, 4.4, 0xfff6d8, flicker);
  line(g, x - 11, y - 14, x - 11, y + 16, 2, 0x5a4230, 1);
  line(g, x + 11, y - 14, x + 11, y + 16, 2, 0x5a4230, 1);
  line(g, x - 11, y + 1, x + 11, y + 1, 1.6, 0x8a5a34, 0.8);
  rrect(g, x - 12, y + 16, 24, 4, 2, 0x4a3626, 1);
  line(g, x, y + 20, x + Math.sin(t * 2 + phase) * 3, y + 34, 2.4, 0xc94f42, 1);
  circ(g, x + Math.sin(t * 2 + phase) * 3, y + 37, 3, 0xd9a441, 1);
}

export function drawDock(g, t, spot) {
  // Posts going into the water, with dark reflections.
  for (const px of [36, 168, 300, 438]) {
    rrect(g, px, DOCK_Y + 8, 17, 150, 3, 0x3d2c20, 1);
    rrect(g, px + 2, DOCK_Y + 8, 4, 150, 2, 0x54402c, 0.8);
    for (let i = 0; i < 7; i++) {
      const y = DOCK_Y + 66 + i * 13;
      line(g, px - 4 + Math.sin(t * 2 + i + px) * 3, y, px + 21 + Math.cos(t * 1.7 + i) * 3, y, 2, 0x0e1a33, 0.35);
    }
  }
  // Front face, then the plank top in slight perspective.
  poly(g, [[-24, DOCK_Y + 22], [486, DOCK_Y + 22], [486, DOCK_Y + 62], [-24, DOCK_Y + 62]], 0x4a3626, 1);
  for (let x = -10; x < 486; x += 46) line(g, x, DOCK_Y + 24, x, DOCK_Y + 60, 2, 0x35261a, 0.8);
  line(g, -24, DOCK_Y + 42, 486, DOCK_Y + 42, 2, 0x5d4630, 0.7);
  poly(g, [[-24, DOCK_Y + 22], [30, DOCK_Y - 8], [516, DOCK_Y - 8], [486, DOCK_Y + 22]], 0x7a5a3a, 1);
  for (let i = 0; i <= 11; i++) {
    const xTop = 30 + i * 44.2, xBot = -24 + i * 46.4;
    line(g, xTop, DOCK_Y - 8, xBot, DOCK_Y + 22, 2.2, 0x5d4630, 0.85);
  }
  line(g, 4, DOCK_Y + 6, 500, DOCK_Y + 6, 2, 0x8a6a44, 0.65);
  for (let i = 0; i < 26; i++) { // wood grain
    const x = hash01(i * 47) * 470, y = DOCK_Y - 4 + hash01(i * 53) * 22;
    line(g, x, y, x + 18 + hash01(i * 59) * 30, y + 1, 1.2, 0x64482c, 0.5);
  }
  // Lantern posts.
  LANTERN_POS.forEach((p, i) => {
    if (i >= spot.lanterns && i > 0) return;
    const postTop = p.y - 34;
    rrect(g, p.x - 4, postTop, 8, DOCK_Y - postTop, 3, 0x4a3626, 1);
    rrect(g, p.x - 2, postTop, 2.6, DOCK_Y - postTop, 1, 0x6b4f34, 0.9);
    curve(g, p.x, postTop + 4, p.x + 16, postTop - 4, p.x + 2, p.y - 30, 3, 0x4a3626, 1);
    drawLantern(g, p.x, p.y, t, i * 2.3);
  });
  // Crate, bucket with a tail sticking out, coiled rope, tackle box.
  rrect(g, 96, DOCK_Y - 44, 58, 38, 3, 0x8a6a44, 1);
  rrect(g, 96, DOCK_Y - 44, 58, 8, 3, 0x9c7a50, 1);
  line(g, 96, DOCK_Y - 26, 154, DOCK_Y - 26, 2.4, 0x6b4f34, 1);
  line(g, 100, DOCK_Y - 42, 150, DOCK_Y - 10, 2.4, 0x6b4f34, 0.8);
  poly(g, [[388, DOCK_Y - 34], [424, DOCK_Y - 34], [419, DOCK_Y - 2], [393, DOCK_Y - 2]], 0x5a6e7d, 1);
  ell(g, 406, DOCK_Y - 34, 18, 5, 0x7d94a5, 1);
  ell(g, 406, DOCK_Y - 34, 14, 3.6, 0x2c4a63, 1);
  poly(g, [[400, DOCK_Y - 36], [392, DOCK_Y - 56], [406, DOCK_Y - 48], [414, DOCK_Y - 58], [412, DOCK_Y - 36]], 0xe8853d, 1);
  for (let i = 0; i < 3; i++) ring(g, 238, DOCK_Y - 4 - i * 3, 26 - i * 5, 7 - i * 1.4, 3, i % 2 ? 0xa8895c : 0x8a6f47, 1);
  rrect(g, 258, DOCK_Y - 30, 46, 24, 4, 0x3f6b5c, 1);
  rrect(g, 258, DOCK_Y - 30, 46, 7, 3, 0x4f8570, 1);
  rrect(g, 274, DOCK_Y - 38, 14, 9, 3, 0x2f5245, 1);
}

/* ---------- the angler and rod ---------- */
export function rodGeometry(bend, swing) {
  const handle = { x: ANGLER_X + 40, y: DOCK_Y - 92 };
  const tip = {
    x: ANGLER_X + 258 + bend * 34 - swing * 120,
    y: DOCK_Y - 224 + bend * 92 - swing * 40,
  };
  const ctrl = {
    x: (handle.x + tip.x) / 2 + bend * 26 - swing * 60,
    y: (handle.y + tip.y) / 2 - 34 + bend * 40,
  };
  return { handle, tip, ctrl };
}

export function drawAngler(g, t, bend, swing, holding) {
  const x = ANGLER_X, feet = DOCK_Y - 6;
  const breathe = Math.sin(t * 1.6) * 1.4;
  ell(g, x + 8, feet + 7, 52, 8, 0x2c1e12, 0.35); // dock shadow
  // Legs and boots.
  poly(g, [[x - 16, feet - 74], [x - 2, feet - 74], [x - 4, feet - 8], [x - 18, feet - 8]], 0x33415e, 1);
  poly(g, [[x + 6, feet - 74], [x + 20, feet - 74], [x + 26, feet - 8], [x + 12, feet - 8]], 0x2a3752, 1);
  rrect(g, x - 22, feet - 11, 26, 11, 4, 0x2c2118, 1);
  rrect(g, x + 8, feet - 11, 28, 11, 4, 0x241a12, 1);
  // Coat with a warm rim from the lanterns.
  const shoulderY = feet - 148 + breathe;
  poly(g, [[x - 26, feet - 66], [x - 20, shoulderY], [x + 18, shoulderY - 4], [x + 30, feet - 70], [x + 12, feet - 60], [x - 8, feet - 60]], 0x2f5c5e, 1);
  poly(g, [[x + 12, shoulderY - 2], [x + 18, shoulderY - 4], [x + 30, feet - 70], [x + 20, feet - 66]], 0xf2a65a, 0.35);
  poly(g, [[x - 24, feet - 84], [x + 28, feet - 88], [x + 29, feet - 76], [x - 23, feet - 72]], 0x24484a, 1);
  rrect(g, x - 2, feet - 88, 12, 10, 2, 0xd9a441, 1);
  circ(g, x + 6, shoulderY + 26, 3, 0xd9c9a8, 1);
  circ(g, x + 8, shoulderY + 44, 3, 0xd9c9a8, 1);
  // Scarf trailing in the evening breeze.
  const scarfWave = Math.sin(t * 2.4) * 5;
  poly(g, [[x - 8, shoulderY + 2], [x - 52, shoulderY + 14 + scarfWave], [x - 64, shoulderY + 30 + scarfWave], [x - 14, shoulderY + 18]], 0xc94f42, 1);
  poly(g, [[x - 12, shoulderY - 4], [x + 14, shoulderY - 8], [x + 16, shoulderY + 8], [x - 10, shoulderY + 12]], 0xd95f4a, 1);
  // Head, hair, wide-brim hat.
  const headY = shoulderY - 26;
  circ(g, x + 4, headY, 17, 0xe8b48c, 1);
  poly(g, [[x - 12, headY - 4], [x - 14, headY + 16], [x - 2, headY + 18], [x - 2, headY - 6]], 0x3a2a20, 1);
  circ(g, x + 12, headY + 1, 2.2, 0x2c2118, 1);
  curve(g, x + 12, headY + 9, x + 17, headY + 11, x + 20, headY + 8, 1.8, 0xa86a4a, 1);
  ell(g, x + 14, headY + 7, 4.6, 3, 0xe89a7a, 0.65);
  ell(g, x + 2, headY - 13, 30, 7.5, 0x8a6a3a, 1);
  poly(g, [[x - 15, headY - 13], [x - 10, headY - 34], [x + 14, headY - 34], [x + 19, headY - 13]], 0xa07c44, 1);
  poly(g, [[x - 13, headY - 20], [x + 17, headY - 20], [x + 19, headY - 13], [x - 15, headY - 13]], 0xc94f42, 1);
  // Arms reaching to the rod handle.
  const { handle, tip, ctrl } = rodGeometry(bend, swing);
  curve(g, x + 14, shoulderY + 12, x + 34, shoulderY + 34, handle.x - 8, handle.y + 8, 13, 0x2f5c5e, 1);
  curve(g, x + 8, shoulderY + 20, x + 30, shoulderY + 46, handle.x - 22, handle.y + 16, 11, 0x284f51, 1);
  circ(g, handle.x - 8, handle.y + 8, 7, 0xe8b48c, 1);
  circ(g, handle.x - 22, handle.y + 16, 6.4, 0xdda87e, 1);
  // Rod: tapered segments along the bend curve, guides, reel.
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, v = 1 - u;
    pts.push([
      v * v * (handle.x - 34) + 2 * v * u * ctrl.x + u * u * tip.x,
      v * v * (handle.y + 18) + 2 * v * u * ctrl.y + u * u * tip.y,
    ]);
  }
  for (let i = 0; i < 16; i++) {
    line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], lerp(5.2, 1.4, i / 16), i < 3 ? 0x6b4a2e : 0x3a2c3e, 1);
  }
  for (const u of [0.45, 0.65, 0.83, 0.97]) {
    const i = Math.round(u * 16);
    ring(g, pts[i][0], pts[i][1] + 4, 3.6, 3.6, 1.5, 0xc9b896, 0.95);
  }
  circ(g, handle.x - 16, handle.y + 22, 9, 0x8a8f9e, 1);
  circ(g, handle.x - 16, handle.y + 22, 5.4, 0x565c6e, 1);
  circ(g, handle.x - 16, handle.y + 22, 2.2, 0xd9a441, 1);
  if (holding) circ(g, handle.x - 16 + Math.cos(t * 14) * 7, handle.y + 22 + Math.sin(t * 14) * 7, 2.6, 0xd9a441, 1);
  return { handle, tip, ctrl };
}

/* ---------- fish ---------- */
function halfHeight(u, len, bodyW) {
  // u: -0.5 (tail) .. 0.5 (nose). Plump middle, rounded nose, narrow peduncle.
  const base = Math.sqrt(Math.max(0.004, 1 - Math.pow((u - 0.04) / 0.56, 2)));
  const noseTaper = u > 0.34 ? 1 - Math.pow((u - 0.34) / 0.16, 2) * 0.55 : 1;
  const tailTaper = u < -0.34 ? 1 - ((-u - 0.34) / 0.16) * 0.45 : 1;
  return (len * bodyW * 0.5) * base * noseTaper * tailTaper;
}

export function drawFish(g, sp, x, y, len, angle, flip, tailPhase, opts = {}) {
  const alpha = opts.alpha ?? 1;
  const sil = opts.silhouette ?? false;
  const c = sil
    ? { body: 0x14263f, belly: 0x1a3049, fin: 0x10203a, accent: 0x1a3049 }
    : sp.colors;
  const wag = Math.sin(tailPhase) * len * 0.055;
  const cosA = Math.cos(angle), sinA = Math.sin(angle);
  const pt = (lx, ly) => {
    const fy = flip ? -ly : ly;
    return [x + lx * cosA - fy * sinA, y + lx * sinA + fy * cosA];
  };
  const bodyPt = (u, side, scale = 1, lift = 0) => {
    const bend = Math.sin(tailPhase - u * 2.4) * len * 0.02 * (0.5 - u);
    return pt(u * len, side * halfHeight(u, len, sp.bodyW) * scale + lift + bend);
  };
  // Tail fin (forked, wagging).
  const tailBase = pt(-0.46 * len, wag * 0.4);
  const tailTop = pt(-0.46 * len - len * 0.21, -len * sp.bodyW * 0.62 + wag);
  const tailNotch = pt(-0.46 * len - len * 0.13, wag * 0.85);
  const tailBot = pt(-0.46 * len - len * 0.21, len * sp.bodyW * 0.62 + wag);
  poly(g, [tailBase, tailTop, tailNotch, tailBot], c.fin, alpha * 0.92);
  line(g, tailBase[0], tailBase[1], tailTop[0], tailTop[1], 1.6, c.accent, alpha * 0.5);
  line(g, tailBase[0], tailBase[1], tailBot[0], tailBot[1], 1.6, c.accent, alpha * 0.5);
  // Dorsal and anal fins.
  const d1 = bodyPt(0.16, -1), d2 = bodyPt(-0.22, -1);
  const dTip = pt(-0.04 * len, -halfHeight(0, len, sp.bodyW) - len * 0.13);
  poly(g, [d1, dTip, d2], c.fin, alpha * 0.9);
  const a1 = bodyPt(-0.05, 1), a2 = bodyPt(-0.3, 1);
  const aTip = pt(-0.18 * len, halfHeight(-0.18, len, sp.bodyW) + len * 0.09);
  poly(g, [a1, aTip, a2], c.fin, alpha * 0.85);
  // Body outline.
  const outline = [];
  for (let i = 0; i <= 20; i++) outline.push(bodyPt(0.5 - i / 20, -1));
  for (let i = 1; i <= 20; i++) outline.push(bodyPt(-0.5 + i / 20, 1));
  poly(g, outline, c.body, alpha);
  // Belly light and back shade.
  const belly = [];
  for (let i = 0; i <= 16; i++) belly.push(bodyPt(0.44 - (i / 16) * 0.82, 1, 0.96));
  for (let i = 16; i >= 0; i--) belly.push(bodyPt(0.44 - (i / 16) * 0.82, 0.18, 1, len * 0.012));
  poly(g, belly, c.belly, alpha * 0.9);
  const back = [];
  for (let i = 0; i <= 16; i++) back.push(bodyPt(0.44 - (i / 16) * 0.86, -1, 0.97));
  for (let i = 16; i >= 0; i--) back.push(bodyPt(0.44 - (i / 16) * 0.86, -0.42));
  poly(g, back, c.accent, alpha * (sil ? 0.3 : 0.28));
  // Pattern.
  if (!sil) drawPattern(g, sp, len, pt, bodyPt, alpha);
  // Pectoral fin.
  const pBase = bodyPt(0.24, 0.45);
  const pTip = pt(0.1 * len, halfHeight(0.15, len, sp.bodyW) * 0.95 + Math.sin(tailPhase * 1.6) * 3);
  const pBack = bodyPt(0.13, 0.75);
  poly(g, [pBase, pTip, pBack], c.fin, alpha * 0.92);
  // Gill curve, eye, mouth.
  const gTop = bodyPt(0.3, -0.72), gBot = bodyPt(0.3, 0.72);
  const gCtrl = pt(0.22 * len, 0);
  curve(g, gTop[0], gTop[1], gCtrl[0], gCtrl[1], gBot[0], gBot[1], Math.max(1.6, len * 0.016), c.accent, alpha * 0.65);
  const eye = pt(0.37 * len, -halfHeight(0.37, len, sp.bodyW) * 0.34);
  const eyeR = Math.max(2.6, len * 0.045);
  circ(g, eye[0], eye[1], eyeR, sil ? 0x0c1a2c : 0xf8f4e8, alpha);
  circ(g, eye[0] + eyeR * 0.18, eye[1], eyeR * 0.58, 0x1c1a26, alpha);
  circ(g, eye[0] + eyeR * 0.36, eye[1] - eyeR * 0.3, eyeR * 0.2, 0xffffff, alpha);
  const mouth = pt(0.485 * len, halfHeight(0.48, len, sp.bodyW) * 0.24);
  const mouthIn = pt(0.42 * len, halfHeight(0.44, len, sp.bodyW) * 0.42);
  line(g, mouth[0], mouth[1], mouthIn[0], mouthIn[1], Math.max(1.5, len * 0.014), c.accent, alpha * 0.8);
  if (sp.id === 'catfish' && !sil) { // whiskers
    for (const s of [-1, 1]) {
      const w0 = pt(0.47 * len, s * len * 0.03);
      const w1 = pt(0.62 * len, s * len * 0.13);
      const wc = pt(0.56 * len, s * len * 0.05);
      curve(g, w0[0], w0[1], wc[0], wc[1], w1[0], w1[1], 2, c.accent, alpha * 0.9);
    }
  }
}

function drawPattern(g, sp, len, pt, bodyPt, alpha) {
  const c = sp.colors;
  switch (sp.pattern) {
    case 'stripe': {
      const band = [];
      for (let i = 0; i <= 14; i++) band.push(bodyPt(0.42 - (i / 14) * 0.86, -0.16));
      for (let i = 14; i >= 0; i--) band.push(bodyPt(0.42 - (i / 14) * 0.86, 0.2));
      poly(g, band, c.accent, alpha * 0.85);
      break;
    }
    case 'bands': {
      for (const u of [0.24, 0.06, -0.12, -0.29]) {
        const top = bodyPt(u, -0.94), bot = bodyPt(u, 0.94);
        const top2 = bodyPt(u - 0.07, -0.9), bot2 = bodyPt(u - 0.07, 0.9);
        poly(g, [top, top2, bot2, bot], c.accent, alpha * 0.72);
      }
      break;
    }
    case 'scales': {
      g.lineStyle(1.5, c.accent, alpha * 0.5);
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 7; i++) {
          const u = 0.3 - i * 0.1 - (row % 2) * 0.05;
          const p = pt(u * len, (row - 1.5) * len * sp.bodyW * 0.3);
          g.arc(p[0], p[1], len * 0.055, -0.4, Math.PI * 0.75);
        }
      }
      g.lineStyle(0);
      break;
    }
    case 'blotch': {
      const spots = [[0.18, -0.4, 0.11], [-0.05, 0.25, 0.14], [-0.28, -0.3, 0.1], [0.32, 0.35, 0.07], [-0.16, -0.55, 0.08]];
      for (const [u, v, r] of spots) {
        const p = pt(u * len, v * halfHeight(u, len, sp.bodyW));
        ell(g, p[0], p[1], len * r, len * r * 0.72, c.accent, alpha * 0.88);
      }
      break;
    }
    case 'spots': {
      for (let i = 0; i < 26; i++) {
        const u = 0.36 - hash01(i * 3 + 5) * 0.78;
        const v = (hash01(i * 5 + 9) - 0.5) * 1.5;
        const p = pt(u * len, v * halfHeight(u, len, sp.bodyW) * 0.85);
        circ(g, p[0], p[1], len * 0.011 + hash01(i * 7) * len * 0.01, c.accent, alpha * 0.75);
      }
      break;
    }
    case 'glowline': {
      for (let i = 0; i <= 12; i++) {
        const u = 0.42 - (i / 12) * 0.86;
        const p = pt(u * len, Math.sin(u * 9) * len * 0.012);
        circ(g, p[0], p[1], len * 0.03, c.accent, alpha * 0.28);
        circ(g, p[0], p[1], len * 0.016, 0xeaffff, alpha * 0.95);
      }
      break;
    }
    case 'plates': {
      for (let i = 0; i < 7; i++) {
        const u = 0.32 - i * 0.11;
        const top = bodyPt(u, -0.86), mid = pt((u - 0.045) * len, -halfHeight(u, len, sp.bodyW) * 0.28);
        const bot = bodyPt(u - 0.09, -0.8);
        poly(g, [top, mid, bot], c.accent, alpha * 0.75);
        const low = pt((u - 0.045) * len, halfHeight(u, len, sp.bodyW) * 0.3);
        poly(g, [mid, low, pt((u - 0.09) * len, halfHeight(u, len, sp.bodyW) * 0.1)], c.accent, alpha * 0.4);
      }
      break;
    }
    case 'moon': {
      const p = pt(0.02 * len, -halfHeight(0, len, sp.bodyW) * 0.18);
      circ(g, p[0], p[1], len * 0.105, c.accent, alpha * 0.92);
      circ(g, p[0] + len * 0.045, p[1] - len * 0.03, len * 0.09, c.body, alpha);
      for (let i = 0; i < 9; i++) {
        const u = 0.34 - hash01(i * 13 + 3) * 0.72;
        const v = (hash01(i * 17 + 6) - 0.5) * 1.3;
        const s = pt(u * len, v * halfHeight(u, len, sp.bodyW) * 0.8);
        const r = len * 0.022;
        line(g, s[0] - r, s[1], s[0] + r, s[1], 1.8, c.accent, alpha * 0.9);
        line(g, s[0], s[1] - r, s[0], s[1] + r, 1.8, c.accent, alpha * 0.9);
      }
      break;
    }
    default: { // plain: a soft lateral line
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push(bodyPt(0.42 - (i / 12) * 0.86, 0.02));
      g.lineStyle(2, c.accent, alpha * 0.45);
      g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
      g.lineStyle(0);
    }
  }
}

/* ---------- bobber, line, ripples, particles, fireflies ---------- */
export function drawBobber(g, x, y, dip, t) {
  const bobY = y + Math.sin(t * 2.2) * 2 + dip;
  ring(g, x, y + 5, 15 + Math.sin(t * 2.2) * 2.5, 4.4, 1.7, 0xd8e6f5, 0.55);
  ring(g, x, y + 5, 26 + Math.sin(t * 1.7 + 1) * 4, 7, 1.3, 0xd8e6f5, 0.3);
  line(g, x, bobY - 17, x, bobY - 4, 2.6, 0xf3ead8, 1);
  circ(g, x, bobY - 18, 3.4, 0xffdf8a, 1);
  circ(g, x, bobY, 8.6, 0xd94f42, 1);
  circ(g, x, bobY + 3.4, 7.4, 0xf6f0e0, 1);
  ell(g, x - 3, bobY - 3.6, 3, 2, 0xffb0a0, 0.9);
  return { x, y: bobY - 17 };
}

export function drawLine(g, tip, target, sag, tension01) {
  const color = tension01 == null ? 0xf0e6cc
    : tension01 > 0.82 ? 0xff6b5a : tension01 > 0.66 ? 0xffc46b : 0xbfe8c8;
  const cx = (tip.x + target.x) / 2;
  const cy = Math.max(tip.y, target.y) + sag;
  curve(g, tip.x, tip.y, cx, cy, target.x, target.y, tension01 != null && tension01 > 0.82 ? 2.4 : 1.7, color, 0.92);
}

export function drawRipples(g, ripples) {
  for (const r of ripples) {
    const a = clamp(1 - r.age / r.life, 0, 1);
    ring(g, r.x, r.y, 6 + r.age * r.speed, (6 + r.age * r.speed) * 0.3, 2, 0xd8e6f5, a * 0.6);
    ring(g, r.x, r.y, (6 + r.age * r.speed) * 0.62, (6 + r.age * r.speed) * 0.19, 1.5, 0xffffff, a * 0.4);
  }
}

export function drawParticles(g, particles) {
  for (const p of particles) {
    const a = clamp(1 - p.age / p.life, 0, 1);
    circ(g, p.x, p.y, p.r, p.color, a * 0.95);
  }
}

export function drawFireflies(g, t) {
  for (let i = 0; i < 22; i++) {
    const baseX = 60 + hash01(i * 71 + 3) * 1160;
    const baseY = 400 + hash01(i * 73 + 8) * 240;
    const x = baseX + Math.sin(t * (0.5 + hash01(i) * 0.7) + i * 2.1) * 26;
    const y = baseY + Math.cos(t * (0.7 + hash01(i * 3) * 0.6) + i * 1.3) * 15;
    const glow = Math.max(0, Math.sin(t * 1.8 + i * 2.7));
    if (glow < 0.25) continue;
    circ(g, x, y, 5.5, 0xffe9a8, glow * 0.16);
    circ(g, x, y, 1.9, 0xfff3c0, glow * 0.95);
  }
}

export { clamp, lerp };
