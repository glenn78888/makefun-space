import { RESOURCES } from './config.js';

export function createShip(startX = -220, startY = 120) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    angle: -0.45,
    angularVelocity: 0,
    thrusting: false,
    reversing: false,
    braking: false,
    fuel: RESOURCES.maxFuel,
    maxFuel: RESOURCES.maxFuel,
    hull: RESOURCES.maxHull,
    maxHull: RESOURCES.maxHull,
    ore: 0,
    data: 0,
    distanceTraveled: 0,
    farthestRadius: Math.hypot(startX, startY),
    scanRangeLevel: 1,
    thrusterLevel: 1,
    trail: [],
    exhaustParticles: [],
    dockedBodyId: null,
    nearbyBodyId: null,
    orbitingBodyId: null,
    heatLevel: 0,
  };
}

export function getShipScanRange(ship) {
  return RESOURCES.scanRangeBase + (ship.scanRangeLevel - 1) * 95;
}

export function getShipFuelEfficiency(ship) {
  return Math.max(0.62, 1 - (ship.thrusterLevel - 1) * 0.22);
}

export function addFuel(ship, amount) {
  const before = ship.fuel;
  ship.fuel = Math.min(ship.maxFuel, Math.max(0, ship.fuel + amount));
  return Number((ship.fuel - before).toFixed(1));
}

export function repairHull(ship, amount) {
  const before = ship.hull;
  ship.hull = Math.min(ship.maxHull, Math.max(0, ship.hull + amount));
  return Number((ship.hull - before).toFixed(1));
}

export function applyUpgrade(ship, upgradeKind) {
  if (upgradeKind === 'scanner') {
    ship.scanRangeLevel += 1;
    return 'DISH AMPLIFIER +95 SCAN RANGE';
  }
  if (upgradeKind === 'thruster') {
    ship.thrusterLevel += 1;
    ship.maxFuel += 20;
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 20);
    return 'ION INJECTOR -22% BURN & +20 TANK';
  }
  return null;
}

export function getShipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function computeExpeditionScore(ship, universe, stats) {
  const discoveryBonus = stats.scannedCount * 65 + stats.sampledCount * 95;
  const sectorBonus = stats.sectorsVisited * 120;
  const vaultBonus = stats.vaultClaimed ? 450 : 0;
  const safeReturnBonus = stats.returnedHome ? 220 : 0;
  const resourceScore = Math.round(ship.data + ship.ore * 2.5);
  return Math.round(
    resourceScore + discoveryBonus + sectorBonus + vaultBonus + safeReturnBonus,
  );
}
