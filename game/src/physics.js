// Stone physics: ice friction, spin curl, sweeping, collisions, scoring.
import { SHEET, HOUSE, HOG_X, BACK_X, STONE_R, FRICTION, CURL,
         SWEEP_FRICTION_CUT, SWEEP_CURL_CUT } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false,
           out: false, swept: 0, trail: [] };
}
export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
export const inHouse = (s) => !s.out && distToButton(s) <= HOUSE.rings[0] + STONE_R * 0.4;
export const inFreeGuardZone = (s) =>
  !s.out && s.x > HOG_X && s.x < HOUSE.x - HOUSE.rings[0] &&
  Math.abs(s.y - HOUSE.y) < HOUSE.rings[0] && !inHouse(s);

// One physics tick. `sweep` = {x,y,active} brush position; a brush working
// just ahead of a moving stone cuts its friction and straightens its curl.
export function stepStones(stones, dt, sweep, events) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = speedOf(s);
    if (sp < 4) { s.vx = s.vy = 0; s.moving = false; continue; }
    const brushed = sweep.active &&
      Math.hypot(sweep.x - (s.x + s.vx / sp * 34), sweep.y - (s.y + s.vy / sp * 34)) < 64;
    s.swept = brushed ? Math.min(1, s.swept + dt * 5) : Math.max(0, s.swept - dt * 2);
    // Curl: sideways acceleration, strongest mid-slide, killed by sweeping.
    const bend = CURL * s.spin * Math.min(1, sp / 260) * (1 - SWEEP_CURL_CUT * s.swept);
    s.vx += (-s.vy / sp) * bend * dt;
    s.vy += (s.vx / sp) * bend * dt;
    const drag = FRICTION * (1 - SWEEP_FRICTION_CUT * s.swept) * dt;
    const next = Math.max(0, sp - drag);
    s.vx *= next / sp; s.vy *= next / sp;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6 + sp * dt * 0.004;
    s.trail.push({ x: s.x, y: s.y, swept: s.swept });
    if (s.trail.length > 240) s.trail.shift();
    if (s.x > BACK_X + 60 || s.y < SHEET.y - 30 || s.y > SHEET.y + SHEET.h + 30) {
      s.out = true; s.moving = false; s.vx = s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }
  // Equal-mass elastic collisions, a little energy lost to the granite clack.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d === 0 || d >= STONE_R * 2) continue;
    const nx = dx / d, ny = dy / d, overlap = STONE_R * 2 - d;
    a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
    b.x += nx * overlap / 2; b.y += ny * overlap / 2;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) continue;
    const impulse = rel * 0.94;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    a.moving = speedOf(a) > 4; b.moving = speedOf(b) > 4;
    b.spin = a.spin * 0.35; // a struck stone inherits a whisper of turn
    events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
  }
}

export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);

// Dotted aim preview: integrate the same friction/curl with no collisions.
export function previewPath(x, y, angle, speed, spin) {
  const ghost = makeStone(0, x, y);
  ghost.vx = Math.cos(angle) * speed; ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin; ghost.moving = true;
  const pts = [], events = [];
  for (let i = 0; i < 900 && ghost.moving && !ghost.out; i++) {
    stepStones([ghost], 1 / 60, { x: 0, y: 0, active: false }, events);
    if (i % 7 === 0) pts.push({ x: ghost.x, y: ghost.y });
  }
  return { pts, rest: { x: ghost.x, y: ghost.y } };
}

// End scoring: only the team holding shot rock counts, one per stone that
// sits in the house closer than the other team's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const team = live[0].team;
  const counting = [];
  for (const s of live) { if (s.team !== team) break; counting.push(s); }
  return { team, points: counting.length, counting };
}

// A stone that stops short of the hog line (untouched) is removed.
export function hogLineViolation(stone, touchedAny) {
  return !touchedAny && !stone.out && stone.x < HOG_X;
}
