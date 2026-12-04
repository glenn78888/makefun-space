import { addFuel, applyUpgrade, repairHull } from './ship.js';
import { appendLogEntry } from './log.js';
import { addNavLink, showDiscoveryBanner, spawnWorldCallout } from './scan.js';

const SCAN_FINDINGS = {
  glacier: 'Sub-glacial brine plumes & resonant ice cavities',
  volcanic: 'Exposed tungsten fissures & magnetospheric arc',
  ringed: 'Harmonic silicate ring bands & high-altitude xenon',
  verdant: 'Bioluminescent copper-mist reef telemetry',
  cryo: 'Pure deuterium tail pocket — refuel skim ready',
  wreck: 'Intact flight telemetry & salvageable ship module',
  ruin: 'Bronze astrolabe cipher — Hyper-Gate coordinates decoded',
  vault: 'Elder Aphelion Archive unlocked — full star-atlas sync',
};

export function processBodyScan(body, sector, state, audio) {
  const { ship, universe, log, scanner, stats } = state;
  const distMultiplier = body.distanceFactor || 1;
  const sectorMult = sector.rewardMultiplier || 1;
  const dataGain = Math.round(body.dataValue * sectorMult);
  const oreGain = Math.round(body.oreValue * 0.45 * sectorMult);

  ship.data += dataGain;
  ship.ore += oreGain;
  stats.scannedCount += 1;

  const summary = SCAN_FINDINGS[body.biome] || 'Charted orbital anomaly';
  let bonusText = `+${dataGain} DATA`;
  if (oreGain > 0) bonusText += ` • +${oreGain} ORE`;

  if (body.kind === 'comet' && body.fuelYield > 0) {
    const gainedFuel = addFuel(ship, Math.round(body.fuelYield * 0.6));
    if (gainedFuel > 0) bonusText += ` • +${gainedFuel} FUEL`;
  }

  spawnWorldCallout(scanner, body.x, body.y - body.radius - 18, bonusText, '#2ce6c8');

  if (body.id === 'vespera-iv') {
    addNavLink(scanner, 'vespera-iv', 'halys-comet', '#8fe3ff', 'CRYO REFUEL');
  }
  if (body.id === 'halys-comet') {
    addNavLink(scanner, 'halys-comet', 'opaline-ring', '#ffd166', 'HIGH DATA');
  }
  if (body.id === 'opaline-ring') {
    addNavLink(scanner, 'opaline-ring', 'beacon-amber', '#9e7bff', 'CIPHER SIGNAL');
  }

  appendLogEntry(log, {
    category: body.kind === 'beacon' || body.kind === 'vault' ? 'cipher' : 'scan',
    sectorCode: sector.code,
    title: `${body.name} Scanned`,
    detail: `${summary} (${bonusText})`,
    valueTag: `+${dataGain}D`,
  });

  if (body.grantsCipher) {
    universe.ciphersFound += 1;
    unlockSectorGate(sector, universe, log, scanner, body.id);
    spawnWorldCallout(scanner, body.x, body.y - body.radius - 42, 'HYPER-GATE UNLOCKED!', '#ffd166');
  }

  if (body.upgradeReward) {
    const upgradeLabel = applyUpgrade(ship, body.upgradeReward);
    if (upgradeLabel) {
      appendLogEntry(log, {
        category: 'upgrade',
        sectorCode: sector.code,
        title: 'Module Salvaged',
        detail: `${body.name}: ${upgradeLabel}`,
        valueTag: 'UPG',
      });
    }
  }

  if (body.isFinalObjective) {
    stats.vaultClaimed = true;
    addFuel(ship, body.fuelYield || 50);
    appendLogEntry(log, {
      category: 'vault',
      sectorCode: sector.code,
      title: 'APHELION VAULT DECODED',
      detail: 'Elder Atlas secured! Return to Hearth or conclude charter.',
      valueTag: 'VAULT',
    });
  }

  showDiscoveryBanner(
    scanner,
    `DISCOVERY: ${body.name.toUpperCase()}`,
    `${bonusText} • Dist x${distMultiplier}`,
    body.grantsCipher || body.isFinalObjective ? '#ffd166' : '#2ce6c8',
  );

  if (audio) {
    audio.playDiscoveryChord(Boolean(body.grantsCipher || body.isFinalObjective));
  }
}

export function sampleSurfaceNode(body, nodeIndex, sector, state, audio) {
  const { ship, log, scanner, stats } = state;
  const node = body.surfaceNodes?.[nodeIndex];
  if (!node || node.sampled) return null;

  node.sampled = true;
  const sectorMult = sector.rewardMultiplier || 1;
  let resultLabel = '';

  if (node.kind === 'fuel') {
    const fuelGain = Math.max(18, Math.round((body.fuelYield || 22) * 0.85));
    const added = addFuel(ship, fuelGain);
    resultLabel = `+${added} FUEL HARVESTED`;
  } else if (node.kind === 'data') {
    const dataGain = Math.round((body.dataValue * 0.55 + 45) * sectorMult);
    ship.data += dataGain;
    resultLabel = `+${dataGain} BIO/CORE DATA`;
  } else {
    const oreGain = Math.round((body.oreValue * 0.75 + 16) * sectorMult);
    ship.ore += oreGain;
    resultLabel = `+${oreGain} RARE ORE`;
  }

  const allDone = body.surfaceNodes.every((n) => n.sampled);
  if (allDone && !body.sampled) {
    body.sampled = true;
    stats.sampledCount += 1;
    const bonusData = Math.round(75 * sectorMult);
    ship.data += bonusData;
    appendLogEntry(log, {
      category: 'sample',
      sectorCode: sector.code,
      title: `${body.name} Survey Complete`,
      detail: `Core sample cataloged (+${bonusData} DATA bonus)`,
      valueTag: 'CORE',
    });
    showDiscoveryBanner(
      scanner,
      `SURFACE COMPLETE: ${body.name.toUpperCase()}`,
      `Full core taxonomy logged (+${bonusData} DATA)`,
      '#7ae582',
    );
  } else {
    appendLogEntry(log, {
      category: 'sample',
      sectorCode: sector.code,
      title: `${node.label}`,
      detail: `${body.name}: ${resultLabel}`,
      valueTag: node.kind.toUpperCase(),
    });
  }

  if (audio) {
    audio.playSamplePing(node.kind);
  }
  return resultLabel;
}

export function dockAtHearthStation(state, audio) {
  const { ship, log, scanner } = state;
  const refueled = addFuel(ship, ship.maxFuel);
  const repaired = repairHull(ship, ship.maxHull);
  appendLogEntry(log, {
    category: 'dock',
    sectorCode: 'SEC-I',
    title: 'Hearth Station Dock',
    detail: `Tanks topped (+${refueled} FUEL), hull patched (+${repaired} HULL)`,
    valueTag: 'DOCK',
  });
  showDiscoveryBanner(
    scanner,
    'DOCKED AT HEARTH STATION',
    'Fuel & hull restored. Press [ENTER] to conclude charter or launch again.',
    '#ffd166',
  );
  if (audio) {
    audio.playDockChime();
  }
}

function unlockSectorGate(sector, universe, log, scanner, fromBodyId) {
  const gate = sector.bodies.find((b) => b.kind === 'gate');
  if (gate && !gate.unlocked) {
    gate.unlocked = true;
    if (scanner && fromBodyId) {
      addNavLink(scanner, fromBodyId, gate.id, '#2ce6c8', 'HYPER-LANE OPEN');
    }
    appendLogEntry(log, {
      category: 'route',
      sectorCode: sector.code,
      title: 'Hyper-Gate Unlocked',
      detail: `${gate.name} energized — press [M] for Star Chart transit`,
      valueTag: 'LANE',
    });
  }
  if (universe.ciphersFound >= 2) {
    universe.vaultUnlocked = true;
    const abyss = universe.sectors[2];
    const vault = abyss?.bodies.find((b) => b.kind === 'vault');
    if (vault) vault.revealed = true;
  }
}
