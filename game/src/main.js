// Lantern Tide — game state, input, and the cast → bite → fight → catch loop.
// Deterministic screenshot scenes live behind ?shot=title|bite|catch|log.
import { W, H, SPOTS, UPGRADES, CASTS_PER_DAY } from './config.js';
import { mulberry32, clamp, lerp, easeOut } from './random.js';
import { SPECIES, pickSpecies, rollCatch } from './species.js';
import { createBackdrop, rodGeometry } from './art.js';
import { drawScene, drawStaticScene } from './world.js';
import {
  drawHUD, drawTitle, drawCatchCard, drawLogPanel, drawShopPanel, drawDayEnd,
  spotTabRect, logBtnRect, shopBtnRect, shopBuyRect, inRect, SANS,
} from './hud.js';
import { sfx } from './sound.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261213) || 20261213;

const app = new PIXI.Application({
  width: W, height: H, antialias: true, resolution: 1,
  backgroundColor: 0x141d3d, preserveDrawingBuffer: true,
});
document.getElementById('stage').appendChild(app.view);
function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  app.view.style.width = `${Math.floor(W * scale)}px`;
  app.view.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas); fitCanvas();

app.ticker.maxFPS = 30;
const backdrop = createBackdrop();
const worldLayer = new PIXI.Container();
const staticG = new PIXI.Graphics();
const sceneG = new PIXI.Graphics();
worldLayer.addChild(backdrop.back, staticG, sceneG, backdrop.glowLayer);
let staticSpot = -1;
const hudG = new PIXI.Graphics();
const textLayer = new PIXI.Container();
app.stage.addChild(worldLayer, hudG, textLayer);

/* Pooled text: one PIXI.Text per key, restyled only when its look changes. */
const textPool = new Map();
function beginTextFrame() { for (const e of textPool.values()) e.obj.visible = false; }
function txt(key, str, x, y, opts = {}) {
  let e = textPool.get(key);
  if (!e) { e = { obj: new PIXI.Text('', {}), sig: '' }; textPool.set(key, e); textLayer.addChild(e.obj); }
  const sig = [opts.size ?? 16, opts.color ?? '#f6ecd2', opts.family ?? SANS, opts.weight ?? 'normal',
    opts.stroke ?? '', opts.strokeWidth ?? 0].join('|');
  if (e.sig !== sig) {
    e.sig = sig;
    const style = {
      fontFamily: opts.family ?? SANS, fontSize: opts.size ?? 16,
      fill: opts.color ?? '#f6ecd2', fontWeight: opts.weight ?? 'normal',
    };
    if (opts.stroke) { style.stroke = opts.stroke; style.strokeThickness = opts.strokeWidth ?? 3; }
    e.obj.style = new PIXI.TextStyle(style);
  }
  if (e.obj.text !== str) e.obj.text = str;
  e.obj.anchor.set(opts.align === 'left' ? 0 : opts.align === 'right' ? 1 : 0.5, opts.anchorY ?? 0);
  e.obj.position.set(x, y);
  e.obj.alpha = opts.alpha ?? 1;
  e.obj.visible = true;
}

/* ---------------- state ---------------- */
const byId = (id) => SPECIES.find((s) => s.id === id);
function logEntry(id, weight, value, spotName) {
  return { species: byId(id), weight, value, spotName };
}

function freshState() {
  return {
    rng: mulberry32(seed), t: 0, mode: 'title', panel: null,
    spot: 1, spotObj: SPOTS[1], coins: 46, catches: 0, day: 1,
    castsLeft: CASTS_PER_DAY, dayValue: 0, log: [],
    upgrades: { rod: 0, line: 0, bait: 0 },
    power: 0, powerDir: 1, holding: false,
    bobber: { x: 884, y: 548, visible: true }, dip: 0,
    castFrom: { x: 0, y: 0 }, castTo: { x: 0, y: 0 }, castT: 0,
    biteTimer: 3, biteWindow: 0, nibbleT: 1.4,
    currentFish: null, lastCatch: null, cardT: 0,
    tension: 52, progress: 0, greenZone: [34, 70],
    snapT: 0, slackT: 0, runPhase: 0, fishStartX: 880,
    heroFish: null, shadows: [], particles: [], ripples: [],
    rodBend: 0.1, swing: 0, lineTarget: null, lineSag: 46, rodTip: null,
    message: '', messageT: 0, shake: 0, reelClickT: 0,
  };
}
const s = freshState();

function makeShadows(n) {
  s.shadows = Array.from({ length: n }, (_, i) => ({
    species: SPECIES[(i * 3 + 1) % SPECIES.length],
    cx: 900, cy: 592, radius: 90 + i * 46, angle: i * 2.2,
    speed: 0.35 + i * 0.13, x: 900, y: 592, len: 92 + i * 26,
    flip: false, phase: i * 2,
  }));
}
makeShadows(3);
s.heroFish = { species: byId('koi'), x: 938, y: 586, len: 148, angle: Math.PI - 0.08, flip: true, phase: 1.2, alpha: 0.96 };
s.lineTarget = { x: s.bobber.x, y: s.bobber.y - 17 };

function toast(msg) { s.message = msg; s.messageT = 2.6; }

function splash(x, y, n = 22, spread = 130, color = 0xd8e6f5) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (s.rng() - 0.5) * 1.7;
    const v = spread * (0.35 + s.rng() * 0.85);
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + s.rng() * 2.8, color, age: 0, life: 0.45 + s.rng() * 0.5, gravity: 520,
    });
  }
  s.ripples.push({ x, y: y + 4, age: 0, life: 1.5, speed: 74 });
}
function sparkle(x, y, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = s.rng() * Math.PI * 2, v = 30 + s.rng() * 110;
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      r: 1.8 + s.rng() * 2.6, color: i % 3 ? 0xffc46b : 0xfff3d0,
      age: 0, life: 0.7 + s.rng() * 0.7, gravity: 130,
    });
  }
}

/* ---------------- flow ---------------- */
function setSpot(i) {
  if (i === s.spot || s.mode === 'fight' || s.mode === 'casting' || s.mode === 'charging') return;
  s.spot = i; s.spotObj = SPOTS[i];
  sfx.ui();
  toast(`${s.spotObj.name} — ${s.spotObj.blurb}`);
  if (s.mode === 'waiting' || s.mode === 'bite') goIdle();
  makeShadows(3);
}

function goIdle() {
  s.mode = s.castsLeft <= 0 ? 'dayend' : 'idle';
  s.heroFish = null; s.currentFish = null; s.holding = false;
  s.bobber.visible = s.mode === 'idle';
  s.bobber.x = 566; s.bobber.y = 522;
  s.dip = 0;
}

function startCharge() {
  if (s.castsLeft <= 0) { s.mode = 'dayend'; return; }
  s.mode = 'charging'; s.power = 0; s.powerDir = 1;
  s.heroFish = null; s.bobber.visible = false;
}

function releaseCast() {
  const spot = s.spotObj;
  const reach = spot.castMin + s.power * (spot.castMax - spot.castMin) + s.upgrades.rod * 45;
  s.castTo = {
    x: clamp(reach, 600, 1180),
    y: lerp(spot.bobberY[0], spot.bobberY[1], clamp(s.power, 0, 1)) + (s.rng() - 0.5) * 22,
  };
  const tip = rodGeometry(-0.2, 0).tip;
  s.castFrom = { x: tip.x, y: tip.y };
  s.castT = 0; s.mode = 'casting';
  s.castsLeft -= 1;
  s.bobber.visible = true;
  sfx.cast();
}

function landBobber() {
  s.bobber.x = s.castTo.x; s.bobber.y = s.castTo.y;
  s.mode = 'waiting';
  s.biteTimer = (2.4 + s.rng() * 3.4) / (1 + s.upgrades.bait * 0.35);
  s.nibbleT = 0.9 + s.rng();
  splash(s.bobber.x, s.bobber.y, 20, 110);
  sfx.splash();
  makeShadows(3 + Math.floor(s.rng() * 2));
}

function startBite() {
  s.mode = 'bite'; s.biteWindow = 0.95; s.dip = 15;
  const species = pickSpecies(s.rng, s.spot, s.upgrades.bait);
  s.currentFish = rollCatch(s.rng, species);
  splash(s.bobber.x, s.bobber.y, 14, 90);
  sfx.bite();
}

function hookFish() {
  s.mode = 'fight'; s.holding = true;
  s.progress = 0; s.tension = 54; s.snapT = 0; s.slackT = 0; s.runPhase = s.rng() * 6;
  const lvl = s.upgrades.line;
  s.greenZone = [34 - lvl * 4, 70 + lvl * 5];
  s.fishStartX = s.bobber.x;
  const sp = s.currentFish.species;
  s.heroFish = {
    species: sp, x: s.bobber.x + 26, y: s.bobber.y + 30,
    len: Math.min(215, sp.len * 1.18), angle: Math.PI - 0.22, flip: true, phase: 0, alpha: 0.98,
  };
  splash(s.bobber.x, s.bobber.y, 34, 180);
  s.shake = 5;
  sfx.hook(); sfx.splash(true);
  toast(`It's on! A ${sp.name}!`);
}

function landCatch() {
  const c = s.currentFish;
  s.coins += c.value; s.catches += 1; s.dayValue += c.value;
  s.log.push({ ...c, spotName: s.spotObj.name });
  s.lastCatch = c; s.cardT = 0;
  s.mode = 'catchcard'; s.holding = false;
  s.heroFish = null; s.bobber.visible = false; s.lineTarget = null;
  sparkle(W / 2, 250, 40);
  sfx.catchJingle(c.species.rarity); sfx.coin();
}

function loseFish(reason) {
  if (s.heroFish) splash(s.heroFish.x, Math.min(s.heroFish.y, 640), 30, 170);
  toast(reason);
  sfx.splash(true);
  goIdle();
}

function buy(i) {
  const up = UPGRADES[i];
  const lvl = s.upgrades[up.id];
  if (lvl >= 3) { sfx.deny(); return; }
  const cost = up.costs[lvl];
  if (s.coins < cost) { toast(`Need ${cost} coins for the ${up.levels[lvl + 1]}`); sfx.deny(); return; }
  s.coins -= cost; s.upgrades[up.id] = lvl + 1;
  toast(`${up.levels[lvl + 1]} — ${up.effect(lvl + 1)}`);
  sfx.buy();
}

function nextDay() {
  s.day += 1; s.castsLeft = CASTS_PER_DAY; s.dayValue = 0;
  s.catches = 0; s.log = []; s.panel = null;
  goIdle();
  toast(`Day ${s.day} — the lanterns are lit again`);
  sfx.ui();
}

/* ---------------- input ---------------- */
function press() {
  sfx.unlock();
  if (s.panel) return;
  if (s.mode === 'title' || s.mode === 'idle') startCharge();
  else if (s.mode === 'bite') hookFish();
  else if (s.mode === 'fight') s.holding = true;
  else if (s.mode === 'waiting') { s.dip = Math.max(s.dip, 5); toast('Too soon… wait for the bite'); }
  else if (s.mode === 'catchcard') goIdle();
}
function release() {
  if (s.mode === 'charging') releaseCast();
  else if (s.mode === 'fight') s.holding = false;
}

function canvasPos(ev) {
  const r = app.view.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
}
app.view.addEventListener('pointerdown', (ev) => {
  sfx.unlock();
  const p = canvasPos(ev);
  if (s.panel === 'shop' || s.panel === 'both') {
    for (let i = 0; i < 3; i++) if (inRect(shopBuyRect(i), p.x, p.y)) { buy(i); return; }
  }
  if (inRect(logBtnRect, p.x, p.y)) { s.panel = s.panel === 'log' ? null : 'log'; sfx.ui(); return; }
  if (inRect(shopBtnRect, p.x, p.y)) { s.panel = s.panel === 'shop' ? null : 'shop'; sfx.ui(); return; }
  for (let i = 0; i < 3; i++) if (inRect(spotTabRect(i), p.x, p.y)) { setSpot(i); return; }
  if (s.panel) { s.panel = null; return; }
  press();
});
addEventListener('pointerup', release);
app.view.addEventListener('contextmenu', (ev) => ev.preventDefault());

addEventListener('keydown', (ev) => {
  if (ev.code === 'Space') { ev.preventDefault(); if (!ev.repeat) press(); }
  else if (ev.key >= '1' && ev.key <= '3') setSpot(Number(ev.key) - 1);
  else if (ev.key === 'l' || ev.key === 'L') { s.panel = s.panel === 'log' ? null : 'log'; sfx.ui(); }
  else if (ev.key === 'b' || ev.key === 'B') { s.panel = s.panel === 'shop' ? null : 'shop'; sfx.ui(); }
  else if (ev.key === 'Escape') s.panel = null;
  else if (ev.key === 'Enter') {
    if (s.mode === 'dayend') nextDay();
    else if (s.mode === 'catchcard') goIdle();
  }
});
addEventListener('keyup', (ev) => {
  if (ev.code === 'Space') { ev.preventDefault(); release(); }
});

/* ---------------- screenshot presets ---------------- */
function presetLog(entries) {
  s.log = entries;
  s.catches = entries.length;
  s.dayValue = entries.reduce((a, e) => a + e.value, 0);
}
function applyShot(name) {
  s.t = 4.2;
  if (name === 'title') {
    s.coins = 46; s.castsLeft = 10;
    presetLog([logEntry('perch', 0.72, 14, 'Lantern Pier'), logEntry('koi', 1.64, 22, 'Lantern Pier')]);
    s.ripples.push({ x: s.bobber.x, y: s.bobber.y + 4, age: 0.35, life: 1.6, speed: 62 });
  } else if (name === 'bite') {
    s.mode = 'fight'; s.coins = 58; s.castsLeft = 9; s.holding = true;
    presetLog([
      logEntry('perch', 0.72, 14, 'Lantern Pier'),
      logEntry('koi', 1.64, 22, 'Lantern Pier'),
      logEntry('catfish', 3.1, 35, 'Lantern Pier'),
    ]);
    s.currentFish = { species: byId('pike'), weight: 2.84, value: 34 };
    s.tension = 63; s.progress = 0.46; s.greenZone = [34, 70];
    s.bobber = { x: 918, y: 524, visible: true }; s.dip = 10;
    s.fishStartX = 1090;
    s.heroFish = { species: byId('pike'), x: 1002, y: 550, len: 198, angle: Math.PI - 0.3, flip: true, phase: 2.1, alpha: 0.98 };
    s.rodBend = 0.78; s.lineSag = 14;
    toast("It's on! A Reed Pike!");
    splash(918, 528, 30, 190);
    s.ripples.push({ x: 918, y: 532, age: 0.3, life: 1.6, speed: 88 });
    s.ripples.push({ x: 1006, y: 552, age: 0.55, life: 1.6, speed: 70 });
  } else if (name === 'catch') {
    s.mode = 'catchcard'; s.coins = 82; s.castsLeft = 8; s.cardT = 1;
    presetLog([
      logEntry('perch', 0.72, 14, 'Lantern Pier'),
      logEntry('bream', 1.2, 22, 'Lantern Pier'),
      logEntry('catfish', 3.1, 35, 'Lantern Pier'),
      logEntry('koi', 1.84, 24, 'Lantern Pier'),
    ]);
    s.lastCatch = { species: byId('koi'), weight: 1.84, value: 24 };
    s.heroFish = null; s.bobber.visible = false; s.lineTarget = null; s.rodBend = 0.06;
    sparkle(W / 2, 250, 34);
  } else if (name === 'log') {
    s.mode = 'idle'; s.panel = 'both'; s.coins = 96; s.castsLeft = 6;
    s.upgrades = { rod: 1, line: 1, bait: 0 };
    presetLog([
      logEntry('minnow', 0.24, 8, 'Reed Shallows'),
      logEntry('perch', 0.72, 14, 'Lantern Pier'),
      logEntry('bream', 1.2, 22, 'Lantern Pier'),
      logEntry('koi', 2.1, 31, 'Reed Shallows'),
      logEntry('pike', 1.9, 18, 'Reed Shallows'),
      logEntry('catfish', 3.4, 45, 'Deep Channel'),
    ]);
    s.heroFish = null;
    s.bobber = { x: 640, y: 556, visible: true };
    s.lineTarget = { x: 640, y: 539 };
  }
}
if (shot) applyShot(shot);

/* ---------------- update ---------------- */
function update(dt) {
  s.t += dt;
  if (s.messageT > 0) s.messageT -= dt;
  s.shake = Math.max(0, s.shake - dt * 16);

  // Ambient / circling shadows.
  const focus = (s.mode === 'waiting' || s.mode === 'bite')
    ? { x: s.bobber.x, y: s.bobber.y + 46 } : { x: 905, y: 596 };
  for (const sh of s.shadows) {
    sh.angle += dt * sh.speed * (s.mode === 'bite' ? 2.2 : 1);
    const radius = s.mode === 'waiting' ? Math.max(44, sh.radius - (3.4 - Math.max(0, s.biteTimer)) * 16) : sh.radius;
    sh.x = focus.x + Math.cos(sh.angle) * radius;
    sh.y = focus.y + Math.sin(sh.angle) * radius * 0.34;
    const heading = Math.atan2(Math.cos(sh.angle) * 0.34, -Math.sin(sh.angle));
    sh.angleDraw = heading;
    sh.flip = Math.cos(heading) < 0;
    if (sh.flip) sh.angleDraw = heading + Math.PI;
    sh.phase += dt * 7;
  }

  switch (s.mode) {
    case 'charging': {
      s.power += s.powerDir * dt / 1.35;
      if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
      if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
      s.rodBend = -0.25 - s.power * 0.55;
      s.swing = s.power * 0.3;
      const tip = rodGeometry(s.rodBend, s.swing).tip;
      s.lineTarget = { x: tip.x + 8, y: tip.y + 74 };
      s.lineSag = 4;
      break;
    }
    case 'casting': {
      s.castT += dt / 0.78;
      const u = clamp(s.castT, 0, 1);
      s.swing = lerp(0.3, -0.12, easeOut(u));
      s.rodBend = lerp(-0.7, 0.12, easeOut(u));
      s.bobber.x = lerp(s.castFrom.x, s.castTo.x, u);
      s.bobber.y = lerp(s.castFrom.y, s.castTo.y, u) - Math.sin(u * Math.PI) * 150;
      s.lineTarget = { x: s.bobber.x, y: s.bobber.y - 10 };
      s.lineSag = 26 + u * 30;
      if (s.castT >= 1) landBobber();
      break;
    }
    case 'waiting': {
      s.rodBend = 0.14; s.swing = 0; s.lineSag = 52;
      s.dip = Math.max(0, s.dip - dt * 26);
      s.nibbleT -= dt;
      if (s.nibbleT <= 0) { s.dip = 5 + s.rng() * 4; s.nibbleT = 0.8 + s.rng() * 1.6; s.ripples.push({ x: s.bobber.x, y: s.bobber.y + 4, age: 0, life: 1.2, speed: 46 }); }
      s.lineTarget = { x: s.bobber.x, y: s.bobber.y - 17 + s.dip };
      s.biteTimer -= dt;
      if (s.biteTimer <= 0) startBite();
      break;
    }
    case 'bite': {
      s.rodBend = 0.5; s.lineSag = 22;
      s.dip = 13 + Math.sin(s.t * 18) * 3;
      s.lineTarget = { x: s.bobber.x, y: s.bobber.y - 4 };
      s.biteWindow -= dt;
      if (s.biteWindow <= 0) {
        toast('It slipped away… cast again when ready');
        sfx.escape();
        s.currentFish = null;
        s.mode = 'waiting';
        s.biteTimer = (2 + s.rng() * 2.6) / (1 + s.upgrades.bait * 0.35);
      }
      break;
    }
    case 'fight': {
      const sp = s.currentFish.species;
      s.runPhase += dt * (1.5 + sp.strength * 0.55);
      const run = Math.max(0, Math.sin(s.runPhase)) ** 2; // fish surges
      const pull = sp.strength * (7 + run * 30);
      s.tension += (s.holding ? 34 : -30) * dt + (pull - 9) * dt;
      s.tension = clamp(s.tension, 0, 100);
      const [lo, hi] = s.greenZone;
      const inGreen = s.tension >= lo && s.tension <= hi;
      const inAmber = s.tension >= 14 && s.tension <= 90;
      if (inGreen) s.progress += dt * (s.holding ? 0.145 : 0.075) / Math.sqrt(sp.strength);
      else if (inAmber) s.progress += dt * 0.035;
      s.progress = clamp(s.progress, 0, 1);
      if (s.tension > 92) { s.snapT += dt; s.shake = Math.max(s.shake, 3.4); } else s.snapT = Math.max(0, s.snapT - dt * 2);
      if (s.tension < 12) s.slackT += dt; else s.slackT = Math.max(0, s.slackT - dt * 2);
      if (s.holding) {
        s.reelClickT -= dt;
        if (s.reelClickT <= 0) { sfx.reel(); s.reelClickT = 0.09; }
      }
      // Fish thrashes near the surface, drawn toward the dock as it tires.
      const f = s.heroFish;
      const targetX = lerp(s.fishStartX + 30, 585, s.progress);
      f.x = lerp(f.x, targetX + Math.sin(s.runPhase * 1.7) * 42 * (1 - s.progress * 0.6), dt * 2.4);
      f.y = s.bobber.y + 26 + Math.sin(s.t * 5.2) * 9 - run * 20;
      f.angle = Math.PI - 0.22 + Math.sin(s.t * 6.4) * 0.16;
      f.phase += dt * (10 + run * 9);
      s.bobber.x = f.x - f.len * 0.42;
      s.bobber.y = clamp(f.y - 24, 492, 640);
      s.dip = 8;
      s.rodBend = 0.34 + (s.tension / 100) * 0.62;
      s.swing = 0; s.lineSag = lerp(30, 6, s.tension / 100);
      s.lineTarget = { x: f.x - f.len * 0.46, y: f.y - 6 };
      if (run > 0.82 && s.rng() < dt * 7) {
        splash(f.x, clamp(f.y - 8, 480, 650), 12, 150);
        sfx.thrash();
        s.shake = Math.max(s.shake, 2.2);
      }
      if (s.snapT > 0.55) { sfx.snap(); loseFish('The line snapped! Ease off when it surges'); }
      else if (s.slackT > 1.15) { sfx.escape(); loseFish('Too much slack — it shook the hook'); }
      else if (s.progress >= 1) landCatch();
      break;
    }
    case 'catchcard': {
      s.cardT += dt; s.rodBend = 0.06; s.swing = 0;
      break;
    }
    default: { // title / idle / dayend
      s.rodBend = s.mode === 'title' ? 0.16 : 0.08;
      s.swing = 0; s.lineSag = 54;
      if (s.bobber.visible) s.lineTarget = { x: s.bobber.x, y: s.bobber.y - 17 };
      if (s.heroFish) s.heroFish.phase += dt * 5;
    }
  }

  for (const p of s.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
  }
  s.particles = s.particles.filter((p) => p.age < p.life);
  for (const r of s.ripples) r.age += dt;
  s.ripples = s.ripples.filter((r) => r.age < r.life);
}

/* ---------------- render ---------------- */
function render() {
  const t = s.t;
  backdrop.sky.tint = s.spotObj.skyTint;
  backdrop.water.tint = s.spotObj.waterTint;
  backdrop.lanternGlows.forEach((glow, i) => {
    glow.visible = i === 0 || i < s.spotObj.lanterns;
    glow.alpha = 0.5 + 0.09 * Math.sin(t * 7 + i * 2.4) * Math.sin(t * 3.1 + i);
  });
  worldLayer.position.set(
    s.shake ? (Math.random() - 0.5) * s.shake : 0,
    s.shake ? (Math.random() - 0.5) * s.shake * 0.7 : 0,
  );
  // Shadows carry their heading in angleDraw; world.js reads sh.angle.
  for (const sh of s.shadows) { sh.drawAngle = sh.angleDraw ?? 0; }
  const shadowView = s.shadows.map((sh) => ({ ...sh, angle: sh.drawAngle }));
  if (staticSpot !== s.spot) {
    staticSpot = s.spot;
    staticG.cacheAsBitmap = false;
    staticG.clear();
    drawStaticScene(staticG, s, t);
    staticG.cacheAsBitmap = true;
  }
  sceneG.clear();
  drawScene(sceneG, { ...s, shadows: shadowView }, t);

  hudG.clear();
  beginTextFrame();
  drawHUD(hudG, txt, s, t);
  if (s.mode === 'title') drawTitle(hudG, txt, s, t);
  if (s.panel === 'log' || s.panel === 'both') drawLogPanel(hudG, txt, s, t);
  if (s.panel === 'shop' || s.panel === 'both') drawShopPanel(hudG, txt, s, t);
  if (s.mode === 'catchcard') drawCatchCard(hudG, txt, s, t);
  if (s.mode === 'dayend' && !s.panel) drawDayEnd(hudG, txt, s, t);
}

if (shot) {
  // Deterministic frozen frame: settle shadow headings, then keep rendering
  // the same instant (Pixi needs its ticker alive to present the canvas).
  update(0.0001);
  s.t = 4.2;
  render();
  app.renderer.render(app.stage);
  app.ticker.stop(); // frozen frame stays in the preserved drawing buffer
} else {
  app.ticker.add(() => {
    update(Math.min(0.033, app.ticker.deltaMS / 1000));
    render();
  });
}
