import { PHYSICS, RESOURCES } from './config.js';
import { getShipFuelEfficiency } from './ship.js';

export function updateShipPhysics(ship, sector, controls, dt, audio) {
  const efficiency = getShipFuelEfficiency(ship);
  const canBurn = ship.fuel > 0.05;

  ship.thrusting = false;
  ship.reversing = false;
  ship.braking = false;
  ship.turningDir = 0;

  if (controls.turnLeft) {
    ship.angle -= PHYSICS.turnSpeed * dt;
    ship.turningDir = -1;
  }
  if (controls.turnRight) {
    ship.angle += PHYSICS.turnSpeed * dt;
    ship.turningDir = 1;
  }

  if (controls.aimAngle !== null && controls.mouseSteer) {
    const delta = normalizeAngle(controls.aimAngle - ship.angle);
    const maxStep = PHYSICS.turnSpeed * 1.45 * dt;
    const step = Math.max(-maxStep, Math.min(maxStep, delta));
    ship.angle += step;
    if (Math.abs(step) > 0.01) ship.turningDir = Math.sign(step);
  }

  const cosA = Math.cos(ship.angle);
  const sinA = Math.sin(ship.angle);

  if (controls.thrust && canBurn) {
    ship.vx += cosA * PHYSICS.thrustAccel * dt;
    ship.vy += sinA * PHYSICS.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - RESOURCES.fuelBurnMain * efficiency * dt);
    ship.thrusting = true;
    emitExhaust(ship, -cosA, -sinA, '#ffd166', 1.05);
    if (ship.fuel <= RESOURCES.fuelReserveWarning && audio) {
      audio.playLowFuelWarning();
    }
  } else if (controls.reverse && canBurn) {
    ship.vx -= cosA * PHYSICS.reverseAccel * dt;
    ship.vy -= sinA * PHYSICS.reverseAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - RESOURCES.fuelBurnMain * 0.55 * efficiency * dt);
    ship.reversing = true;
    emitExhaust(ship, cosA, sinA, '#8fe3ff', 0.65);
  }

  if (ship.turningDir !== 0 && canBurn) {
    const sideX = -sinA * ship.turningDir;
    const sideY = cosA * ship.turningDir;
    emitExhaust(ship, sideX * 0.7, sideY * 0.7, '#9fe8ff', 0.42);
  }

  if (controls.brake && canBurn) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      const damping = Math.pow(PHYSICS.brakeDamping, dt * 60);
      ship.vx *= damping;
      ship.vy *= damping;
      ship.fuel = Math.max(0, ship.fuel - RESOURCES.fuelBurnBrake * efficiency * dt);
      ship.braking = true;
      emitExhaust(ship, ship.vx / speed, ship.vy / speed, '#8fe3ff', 0.52);
    } else {
      ship.vx = 0;
      ship.vy = 0;
    }
  }

  applyGravityWells(ship, sector, dt);

  const drag = Math.pow(PHYSICS.linearDrag, dt * 60);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > PHYSICS.maxSpeed) {
    const ratio = PHYSICS.maxSpeed / speed;
    ship.vx *= ratio;
    ship.vy *= ratio;
  }

  const prevX = ship.x;
  const prevY = ship.y;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  const stepDist = Math.hypot(ship.x - prevX, ship.y - prevY);
  ship.distanceTraveled += stepDist;

  const radial = Math.hypot(ship.x, ship.y);
  if (radial > ship.farthestRadius) {
    ship.farthestRadius = radial;
  }

  const boundary = sector.worldRadius + 140;
  if (radial > boundary) {
    const nx = ship.x / radial;
    const ny = ship.y / radial;
    ship.x = nx * boundary;
    ship.y = ny * boundary;
    const outward = ship.vx * nx + ship.vy * ny;
    if (outward > 0) {
      ship.vx -= nx * outward * 1.25;
      ship.vy -= ny * outward * 1.25;
    }
  }

  handleSolarCoronaHeat(ship, sector, dt);
  resolveBodyProximity(ship, sector);
  recordTrailAndExhaust(ship, dt);

  if (audio) {
    audio.setThrustSound(ship.thrusting || ship.reversing, ship.braking);
  }
}

function applyGravityWells(ship, sector, dt) {
  const sx = sector.star.x - ship.x;
  const sy = sector.star.y - ship.y;
  const sDist = Math.hypot(sx, sy);
  const starInfluence = sector.star.radius * 5.2;
  if (sDist > sector.star.radius + 14 && sDist < starInfluence) {
    const pull = (PHYSICS.gravityStrength * 1.15) / (sDist * sDist + 9000);
    ship.vx += (sx / sDist) * pull * dt;
    ship.vy += (sy / sDist) * pull * dt;
  }

  for (const body of sector.bodies) {
    if (body.kind !== 'planet') continue;
    const dx = body.x - ship.x;
    const dy = body.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const maxPullDist = body.radius * PHYSICS.gravityRangeScale;
    if (dist > body.radius + 10 && dist < maxPullDist) {
      const pull = (PHYSICS.gravityStrength * 0.42 * (body.radius / 50)) / (dist * dist + 4200);
      ship.vx += (dx / dist) * pull * dt;
      ship.vy += (dy / dist) * pull * dt;
    }
  }
}

function handleSolarCoronaHeat(ship, sector, dt) {
  const starDist = Math.hypot(ship.x - sector.star.x, ship.y - sector.star.y);
  const dangerRadius = sector.star.radius + 78;
  if (starDist < dangerRadius) {
    const severity = 1 - Math.max(0, starDist - sector.star.radius) / 78;
    ship.heatLevel = Math.min(1, ship.heatLevel + severity * 1.6 * dt);
    ship.hull = Math.max(0, ship.hull - severity * 11 * sector.hazardHeat * dt);
    if (starDist < sector.star.radius + PHYSICS.shipRadius + 6) {
      const nx = ship.x / Math.max(1, starDist);
      const ny = ship.y / Math.max(1, starDist);
      ship.x = nx * (sector.star.radius + PHYSICS.shipRadius + 8);
      ship.y = ny * (sector.star.radius + PHYSICS.shipRadius + 8);
      ship.vx += nx * 130;
      ship.vy += ny * 130;
    }
  } else {
    ship.heatLevel = Math.max(0, ship.heatLevel - 0.8 * dt);
  }
}

function resolveBodyProximity(ship, sector) {
  let nearestBody = null;
  let nearestGap = Infinity;
  let orbitingBody = null;

  for (const body of sector.bodies) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy);
    const minDist = body.radius + PHYSICS.shipRadius;

    if (dist < minDist && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = body.x + nx * minDist;
      ship.y = body.y + ny * minDist;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        if (Math.abs(into) > 135) {
          ship.hull = Math.max(0, ship.hull - Math.abs(into) * 0.055);
        }
        ship.vx -= nx * into * 1.3;
        ship.vy -= ny * into * 1.3;
      }
    }

    const gap = dist - body.radius;
    if (gap < nearestGap) {
      nearestGap = gap;
      nearestBody = body;
    }
    const orbitBand = body.kind === 'station' ? RESOURCES.homeDockRadius : RESOURCES.orbitRadiusBonus;
    if (gap <= orbitBand) {
      orbitingBody = body;
    }
  }

  ship.nearbyBodyId = nearestBody && nearestGap < 340 ? nearestBody.id : null;
  ship.orbitingBodyId = orbitingBody ? orbitingBody.id : null;
}

function emitExhaust(ship, dirX, dirY, color, scale) {
  const offset = PHYSICS.shipRadius + 2;
  const spread = (Math.sin(ship.distanceTraveled * 0.25) * 0.18);
  ship.exhaustParticles.push({
    x: ship.x + dirX * offset,
    y: ship.y + dirY * offset,
    vx: ship.vx * 0.35 + (dirX + spread) * (85 * scale),
    vy: ship.vy * 0.35 + (dirY - spread) * (85 * scale),
    life: 0.34,
    maxLife: 0.34,
    size: 4.5 * scale,
    color,
  });
  if (ship.exhaustParticles.length > 64) {
    ship.exhaustParticles.shift();
  }
}

function recordTrailAndExhaust(ship, dt) {
  const last = ship.trail[ship.trail.length - 1];
  if (!last || Math.hypot(ship.x - last.x, ship.y - last.y) > 9) {
    ship.trail.push({ x: ship.x, y: ship.y, thrusting: ship.thrusting });
    if (ship.trail.length > PHYSICS.trailMaxPoints) {
      ship.trail.shift();
    }
  }

  for (let i = ship.exhaustParticles.length - 1; i >= 0; i -= 1) {
    const p = ship.exhaustParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      ship.exhaustParticles.splice(i, 1);
    }
  }
}

export function predictBallisticArc(ship, sector, steps = 16, stepDt = 0.14) {
  const points = [];
  let px = ship.x;
  let py = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;
  if (Math.hypot(vx, vy) < 16) return points;

  const starInfluence = sector.star.radius * 5.2;
  for (let i = 0; i < steps; i += 1) {
    const sx = sector.star.x - px;
    const sy = sector.star.y - py;
    const sDist = Math.hypot(sx, sy);
    if (sDist > sector.star.radius + 14 && sDist < starInfluence) {
      const pull = (PHYSICS.gravityStrength * 1.15) / (sDist * sDist + 9000);
      vx += (sx / sDist) * pull * stepDt;
      vy += (sy / sDist) * pull * stepDt;
    }
    for (const body of sector.bodies) {
      if (body.kind !== 'planet') continue;
      const dx = body.x - px;
      const dy = body.y - py;
      const dist = Math.hypot(dx, dy);
      if (dist > body.radius + 10 && dist < body.radius * PHYSICS.gravityRangeScale) {
        const pull = (PHYSICS.gravityStrength * 0.42 * (body.radius / 50)) / (dist * dist + 4200);
        vx += (dx / dist) * pull * stepDt;
        vy += (dy / dist) * pull * stepDt;
      }
    }
    px += vx * stepDt;
    py += vy * stepDt;
    points.push({ x: px, y: py });
  }
  return points;
}

export function normalizeAngle(radians) {
  let a = radians;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
