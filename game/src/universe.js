import { SECTORS } from './config.js';
import { createRng, hashString } from './rng.js';

const SECTOR_TEMPLATES = [
  [
    {
      id: 'vespera-iv',
      name: 'Vespera-IV',
      kind: 'planet',
      biome: 'glacier',
      orbitRadius: 430,
      angle: -0.48,
      radius: 46,
      color: '#7cdbf7',
      accent: '#d8f6ff',
      ringed: false,
      dataValue: 130,
      oreValue: 28,
      fuelYield: 18,
      surfaceRisk: 0.12,
      spriteKey: 'planet_glacier',
      blurb: 'Sub-surface brine geysers venting crystalline vapor.',
    },
    {
      id: 'halys-comet',
      name: 'Comet Halys',
      kind: 'comet',
      biome: 'cryo',
      orbitRadius: 620,
      angle: 0.62,
      radius: 26,
      color: '#5ef2e6',
      accent: '#e2ffff',
      ringed: false,
      dataValue: 85,
      oreValue: 16,
      fuelYield: 42,
      surfaceRisk: 0.05,
      spriteKey: 'comet_cryo',
      blurb: 'Dense deuterium ice tail — rich refueling target.',
    },
    {
      id: 'cinder-ii',
      name: 'Cinder-II',
      kind: 'planet',
      biome: 'volcanic',
      orbitRadius: 820,
      angle: -2.05,
      radius: 52,
      color: '#e66745',
      accent: '#ffb35c',
      ringed: false,
      dataValue: 175,
      oreValue: 48,
      fuelYield: 0,
      surfaceRisk: 0.24,
      spriteKey: 'planet_volcanic',
      blurb: 'Obsidian caldera fissures rich in heavy tungsten ore.',
    },
    {
      id: 'kestrel-hulk',
      name: 'Hulk Orpheus-3',
      kind: 'derelict',
      biome: 'wreck',
      orbitRadius: 960,
      angle: 2.28,
      radius: 30,
      color: '#c9a66b',
      accent: '#ffe39f',
      ringed: false,
      dataValue: 160,
      oreValue: 35,
      fuelYield: 24,
      upgradeReward: 'scanner',
      surfaceRisk: 0.14,
      spriteKey: 'derelict_hulk',
      blurb: 'Pre-charter survey hull holding intact dish capacitors.',
    },
    {
      id: 'opaline-ring',
      name: 'Opaline-IX',
      kind: 'planet',
      biome: 'ringed',
      orbitRadius: 1220,
      angle: -0.96,
      radius: 62,
      color: '#e5a93c',
      accent: '#f8df9c',
      ringed: true,
      dataValue: 230,
      oreValue: 54,
      fuelYield: 22,
      surfaceRisk: 0.18,
      spriteKey: 'planet_ringed',
      blurb: 'Amber gas super-world encircled by silicate choir rings.',
    },
    {
      id: 'beacon-amber',
      name: 'Bronze Monolith I',
      kind: 'beacon',
      biome: 'ruin',
      orbitRadius: 1410,
      angle: 0.94,
      radius: 34,
      color: '#9e7bff',
      accent: '#2ce6c8',
      ringed: false,
      dataValue: 260,
      oreValue: 20,
      fuelYield: 16,
      grantsCipher: true,
      revealsTarget: 'gate-amber',
      surfaceRisk: 0.1,
      spriteKey: 'ancient_beacon',
      blurb: 'Resonant astrolabe spire transmitting Sector II cipher.',
    },
  ],
  [
    {
      id: 'sable-forge',
      name: 'Sable Forge',
      kind: 'planet',
      biome: 'volcanic',
      orbitRadius: 480,
      angle: 0.45,
      radius: 50,
      color: '#df5648',
      accent: '#ffd166',
      ringed: false,
      dataValue: 240,
      oreValue: 64,
      fuelYield: 0,
      surfaceRisk: 0.28,
      spriteKey: 'planet_volcanic',
      blurb: 'Tidal magma ridges emitting polarized magnetic plumes.',
    },
    {
      id: 'drift-brine',
      name: 'Comet Thalassa',
      kind: 'comet',
      biome: 'cryo',
      orbitRadius: 720,
      angle: -1.32,
      radius: 28,
      color: '#6ff7e8',
      accent: '#ffffff',
      ringed: false,
      dataValue: 140,
      oreValue: 22,
      fuelYield: 48,
      surfaceRisk: 0.08,
      spriteKey: 'comet_cryo',
      blurb: 'Fractured methane-ice body ideal for emergency skimming.',
    },
    {
      id: 'verdigris-v',
      name: 'Verdigris-V',
      kind: 'planet',
      biome: 'verdant',
      orbitRadius: 1020,
      angle: 2.15,
      radius: 56,
      color: '#5cd69d',
      accent: '#c8ffdc',
      ringed: false,
      dataValue: 310,
      oreValue: 46,
      fuelYield: 26,
      surfaceRisk: 0.16,
      spriteKey: 'planet_verdant',
      blurb: 'Copper-mist fungal seas pulsing with bioluminescent reefs.',
    },
    {
      id: 'salvage-barge',
      name: 'Relay Barge Vane',
      kind: 'derelict',
      biome: 'wreck',
      orbitRadius: 1290,
      angle: -2.42,
      radius: 32,
      color: '#d49a5a',
      accent: '#ffe29c',
      ringed: false,
      dataValue: 260,
      oreValue: 55,
      fuelYield: 30,
      upgradeReward: 'thruster',
      surfaceRisk: 0.18,
      spriteKey: 'derelict_hulk',
      blurb: 'Stranded fuel tender with high-efficiency ion injectors.',
    },
    {
      id: 'beacon-cinder',
      name: 'Bronze Monolith II',
      kind: 'beacon',
      biome: 'ruin',
      orbitRadius: 1680,
      angle: 0.28,
      radius: 36,
      color: '#b088ff',
      accent: '#ffd166',
      ringed: false,
      dataValue: 390,
      oreValue: 32,
      fuelYield: 20,
      grantsCipher: true,
      revealsTarget: 'gate-cinder',
      surfaceRisk: 0.15,
      spriteKey: 'ancient_beacon',
      blurb: 'Harmonic obsidian obelisk holding the Abyss Vault key.',
    },
  ],
  [
    {
      id: 'nadir-ice',
      name: 'Nadir-Glass',
      kind: 'planet',
      biome: 'glacier',
      orbitRadius: 560,
      angle: -0.78,
      radius: 54,
      color: '#9ad8ff',
      accent: '#eefaff',
      ringed: true,
      dataValue: 380,
      oreValue: 68,
      fuelYield: 36,
      surfaceRisk: 0.2,
      spriteKey: 'planet_glacier',
      blurb: 'Mirror-frozen ocean reflecting ancient nebula filaments.',
    },
    {
      id: 'halo-comet',
      name: 'Comet Boreas',
      kind: 'comet',
      biome: 'cryo',
      orbitRadius: 940,
      angle: 1.55,
      radius: 30,
      color: '#46f5df',
      accent: '#e8ffff',
      ringed: false,
      dataValue: 210,
      oreValue: 30,
      fuelYield: 55,
      surfaceRisk: 0.1,
      spriteKey: 'comet_cryo',
      blurb: 'High-purity cryo-plume capable of topping deep tanks.',
    },
    {
      id: 'chronos-ring',
      name: 'Aurelia-Prime',
      kind: 'planet',
      biome: 'ringed',
      orbitRadius: 1420,
      angle: -2.55,
      radius: 66,
      color: '#f2b84b',
      accent: '#7bf0dc',
      ringed: true,
      dataValue: 520,
      oreValue: 92,
      fuelYield: 24,
      surfaceRisk: 0.25,
      spriteKey: 'planet_ringed',
      blurb: 'Gilded dust giant ringed with crystalline telemetry shards.',
    },
    {
      id: 'aphelion-vault',
      name: 'Aphelion Vault',
      kind: 'vault',
      biome: 'vault',
      orbitRadius: 1940,
      angle: 0.18,
      radius: 50,
      color: '#ffd166',
      accent: '#2ce6c8',
      ringed: true,
      dataValue: 900,
      oreValue: 120,
      fuelYield: 50,
      isFinalObjective: true,
      surfaceRisk: 0.22,
      spriteKey: 'aphelion_vault',
      blurb: 'Ancient cartographers archive suspended at the sector rim.',
    },
  ],
];

function buildSector(sectorDef, seed) {
  const rng = createRng(seed ^ hashString(sectorDef.code));
  const bodies = [];

  if (sectorDef.id === 0) {
    bodies.push({
      id: 'hearth-station',
      name: 'Hearth Station',
      kind: 'station',
      biome: 'station',
      orbitRadius: 255,
      angle: 2.65,
      x: Math.cos(2.65) * 255,
      y: Math.sin(2.65) * 255,
      radius: 30,
      color: '#f4efe6',
      accent: '#e5a93c',
      ringed: false,
      dataValue: 0,
      oreValue: 0,
      fuelYield: 100,
      scanned: true,
      sampled: true,
      revealed: true,
      spriteKey: 'hearth_station',
      blurb: 'Home charter dock. Refuel, transmit logs, or conclude charter.',
      surfaceFeatures: [],
    });
  }

  const template = SECTOR_TEMPLATES[sectorDef.id] || [];
  for (const item of template) {
    const jitterAngle = item.angle + rng.range(-0.08, 0.08);
    const orbit = item.orbitRadius + rng.range(-18, 18);
    const distanceFactor = Number((1 + orbit / 1500).toFixed(2));
    bodies.push({
      ...item,
      orbitRadius: orbit,
      angle: jitterAngle,
      x: Math.cos(jitterAngle) * orbit,
      y: Math.sin(jitterAngle) * orbit,
      distanceFactor,
      scanned: false,
      sampled: false,
      revealed: item.kind !== 'vault',
      scanProgress: 0,
      orbitalRate: rng.range(0.002, 0.006) * (rng.next() > 0.5 ? 1 : -1),
      moons:
        item.kind === 'planet' && item.radius >= 50
          ? [
              {
                radius: 8,
                orbit: item.radius + 26,
                angle: rng.range(0, Math.PI * 2),
                speed: rng.range(0.35, 0.65),
                color: item.accent,
              },
            ]
          : [],
      surfaceNodes: createSurfaceNodes(item, rng),
    });
  }

  if (sectorDef.id < SECTORS.length - 1) {
    const gateAngle = sectorDef.id === 0 ? 0.35 : -0.35;
    const gateOrbit = sectorDef.worldRadius - 170;
    bodies.push({
      id: sectorDef.id === 0 ? 'gate-amber' : 'gate-cinder',
      name: sectorDef.id === 0 ? 'Gate -> Cinder Shoals' : 'Gate -> Aphelion Abyss',
      kind: 'gate',
      biome: 'gate',
      targetSectorId: sectorDef.id + 1,
      orbitRadius: gateOrbit,
      angle: gateAngle,
      x: Math.cos(gateAngle) * gateOrbit,
      y: Math.sin(gateAngle) * gateOrbit,
      radius: 36,
      color: '#2ce6c8',
      accent: '#ffd166',
      ringed: true,
      dataValue: 0,
      oreValue: 0,
      fuelYield: 0,
      scanned: true,
      sampled: false,
      revealed: true,
      unlocked: false,
      spriteKey: 'hyper_gate',
      blurb: 'Hyper-lane aperture. Scan this sector monolith to unlock transit.',
      surfaceNodes: [],
    });
  }

  const stars = [];
  for (let i = 0; i < 240; i += 1) {
    stars.push({
      x: rng.range(-sectorDef.worldRadius * 1.45, sectorDef.worldRadius * 1.45),
      y: rng.range(-sectorDef.worldRadius * 1.45, sectorDef.worldRadius * 1.45),
      size: rng.range(0.8, 2.5),
      alpha: rng.range(0.28, 0.95),
      parallax: rng.range(0.18, 0.72),
      tint: rng.pick(['#f4efe6', '#ffe4b5', '#9fe8ff', '#d4c2ff']),
    });
  }

  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng.range(-sectorDef.worldRadius * 0.9, sectorDef.worldRadius * 0.9),
      y: rng.range(-sectorDef.worldRadius * 0.9, sectorDef.worldRadius * 0.9),
      radius: rng.range(260, 520),
      color: rng.pick([
        sectorDef.starCorona,
        '#1b3a66',
        '#3b235c',
        '#154d59',
      ]),
      alpha: rng.range(0.11, 0.2),
    });
  }

  const asteroidBelt = [];
  const beltRadius = sectorDef.worldRadius * 0.56;
  for (let i = 0; i < 42; i += 1) {
    const a = (i / 42) * Math.PI * 2 + rng.range(-0.08, 0.08);
    const r = beltRadius + rng.range(-75, 75);
    asteroidBelt.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      size: rng.range(4, 11),
      rot: rng.range(0, Math.PI * 2),
    });
  }

  return {
    ...sectorDef,
    star: {
      name: sectorDef.starName,
      x: 0,
      y: 0,
      radius: sectorDef.starRadius,
      color: sectorDef.starColor,
      corona: sectorDef.starCorona,
    },
    bodies,
    stars,
    nebulae,
    asteroidBelt,
    visited: sectorDef.id === 0,
  };
}

function createSurfaceNodes(body, rng) {
  const labels = {
    glacier: ['Cryo Core Seam', 'Brine Plume Vent', 'Fossil Micro-Spore'],
    volcanic: ['Tungsten Vein', 'Thermal Glass Shard', 'Basalt Resonator'],
    ringed: ['Upper Cloud Scoop', 'Silicate Choir Shard', 'Ionized Isotope'],
    verdant: ['Lumen Spore Colony', 'Copper-Sap Basin', 'Bio-Signal Node'],
    cryo: ['Deuterium Pocket', 'Comet Nucleus Ice', 'Frozen Xenon Core'],
    wreck: ['Flight Recorder', 'Fuel Manifold', 'Capacitor Module'],
    ruin: ['Astrolabe Glyph', 'Harmonic Prism', 'Cipher Monolith'],
    vault: ['Aphelion Star-Key', 'Elder Atlas Core', 'Horizon Beacon'],
  };
  const pool = labels[body.biome] || ['Mineral Seam', 'Anomalous Core', 'Data Cache'];
  return pool.map((label, idx) => ({
    id: `${body.id}-node-${idx}`,
    label,
    xRatio: 0.18 + idx * 0.32 + rng.range(-0.04, 0.04),
    sampled: false,
    kind: idx === 1 && body.fuelYield > 0 ? 'fuel' : idx === 2 ? 'data' : 'ore',
  }));
}

export function createUniverse(seed = 1) {
  const sectors = SECTORS.map((def) => buildSector(def, seed));
  return {
    seed,
    sectors,
    activeSectorId: 0,
    elapsedTime: 0,
    ciphersFound: 0,
    vaultUnlocked: false,
  };
}

export function getActiveSector(universe) {
  return universe.sectors[universe.activeSectorId];
}

export function findBodyById(universe, bodyId) {
  for (const sector of universe.sectors) {
    const found = sector.bodies.find((b) => b.id === bodyId);
    if (found) return { sector, body: found };
  }
  return null;
}

export function advanceSectorOrbits(sector, dt) {
  for (const body of sector.bodies) {
    if (body.moons) {
      for (const moon of body.moons) {
        moon.angle += moon.speed * dt;
      }
    }
  }
}
