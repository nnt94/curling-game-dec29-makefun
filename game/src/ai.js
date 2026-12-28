// The rival skip: reads the house, picks a call, and throws with human error.
import { HOUSE, HACK, SHOT_CALLS, weightToSpeed } from './config.js';
import { distToButton, inHouse, inFreeGuardZone } from './physics.js';

const gauss = (rng) => (rng() + rng() + rng() - 1.5) / 1.5; // -1..1, centred

// Decide the AI shot: {call, angle, weight, spin, target} in throw terms.
// Curl bends a stone sideways, so aim is offset against the chosen spin.
export function chooseAiShot(state, skip, rng) {
  const mine = state.stones.filter((s) => s.team === 1 && !s.out);
  const theirs = state.stones.filter((s) => s.team === 0 && !s.out);
  const theirBest = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const guard = theirs.find(inFreeGuardZone);
  const lastStone = state.thrown[1] === 7;
  let call, tx = HOUSE.x, ty = HOUSE.y + (rng() - 0.5) * 40;

  if (theirBest && (!myBest || distToButton(theirBest) < distToButton(myBest)) &&
      (rng() < skip.nerve || lastStone)) {
    call = SHOT_CALLS[5]; tx = theirBest.x; ty = theirBest.y;      // TAKEOUT
  } else if (guard && state.thrown[0] + state.thrown[1] >= 5 && rng() < skip.nerve * 0.7) {
    call = SHOT_CALLS[4]; tx = guard.x; ty = guard.y;              // PEEL
  } else if (myBest && !theirBest && rng() < 0.55) {
    call = SHOT_CALLS[1]; tx = HOUSE.x - 215; ty = HOUSE.y + (rng() - 0.5) * 70; // GUARD
  } else if (theirBest && rng() < 0.4) {
    call = SHOT_CALLS[2]; tx = theirBest.x - 38; ty = theirBest.y; // FREEZE
  } else {
    call = SHOT_CALLS[0];                                          // DRAW
  }
  const spin = call.spin || (rng() < 0.5 ? 1 : -1);
  const weight = call.weight + gauss(rng) * skip.weightError;
  // Aim off for curl, then add the skip's hand error at the far end.
  const aimY = ty - spin * 58 + gauss(rng) * skip.aimError;
  const angle = Math.atan2(aimY - HACK.y, tx - HACK.x);
  return { call, angle, weight, spin, speed: weightToSpeed(weight) };
}

// A short line of skip's talk for the message bar, in the game's own voice.
export function aiCallLine(shot, skip) {
  const lines = {
    DRAW: `${skip.name} calls the draw — "let it curl home."`,
    GUARD: `${skip.name} lays a guard across the river road.`,
    FREEZE: `${skip.name} freezes against your stone.`,
    RAISE: `${skip.name} raises the guard in.`,
    PEEL: `${skip.name} peels the guard clean away.`,
    TAKEOUT: `${skip.name} takes out your counting stone.`,
  };
  return lines[shot.call.name] || `${skip.name} throws.`;
}
