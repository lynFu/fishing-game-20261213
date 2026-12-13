// Scene composition: layers sky, mountains, water, fish, dock, angler, line,
// and effects in painter's order each frame.
import { W, H, HORIZON, DOCK_Y } from './config.js';
import {
  drawSkyDetails, drawMountains, drawWaterDetail, drawReeds, drawDock,
  drawAngler, drawFish, drawBobber, drawLine, drawRipples, drawParticles,
  drawFireflies, rrect, circ, ring, poly,
} from './art.js';

// Static scenery (sky, mountains, dock, reeds) is drawn once per spot into a
// bitmap-cached layer; only water, fish, angler, and effects redraw per frame.
export function drawStaticScene(g, s, t) {
  drawSkyDetails(g, t);
  drawMountains(g, t);
  drawReeds(g, 540, HORIZON + 26, Math.round(16 * s.spotObj.reedDensity), 74, t, 500);
  drawReeds(g, 1216, HORIZON + 40, Math.round(20 * s.spotObj.reedDensity), 96, t, 900);
  drawDock(g, t, s.spotObj);
  drawReeds(g, 34, DOCK_Y + 118, Math.round(14 * s.spotObj.reedDensity), 150, t, 1300);
  drawReeds(g, 1246, H + 16, Math.round(18 * s.spotObj.reedDensity), 210, t, 2100);
  drawReeds(g, 8, H + 20, Math.round(10 * s.spotObj.reedDensity), 170, t, 2600);
}

export function drawScene(g, s, t) {

  // Fish shadows circling under the surface, plus any hero fish the current
  // moment wants clearly visible (title cover, fight, catch leap).
  for (const sh of s.shadows) {
    drawFish(g, sh.species, sh.x, sh.y, sh.len, sh.angle, sh.flip, sh.phase,
      { silhouette: true, alpha: 0.55 });
  }
  if (s.heroFish) {
    const f = s.heroFish;
    drawFish(g, f.species, f.x, f.y, f.len, f.angle, f.flip, f.phase, { alpha: f.alpha ?? 0.96 });
  }
  // A translucent depth tint over the open water so fish read as submerged,
  // then surface shimmer and reflections on top.
  rrect(g, 520, HORIZON, W - 520, H - HORIZON, 0, 0x16304f, 0.20);
  drawWaterDetail(g, t, s.spotObj);
  drawRipples(g, s.ripples);

  // Angler, then the line to whatever is on its end.
  const rod = drawAngler(g, t, s.rodBend, s.swing, s.holding && s.mode === 'fight');
  s.rodTip = rod.tip;
  if (s.lineTarget) {
    drawLine(g, rod.tip, s.lineTarget, s.lineSag, s.mode === 'fight' ? s.tension / 100 : null);
  }
  if (s.bobber.visible) {
    drawBobber(g, s.bobber.x, s.bobber.y, s.dip, t);
  }
  if (s.mode === 'bite' && s.bobber.visible) {
    // Expanding strike ring + exclamation burst over the bobber.
    const p = (t * 1.6) % 1;
    ring(g, s.bobber.x, s.bobber.y + 4, 18 + p * 54, (18 + p * 54) * 0.32, 3, 0xffdf8a, 0.85 * (1 - p));
    const bx = s.bobber.x, by = s.bobber.y - 74 + Math.sin(t * 10) * 3;
    const star = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 ? 21 : 30;
      star.push([bx + Math.cos(a) * r, by + Math.sin(a) * r]);
    }
    poly(g, star, 0xffc46b, 0.96);
    circ(g, bx, by, 19, 0xfff3d0, 1);
  }

  drawParticles(g, s.particles);
  drawFireflies(g, t);
}
