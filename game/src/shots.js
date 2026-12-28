// Screenshot scenes (?shot=1..4): real game states posed through the same
// state the player sees — mid-end sweeping, aiming, a hammer end, scoring.
import { HOUSE } from './config.js';
import { makeStone } from './physics.js';

function stoneAt(state, team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y); s.angle = angle; state.stones.push(s); return s;
}
function sweptLane(state, x1, y1, x2, y2) {
  state.sweptLanes.push({ x1, y1, x2, y2, strength: 0.9 });
}

export function poseShotScene(state, n) {
  state.stones = []; state.sweptLanes = []; state.banner = null;
  if (n === 1) { // Cover: end 4, your stone sliding in under the brush.
    state.end = 4; state.totalEnds = 10; state.score = [3, 2];
    state.endScores = [[1, 0], [0, 2], [2, 0]];
    state.hammer = 0; state.turn = 0; state.thrown = [5, 5]; state.phase = 'slide';
    stoneAt(state, 1, HOUSE.x - 6, HOUSE.y - 34, 1.2);
    stoneAt(state, 0, HOUSE.x + 52, HOUSE.y + 40, -0.4);
    stoneAt(state, 1, HOUSE.x - 118, HOUSE.y + 66, 0.9);
    stoneAt(state, 0, HOUSE.x - 196, HOUSE.y - 18, 0.2);   // guard
    stoneAt(state, 1, HOUSE.x - 250, HOUSE.y + 92, -1.1);
    stoneAt(state, 0, HOUSE.x + 96, HOUSE.y - 78, 2.0);
    const sliding = stoneAt(state, 0, 652, 400, 0.8);
    sliding.moving = true; sliding.vx = 230; sliding.vy = -26; sliding.spin = 1; sliding.swept = 0.9;
    for (let i = 0; i < 46; i++)
      sliding.trail.push({ x: 652 - i * 7.5, y: 400 + i * 1.0, swept: i < 20 ? 0.9 : 0.1 });
    sweptLane(state, 430, 428, 700, 384);
    state.brush = { x: 724, y: 378, angle: -0.15, active: true, visible: true,
      trail: Array.from({ length: 22 }, (_, i) => ({ x: 724 - i * 9, y: 378 + Math.sin(i * 1.4) * 7 + i * 0.7 })) };
    state.message = 'SWEEP! The brush straightens the line and keeps the draw alive — stone 6 of 8, hammer end.';
  } else if (n === 2) { // Aiming: dotted curl preview, weight charged, calls.
    state.end = 2; state.totalEnds = 10; state.score = [1, 1];
    state.endScores = [[1, 1]]; state.hammer = 1; state.turn = 0;
    state.thrown = [2, 3]; state.phase = 'aim'; state.callIndex = 5; state.weight = 80; state.spin = -1;
    stoneAt(state, 1, HOUSE.x - 14, HOUSE.y + 10, 0.4);
    stoneAt(state, 0, HOUSE.x + 70, HOUSE.y - 52, -0.8);
    stoneAt(state, 1, HOUSE.x - 205, HOUSE.y - 30, 1.4);
    stoneAt(state, 0, HOUSE.x - 150, HOUSE.y + 88, 0.1);
    sweptLane(state, 300, 300, 560, 330);
    state.message = 'TAKEOUT called: aim off for the curl, hold for weight 80, release to remove their shot rock.';
  } else if (n === 3) { // Tenth end, hammer in hand, house crowded.
    state.end = 10; state.totalEnds = 10; state.score = [6, 6];
    state.endScores = [[1,0],[0,2],[2,0],[0,1],[1,0],[0,1],[2,0],[0,2],[0,0]];
    state.hammer = 0; state.turn = 0; state.thrown = [7, 8]; state.phase = 'aim';
    state.callIndex = 0; state.weight = 57; state.spin = 1;
    stoneAt(state, 1, HOUSE.x - 4, HOUSE.y - 8, 0.3);
    stoneAt(state, 0, HOUSE.x + 44, HOUSE.y + 30, -0.6);
    stoneAt(state, 1, HOUSE.x - 58, HOUSE.y + 48, 1.1);
    stoneAt(state, 0, HOUSE.x - 96, HOUSE.y - 62, 0.7);
    stoneAt(state, 1, HOUSE.x + 104, HOUSE.y - 40, -1.3);
    stoneAt(state, 0, HOUSE.x - 212, HOUSE.y + 6, 0.2);
    stoneAt(state, 1, HOUSE.x - 262, HOUSE.y - 84, 1.8);
    sweptLane(state, 380, 410, 690, 372);
    state.message = 'Tenth end, tied 6–6, hammer in hand: the last stone of the match is yours to draw.';
  } else { // End scored: counting stones ringed, banner up.
    state.end = 5; state.totalEnds = 10; state.score = [5, 3];
    state.endScores = [[1,0],[0,2],[2,0],[0,1],[2,0]];
    state.hammer = 1; state.turn = 1; state.thrown = [8, 8]; state.phase = 'banner';
    stoneAt(state, 0, HOUSE.x - 10, HOUSE.y - 16, 0.5);
    stoneAt(state, 0, HOUSE.x + 48, HOUSE.y + 34, -0.9);
    stoneAt(state, 1, HOUSE.x - 84, HOUSE.y + 58, 1.3);
    stoneAt(state, 1, HOUSE.x + 118, HOUSE.y - 66, -0.2);
    stoneAt(state, 0, HOUSE.x - 200, HOUSE.y - 24, 0.9);
    sweptLane(state, 420, 320, 720, 348);
    state.banner = { title: 'CORAL KITES +2', sub: 'End 5 scored — hammer passes to the Herons' };
    state.message = 'Two counting stones inside their best: Kites lead 5–3 after five ends.';
  }
  return state;
}
