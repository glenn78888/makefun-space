export const GAME_TITLE = 'APHELION CHARTER';
export const GAME_SUBTITLE = 'INERTIAL SURVEY ACROSS THE CALYX EXPANSE';
export const SHIP_NAME = 'RV CINNABAR-7';

export const PALETTE = Object.freeze({
  voidDeep: '#080d1a',
  voidMid: '#0e172c',
  gridLine: '#1d2b49',
  gridMajor: '#2a3d66',
  panelBg: 'rgba(11, 18, 34, 0.90)',
  panelStroke: '#385080',
  panelAccent: '#e5a93c',
  ochre: '#e5a93c',
  ochreBright: '#ffd166',
  teal: '#2ce6c8',
  tealDim: '#168478',
  vermilion: '#e85d4a',
  vermilionBright: '#ff7d6b',
  ivory: '#f4efe6',
  slate: '#9cb0d4',
  violet: '#9e7bff',
  lime: '#7ae582',
  ice: '#8fe3ff',
});

export const PHYSICS = Object.freeze({
  fixedDt: 1 / 60,
  thrustAccel: 265,
  reverseAccel: 150,
  turnSpeed: 3.15,
  linearDrag: 0.9965,
  brakeDamping: 0.935,
  maxSpeed: 410,
  gravityStrength: 34000,
  gravityRangeScale: 3.4,
  orbitSpeedLimit: 145,
  shipRadius: 16,
  trailMaxPoints: 56,
});

export const RESOURCES = Object.freeze({
  maxFuel: 100,
  maxHull: 100,
  fuelBurnMain: 4.8,
  fuelBurnBrake: 1.9,
  fuelBurnJump: 14,
  fuelReserveWarning: 26,
  scanRangeBase: 270,
  scanDuration: 1.55,
  dockRadiusBonus: 48,
  orbitRadiusBonus: 58,
  homeDockRadius: 84,
});

export const SECTORS = Object.freeze([
  {
    id: 0,
    code: 'SEC-I',
    name: 'Amber Cradle',
    subtitle: 'Inner Survey Ring',
    starName: 'Solis-Minor',
    starColor: '#f6b348',
    starCorona: '#e8683a',
    starRadius: 68,
    worldRadius: 1700,
    rewardMultiplier: 1.0,
    hazardHeat: 1.0,
    requiredCiphers: 0,
  },
  {
    id: 1,
    code: 'SEC-II',
    name: 'Cinder Shoals',
    subtitle: 'Fractured Basalt Reach',
    starName: 'Kaelen-B',
    starColor: '#ff7854',
    starCorona: '#b8324c',
    starRadius: 76,
    worldRadius: 2050,
    rewardMultiplier: 1.8,
    hazardHeat: 1.35,
    requiredCiphers: 1,
  },
  {
    id: 2,
    code: 'SEC-III',
    name: 'Aphelion Abyss',
    subtitle: 'Outer Vault Horizon',
    starName: 'Nadir-0',
    starColor: '#56e8dc',
    starCorona: '#5647c9',
    starRadius: 82,
    worldRadius: 2350,
    rewardMultiplier: 3.0,
    hazardHeat: 1.65,
    requiredCiphers: 2,
  },
]);

export const RATINGS = Object.freeze([
  { grade: 'S', title: 'GRAND CARTOGRAPHER', minScore: 1400, color: '#ffd166' },
  { grade: 'A', title: 'SENIOR PATHFINDER', minScore: 900, color: '#2ce6c8' },
  { grade: 'B', title: 'CHARTER SURVEYOR', minScore: 520, color: '#7ae582' },
  { grade: 'C', title: 'RIM SCOUT', minScore: 240, color: '#8fe3ff' },
  { grade: 'D', title: 'DRIFT SURVIVOR', minScore: 0, color: '#e85d4a' },
]);
