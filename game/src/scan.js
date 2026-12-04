import { RESOURCES } from './config.js';
import { getShipScanRange } from './ship.js';

export function createScannerState() {
  return {
    active: false,
    pulseRadius: 0,
    pulseAlpha: 0,
    targetBodyId: null,
    lockProgress: 0,
    signalStrength: 0,
    waveformPhase: 0,
    recentBanner: null,
    bannerTimer: 0,
    callouts: [],
    revealedLinks: [],
  };
}

export function updateScanner(scanner, ship, sector, scanningInput, dt, onScanComplete, audio) {
  scanner.waveformPhase += dt * (scanningInput ? 11.5 : 3.4);
  if (scanner.bannerTimer > 0) {
    scanner.bannerTimer = Math.max(0, scanner.bannerTimer - dt);
    if (scanner.bannerTimer === 0) {
      scanner.recentBanner = null;
    }
  }
  for (let i = scanner.callouts.length - 1; i >= 0; i -= 1) {
    const c = scanner.callouts[i];
    c.y -= 24 * dt;
    c.life -= dt;
    if (c.life <= 0) {
      scanner.callouts.splice(i, 1);
    }
  }

  const maxRange = getShipScanRange(ship);
  const candidate = findBestScanTarget(ship, sector, maxRange);

  if (scanningInput) {
    if (!scanner.active) {
      scanner.pulseRadius = 14;
      scanner.pulseAlpha = 0.95;
      if (audio) audio.playScanPulse();
    }
    scanner.active = true;
    scanner.pulseRadius += maxRange * 1.15 * dt;
    if (scanner.pulseRadius > maxRange) {
      scanner.pulseRadius = 14;
      if (audio) audio.playScanPulse();
    }
    scanner.pulseAlpha = Math.max(0.18, 1 - scanner.pulseRadius / maxRange);

    if (candidate) {
      if (scanner.targetBodyId !== candidate.body.id) {
        scanner.targetBodyId = candidate.body.id;
      }
      scanner.signalStrength = Math.max(0.2, 1 - candidate.gap / maxRange);
      const speedBoost = 0.85 + scanner.signalStrength * 0.55;
      candidate.body.scanProgress = Math.min(
        1,
        (candidate.body.scanProgress || 0) + (dt / RESOURCES.scanDuration) * speedBoost,
      );
      scanner.lockProgress = candidate.body.scanProgress;

      if (candidate.body.scanProgress >= 1 && !candidate.body.scanned) {
        candidate.body.scanned = true;
        candidate.body.revealed = true;
        scanner.lockProgress = 1;
        onScanComplete(candidate.body, sector);
      }
    } else {
      scanner.targetBodyId = null;
      scanner.lockProgress = 0;
      scanner.signalStrength = 0.12;
    }
  } else {
    scanner.active = false;
    scanner.pulseAlpha = Math.max(0, scanner.pulseAlpha - 1.8 * dt);
    if (candidate) {
      scanner.targetBodyId = candidate.body.id;
      scanner.signalStrength = Math.max(0.15, (1 - candidate.gap / maxRange) * 0.65);
      scanner.lockProgress = candidate.body.scanProgress || 0;
    } else {
      scanner.targetBodyId = null;
      scanner.signalStrength = 0;
      scanner.lockProgress = 0;
    }
  }
}

export function showDiscoveryBanner(scanner, title, detail, color = '#2ce6c8') {
  scanner.recentBanner = { title, detail, color };
  scanner.bannerTimer = 4.2;
}

export function spawnWorldCallout(scanner, x, y, text, color = '#2ce6c8') {
  scanner.callouts.push({
    x,
    y,
    text,
    color,
    life: 2.4,
    maxLife: 2.4,
  });
}

export function addNavLink(scanner, fromId, toId, color = '#2ce6c8', label = 'ROUTE') {
  const exists = scanner.revealedLinks.some((l) => l.fromId === fromId && l.toId === toId);
  if (!exists) {
    scanner.revealedLinks.push({ fromId, toId, color, label });
  }
}

function findBestScanTarget(ship, sector, maxRange) {
  let best = null;
  for (const body of sector.bodies) {
    if (body.scanned || body.kind === 'station' || body.kind === 'gate') continue;
    const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
    const gap = Math.max(0, dist - body.radius);
    if (gap <= maxRange) {
      if (!best || gap < best.gap) {
        best = { body, gap, dist };
      }
    }
  }
  return best;
}
