// GOBBLE & HIDE — tuning, stages and palette, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Top-down stealth: Tom the
// turkey dashes between hay-bale hideouts while Farmer Bram sweeps the farm with
// his sight cone. Three stages, farmyard -> barn -> kitchen, each harder.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 20,
  speed: 250,
  dashSpeed: 560,
  dashTime: 0.18,
  dashCooldown: 1.1,
  invulnerable: 2.0,
  hideRadius: 30,
};

export const FARMER = {
  radius: 26,
  catchRadius: 36,
  sightLength: 280,
  sightHalfAngle: 0.61, // ~35 degrees each side
  alertRise: 60, // per second while Tom is seen
  alertFall: 28, // per second while Tom is unseen
  chaseSpeed: [235, 255, 275], // per stage
  patrolSpeed: [92, 112, 132],
  searchTime: 2.2, // seconds the farmer sniffs around the last-seen spot
  memoryTime: 2.5, // seconds of lost sight in a chase before he gives up
};

export const LIVES = 3;
export const CORN_PER_STAGE = 8;
export const CORN_POINTS = 10;
export const STAGE_CLEAR_POINTS = 200;
export const PARDON_BONUS = 500;
export const LIFE_BONUS = 100;

export const OVEN = {
  ringInterval: 2.0,
  ringSpeed: 230, // px per second of expansion
  ringMax: 320,
  ringWidth: 30,
};

export const KNIFE = {
  pivotX: 860,
  pivotY: 100,
  length: 130,
  swing: 0.9, // radians each side
  swingSpeed: 1.5, // radians per second
  hitRadius: 30,
};

/** One stage: name, palette, farmer speed, hazards, and the cover layout. */
export const STAGES = [
  {
    name: '1 · FARMYARD',
    subtitle: 'Dusk on the farm — slip past Bram to the gate',
    floor: '#c9a35c',
    floorAlt: '#bb954e',
    wall: '#8a6b3a',
    accent: '#e07840',
    dark: false,
    farmerCount: 1,
    dog: false,
    oven: false,
    knife: false,
    hay: [
      { x: 210, y: 150, w: 120, h: 84 },
      { x: 470, y: 420, w: 120, h: 84 },
      { x: 700, y: 140, w: 120, h: 84 },
      { x: 920, y: 430, w: 120, h: 84 },
      { x: 1080, y: 170, w: 110, h: 80 },
    ],
    crates: [
      { x: 330, y: 540, w: 90, h: 70 },
      { x: 830, y: 560, w: 90, h: 70 },
    ],
    patrol: [
      [180, 300],
      [640, 300],
      [1100, 300],
      [640, 520],
    ],
    cornSeed: 11,
  },
  {
    name: '2 · BARN',
    subtitle: 'Dark barn — the dog patrols too, and Bram walks faster',
    floor: '#6b4a2f',
    floorAlt: '#5f4128',
    wall: '#4a2f1c',
    accent: '#d8a04a',
    dark: true,
    farmerCount: 1,
    dog: true,
    oven: false,
    knife: false,
    hay: [
      { x: 150, y: 120, w: 130, h: 90 },
      { x: 400, y: 470, w: 130, h: 90 },
      { x: 640, y: 130, w: 130, h: 90 },
      { x: 900, y: 470, w: 130, h: 90 },
      { x: 1100, y: 130, w: 110, h: 84 },
    ],
    crates: [
      { x: 270, y: 300, w: 80, h: 80 },
      { x: 760, y: 300, w: 80, h: 80 },
      { x: 1020, y: 330, w: 80, h: 80 },
    ],
    patrol: [
      [160, 340],
      [640, 180],
      [1120, 340],
      [640, 560],
    ],
    dogPatrol: [
      [1120, 560],
      [640, 380],
      [160, 560],
      [640, 200],
    ],
    cornSeed: 23,
  },
  {
    name: '3 · KITCHEN',
    subtitle: 'The kitchen — the oven breathes fire and the knife swings',
    floor: '#b98a5a',
    floorAlt: '#a87c4e',
    wall: '#7a4a30',
    accent: '#e0533a',
    dark: false,
    farmerCount: 1,
    dog: false,
    oven: true,
    knife: true,
    hay: [
      { x: 200, y: 480, w: 120, h: 84 },
      { x: 480, y: 170, w: 120, h: 84 },
      { x: 760, y: 480, w: 120, h: 84 },
      { x: 1020, y: 170, w: 120, h: 84 },
    ],
    crates: [
      { x: 340, y: 330, w: 90, h: 70 },
      { x: 880, y: 330, w: 90, h: 70 },
    ],
    patrol: [
      [200, 300],
      [640, 240],
      [1080, 300],
      [640, 560],
    ],
    cornSeed: 37,
  },
];

export const PALETTE = {
  tomBody: '#8a5230',
  tomTail: ['#a0522d', '#d2691e', '#e8a33c'],
  tomHead: '#f2e6cf',
  wattle: '#e5534b',
  beak: '#f2a33c',
  farmerShirt: '#c23b2e',
  farmerOveralls: '#3a5a8c',
  farmerHat: '#e8c96a',
  dog: '#5a4632',
  cone: 'rgba(232, 201, 106, 0.20)',
  coneAlert: 'rgba(229, 83, 75, 0.30)',
  hay: '#d8a83c',
  hayDark: '#b8892a',
  crate: '#9a6b38',
  corn: '#f2c94c',
  cornHusk: '#5a8c3a',
  oven: '#3a3230',
  fire: '#ff7a2a',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#7a4a26',
  exit: '#3f9e4d',
  panel: 'rgba(24, 18, 12, 0.82)',
  text: '#fdf6e3',
  muted: '#c9b896',
  banner: '#ffcf3d',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Best score between visits (this browser only). */
export const BEST_KEY = 'gobble-and-hide.best';
