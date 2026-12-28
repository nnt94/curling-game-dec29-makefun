// Kitefall Curling — match flow and input. You are the Coral Kites; the
// Indigo Herons are thrown by the rival skip in ai.js. Hammer team throws
// last each end; blank ends keep the hammer; free guards are protected
// until the sixth stone of the end.
import { VIEW, HOUSE, HACK, TEAMS, SHOT_CALLS, AI_SKIPS, weightToSpeed } from './config.js';
import { makeStone, stepStones, anyMoving, previewPath, scoreEnd,
         inFreeGuardZone, hogLineViolation, speedOf } from './physics.js';
import { chooseAiShot, aiCallLine } from './ai.js';
import { drawGame } from './render.js';
import { poseShotScene } from './shots.js';
import * as sound from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotScene = Number(params.get('shot') || 0);
let rngState = Number(params.get('seed') || 20261229) >>> 0;
const rng = () => (rngState = (rngState * 1664525 + 1013904223) >>> 0) / 4294967296;

const state = {
  stones: [], sweptLanes: [], buttons: [], end: 1, totalEnds: 10, drill: false,
  score: [0, 0], endScores: [], hammer: 0, turn: 1, thrown: [0, 0],
  phase: 'aim', callIndex: 0, weight: 57, spin: 1, aimAngle: 0, preview: null,
  charging: false, chargeDir: 1, skipIndex: 1, banner: null, over: false,
  brush: { x: 0, y: 0, angle: 0, active: false, visible: false, trail: [] },
  message: '', muted: false, aiTimer: 0, bannerTimer: 0, replay: null, drillStones: 0,
};
let mouse = { x: HOUSE.x, y: HOUSE.y, down: false };
let snapshot = null;      // stone positions before a throw (free-guard rule)
let thrownStone = null, touchedAny = false, replayFrames = [], lastReplay = null;

function say(msg) { state.message = msg; status.textContent = msg; }

function newMatch(ends, drill = false) {
  state.totalEnds = ends; state.drill = drill; state.end = 1;
  state.score = [0, 0]; state.endScores = []; state.hammer = 0; state.over = false;
  state.drillStones = 0;
  startEnd();
  say(drill ? 'DRAW DRILL: six stones, finish as close to the button as you can.'
            : `New ${ends}-end match vs ${AI_SKIPS[state.skipIndex].name}. You hold the hammer first.`);
}

function startEnd() {
  state.stones = []; state.sweptLanes = []; state.thrown = [0, 0];
  state.banner = null; state.turn = state.drill ? 0 : 1 - state.hammer;
  beginTurn();
}

function beginTurn() {
  if (state.drill) {
    if (state.drillStones >= 6) return finishDrill();
    state.phase = 'aim'; state.turn = 0;
    say(`Drill stone ${state.drillStones + 1} of 6 — draw it to the button.`);
    return;
  }
  if (state.thrown[0] >= 8 && state.thrown[1] >= 8) return finishEnd();
  state.phase = state.turn === 0 ? 'aim' : 'ai';
  state.aiTimer = 1.1;
  if (state.turn === 0) {
    const left = 8 - state.thrown[0];
    say(`Your stone ${state.thrown[0] + 1} of 8${left === 1 && state.hammer === 0 ? ' — the hammer, last stone of the end' : ''}. Pick a call (1–6), aim, hold for weight.`);
  }
}

function throwStone(team, angle, weight, spin) {
  snapshot = state.stones.map((s) => ({ s, x: s.x, y: s.y, out: s.out }));
  const stone = makeStone(team, HACK.x, HACK.y);
  const speed = weightToSpeed(weight);
  stone.vx = Math.cos(angle) * speed; stone.vy = Math.sin(angle) * speed;
  stone.spin = spin; stone.moving = true;
  state.stones.push(stone);
  thrownStone = stone; touchedAny = false; replayFrames = [];
  state.thrown[team]++;
  state.phase = 'slide';
  state.brush.visible = team === 0; state.brush.trail = [];
  sound.release();
}

function settleThrow() {
  state.brush.visible = false; state.brush.active = false;
  sound.setSlideLevel(0);
  lastReplay = replayFrames;
  // Hog-line rule: an untouched stone stopping short is removed.
  if (thrownStone && hogLineViolation(thrownStone, touchedAny)) {
    thrownStone.out = true;
    say('Short of the hog line — stone removed. More weight next time.');
  }
  // Free-guard rule: before the sixth stone, an opponent guard in the zone
  // may not be removed; restore the house and the throw is spent.
  const totalThrown = state.thrown[0] + state.thrown[1];
  if (!state.drill && totalThrown <= 5 && snapshot) {
    const removedGuard = snapshot.some(({ s, x, y, out }) =>
      !out && s.team !== thrownStone.team && s.out &&
      inFreeGuardZone({ ...s, x, y, out: false }));
    if (removedGuard) {
      for (const rec of snapshot) { rec.s.x = rec.x; rec.s.y = rec.y; rec.s.out = rec.out; }
      thrownStone.out = true;
      say('Free-guard rule! Their guard is restored and your stone is removed.');
    }
  }
  if (state.drill) { state.drillStones++; beginTurn(); return; }
  state.turn = 1 - state.turn;
  // Hammer team may still owe stones after the other side is done.
  if (state.thrown[state.turn] >= 8) state.turn = 1 - state.turn;
  beginTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  const rec = [0, 0];
  if (result.team >= 0) {
    rec[result.team] = result.points;
    state.score[result.team] += result.points;
    state.hammer = 1 - result.team; // loser takes the hammer
  } // blank end: hammer stays where it is
  state.endScores[state.end - 1] = rec;
  const title = result.team < 0 ? 'BLANK END'
    : `${TEAMS[result.team].name} +${result.points}`;
  state.banner = { title, sub: `End ${state.end} scored — ${TEAMS[0].short} ${state.score[0]} : ${state.score[1]} ${TEAMS[1].short}` };
  state.phase = 'banner'; state.bannerTimer = 3.2;
  sound.scoreChime(result.points); sound.horn();
  say(`${title}. ${state.banner.sub}.`);
}

function finishDrill() {
  const dists = state.stones.filter((s) => !s.out)
    .map((s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y)).sort((a, b) => a - b);
  const best = dists[0] ?? 999;
  const grade = best < 24 ? 'ON THE BUTTON — skip material!' : best < 60 ? 'Inside the four-foot. Lovely draw.'
    : best < 110 ? 'Counting, but the Herons would take it out.' : 'Heavy or light — sweep earlier.';
  state.banner = { title: 'DRILL DONE', sub: grade };
  state.phase = 'banner'; state.bannerTimer = 4; state.over = true;
  sound.scoreChime(3); say(grade);
}

function afterBanner() {
  state.banner = null;
  if (state.drill || state.end >= state.totalEnds) {
    state.over = true; state.phase = 'over';
    if (!state.drill) {
      const [a, b] = state.score;
      const verdict = a > b ? 'CORAL KITES WIN THE MATCH!' : b > a ? 'INDIGO HERONS TAKE IT' : 'A DEAD-LEVEL MATCH';
      state.banner = { title: verdict, sub: `Final ${a} : ${b} over ${state.totalEnds} ends — press NEW to play again` };
      sound.horn(); say(`${verdict} Final score ${a} to ${b}.`);
    }
    return;
  }
  state.end++; startEnd();
  say(`End ${state.end} of ${state.totalEnds}. ${TEAMS[state.hammer].name} hold the hammer.`);
}

// ---- input ---------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / VIEW.w, r.height / VIEW.h);
  return { x: (e.clientX - r.left - (r.width - VIEW.w * scale) / 2) / scale,
           y: (e.clientY - r.top - (r.height - VIEW.h * scale) / 2) / scale };
}
function pickCall(i) {
  state.callIndex = i;
  state.weight = SHOT_CALLS[i].weight;
  state.spin = SHOT_CALLS[i].spin || state.spin;
  say(`${SHOT_CALLS[i].name}: ${SHOT_CALLS[i].blurb}. Weight preset ${SHOT_CALLS[i].weight} — hold to adjust.`);
}
canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e); mouse.x = p.x; mouse.y = p.y;
  if (state.phase === 'slide' && thrownStone?.team === 0) {
    state.brush.x = p.x; state.brush.y = p.y;
    state.brush.trail.push({ x: p.x, y: p.y });
    if (state.brush.trail.length > 26) state.brush.trail.shift();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  sound.initAudio();
  const p = toGame(e); mouse.down = true;
  const hit = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) return pressButton(hit.id);
  if (state.phase === 'aim' && state.turn === 0) { state.charging = true; state.chargeDir = 1; }
  if (state.phase === 'slide') state.brush.active = true;
});
window.addEventListener('pointerup', () => {
  mouse.down = false; state.brush.active = false;
  if (state.charging && state.phase === 'aim') {
    state.charging = false;
    throwStone(0, state.aimAngle, state.weight, state.spin);
  }
});
function pressButton(id) {
  if (id.startsWith('call')) return pickCall(Number(id.slice(4)));
  if (id === 'ends4') newMatch(4); else if (id === 'ends6') newMatch(6);
  else if (id === 'ends10') newMatch(10); else if (id === 'drill') newMatch(1, true);
  else if (id === 'skip') {
    state.skipIndex = (state.skipIndex + 1) % AI_SKIPS.length;
    say(`Next rival: ${AI_SKIPS[state.skipIndex].name}. Press NEW to face them.`);
  } else if (id === 'new') newMatch(state.drill ? 1 : state.totalEnds, state.drill);
}
window.addEventListener('keydown', (e) => {
  sound.initAudio();
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '6') pickCall(Number(k) - 1);
  else if (k === ' ' && state.phase === 'aim' && !state.charging) { state.charging = true; state.chargeDir = 1; e.preventDefault(); }
  else if (k === 's') state.brush.active = true;
  else if (k === 'q') state.spin = -1; else if (k === 'e') state.spin = 1;
  else if (k === 'arrowleft') mouse.y -= 6; else if (k === 'arrowright') mouse.y += 6;
  else if (k === 'm') { state.muted = sound.toggleMute(); say(state.muted ? 'Sound off.' : 'Sound on.'); }
  else if (k === 'r' && lastReplay?.length && state.phase === 'aim') {
    state.replay = { frames: lastReplay, i: 0 }; say('Replaying your last stone…');
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' && state.charging) {
    state.charging = false; throwStone(0, state.aimAngle, state.weight, state.spin);
  }
  if (e.key.toLowerCase() === 's') state.brush.active = false;
});

// ---- main loop -----------------------------------------------------------
let last = performance.now(), swishTimer = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (state.charging) {
    state.weight += state.chargeDir * dt * 55;
    if (state.weight > 100) { state.weight = 100; state.chargeDir = -1; }
    if (state.weight < 8) { state.weight = 8; state.chargeDir = 1; }
  }
  if (state.phase === 'aim') {
    state.aimAngle = Math.atan2(mouse.y - HACK.y, Math.max(120, mouse.x - HACK.x));
    state.preview = previewPath(HACK.x, HACK.y, state.aimAngle, weightToSpeed(state.weight), state.spin);
  }
  if (state.phase === 'ai') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const skip = AI_SKIPS[state.skipIndex];
      const shot = chooseAiShot(state, skip, rng);
      say(aiCallLine(shot, skip));
      throwStone(1, shot.angle, shot.weight, shot.spin);
    }
  }
  if (state.phase === 'slide') {
    // Brush follows the mouse; sweeping = holding mouse/S while it moves.
    if (thrownStone?.team === 1) { // AI sweeps its own stone, imperfectly
      state.brush.visible = true;
      state.brush.x = thrownStone.x + 40; state.brush.y = thrownStone.y + Math.sin(t * 9) * 16;
      state.brush.active = speedOf(thrownStone) > 90;
      state.brush.trail.push({ x: state.brush.x, y: state.brush.y });
      if (state.brush.trail.length > 26) state.brush.trail.shift();
    } else if (mouse.down) state.brush.active = true;
    state.brush.angle = thrownStone ? Math.atan2(thrownStone.vy, thrownStone.vx) : 0;
    if (state.brush.active && thrownStone && speedOf(thrownStone) > 30) {
      state.sweptLanes.push({ x1: state.brush.x - 14, y1: state.brush.y,
        x2: state.brush.x + 14, y2: state.brush.y, strength: 0.8 });
      if (state.sweptLanes.length > 160) state.sweptLanes.shift();
      swishTimer -= dt; if (swishTimer <= 0) { sound.swish(); swishTimer = 0.16; }
    }
    const events = [];
    for (let i = 0; i < 3; i++) stepStones(state.stones, dt / 3, state.brush, events);
    for (const ev of events) {
      if (ev.type === 'clack') { touchedAny = true; sound.clack(ev.power); }
    }
    sound.setSlideLevel(thrownStone ? speedOf(thrownStone) / 2600 : 0);
    replayFrames.push(state.stones.map((s) => ({ x: s.x, y: s.y, out: s.out })));
    if (!anyMoving(state.stones)) settleThrow();
  }
  if (state.phase === 'banner') {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) afterBanner();
  }
  if (state.replay) {
    const r = state.replay;
    const snap = r.frames[Math.min(r.i, r.frames.length - 1)];
    snap.forEach((p, i) => { if (state.stones[i]) { state.stones[i].x = p.x; state.stones[i].y = p.y; } });
    r.i += 2;
    if (r.i >= r.frames.length) state.replay = null;
  }
  // Fit the 1280x720 stage into the window, letterboxed.
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== innerWidth * dpr) { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; }
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081e30'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  drawGame(ctx, state, shotScene ? 12 : t);
  requestAnimationFrame(frame);
}

if (shotScene) {
  poseShotScene(state, shotScene);
  if (state.phase === 'aim')
    state.preview = previewPath(HACK.x, HACK.y,
      Math.atan2(HOUSE.y - state.spin * 58 - HACK.y, HOUSE.x - HACK.x),
      weightToSpeed(state.weight), state.spin);
  say(state.message);
} else {
  newMatch(10);
}
requestAnimationFrame(frame);
