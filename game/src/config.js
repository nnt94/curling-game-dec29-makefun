// Kitefall Curling — sheet geometry, teams, shot calls and rival skips.
// The sheet runs left (hack) to right (house) so a whole end reads at a glance.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 56, y: 96, w: 952, h: 520 };
export const HOUSE = { x: 872, y: 356, rings: [148, 100, 56, 20] };
export const HACK = { x: 138, y: 356 };
export const HOG_X = 618;              // stone must cross this line to count
export const BACK_X = HOUSE.x + 168;   // beyond this a stone is out of play
export const STONE_R = 17;
export const STONES_PER_TEAM = 8;
export const FRICTION = 62;            // px/s^2 of ice drag on a sliding stone
export const CURL = 13;                // sideways bend at full spin and speed
export const SWEEP_FRICTION_CUT = 0.45;// sweeping keeps a stone gliding longer
export const SWEEP_CURL_CUT = 0.55;    // ... and straightens its line

export const TEAMS = [
  { id: 0, name: 'CORAL KITES', short: 'KITES', you: true,
    stone: '#ff6b4a', dark: '#c73e22', light: '#ffb59d', ink: '#7c1d0c' },
  { id: 1, name: 'INDIGO HERONS', short: 'HERONS', you: false,
    stone: '#3d6bff', dark: '#1d3fae', light: '#a9c2ff', ink: '#10255f' },
];

// Six calls a skip can make; weight is a 0..100 throw strength, spin -1..1.
export const SHOT_CALLS = [
  { key: '1', name: 'DRAW',    weight: 57, spin: 1,  blurb: 'curl in and sit on the button' },
  { key: '2', name: 'GUARD',   weight: 44, spin: 1,  blurb: 'park a shield before the house' },
  { key: '3', name: 'FREEZE',  weight: 55, spin: -1, blurb: 'kiss their stone and stay' },
  { key: '4', name: 'RAISE',   weight: 66, spin: 1,  blurb: 'bump your guard into the rings' },
  { key: '5', name: 'PEEL',    weight: 88, spin: 0,  blurb: 'blast the guard away, roll out' },
  { key: '6', name: 'TAKEOUT', weight: 80, spin: -1, blurb: 'remove their counting stone' },
];

// Four rival skips: aimError in px at the house, nerve = takeout appetite.
export const AI_SKIPS = [
  { name: 'Mina the Patient',  aimError: 34, weightError: 7, nerve: 0.25 },
  { name: 'Old Ferryman Bao',  aimError: 24, weightError: 5, nerve: 0.45 },
  { name: 'Captain Sable',     aimError: 15, weightError: 3.5, nerve: 0.7 },
  { name: 'The Kite Widow',    aimError: 8,  weightError: 2, nerve: 0.9 },
];

export const MATCH_LENGTHS = [
  { ends: 4, label: 'QUICK 4' },
  { ends: 6, label: 'CLUB 6' },
  { ends: 10, label: 'FULL 10' },
];

// Weight 0..100 -> launch speed px/s. A draw (57) dies near the button.
export function weightToSpeed(weight) { return 138 + weight * 2.95; }
export function speedToWeight(speed) { return (speed - 138) / 2.95; }
