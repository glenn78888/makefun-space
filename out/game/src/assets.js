const ASSET_MANIFEST = {
  ship_cutter: 'assets/ship_cutter.png',
  planet_glacier: 'assets/planet_glacier.png',
  planet_volcanic: 'assets/planet_volcanic.png',
  planet_ringed: 'assets/planet_ringed.png',
  planet_verdant: 'assets/planet_verdant.png',
  comet_cryo: 'assets/comet_cryo.png',
  ancient_beacon: 'assets/ancient_beacon.png',
  derelict_hulk: 'assets/derelict_hulk.png',
  hearth_station: 'assets/hearth_station.png',
  aphelion_vault: 'assets/aphelion_vault.png',
  nebula_backdrop: 'assets/nebula_backdrop.png',
  surface_horizon: 'assets/surface_horizon.png',
};

export function loadGameSprites() {
  const sprites = new Map();
  const pending = [];

  for (const [key, src] of Object.entries(ASSET_MANIFEST)) {
    const img = new Image();
    const promise = new Promise((resolve) => {
      img.onload = () => resolve({ key, ok: true });
      img.onerror = () => resolve({ key, ok: false });
    });
    img.src = src;
    sprites.set(key, img);
    pending.push(promise);
  }

  return {
    sprites,
    ready: Promise.all(pending),
  };
}
