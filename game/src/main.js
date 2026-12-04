import { PHYSICS, RESOURCES } from './config.js';
import { createUniverse, getActiveSector, advanceSectorOrbits } from './universe.js';
import { createShip, addFuel } from './ship.js';
import { updateShipPhysics } from './physics.js';
import { createScannerState, updateScanner, showDiscoveryBanner } from './scan.js';
import { processBodyScan, sampleSurfaceNode, dockAtHearthStation } from './discoveries.js';
import { createFoundLog, appendLogEntry } from './log.js';
import { createInputController } from './input.js';
import { createCamera, updateCamera, renderSpaceScene, worldToScreen } from './render.js';
import { createHudState, renderHud, hitTestHudButton } from './hud.js';
import { createAudioEngine } from './audio.js';
import { loadGameSprites } from './assets.js';
import { parseShotParams, runDeterministicShot } from './shots.js';

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

const shotParams = parseShotParams();
const audio = createAudioEngine();
const spriteBundle = loadGameSprites();

let state = createGameState(shotParams.seed);

function createGameState(seed) {
  const universe = createUniverse(seed);
  const sector = getActiveSector(universe);
  const station = sector.bodies.find((b) => b.kind === 'station');
  const startX = station ? station.x + 76 : -180;
  const startY = station ? station.y - 42 : 120;
  const ship = createShip(startX, startY);
  const camera = createCamera();
  updateCamera(camera, ship, 1, true);

  return {
    mode: 'title',
    seed,
    universe,
    sector,
    ship,
    scanner: createScannerState(),
    log: createFoundLog(),
    camera,
    hud: createHudState(),
    sprites: spriteBundle.sprites,
    activeSurfaceBody: null,
    endReason: '',
    stats: {
      scannedCount: 0,
      sampledCount: 0,
      sectorsVisited: 1,
      vaultClaimed: false,
      returnedHome: false,
    },
  };
}

function finishExpedition(reason, returnedHome = false) {
  state.endReason = reason;
  state.stats.returnedHome = returnedHome;
  state.mode = 'end';
  audio.setThrustSound(false, false);
}

function jumpToSector(targetSectorId) {
  const target = state.universe.sectors[targetSectorId];
  if (!target) return;
  if (state.universe.ciphersFound < target.requiredCiphers) return;
  if (state.ship.fuel < RESOURCES.fuelBurnJump) return;

  addFuel(state.ship, -RESOURCES.fuelBurnJump);
  state.universe.activeSectorId = targetSectorId;
  state.sector = getActiveSector(state.universe);
  if (!state.sector.visited) {
    state.sector.visited = true;
    state.stats.sectorsVisited += 1;
  }

  state.ship.x = -340;
  state.ship.y = 140;
  state.ship.vx = 25;
  state.ship.vy = -12;
  state.ship.trail = [];
  state.mode = 'play';
  updateCamera(state.camera, state.ship, 1, true);

  appendLogEntry(state.log, {
    category: 'route',
    sectorCode: state.sector.code,
    title: `Entered ${state.sector.name}`,
    detail: `Hyper-lane transit complete (Yield x${state.sector.rewardMultiplier.toFixed(1)})`,
    valueTag: 'JUMP',
  });
  showDiscoveryBanner(
    state.scanner,
    `ARRIVED: ${state.sector.name.toUpperCase()}`,
    `Sector reward multiplier x${state.sector.rewardMultiplier.toFixed(1)}`,
    '#2ce6c8',
  );
  audio.playJumpSweep();
}

function handleInteract() {
  if (state.mode === 'surface') {
    state.mode = 'play';
    state.activeSurfaceBody = null;
    return;
  }
  if (state.mode !== 'play') return;

  const orbBody = state.sector.bodies.find((b) => b.id === state.ship.orbitingBodyId);
  if (!orbBody) return;

  if (orbBody.kind === 'station') {
    dockAtHearthStation(state, audio);
    if (state.stats.scannedCount >= 1) {
      finishExpedition('SAFE RETURN TO HEARTH STATION', true);
    }
    return;
  }

  if (orbBody.kind === 'gate') {
    if (orbBody.unlocked) {
      jumpToSector(orbBody.targetSectorId);
    } else {
      showDiscoveryBanner(
        state.scanner,
        'HYPER-GATE LOCKED',
        'Scan this sector Bronze Monolith to decode the transit cipher.',
        '#e85d4a',
      );
    }
    return;
  }

  if (!orbBody.scanned) {
    processBodyScan(orbBody, state.sector, state, audio);
  }
  state.ship.vx *= 0.2;
  state.ship.vy *= 0.2;
  state.activeSurfaceBody = orbBody;
  state.mode = 'surface';
  audio.setThrustSound(false, false);
}

function handleAction(action, payload) {
  audio.unlock();
  if (action === 'pointerClick') {
    const hit = hitTestHudButton(state.hud, payload.x, payload.y);
    if (hit) {
      handleAction(hit.action, hit.payload);
      return;
    }
    if (state.mode === 'title') {
      state.mode = 'play';
    }
    return;
  }

  if (action === 'confirm') {
    if (state.mode === 'title') {
      state.mode = 'play';
      return;
    }
    if (state.mode === 'play') {
      const orbBody = state.sector.bodies.find((b) => b.id === state.ship.orbitingBodyId);
      if (orbBody && orbBody.kind === 'station') {
        finishExpedition('CHARTER CONCLUDED AT HEARTH', true);
      }
      return;
    }
    if (state.mode === 'end') {
      handleAction('restart');
    }
    return;
  }

  if (action === 'interact') {
    handleInteract();
    return;
  }

  if (action === 'leaveSurface') {
    state.mode = 'play';
    state.activeSurfaceBody = null;
    return;
  }

  if (action === 'toggleMap') {
    if (state.mode === 'play') {
      state.mode = 'map';
      audio.setThrustSound(false, false);
    } else if (state.mode === 'map') {
      state.mode = 'play';
    }
    return;
  }

  if (action === 'jumpSector') {
    jumpToSector(payload);
    return;
  }

  if (action === 'sampleNode') {
    if (state.mode === 'surface' && state.activeSurfaceBody) {
      sampleSurfaceNode(state.activeSurfaceBody, payload, state.sector, state, audio);
    }
    return;
  }

  if (action === 'escape') {
    if (state.mode === 'map' || state.mode === 'surface') {
      state.mode = 'play';
      state.activeSurfaceBody = null;
    }
    return;
  }

  if (action === 'restart') {
    state = createGameState(state.seed);
    state.mode = 'play';
    input.clear();
  }
}

const input = createInputController(canvas, handleAction);

function resizeCanvas() {
  const width = Math.max(640, window.innerWidth);
  const height = Math.max(480, window.innerHeight);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    if (shotParams.shot) {
      renderFrame();
    }
  }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function stepSimulation(dt) {
  state.sector = getActiveSector(state.universe);
  state.universe.elapsedTime += dt;
  advanceSectorOrbits(state.sector, dt);

  if (state.mode === 'play') {
    const shipScreen = worldToScreen(
      state.ship.x,
      state.ship.y,
      state.camera,
      canvas.width,
      canvas.height,
    );
    const controls = input.sampleControls(shipScreen.x, shipScreen.y);
    updateShipPhysics(state.ship, state.sector, controls, dt, audio);
    updateScanner(
      state.scanner,
      state.ship,
      state.sector,
      controls.scan,
      dt,
      (body, sec) => processBodyScan(body, sec, state, audio),
      audio,
    );

    if (state.ship.hull <= 0) {
      finishExpedition('HULL BREACHED IN DEEP SPACE', false);
    } else if (state.ship.fuel <= 0.01 && Math.hypot(state.ship.vx, state.ship.vy) < 4) {
      finishExpedition('FUEL RESERVES DEPLETED', false);
    }
  }

  updateCamera(state.camera, state.ship, dt, false);
}

function renderFrame() {
  renderSpaceScene(ctx, state, canvas.width, canvas.height);
  renderHud(ctx, state, canvas.width, canvas.height);
}

if (shotParams.shot) {
  runDeterministicShot(state, shotParams.shot, { finishExpedition });
  updateCamera(state.camera, state.ship, 1, true);
  renderFrame();
  spriteBundle.ready.then(() => {
    resizeCanvas();
    renderFrame();
    requestAnimationFrame(() => {
      renderFrame();
      window.__APHELION_READY__ = true;
    });
  });
} else {
  let lastTime = performance.now();
  let accumulator = 0;

  function loop(now) {
    const elapsed = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += elapsed;
    while (accumulator >= PHYSICS.fixedDt) {
      stepSimulation(PHYSICS.fixedDt);
      accumulator -= PHYSICS.fixedDt;
    }
    renderFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
