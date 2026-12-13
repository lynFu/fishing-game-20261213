// HUD, meters, catch card, catch log, shop, title and day-end panels.
// Text is rendered through the pooled `txt` callback from main.js.
import { W, H, SPOTS, UPGRADES } from './config.js';
import { rrect, circ, ell, line, curve, ring, drawFish } from './art.js';
import { clamp } from './random.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';
const INK = '#f6ecd2';
const DIM = '#c9c2dc';
const GOLD = '#ffc46b';

export const spotTabRect = (i) => ({ x: 18 + i * 178, y: 634, w: 166, h: 46 });
export const logBtnRect = { x: 972, y: 634, w: 132, h: 46 };
export const shopBtnRect = { x: 1116, y: 634, w: 146, h: 46 };
export const shopBuyRect = (i) => ({ x: 1032, y: 238 + i * 112, w: 128, h: 44 });
export const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function panel(g, x, y, w, h, alpha = 0.88) {
  rrect(g, x + 5, y + 7, w, h, 16, 0x060a18, 0.45);
  rrect(g, x, y, w, h, 16, 0x16213d, alpha);
  g.lineStyle(2, 0xd9a441, 0.75); g.drawRoundedRect(x, y, w, h, 16); g.lineStyle(0);
  g.lineStyle(1, 0xf6ecd2, 0.16); g.drawRoundedRect(x + 6, y + 6, w - 12, h - 12, 12); g.lineStyle(0);
}

function coinIcon(g, x, y, r = 10) {
  circ(g, x, y, r, 0xd9a441, 1);
  circ(g, x, y, r * 0.72, 0xffc46b, 1);
  circ(g, x - r * 0.25, y - r * 0.25, r * 0.22, 0xffe9a8, 1);
}

export function drawStars(g, cx, cy, n, r = 11) {
  for (let i = 0; i < 5; i++) {
    const x = cx + (i - 2) * (r * 2.3);
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const rad = k % 2 ? r * 0.46 : r;
      pts.push([x + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    g.beginFill(i < n ? 0xffc46b : 0x3a4a6e, 1);
    g.drawPolygon(pts.flatMap((p) => [p[0], p[1]]));
    g.endFill();
    if (i < n) circ(g, x - r * 0.25, cy - r * 0.3, r * 0.16, 0xfff3d0, 0.9);
  }
}

export function drawHUD(g, txt, s, t) {
  // Top status bar.
  panel(g, 16, 12, W - 32, 54, 0.78);
  txt('brand', 'LANTERN TIDE', 38, 39, { size: 21, color: GOLD, family: SERIF, weight: 'bold', align: 'left', anchorY: 0.5 });
  coinIcon(g, 252, 39, 11);
  txt('coins', `${s.coins}`, 270, 39, { size: 21, color: INK, weight: 'bold', align: 'left', anchorY: 0.5 });
  txt('coinsLbl', 'coins', 270 + String(s.coins).length * 13 + 6, 41, { size: 13, color: DIM, align: 'left', anchorY: 0.5 });
  drawFish(g, s.log[0]?.species ?? s.shadows[0]?.species ?? s.heroFish?.species ?? FALLBACK_FISH,
    452, 39, 44, 0, false, t * 6, { alpha: 0.95 });
  txt('catches', `${s.catches} caught`, 486, 39, { size: 18, color: INK, align: 'left', anchorY: 0.5 });
  txt('day', `Day ${s.day}`, 650, 39, { size: 18, color: INK, align: 'left', anchorY: 0.5 });
  txt('casts', `Casts left ${s.castsLeft}`, 756, 39, { size: 18, color: s.castsLeft <= 3 ? '#ff9a7a' : INK, align: 'left', anchorY: 0.5 });
  txt('spot', `${s.spotObj.name} · ${s.spotObj.depth}`, W - 38, 39,
    { size: 17, color: GOLD, family: SERIF, align: 'right', anchorY: 0.5 });

  // Spot tabs + panel buttons along the bottom.
  SPOTS.forEach((spot, i) => {
    const r = spotTabRect(i);
    const active = i === s.spot;
    rrect(g, r.x, r.y, r.w, r.h, 12, active ? 0x8a5a24 : 0x16213d, active ? 0.95 : 0.78);
    g.lineStyle(2, active ? 0xffc46b : 0x5a6e9e, 0.9);
    g.drawRoundedRect(r.x, r.y, r.w, r.h, 12); g.lineStyle(0);
    txt(`tab${i}`, `${i + 1}  ${spot.name}`, r.x + r.w / 2, r.y + 17,
      { size: 15, color: active ? '#fff3d0' : INK, weight: 'bold', anchorY: 0.5 });
    txt(`tabD${i}`, spot.depth, r.x + r.w / 2, r.y + 35,
      { size: 11.5, color: active ? '#ffe3a0' : DIM, anchorY: 0.5 });
  });
  for (const [rect, label, key, active] of [
    [logBtnRect, 'Catch Log  [L]', 'logBtn', s.panel === 'log' || s.panel === 'both'],
    [shopBtnRect, 'Harbor Shop  [B]', 'shopBtn', s.panel === 'shop' || s.panel === 'both'],
  ]) {
    rrect(g, rect.x, rect.y, rect.w, rect.h, 12, active ? 0x8a5a24 : 0x16213d, 0.88);
    g.lineStyle(2, active ? 0xffc46b : 0x5a6e9e, 0.9);
    g.drawRoundedRect(rect.x, rect.y, rect.w, rect.h, 12); g.lineStyle(0);
    txt(key, label, rect.x + rect.w / 2, rect.y + rect.h / 2,
      { size: 15, color: active ? '#fff3d0' : INK, weight: 'bold', anchorY: 0.5 });
  }

  // Context help line.
  const help = {
    title: 'Hold SPACE or mouse to charge a cast · 1–3 change spot · L log · B shop',
    idle: 'Hold SPACE / mouse to charge — release to cast',
    charging: 'Release to cast!',
    casting: 'Away it goes…',
    waiting: 'Watch the bobber… strike when the fish bites!',
    bite: 'STRIKE NOW — press SPACE or click!',
    fight: 'Hold to reel, release to ease — keep tension in the green!',
    catchcard: 'Press SPACE or click to keep fishing',
    dayend: 'Press ENTER to start the next day',
  }[s.mode] ?? '';
  if (help && !s.panel) {
    const wdt = Math.max(340, help.length * 8.6 + 44);
    rrect(g, W / 2 - wdt / 2, 688, wdt, 26, 13, 0x0d1526, 0.72);
    txt('help', help, W / 2, 701, { size: 14.5, color: INK, anchorY: 0.5 });
  }

  if (s.message && s.messageT > 0) {
    const a = clamp(s.messageT, 0, 1);
    const wdt = s.message.length * 10.4 + 52;
    rrect(g, W / 2 - wdt / 2, 80, wdt, 38, 19, 0x3d2a12, 0.88 * a);
    g.lineStyle(1.6, 0xffc46b, 0.8 * a);
    g.drawRoundedRect(W / 2 - wdt / 2, 80, wdt, 38, 19); g.lineStyle(0);
    txt('toast', s.message, W / 2, 99, { size: 17, color: '#ffe9a8', weight: 'bold', anchorY: 0.5, alpha: a });
  }

  if (s.mode === 'charging') drawPowerMeter(g, txt, s);
  if (s.mode === 'fight') drawTensionMeter(g, txt, s, t);
  if (s.mode === 'bite') {
    txt('strike', '!', s.bobber.x, s.bobber.y - 76 + Math.sin(t * 10) * 3,
      { size: 34, color: '#8a4a12', family: SERIF, weight: 'bold', anchorY: 0.5 });
  }
}

const FALLBACK_FISH = {
  id: 'minnow', bodyW: 0.3, pattern: 'stripe',
  colors: { body: 0xe8853d, belly: 0xf7d9a8, fin: 0xf2a65a, accent: 0xb84a1e },
};

function drawPowerMeter(g, txt, s) {
  const x = 468, y = 150, w = 30, h = 230;
  panel(g, x - 14, y - 40, w + 28, h + 58, 0.82);
  txt('powerLbl', 'POWER', x + w / 2, y - 22, { size: 13, color: GOLD, weight: 'bold', anchorY: 0.5 });
  rrect(g, x, y, w, h, 8, 0x0d1526, 0.9);
  const fillH = h * s.power;
  const color = s.power < 0.55 ? 0x7fc97f : s.power < 0.85 ? 0xffc46b : 0xff6b5a;
  if (fillH > 4) rrect(g, x + 3, y + h - fillH, w - 6, fillH - 2, 6, color, 0.95);
  for (let i = 1; i < 5; i++) line(g, x, y + (h / 5) * i, x + w, y + (h / 5) * i, 1, 0xf6ecd2, 0.25);
  txt('powerPct', `${Math.round(s.power * 100)}%`, x + w / 2, y + h + 16,
    { size: 14, color: INK, weight: 'bold', anchorY: 0.5 });
}

function drawTensionMeter(g, txt, s, t) {
  const x = 390, y = 576, w = 500, h = 26;
  const [lo, hi] = s.greenZone;
  panel(g, x - 22, y - 64, w + 44, 116, 0.86);
  txt('fightLbl', `Reeling in the ${s.currentFish.species.name}!`, W / 2, y - 42,
    { size: 19, color: GOLD, family: SERIF, weight: 'bold', anchorY: 0.5 });
  // Fish stamina.
  rrect(g, x, y - 28, w, 10, 5, 0x0d1526, 0.9);
  rrect(g, x + 2, y - 26, (w - 4) * clamp(s.progress, 0, 1), 6, 3, 0x7fc7c4, 0.95);
  txt('stamLbl', 'fish stamina', x, y - 36, { size: 11, color: DIM, align: 'left', anchorY: 0.5 });
  // Tension zones: slack red, caution amber, green, caution, snap red.
  const seg = (from, to, color) => {
    if (to > from) rrect(g, x + (w * from) / 100, y, (w * (to - from)) / 100, h, 4, color, 0.92);
  };
  rrect(g, x - 3, y - 3, w + 6, h + 6, 8, 0x0d1526, 0.95);
  seg(0, 14, 0xc94f42); seg(14, lo, 0xe8a33d); seg(lo, hi, 0x58b368);
  seg(hi, 90, 0xe8a33d); seg(90, 100, 0xc94f42);
  const nx = x + (w * clamp(s.tension, 0, 100)) / 100;
  const danger = s.tension > 90 || s.tension < 14;
  polyNeedle(g, nx, y, h, danger && Math.sin(t * 16) > 0 ? 0xff6b5a : 0xfff3d0);
  txt('slackLbl', 'SLACK', x + 4, y + h + 15, { size: 11.5, color: '#ff9a7a', weight: 'bold', align: 'left', anchorY: 0.5 });
  txt('tensionLbl', 'LINE TENSION — hold / release', W / 2, y + h + 15,
    { size: 12.5, color: INK, weight: 'bold', anchorY: 0.5 });
  txt('snapLbl', 'SNAP!', x + w - 4, y + h + 15, { size: 11.5, color: '#ff9a7a', weight: 'bold', align: 'right', anchorY: 0.5 });
}

function polyNeedle(g, x, y, h, color) {
  g.beginFill(color, 1);
  g.drawPolygon([x - 8, y - 12, x + 8, y - 12, x, y - 2]);
  g.endFill();
  line(g, x, y - 2, x, y + h + 2, 3.4, color, 1);
}

export function drawTitle(g, txt, s, t) {
  txt('title1', 'LANTERN', 66, 128, { size: 82, color: '#fff3d0', family: SERIF, weight: 'bold', align: 'left', anchorY: 0.5, stroke: '#3d2a12', strokeWidth: 6 });
  txt('title2', 'TIDE', 66, 206, { size: 82, color: GOLD, family: SERIF, weight: 'bold', align: 'left', anchorY: 0.5, stroke: '#3d2a12', strokeWidth: 6 });
  line(g, 70, 248, 356, 248, 2.4, 0xd9a441, 0.9);
  circ(g, 366, 248, 4, 0xd9a441, 1);
  txt('subtitle', 'Dusk harbor fishing · three spots · nine species', 68, 272,
    { size: 17.5, color: INK, family: SERIF, align: 'left', anchorY: 0.5, stroke: '#16213d', strokeWidth: 4 });
  txt('subtitle2', 'One legendary Moonlit Koi.', 68, 298,
    { size: 17.5, color: '#ffe9a8', family: SERIF, align: 'left', anchorY: 0.5, stroke: '#16213d', strokeWidth: 4 });
  const blink = 0.65 + 0.35 * Math.sin(t * 3.2);
  rrect(g, 64, 326, 344, 42, 21, 0x3d2a12, 0.82);
  g.lineStyle(1.8, 0xffc46b, blink); g.drawRoundedRect(64, 326, 344, 42, 21); g.lineStyle(0);
  txt('startHint', 'Hold SPACE to charge your cast', 236, 347,
    { size: 16.5, color: '#ffe9a8', weight: 'bold', anchorY: 0.5, alpha: blink });
}

export function drawCatchCard(g, txt, s, t) {
  rrect(g, 0, 0, W, H, 0, 0x060a18, 0.38);
  const c = s.lastCatch;
  const x = 436, y = 128, w = 408, h = 430;
  const pop = 1 + Math.sin(Math.min(1, s.cardT * 3) * Math.PI) * 0.02;
  panel(g, x, y, w, h, 0.95);
  rrect(g, x + 14, y + 14, w - 28, 196, 12, 0x1d2c50, 1);
  // Little harbor scene inside the card header.
  for (let i = 0; i < 26; i++) {
    const sx = x + 26 + ((i * 137) % (w - 52));
    const sy = y + 26 + ((i * 61) % 70);
    circ(g, sx, sy, 1.3, 0xf4ecff, 0.75);
  }
  circ(g, x + w - 62, y + 52, 17, 0xf6ecd2, 0.95);
  circ(g, x + w - 53, y + 47, 14.5, 0x1d2c50, 1);
  for (let i = 0; i < 12; i++) {
    const wy = y + 150 + i * 5;
    line(g, x + 30 + (i * 53) % 300, wy, x + 90 + (i * 53) % 300, wy, 1.8, 0xaac4e8, 0.35);
  }
  const fishLen = Math.min(268, c.species.len * 1.55) * pop;
  drawFish(g, c.species, x + w / 2, y + 118 + Math.sin(t * 2.4) * 4, fishLen,
    Math.sin(t * 1.8) * 0.05, false, t * 7, { alpha: 1 });
  txt('cardHead', c.species.rarity >= 5 ? 'LEGENDARY CATCH!' : 'You caught a', x + w / 2, y + 238,
    { size: 16, color: DIM, weight: 'bold', anchorY: 0.5 });
  txt('cardName', c.species.name, x + w / 2, y + 272,
    { size: 36, color: GOLD, family: SERIF, weight: 'bold', anchorY: 0.5 });
  drawStars(g, x + w / 2, y + 304, c.species.rarity, 12);
  txt('cardWeight', `${c.weight.toFixed(2)} kg`, x + 118, y + 344,
    { size: 21, color: INK, weight: 'bold', anchorY: 0.5 });
  coinIcon(g, x + w - 148, y + 344, 12);
  txt('cardValue', `+${c.value} coins`, x + w - 128, y + 344,
    { size: 21, color: '#ffe9a8', weight: 'bold', align: 'left', anchorY: 0.5 });
  txt('cardDesc', c.species.desc, x + w / 2, y + 378,
    { size: 15, color: DIM, family: SERIF, anchorY: 0.5 });
  txt('cardHint', 'SPACE / click — keep fishing', x + w / 2, y + h - 26,
    { size: 13.5, color: DIM, anchorY: 0.5 });
}

export function drawLogPanel(g, txt, s, t) {
  const x = 66, y = 104, w = 540, h = 508;
  panel(g, x, y, w, h, 0.94);
  txt('logTitle', `Catch Log — Day ${s.day}`, x + 30, y + 40,
    { size: 27, color: GOLD, family: SERIF, weight: 'bold', align: 'left', anchorY: 0.5 });
  txt('logSub', `${s.spotObj.name} · ${s.catches} fish landed`, x + 30, y + 70,
    { size: 14, color: DIM, align: 'left', anchorY: 0.5 });
  line(g, x + 28, y + 88, x + w - 28, y + 88, 1.6, 0xd9a441, 0.6);
  const rows = s.log.slice(-8);
  if (!rows.length) {
    txt('logEmpty', 'No catches yet today — the lanterns are lit,', x + w / 2, y + 210,
      { size: 16, color: DIM, anchorY: 0.5 });
    txt('logEmpty2', 'the fish are waiting.', x + w / 2, y + 236, { size: 16, color: DIM, anchorY: 0.5 });
  }
  rows.forEach((entry, i) => {
    const ry = y + 118 + i * 42;
    if (i % 2 === 0) rrect(g, x + 20, ry - 19, w - 40, 38, 8, 0xf6ecd2, 0.06);
    drawFish(g, entry.species, x + 66, ry, 62, 0, false, t * 6 + i * 2, { alpha: 0.97 });
    txt(`logName${i}`, entry.species.name, x + 112, ry - 8,
      { size: 16.5, color: INK, weight: 'bold', align: 'left', anchorY: 0.5 });
    drawStars(g, x + 140, ry + 11, entry.species.rarity, 6.5);
    txt(`logMeta${i}`, `${entry.weight.toFixed(2)} kg · ${entry.spotName}`,
      x + 182, ry + 11, { size: 12.5, color: DIM, align: 'left', anchorY: 0.5 });
    coinIcon(g, x + w - 108, ry, 9);
    txt(`logVal${i}`, `${entry.value}`, x + w - 92, ry,
      { size: 17, color: '#ffe9a8', weight: 'bold', align: 'left', anchorY: 0.5 });
  });
  line(g, x + 28, y + h - 66, x + w - 28, y + h - 66, 1.6, 0xd9a441, 0.6);
  txt('logTotalLbl', "Today's catch is worth", x + 30, y + h - 38,
    { size: 17, color: INK, align: 'left', anchorY: 0.5 });
  coinIcon(g, x + w - 150, y + h - 38, 12);
  txt('logTotal', `${s.dayValue} coins`, x + w - 130, y + h - 38,
    { size: 23, color: '#ffe9a8', weight: 'bold', align: 'left', anchorY: 0.5 });
}

function shopIcon(g, id, x, y, t) {
  if (id === 'rod') {
    curve(g, x - 18, y + 18, x + 6, y - 8, x + 24, y - 22, 4, 0xa07c44, 1);
    curve(g, x + 24, y - 22, x + 30, y - 2, x + 26, y + 14, 1.6, 0xf0e6cc, 0.95);
    circ(g, x + 26, y + 17, 4.4, 0xd94f42, 1);
    circ(g, x - 8, y + 12, 6, 0x8a8f9e, 1);
  } else if (id === 'line') {
    circ(g, x, y, 19, 0x8a6a44, 1);
    circ(g, x, y, 14.5, 0xd8e6f5, 1);
    for (let i = -2; i <= 2; i++) line(g, x - 13, y + i * 5.4, x + 13, y + i * 5.4, 1.7, 0xaac4e8, 0.9);
    circ(g, x, y, 5, 0x6b4a2e, 1);
    curve(g, x + 14, y - 10, x + 30, y - 16, x + 28, y + 6, 1.8, 0xf0e6cc, 0.95);
  } else {
    curve(g, x - 20, y + 10, x - 6, y - 14, x + 8, y + 4, 7, 0xe89aa8, 1);
    curve(g, x + 8, y + 4, x + 18, y + 14, x + 24, y - 2, 6, 0xdd8296, 1);
    circ(g, x - 20, y + 10, 4.6, 0xf2b8c4, 1);
    circ(g, x - 22, y + 7, 1.7, 0x2c2118, 1);
    circ(g, x + 16, y - 16 + Math.sin(t * 4) * 2, 3, 0xbffcff, 0.9);
  }
}

export function drawShopPanel(g, txt, s, t) {
  const x = 674, y = 104, w = 540, h = 508;
  panel(g, x, y, w, h, 0.94);
  txt('shopTitle', 'Harbor Shop', x + 30, y + 40,
    { size: 27, color: GOLD, family: SERIF, weight: 'bold', align: 'left', anchorY: 0.5 });
  coinIcon(g, x + w - 128, y + 40, 12);
  txt('shopCoins', `${s.coins} coins`, x + w - 108, y + 40,
    { size: 19, color: '#ffe9a8', weight: 'bold', align: 'left', anchorY: 0.5 });
  txt('shopSub', 'Better gear, bigger fish, longer evenings.', x + 30, y + 70,
    { size: 14, color: DIM, align: 'left', anchorY: 0.5 });
  line(g, x + 28, y + 88, x + w - 28, y + 88, 1.6, 0xd9a441, 0.6);
  UPGRADES.forEach((up, i) => {
    const ry = 238 + i * 112;
    const lvl = s.upgrades[up.id];
    rrect(g, x + 20, ry - 50, w - 40, 100, 12, 0xf6ecd2, 0.055);
    circ(g, x + 66, ry, 34, 0x1d2c50, 1);
    ring(g, x + 66, ry, 34, 34, 1.8, 0xd9a441, 0.65);
    shopIcon(g, up.id, x + 66, ry, t);
    txt(`shopName${i}`, up.levels[lvl], x + 116, ry - 26,
      { size: 19, color: INK, family: SERIF, weight: 'bold', align: 'left', anchorY: 0.5 });
    for (let p = 0; p < 3; p++) {
      circ(g, x + 124 + p * 20, ry - 2, 6.4, p < lvl ? 0xffc46b : 0x3a4a6e, 1);
      if (p < lvl) circ(g, x + 122 + p * 20, ry - 4, 2.2, 0xfff3d0, 1);
    }
    txt(`shopEff${i}`, lvl > 0 ? up.effect(lvl) : up.nextEffect, x + 116, ry + 22,
      { size: 13.5, color: DIM, align: 'left', anchorY: 0.5 });
    if (lvl < 3) {
      txt(`shopNext${i}`, `next: ${up.levels[lvl + 1]}`, x + 116, ry + 40,
        { size: 12.5, color: '#9fb6c9', align: 'left', anchorY: 0.5 });
    }
    const r = shopBuyRect(i);
    const maxed = lvl >= 3;
    const afford = !maxed && s.coins >= up.costs[lvl];
    rrect(g, r.x, r.y, r.w, r.h, 11, maxed ? 0x2c3a55 : afford ? 0x8a5a24 : 0x3a3040, 0.96);
    g.lineStyle(2, maxed ? 0x5a6e9e : afford ? 0xffc46b : 0x6e5a6e, 0.95);
    g.drawRoundedRect(r.x, r.y, r.w, r.h, 11); g.lineStyle(0);
    if (maxed) {
      txt(`buy${i}`, 'MAXED', r.x + r.w / 2, r.y + r.h / 2,
        { size: 16, color: DIM, weight: 'bold', anchorY: 0.5 });
    } else {
      coinIcon(g, r.x + 30, r.y + r.h / 2, 10);
      txt(`buy${i}`, `${up.costs[lvl]}`, r.x + 48, r.y + r.h / 2,
        { size: 19, color: afford ? '#fff3d0' : '#a89ab0', weight: 'bold', align: 'left', anchorY: 0.5 });
      txt(`buyLbl${i}`, 'BUY', r.x + r.w - 14, r.y + r.h / 2,
        { size: 13, color: afford ? '#ffe3a0' : '#8a7a92', weight: 'bold', align: 'right', anchorY: 0.5 });
    }
  });
  txt('shopHint', 'Click a price to buy · B or Esc to close', x + w / 2, y + h - 30,
    { size: 13.5, color: DIM, anchorY: 0.5 });
}

export function drawDayEnd(g, txt, s, t) {
  rrect(g, 0, 0, W, H, 0, 0x060a18, 0.45);
  const x = 390, y = 150, w = 500, h = 400;
  panel(g, x, y, w, h, 0.96);
  txt('dayEndTitle', `Day ${s.day} — the lanterns dim`, x + w / 2, y + 52,
    { size: 29, color: GOLD, family: SERIF, weight: 'bold', anchorY: 0.5 });
  const best = s.log.reduce((a, e) => (!a || e.value > a.value ? e : a), null);
  if (best) {
    drawFish(g, best.species, x + w / 2, y + 138 + Math.sin(t * 2.2) * 3,
      Math.min(240, best.species.len * 1.4), 0, false, t * 6, { alpha: 1 });
    txt('dayBest', `Best catch: ${best.species.name} · ${best.weight.toFixed(2)} kg · ${best.value} coins`,
      x + w / 2, y + 208, { size: 16.5, color: INK, anchorY: 0.5 });
  } else {
    txt('dayBest', 'No fish today. The harbor keeps its secrets.', x + w / 2, y + 150,
      { size: 17, color: DIM, anchorY: 0.5 });
  }
  txt('dayStats', `${s.catches} fish landed`, x + 130, y + 262, { size: 20, color: INK, weight: 'bold', anchorY: 0.5 });
  coinIcon(g, x + w - 196, y + 262, 12);
  txt('dayValue', `${s.dayValue} coins earned`, x + w - 176, y + 262,
    { size: 20, color: '#ffe9a8', weight: 'bold', align: 'left', anchorY: 0.5 });
  txt('dayCoins', `Purse: ${s.coins} coins — spend them in the Harbor Shop [B]`,
    x + w / 2, y + 304, { size: 15, color: DIM, anchorY: 0.5 });
  const blink = 0.65 + 0.35 * Math.sin(t * 3.2);
  txt('dayNext', 'Press ENTER for the next day', x + w / 2, y + h - 44,
    { size: 18, color: '#ffe9a8', weight: 'bold', anchorY: 0.5, alpha: blink });
}

export { SERIF, SANS, INK, DIM, GOLD, panel, coinIcon };
