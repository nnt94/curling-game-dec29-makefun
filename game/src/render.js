// All drawing: dawn river-ice sheet, house, stones, brush trail, scoreboard.
// Original art: kite silhouettes over a frozen river, coral vs indigo teams.
import { VIEW, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, SHOT_CALLS, AI_SKIPS } from './config.js';
import { distToButton, inHouse } from './physics.js';

const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align = 'left', weight = 700) {
  c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
// Deterministic pseudo-random for ice texture so frames never shimmer.
function seeded(n) { let x = n * 2654435761 % 4294967296; return () => (x = x * 1664525 + 1013904223 % 4294967296) / 4294967296; }

function drawBackdrop(c, t) {
  const g = c.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#123a52'); g.addColorStop(0.55, '#0d2c42'); g.addColorStop(1, '#081e30');
  c.fillStyle = g; c.fillRect(0, 0, VIEW.w, VIEW.h);
  // Dawn glow + low sun over the far bank.
  const sun = c.createRadialGradient(1120, 40, 8, 1120, 40, 340);
  sun.addColorStop(0, 'rgba(255,183,120,0.85)'); sun.addColorStop(1, 'rgba(255,183,120,0)');
  c.fillStyle = sun; c.fillRect(700, 0, 580, 380);
  c.fillStyle = '#ffd9a0'; c.beginPath(); c.arc(1120, 40, 26, 0, 7); c.fill();
  // Kites drifting over the river (the festival the game is named for).
  const rnd = seeded(7);
  for (let i = 0; i < 14; i++) {
    const kx = (rnd() * VIEW.w + t * (4 + i)) % (VIEW.w + 80) - 40;
    const ky = 18 + rnd() * 52 + Math.sin(t * 0.7 + i * 2.1) * 5;
    const cols = ['#ff6b4a', '#ffc24a', '#3ec6b8', '#ff8fb2', '#7aa2ff'];
    c.save(); c.translate(kx, ky); c.rotate(Math.sin(t + i) * 0.25);
    c.fillStyle = cols[i % cols.length];
    c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 0); c.lineTo(0, 13); c.lineTo(-8, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, 13); c.quadraticCurveTo(6, 24, -3, 34); c.stroke();
    c.restore();
  }
  text(c, 'KITEFALL CURLING', 56, 36, 34, '#ffffff');
  text(c, '10 ENDS · 16 STONES AN END · 6 SHOT CALLS · 4 AI SKIPS · HOUSE ZOOM · COUNTING ORDER · REPLAY',
       58, 66, 14.5, '#9fd8e8', 'left', 600);
}

function drawSheet(c, state) {
  const { x, y, w, h } = SHEET;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
  rr(c, x, y, w, h, 26); c.fillStyle = '#dceef5'; c.fill(); c.restore();
  rr(c, x, y, w, h, 26); c.save(); c.clip();
  const ice = c.createLinearGradient(x, y, x + w, y + h);
  ice.addColorStop(0, '#eef7fa'); ice.addColorStop(0.5, '#d7ecf4'); ice.addColorStop(1, '#c4e2ef');
  c.fillStyle = ice; c.fillRect(x, y, w, h);
  // Pebbled ice + long skate-polish streaks.
  const rnd = seeded(31);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 900; i++) c.fillRect(x + rnd() * w, y + rnd() * h, 2, 2);
  c.strokeStyle = 'rgba(140,190,215,0.35)'; c.lineWidth = 7;
  for (let i = 0; i < 9; i++) {
    c.beginPath(); c.moveTo(x, y + 40 + i * 56 + rnd() * 18);
    c.bezierCurveTo(x + w * 0.35, y + rnd() * h, x + w * 0.7, y + rnd() * h, x + w, y + 30 + i * 58);
    c.stroke();
  }
  // Swept lanes stay glossy: every brush stroke polishes the ice it crossed.
  for (const lane of state.sweptLanes) {
    c.strokeStyle = `rgba(255,255,255,${0.10 + lane.strength * 0.30})`;
    c.lineWidth = 30; c.lineCap = 'round';
    c.beginPath(); c.moveTo(lane.x1, lane.y1); c.lineTo(lane.x2, lane.y2); c.stroke();
  }
  // Free-guard zone shading between hog line and house.
  c.fillStyle = 'rgba(255,194,74,0.13)';
  c.fillRect(HOG_X, HOUSE.y - HOUSE.rings[0], HOUSE.x - HOUSE.rings[0] - HOG_X, HOUSE.rings[0] * 2);
  text(c, 'FREE-GUARD ZONE', (HOG_X + HOUSE.x - HOUSE.rings[0]) / 2, HOUSE.y - HOUSE.rings[0] + 16, 11.5, '#a87400', 'center', 800);
  // Faint festival kite painted under the ice at the hack end.
  c.save(); c.translate(330, HOUSE.y); c.globalAlpha = 0.10; c.fillStyle = '#ff6b4a';
  c.beginPath(); c.moveTo(0, -120); c.lineTo(84, 0); c.lineTo(0, 140); c.lineTo(-84, 0); c.closePath(); c.fill();
  c.globalAlpha = 0.14; c.fillStyle = '#2f7fc4';
  c.beginPath(); c.moveTo(0, -120); c.lineTo(84, 0); c.lineTo(0, 0); c.closePath(); c.fill();
  c.restore();
  text(c, 'CORAL KITES  vs  INDIGO HERONS', 330, HOUSE.y + 190, 15, 'rgba(38,92,124,0.55)', 'center', 800);
  // Centre line, hog line, tee line, back line.
  c.strokeStyle = 'rgba(38,92,124,0.5)'; c.lineWidth = 2; c.setLineDash([10, 8]);
  c.beginPath(); c.moveTo(x + 14, HOUSE.y); c.lineTo(x + w - 14, HOUSE.y); c.stroke();
  c.setLineDash([]);
  const line = (lx, col, label) => {
    c.strokeStyle = col; c.lineWidth = 4;
    c.beginPath(); c.moveTo(lx, y + 12); c.lineTo(lx, y + h - 12); c.stroke();
    text(c, label, lx, y + 22, 12, col, 'center', 800);
  };
  line(HOG_X, '#d64541', 'HOG LINE');
  line(HOUSE.x, 'rgba(38,92,124,0.65)', 'TEE');
  line(HOUSE.x + 168, '#d64541', 'BACK');
  // The house: four rings, button at the middle.
  const ringCols = ['#2f7fc4', '#ffffff', '#e2483d', '#ffffff'];
  HOUSE.rings.forEach((r, i) => {
    c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    c.fillStyle = ringCols[i]; c.fill();
    c.strokeStyle = 'rgba(20,60,90,0.35)'; c.lineWidth = 2; c.stroke();
  });
  c.beginPath(); c.arc(HOUSE.x, HOUSE.y, 7, 0, 7); c.fillStyle = '#123a52'; c.fill();
  text(c, 'BUTTON', HOUSE.x, HOUSE.y + HOUSE.rings[0] + 20, 12, '#265c7c', 'center', 800);
  // Hack (throwing foothold) and the stone waiting in it.
  c.fillStyle = '#265c7c'; rr(c, HACK.x - 34, HACK.y - 26, 16, 52, 6); c.fill();
  text(c, 'HACK', HACK.x - 26, HACK.y + 46, 12, '#265c7c', 'center', 800);
  c.restore();
  rr(c, x, y, w, h, 26); c.strokeStyle = '#7fb6cf'; c.lineWidth = 3; c.stroke();
}

function drawStone(c, s, highlight) {
  if (s.out) return;
  const team = TEAMS[s.team];
  c.save(); c.translate(s.x, s.y);
  c.fillStyle = 'rgba(18,50,74,0.30)';
  c.beginPath(); c.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, 7); c.fill();
  const g = c.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  g.addColorStop(0, '#f4f8fa'); g.addColorStop(0.55, '#b9c9d2'); g.addColorStop(1, '#7e97a6');
  c.beginPath(); c.arc(0, 0, STONE_R, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = '#5d7686'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(0, 0, STONE_R - 5, 0, 7);
  c.strokeStyle = 'rgba(93,118,134,0.55)'; c.lineWidth = 2; c.stroke();
  // Coloured handle, rotated by the stone's turn so curl is visible.
  c.rotate(s.angle);
  c.fillStyle = team.stone; rr(c, -11, -5, 22, 10, 5); c.fill();
  c.fillStyle = team.dark; rr(c, -11, 1, 22, 4, 2); c.fill();
  c.beginPath(); c.arc(0, 0, 4.5, 0, 7); c.fillStyle = team.light; c.fill();
  c.restore();
  if (highlight) {
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 6 + Math.sin(performance.now() / 180) * 2, 0, 7);
    c.strokeStyle = '#ffc24a'; c.lineWidth = 3.5; c.stroke();
    text(c, 'SHOT ROCK', s.x, s.y - STONE_R - 16, 11.5, '#8a5a00', 'center', 900);
  }
}

function drawBrush(c, state) {
  const b = state.brush;
  if (!b.visible) return;
  // Fading brush trail: the visible swept path the prompt asks to see.
  for (let i = 1; i < b.trail.length; i++) {
    const p = b.trail[i], q = b.trail[i - 1];
    c.strokeStyle = `rgba(255,194,74,${(i / b.trail.length) * 0.75})`;
    c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(p.x, p.y); c.stroke();
  }
  c.save(); c.translate(b.x, b.y); c.rotate(b.angle);
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-58, -34); c.lineTo(0, 0); c.stroke();
  c.fillStyle = '#ffc24a'; rr(c, -6, -17, 34, 34, 8); c.fill();
  c.strokeStyle = '#c47f12'; c.lineWidth = 2;
  for (let i = -12; i <= 12; i += 6) { c.beginPath(); c.moveTo(2, i); c.lineTo(26, i); c.stroke(); }
  c.restore();
  if (b.active) text(c, 'SWEEP!', b.x, b.y - 34, 15, '#b97a00', 'center', 900);
}

function drawAim(c, state) {
  if (state.phase !== 'aim' || !state.preview) return;
  const { pts, rest } = state.preview;
  pts.forEach((p, i) => {
    c.beginPath(); c.arc(p.x, p.y, 4.5 - i * 0.06, 0, 7);
    c.fillStyle = `rgba(255,107,74,${0.95 - i * 0.035})`; c.fill();
  });
  c.beginPath(); c.arc(rest.x, rest.y, STONE_R, 0, 7);
  c.strokeStyle = '#ff6b4a'; c.lineWidth = 3; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
  text(c, 'RESTS HERE', rest.x, rest.y - STONE_R - 14, 12, '#c73e22', 'center', 900);
}

function drawScoreboard(c, state) {
  const x = 1028, y = 96, w = 224;
  rr(c, x, y, w, 520, 18); c.fillStyle = 'rgba(10,38,58,0.92)'; c.fill();
  c.strokeStyle = '#2e6b8f'; c.lineWidth = 2; c.stroke();
  text(c, `END ${Math.min(state.end, state.totalEnds)} / ${state.totalEnds}`, x + w / 2, y + 30, 25, '#ffffff', 'center', 900);
  text(c, state.drill ? 'DRAW DRILL' : `vs ${AI_SKIPS[state.skipIndex].name}`, x + w / 2, y + 58, 13.5, '#9fd8e8', 'center', 600);
  TEAMS.forEach((team, i) => {
    const ty = y + 96 + i * 104;
    rr(c, x + 14, ty, w - 28, 92, 14);
    c.fillStyle = i === state.turn && !state.over ? 'rgba(255,194,74,0.20)' : 'rgba(255,255,255,0.06)';
    c.fill(); c.strokeStyle = team.stone; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.arc(x + 38, ty + 30, 13, 0, 7); c.fillStyle = team.stone; c.fill();
    text(c, team.name, x + 58, ty + 26, 14.5, '#ffffff');
    text(c, String(state.score[i]), x + w - 22, ty + 26, 32, '#ffffff', 'right', 900);
    // Stones still to throw this end, as little granite pips.
    for (let sIdx = 0; sIdx < 8; sIdx++) {
      c.beginPath(); c.arc(x + 34 + sIdx * 22, ty + 54, 8, 0, 7);
      c.fillStyle = sIdx < 8 - state.thrown[i] ? team.stone : 'rgba(255,255,255,0.16)'; c.fill();
    }
    if (state.hammer === i) text(c, '🔨 HAMMER — LAST STONE', x + w / 2, ty + 78, 12.5, '#ffc24a', 'center', 800);
  });
  // End-by-end line score.
  const ly = y + 330;
  text(c, 'ENDS', x + 18, ly, 12, '#9fd8e8', 'left', 800);
  for (let e = 0; e < state.totalEnds; e++) {
    const ex = x + 62 + e * 17;
    text(c, String(e + 1), ex, ly, 11, '#9fd8e8', 'center', 600);
    const rec = state.endScores[e];
    text(c, rec ? String(rec[0]) : '·', ex, ly + 20, 13, TEAMS[0].light, 'center', 800);
    text(c, rec ? String(rec[1]) : '·', ex, ly + 40, 13, TEAMS[1].light, 'center', 800);
  }
  const counting = state.stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  text(c, counting ? `SHOT ROCK: ${TEAMS[counting.team].short}` : 'HOUSE EMPTY',
       x + w / 2, ly + 76, 14, '#ffc24a', 'center', 800);
  // Clickable controls (hit boxes shared with main.js via state.buttons).
  state.buttons = [];
  const btn = (id, label, bx, by, bw, active) => {
    rr(c, bx, by, bw, 34, 9);
    c.fillStyle = active ? '#ffc24a' : 'rgba(255,255,255,0.10)'; c.fill();
    text(c, label, bx + bw / 2, by + 17, 13, active ? '#5a3c00' : '#dff3fb', 'center', 800);
    state.buttons.push({ id, x: bx, y: by, w: bw, h: 34 });
  };
  btn('ends4', 'QUICK 4', x + 14, y + 428, 62, state.totalEnds === 4 && !state.drill);
  btn('ends6', 'CLUB 6', x + 82, y + 428, 62, state.totalEnds === 6 && !state.drill);
  btn('ends10', 'FULL 10', x + 150, y + 428, 62, state.totalEnds === 10 && !state.drill);
  btn('drill', 'DRILL', x + 14, y + 470, 62, state.drill);
  btn('skip', 'SKIP ▸', x + 82, y + 470, 62, false);
  btn('new', 'NEW', x + 150, y + 470, 62, false);
}

function drawBottomBar(c, state) {
  const y = 634;
  rr(c, 56, y, 1168, 68, 16); c.fillStyle = 'rgba(10,38,58,0.92)'; c.fill();
  c.strokeStyle = '#2e6b8f'; c.lineWidth = 2; c.stroke();
  // Six shot-call chips.
  SHOT_CALLS.forEach((call, i) => {
    const cx = 72 + i * 104;
    rr(c, cx, y + 12, 96, 44, 10);
    c.fillStyle = i === state.callIndex ? TEAMS[0].stone : 'rgba(255,255,255,0.10)'; c.fill();
    text(c, `${call.key} ${call.name}`, cx + 48, y + 27, 14.5, '#ffffff', 'center', 900);
    text(c, `wt ${call.weight}`, cx + 48, y + 46, 11.5, 'rgba(255,255,255,0.85)', 'center', 600);
    state.buttons.push({ id: 'call' + i, x: cx, y: y + 12, w: 96, h: 44 });
  });
  // Weight meter: hold to charge, release to throw.
  const mx = 716, mw = 240;
  text(c, state.charging ? 'RELEASE TO THROW!' : 'HOLD MOUSE / SPACE = WEIGHT',
       mx + mw / 2, y + 16, 12.5, state.charging ? '#ffc24a' : '#9fd8e8', 'center', 800);
  rr(c, mx, y + 28, mw, 20, 10); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
  const frac = Math.max(0, Math.min(1, state.weight / 100));
  const wg = c.createLinearGradient(mx, 0, mx + mw, 0);
  wg.addColorStop(0, '#3ec6b8'); wg.addColorStop(0.6, '#ffc24a'); wg.addColorStop(1, '#ff6b4a');
  rr(c, mx, y + 28, Math.max(20, mw * frac), 20, 10); c.fillStyle = wg; c.fill();
  text(c, String(Math.round(state.weight)), mx + mw + 26, y + 38, 20, '#ffffff', 'center', 900);
  // Spin (curl direction) indicator: Q/E flips the handle turn.
  const spinLabel = state.spin < 0 ? '⟲ CURL LEFT (Q/E)' : state.spin > 0 ? '⟳ CURL RIGHT (Q/E)' : '— NO CURL (Q/E)';
  rr(c, mx + mw + 48, y + 12, 150, 26, 9);
  c.fillStyle = 'rgba(255,194,74,0.18)'; c.fill();
  c.strokeStyle = '#ffc24a'; c.lineWidth = 1.5; c.stroke();
  text(c, spinLabel, mx + mw + 123, y + 25, 11.5, '#ffc24a', 'center', 800);
  text(c, state.muted ? 'M SOUND OFF' : 'M SOUND · R REPLAY · ←→ AIM · S SWEEP',
       1224, y + 52, 11.5, '#9fd8e8', 'right', 600);
}

// Stones currently counting, closest first: the leader's stones that sit
// nearer the button than the opponent's best. Numbered on the sheet and in
// the zoom so the score of the end reads at a glance, mid-throw included.
export function countingStones(state) {
  const inPlay = state.stones.filter((s) => inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inPlay.length) return [];
  const leader = inPlay[0].team;
  const out = [];
  for (const s of inPlay) { if (s.team !== leader) break; out.push(s); }
  return out;
}

function drawCountingBadges(c, state) {
  countingStones(state).forEach((s, i) => {
    c.beginPath(); c.arc(s.x + STONE_R - 2, s.y - STONE_R + 2, 10, 0, 7);
    c.fillStyle = '#ffc24a'; c.fill();
    c.strokeStyle = '#8a5a00'; c.lineWidth = 2; c.stroke();
    text(c, String(i + 1), s.x + STONE_R - 2, s.y - STONE_R + 3, 12, '#5a3c00', 'center', 900);
  });
}

// House zoom: a magnified inset of the rings at the hack end of the sheet,
// so a freeze or a measure call can be read without squinting. Stones keep
// their counting numbers; the button crosshair marks dead centre.
function drawHouseZoom(c, state) {
  const cx = 176, cy = 214, R = 86, zoom = R / HOUSE.rings[0];
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
  c.beginPath(); c.arc(cx, cy, R + 6, 0, 7); c.fillStyle = '#0d2c42'; c.fill();
  c.restore();
  c.save();
  c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  const ringCols = ['#2f7fc4', '#ffffff', '#e2483d', '#ffffff'];
  HOUSE.rings.forEach((r, i) => {
    c.beginPath(); c.arc(cx, cy, r * zoom, 0, 7);
    c.fillStyle = ringCols[i]; c.fill();
  });
  c.strokeStyle = 'rgba(18,58,82,0.55)'; c.lineWidth = 1.5; c.setLineDash([5, 4]);
  c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy);
  c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke(); c.setLineDash([]);
  const counting = countingStones(state);
  for (const s of state.stones) {
    if (s.out) continue;
    const zx = cx + (s.x - HOUSE.x) * zoom, zy = cy + (s.y - HOUSE.y) * zoom;
    if (Math.hypot(zx - cx, zy - cy) > R + STONE_R * zoom) continue;
    c.beginPath(); c.arc(zx, zy, STONE_R * zoom, 0, 7);
    c.fillStyle = '#dfe9ee'; c.fill();
    c.strokeStyle = '#5d7686'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.arc(zx, zy, STONE_R * zoom * 0.55, 0, 7);
    c.fillStyle = TEAMS[s.team].stone; c.fill();
    const n = counting.indexOf(s);
    if (n >= 0) {
      c.beginPath(); c.arc(zx + 8, zy - 8, 8, 0, 7);
      c.fillStyle = '#ffc24a'; c.fill(); c.strokeStyle = '#8a5a00'; c.stroke();
      text(c, String(n + 1), zx + 8, zy - 7, 10, '#5a3c00', 'center', 900);
    }
  }
  c.beginPath(); c.arc(cx, cy, 3.5, 0, 7); c.fillStyle = '#123a52'; c.fill();
  c.restore();
  c.beginPath(); c.arc(cx, cy, R + 6, 0, 7);
  c.strokeStyle = '#ffc24a'; c.lineWidth = 3; c.stroke();
  const label = counting.length
    ? `ZOOM · ${TEAMS[counting[0].team].short} COUNTING ×${counting.length}`
    : 'HOUSE ZOOM · EMPTY';
  rr(c, cx - 88, cy + R + 12, 176, 24, 8);
  c.fillStyle = 'rgba(8,30,48,0.85)'; c.fill();
  text(c, label, cx, cy + R + 24, 11.5, '#ffc24a', 'center', 800);
}

function drawBanner(c, state) {
  if (!state.banner) return;
  const { title, sub } = state.banner;
  rr(c, 300, 250, 580, 150, 22); c.fillStyle = 'rgba(8,30,48,0.88)'; c.fill();
  c.strokeStyle = '#ffc24a'; c.lineWidth = 3; c.stroke();
  text(c, title, 590, 302, 40, '#ffffff', 'center', 900);
  text(c, sub, 590, 348, 18, '#9fd8e8', 'center', 600);
}

export function drawGame(c, state, t) {
  drawBackdrop(c, t);
  drawSheet(c, state);
  // Stone trails first (under stones), swept stretches glow gold.
  for (const s of state.stones) {
    for (let i = 2; i < s.trail.length; i += 2) {
      const p = s.trail[i];
      c.beginPath(); c.arc(p.x, p.y, 3 + p.swept * 5, 0, 7);
      c.fillStyle = p.swept > 0.25 ? 'rgba(255,194,74,0.5)' : 'rgba(120,170,200,0.35)';
      c.fill();
    }
  }
  drawAim(c, state);
  const shotRock = state.stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  for (const s of state.stones) drawStone(c, s, s === shotRock && state.phase !== 'aim');
  if (state.phase === 'aim' && state.turn === 0 && !state.over) {
    drawStone(c, { team: 0, x: HACK.x, y: HACK.y, angle: state.spin * 0.6, out: false }, false);
  }
  drawBrush(c, state);
  drawCountingBadges(c, state);
  drawHouseZoom(c, state);
  drawScoreboard(c, state);
  drawBottomBar(c, state);
  // Message line above the sheet's bottom edge.
  rr(c, 72, 572, 920, 34, 10); c.fillStyle = 'rgba(8,30,48,0.78)'; c.fill();
  text(c, state.message, 88, 589, 16.5, '#ffffff', 'left', 600);
  drawBanner(c, state);
}
