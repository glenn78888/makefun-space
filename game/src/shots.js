import { PHYSICS } from './config.js';
import { normalizeAngle, updateShipPhysics } from './physics.js';
import { updateScanner } from './scan.js';
import { processBodyScan, sampleSurfaceNode } from './discoveries.js';
import { advanceSectorOrbits, getActiveSector } from './universe.js';

export function parseShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedRaw = Number(params.get('seed') || '1');
  const seed = Number.isFinite(seedRaw) && seedRaw > 0 ? Math.floor(seedRaw) : 1;
  return { shot, seed };
}

export function runDeterministicShot(state, shotName, handlers) {
  state.mode = 'play';
  const dt = PHYSICS.fixedDt;

  const stepAutopilot = (targetBody, stopDist, shouldScan, maxSteps) => {
    for (let i = 0; i < maxSteps; i += 1) {
      const sector = getActiveSector(state.universe);
      state.sector = sector;
      const dx = targetBody.x - state.ship.x;
      const dy = targetBody.y - state.ship.y;
      const dist = Math.hypot(dx, dy);
      const desiredAngle = Math.atan2(dy, dx);
      const diff = normalizeAngle(desiredAngle - state.ship.angle);

      const controls = {
        thrust: dist > stopDist && Math.abs(diff) < 0.45,
        reverse: false,
        turnLeft: diff < -0.05,
        turnRight: diff > 0.05,
        brake: dist <= stopDist + 40 && Math.hypot(state.ship.vx, state.ship.vy) > 48,
        scan: shouldScan && dist < stopDist + 165,
        aimAngle: null,
        mouseSteer: false,
      };

      state.universe.elapsedTime += dt;
      advanceSectorOrbits(sector, dt);
      updateShipPhysics(state.ship, sector, controls, dt, null);
      updateScanner(
        state.scanner,
        state.ship,
        sector,
        controls.scan,
        dt,
        (body, sec) => processBodyScan(body, sec, state, null),
        null,
      );

      if (shouldScan && targetBody.scanned) break;
      if (!shouldScan && dist <= stopDist) break;
    }
  };

  const sector0 = state.universe.sectors[0];
  const vespera = sector0.bodies.find((b) => b.id === 'vespera-iv');
  const halys = sector0.bodies.find((b) => b.id === 'halys-comet');
  const opaline = sector0.bodies.find((b) => b.id === 'opaline-ring');
  const monolith = sector0.bodies.find((b) => b.id === 'beacon-amber');

  if (shotName === 'explore' || shotName === 'start') {
    stepAutopilot(vespera, 92, true, 440);
    sampleSurfaceNode(vespera, 0, sector0, state, null);
    sampleSurfaceNode(vespera, 1, sector0, state, null);
    stepAutopilot(halys, 92, true, 460);
    stepAutopilot(opaline, 215, false, 360);
    // Keep live main-thruster burn & clear framing toward Opaline-IX
    const approachControls = {
      thrust: true,
      reverse: false,
      turnLeft: false,
      turnRight: false,
      brake: false,
      scan: false,
      aimAngle: null,
      mouseSteer: false,
    };
    for (let i = 0; i < 16; i += 1) {
      state.universe.elapsedTime += dt;
      advanceSectorOrbits(sector0, dt);
      updateShipPhysics(state.ship, sector0, approachControls, dt, null);
    }
    state.scanner.recentBanner = null;
    state.scanner.bannerTimer = 0;
  } else if (shotName === 'scan' || shotName === 'play') {
    stepAutopilot(vespera, 92, true, 440);
    stepAutopilot(halys, 92, true, 460);
    stepAutopilot(opaline, 165, false, 520);
    for (let i = 0; i < 58; i += 1) {
      state.universe.elapsedTime += dt;
      advanceSectorOrbits(sector0, dt);
      updateScanner(
        state.scanner,
        state.ship,
        sector0,
        true,
        dt,
        (body, sec) => processBodyScan(body, sec, state, null),
        null,
      );
    }
    state.scanner.recentBanner = null;
  } else if (shotName === 'surface') {
    stepAutopilot(vespera, 92, true, 440);
    sampleSurfaceNode(vespera, 0, sector0, state, null);
    state.activeSurfaceBody = vespera;
    state.mode = 'surface';
    state.scanner.recentBanner = null;
  } else if (shotName === 'map') {
    stepAutopilot(vespera, 92, true, 440);
    stepAutopilot(halys, 92, true, 460);
    stepAutopilot(monolith, 105, true, 760);
    state.mode = 'map';
    state.scanner.recentBanner = null;
  } else if (shotName === 'end') {
    stepAutopilot(vespera, 92, true, 440);
    sampleSurfaceNode(vespera, 0, sector0, state, null);
    sampleSurfaceNode(vespera, 1, sector0, state, null);
    sampleSurfaceNode(vespera, 2, sector0, state, null);
    stepAutopilot(halys, 92, true, 460);
    stepAutopilot(opaline, 145, true, 560);
    stepAutopilot(monolith, 105, true, 780);
    handlers.finishExpedition('RETURNED TO HEARTH STATION', true);
  }
}
