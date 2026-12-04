import { GAME_SUBTITLE, GAME_TITLE, PALETTE, RATINGS, RESOURCES, SHIP_NAME } from './config.js';
import { getRecentLogEntries } from './log.js';
import { computeExpeditionScore, getShipSpeed } from './ship.js';

export function createHudState() {
  return {
    buttons: [],
  };
}

export function renderHud(ctx, state, width, height) {
  state.hud.buttons = [];
  drawTopLeftResources(ctx, state);
  drawTopCenterRouteGuide(ctx, state, width);
  drawTopRightRadar(ctx, state, width);
  drawBottomLeftFoundLog(ctx, state, height);
  drawBottomRightTelemetry(ctx, state, width, height);
  drawDiscoveryBanner(ctx, state, width);

  if (state.mode === 'title') {
    drawTitleOverlay(ctx, state, width, height);
  } else if (state.mode === 'surface') {
    drawSurfaceExpeditionOverlay(ctx, state, width, height);
  } else if (state.mode === 'map') {
    drawStarChartOverlay(ctx, state, width, height);
  } else if (state.mode === 'end') {
    drawDebriefOverlay(ctx, state, width, height);
  }
}

export function hitTestHudButton(hud, x, y) {
  for (let i = hud.buttons.length - 1; i >= 0; i -= 1) {
    const b = hud.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      return b;
    }
  }
  return null;
}

function registerButton(hud, x, y, w, h, action, payload = null) {
  hud.buttons.push({ x, y, w, h, action, payload });
}

function drawPanel(ctx, x, y, w, h, accent = PALETTE.panelStroke) {
  ctx.save();
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawTopLeftResources(ctx, state) {
  const { ship, sector, universe } = state;
  const x = 14;
  const y = 14;
  const w = 322;
  const h = 146;
  drawPanel(ctx, x, y, w, h, PALETTE.ochre);

  ctx.fillStyle = PALETTE.ochreBright;
  ctx.font = 'bold 14px Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${GAME_TITLE}  •  ${sector.code}`, x + 12, y + 22);

  ctx.fillStyle = PALETTE.slate;
  ctx.font = 'bold 11px Menlo, Consolas, monospace';
  ctx.fillText(`${SHIP_NAME}  |  ${sector.name.toUpperCase()} (${sector.rewardMultiplier.toFixed(1)}x)`, x + 12, y + 38);

  const fuelRatio = ship.fuel / ship.maxFuel;
  const hullRatio = ship.hull / ship.maxHull;
  const fuelColor = ship.fuel <= RESOURCES.fuelReserveWarning ? PALETTE.vermilion : PALETTE.ochreBright;

  drawMeterBar(ctx, x + 12, y + 50, 144, 24, 'FUEL', `${Math.round(ship.fuel)}/${ship.maxFuel}`, fuelRatio, fuelColor);
  drawMeterBar(ctx, x + 166, y + 50, 144, 24, 'HULL', `${Math.round(ship.hull)}%`, hullRatio, PALETTE.teal);

  drawBigStat(ctx, x + 12, y + 84, 96, 50, 'DATA', `${Math.round(ship.data)}`, PALETTE.teal);
  drawBigStat(ctx, x + 114, y + 84, 92, 50, 'ORE', `${Math.round(ship.ore)}`, PALETTE.ochreBright);

  const distAu = (Math.hypot(ship.x, ship.y) / 600).toFixed(2);
  drawBigStat(ctx, x + 212, y + 84, 98, 50, 'DIST AU', distAu, universe.ciphersFound > 0 ? PALETTE.violet : PALETTE.ivory);
}

function drawTopCenterRouteGuide(ctx, state, width) {
  if (state.scanner.recentBanner || state.mode !== 'play') return;
  const { sector, ship, universe } = state;
  const gate = sector.bodies.find((b) => b.kind === 'gate');
  const beacon = sector.bodies.find((b) => b.kind === 'beacon' && !b.scanned);
  const vault = sector.bodies.find((b) => b.kind === 'vault' && !b.scanned);
  const comet = sector.bodies.find((b) => b.kind === 'comet' && !b.sampled);

  let msg = `OUTER RIM MULTIPLIER: ${(1 + Math.hypot(ship.x, ship.y) / 1500).toFixed(2)}x  •  RETURN TO HEARTH ANYTIME`;
  let accent = PALETTE.panelStroke;

  if (ship.fuel <= RESOURCES.fuelReserveWarning && comet) {
    msg = `LOW FUEL! REFUEL AT ${comet.name.toUpperCase()} OR DOCK AT HEARTH`;
    accent = PALETTE.vermilion;
  } else if (vault) {
    msg = `FINAL OBJECTIVE: REACH & DECODE ${vault.name.toUpperCase()} (RIM)`;
    accent = PALETTE.ochreBright;
  } else if (gate && gate.unlocked) {
    msg = `HYPER-GATE OPEN! PRESS [M] STAR CHART TO ENTER NEXT SECTOR`;
    accent = PALETTE.teal;
  } else if (beacon) {
    const distAu = (Math.hypot(beacon.x - ship.x, beacon.y - ship.y) / 600).toFixed(1);
    msg = `OBJECTIVE: SCAN ${beacon.name.toUpperCase()} (${distAu} AU) TO UNLOCK GATE`;
    accent = PALETTE.ochre;
  }

  const leftBound = 350;
  const rightBound = width - 178;
  const avail = Math.max(260, rightBound - leftBound);
  const w = Math.min(436, avail);
  const h = 34;
  const x = Math.round(leftBound + (avail - w) * 0.5);
  const y = 14;
  drawPanel(ctx, x, y, w, h, accent);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 11px Menlo, Consolas, monospace';
  ctx.fillText(msg, x + w * 0.5, y + 21);

  if (ship.scanRangeLevel > 1 || ship.thrusterLevel > 1) {
    const badges = [];
    if (ship.scanRangeLevel > 1) badges.push(`DISH MK-${ship.scanRangeLevel}`);
    if (ship.thrusterLevel > 1) badges.push(`ION MK-${ship.thrusterLevel}`);
    ctx.fillStyle = PALETTE.violet;
    ctx.font = 'bold 11px Menlo, Consolas, monospace';
    ctx.fillText(`UPGRADES: ${badges.join(' • ')}`, x + w * 0.5, y + 50);
  }
  ctx.textAlign = 'left';
}

function drawMeterBar(ctx, x, y, w, h, label, valueText, ratio, fillColor) {
  ctx.fillStyle = PALETTE.slate;
  ctx.font = 'bold 11px Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 8);

  ctx.fillStyle = fillColor;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y + 9);
  ctx.textAlign = 'left';

  const barY = y + 13;
  const barH = Math.max(8, h - 13);
  ctx.fillStyle = '#091124';
  ctx.fillRect(x, barY, w, barH);
  ctx.fillStyle = fillColor;
  ctx.fillRect(x + 2, barY + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, ratio))), barH - 4);
  ctx.strokeStyle = PALETTE.panelStroke;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, barY, w, barH);
}

function drawBigStat(ctx, x, y, w, h, label, value, color) {
  ctx.fillStyle = '#0b1428';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#283d66';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = PALETTE.slate;
  ctx.font = 'bold 10px Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 15);

  ctx.fillStyle = color;
  ctx.font = 'bold 23px Menlo, Consolas, monospace';
  ctx.fillText(value, x + 8, y + 42);
}

function drawTopRightRadar(ctx, state, width) {
  const { sector, ship, universe, hud } = state;
  const size = 152;
  const x = width - size - 14;
  const y = 14;
  drawPanel(ctx, x, y, size, size + 34, PALETTE.teal);

  const cx = x + size * 0.5;
  const cy = y + size * 0.5;
  const r = size * 0.42;

  ctx.save();
  ctx.strokeStyle = '#253960';
  ctx.lineWidth = 1;
  for (const frac of [0.33, 0.66, 1]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = sector.star.color;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const scale = r / sector.worldRadius;
  for (const body of sector.bodies) {
    const bx = cx + body.x * scale;
    const by = cy + body.y * scale;
    ctx.fillStyle = body.kind === 'station'
      ? PALETTE.ivory
      : body.kind === 'gate'
        ? (body.unlocked ? PALETTE.teal : PALETTE.vermilion)
        : body.kind === 'vault'
          ? PALETTE.ochreBright
          : body.scanned
            ? PALETTE.lime
            : PALETTE.ochre;
    ctx.beginPath();
    ctx.arc(bx, by, body.kind === 'planet' ? 3.8 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const sx = cx + ship.x * scale;
  const sy = cy + ship.y * scale;
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(-4, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const btnY = y + size + 4;
  ctx.fillStyle = '#152544';
  ctx.fillRect(x + 8, btnY, size - 16, 24);
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 8, btnY, size - 16, 24);
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 10px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`[M] STAR MAP  ${universe.ciphersFound}/2`, cx, btnY + 15);
  ctx.textAlign = 'left';
  registerButton(hud, x + 8, btnY, size - 16, 24, 'toggleMap');
}

function drawBottomLeftFoundLog(ctx, state, height) {
  const entries = getRecentLogEntries(state.log, 4);
  const w = 440;
  const h = 146;
  const x = 14;
  const y = height - h - 14;
  drawPanel(ctx, x, y, w, h, PALETTE.panelStroke);

  ctx.fillStyle = PALETTE.ochreBright;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.fillText(`FOUND LOG  (${state.stats.scannedCount} SCANNED • ${state.stats.sampledCount} SAMPLED)`, x + 12, y + 22);

  let rowY = y + 42;
  for (const item of entries) {
    const badgeColor = item.category === 'vault' || item.category === 'cipher'
      ? PALETTE.ochreBright
      : item.category === 'upgrade' || item.category === 'route'
        ? PALETTE.violet
        : item.category === 'sample'
          ? PALETTE.lime
          : PALETTE.teal;

    ctx.fillStyle = badgeColor;
    ctx.fillRect(x + 12, rowY - 11, 44, 15);
    ctx.fillStyle = PALETTE.voidDeep;
    ctx.font = 'bold 10px Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.valueTag.slice(0, 5), x + 34, rowY);

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = 'bold 12px Menlo, Consolas, monospace';
    ctx.fillText(`${item.title}:`, x + 64, rowY);

    const titleW = ctx.measureText(`${item.title}: `).width;
    ctx.fillStyle = PALETTE.slate;
    ctx.font = '11px Menlo, Consolas, monospace';
    const maxChars = Math.max(16, Math.floor((w - 76 - titleW) / 6.7));
    const trimmed = item.detail.length > maxChars
      ? `${item.detail.slice(0, maxChars - 1)}…`
      : item.detail;
    ctx.fillText(trimmed, x + 64 + titleW, rowY);

    rowY += 27;
  }
}

function drawBottomRightTelemetry(ctx, state, width, height) {
  const { ship, sector, scanner, hud } = state;
  const w = 312;
  const h = 146;
  const x = width - w - 14;
  const y = height - h - 14;
  drawPanel(ctx, x, y, w, h, scanner.active ? PALETTE.teal : PALETTE.panelStroke);

  const speed = Math.round(getShipSpeed(ship));
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.fillText(`SCANNER & NAV  •  SPD ${speed} m/s`, x + 12, y + 22);

  const waveX = x + 12;
  const waveY = y + 32;
  const waveW = w - 24;
  const waveH = 38;
  ctx.fillStyle = '#070e1d';
  ctx.fillRect(waveX, waveY, waveW, waveH);
  ctx.strokeStyle = '#1f3557';
  ctx.strokeRect(waveX, waveY, waveW, waveH);

  ctx.save();
  ctx.strokeStyle = scanner.active ? PALETTE.teal : PALETTE.ochre;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const amp = 4 + scanner.signalStrength * 12 + (scanner.active ? 3 : 0);
  for (let i = 0; i <= waveW; i += 4) {
    const px = waveX + i;
    const py = waveY + waveH * 0.5 +
      Math.sin(i * 0.08 + scanner.waveformPhase) * amp * Math.sin((i / waveW) * Math.PI);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const orbBody = sector.bodies.find((b) => b.id === ship.orbitingBodyId);
  const targetBody = sector.bodies.find((b) => b.id === (scanner.targetBodyId || ship.nearbyBodyId));
  const focus = orbBody || targetBody;

  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 12px Menlo, Consolas, monospace';
  if (focus) {
    const lockPct = Math.round((focus.scanProgress || 0) * 100);
    const label = focus.scanned ? `${focus.name} [CHARTED]` : `${focus.name} • LOCK ${lockPct}%`;
    ctx.fillText(label, x + 12, y + 91);
  } else {
    ctx.fillText('NO BODY IN SCANNER RANGE', x + 12, y + 91);
  }

  let prompt = 'WASD/MOUSE FLY  •  HOLD [SPACE] SCAN';
  let actionBtn = null;
  if (orbBody) {
    if (orbBody.kind === 'station') {
      prompt = '[E] DOCK & REFUEL  •  [ENTER] FINISH';
      actionBtn = { label: 'DOCK / END CHARTER [E]', action: 'interact', color: PALETTE.ochreBright };
    } else if (orbBody.kind === 'gate') {
      prompt = orbBody.unlocked ? '[E] TRANSIT HYPER-GATE (-14 FUEL)' : 'SCAN SECTOR MONOLITH TO UNLOCK';
      if (orbBody.unlocked) {
        actionBtn = { label: 'ENTER HYPER-GATE [E]', action: 'interact', color: PALETTE.teal };
      }
    } else if (!orbBody.sampled) {
      prompt = `[E] LAND & CORE-SAMPLE ${orbBody.name.toUpperCase()}`;
      actionBtn = { label: 'LAND & SAMPLE [E]', action: 'interact', color: PALETTE.lime };
    }
  }

  if (actionBtn) {
    const bx = x + 12;
    const by = y + 104;
    const bw = w - 24;
    const bh = 34;
    ctx.fillStyle = actionBtn.color;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = PALETTE.voidDeep;
    ctx.font = 'bold 13px Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(actionBtn.label, bx + bw * 0.5, by + 22);
    ctx.textAlign = 'left';
    registerButton(hud, bx, by, bw, bh, actionBtn.action);
  } else {
    ctx.fillStyle = PALETTE.slate;
    ctx.font = 'bold 11px Menlo, Consolas, monospace';
    ctx.fillText(prompt, x + 12, y + 116);
    ctx.fillStyle = '#7389b0';
    ctx.fillText('[SHIFT] RCS BRAKE  •  [M] STAR CHART', x + 12, y + 136);
  }
}

function drawDiscoveryBanner(ctx, state, width) {
  const banner = state.scanner.recentBanner;
  if (!banner) return;
  const w = Math.min(440, Math.max(300, width - 560));
  const h = 58;
  const x = Math.round((width - w) * 0.5 + 48);
  const y = 16;
  drawPanel(ctx, x, y, w, h, banner.color);

  ctx.textAlign = 'center';
  ctx.fillStyle = banner.color;
  ctx.font = 'bold 14px Menlo, Consolas, monospace';
  ctx.fillText(banner.title, x + w * 0.5, y + 24);

  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 11px Menlo, Consolas, monospace';
  ctx.fillText(banner.detail, x + w * 0.5, y + 44);
  ctx.textAlign = 'left';
}

function drawTitleOverlay(ctx, state, width, height) {
  const w = 580;
  const h = 290;
  const x = (width - w) * 0.5;
  const y = (height - h) * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 22, 0.56)';
  ctx.fillRect(0, 0, width, height);
  drawPanel(ctx, x, y, w, h, PALETTE.ochreBright);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ochreBright;
  ctx.font = 'bold 38px Menlo, Consolas, monospace';
  ctx.fillText(GAME_TITLE, width * 0.5, y + 66);

  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 14px Menlo, Consolas, monospace';
  ctx.fillText(GAME_SUBTITLE, width * 0.5, y + 98);

  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '13px Menlo, Consolas, monospace';
  ctx.fillText('Pilot RV Cinnabar-7 with Newtonian thrust & limited fuel.', width * 0.5, y + 138);
  ctx.fillText('Scan planets, harvest cryo-comets, decode Bronze Monoliths,', width * 0.5, y + 162);
  ctx.fillText('and unlock deeper sectors to claim the Aphelion Vault.', width * 0.5, y + 186);

  const bx = width * 0.5 - 150;
  const by = y + 214;
  ctx.fillStyle = PALETTE.ochreBright;
  ctx.fillRect(bx, by, 300, 48);
  ctx.fillStyle = PALETTE.voidDeep;
  ctx.font = 'bold 17px Menlo, Consolas, monospace';
  ctx.fillText('LAUNCH CHARTER [ENTER]', width * 0.5, by + 30);
  registerButton(state.hud, bx, by, 300, 48, 'confirm');

  ctx.restore();
}

function drawSurfaceExpeditionOverlay(ctx, state, width, height) {
  const body = state.activeSurfaceBody;
  if (!body) return;
  const w = 680;
  const h = 390;
  const x = (width - w) * 0.5;
  const y = (height - h) * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 22, 0.72)';
  ctx.fillRect(0, 0, width, height);
  drawPanel(ctx, x, y, w, h, body.accent || PALETTE.teal);

  ctx.fillStyle = PALETTE.ochreBright;
  ctx.font = 'bold 20px Menlo, Consolas, monospace';
  ctx.fillText(`SURFACE EXPEDITION  •  ${body.name.toUpperCase()}`, x + 22, y + 36);

  ctx.fillStyle = PALETTE.slate;
  ctx.font = '13px Menlo, Consolas, monospace';
  ctx.fillText(body.blurb, x + 22, y + 58);

  const vistaX = x + 22;
  const vistaY = y + 74;
  const vistaW = w - 44;
  const vistaH = 148;
  ctx.fillStyle = '#091124';
  ctx.fillRect(vistaX, vistaY, vistaW, vistaH);

  const surfaceSprite = state.sprites?.get?.('surface_horizon');
  if (surfaceSprite && surfaceSprite.complete && surfaceSprite.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.drawImage(surfaceSprite, vistaX, vistaY, vistaW, vistaH);
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = body.color;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(vistaX, vistaY + vistaH);
  for (let i = 0; i <= 12; i += 1) {
    const px = vistaX + (i / 12) * vistaW;
    const ridge = Math.sin(i * 1.15 + body.orbitRadius * 0.01) * 9;
    ctx.lineTo(px, vistaY + vistaH - 22 + ridge);
  }
  ctx.lineTo(vistaX + vistaW, vistaY + vistaH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const landerX = vistaX + vistaW * 0.5;
  const landerY = vistaY + vistaH - 36;
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillRect(landerX - 10, landerY - 12, 20, 12);
  ctx.strokeStyle = PALETTE.ochreBright;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(landerX - 9, landerY);
  ctx.lineTo(landerX - 16, landerY + 12);
  ctx.moveTo(landerX + 9, landerY);
  ctx.lineTo(landerX + 16, landerY + 12);
  ctx.stroke();

  const nodes = body.surfaceNodes || [];
  nodes.forEach((node, idx) => {
    const nx = vistaX + node.xRatio * vistaW;
    const ny = vistaY + vistaH - 26;
    const color = node.sampled
      ? PALETTE.lime
      : node.kind === 'fuel'
        ? PALETTE.ice
        : node.kind === 'data'
          ? PALETTE.teal
          : PALETTE.ochreBright;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(nx, ny, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.voidDeep;
    ctx.lineWidth = 2;
    ctx.stroke();

    const btnW = 198;
    const btnH = 74;
    const bx = x + 22 + idx * (btnW + 21);
    const by = y + 240;
    ctx.fillStyle = node.sampled ? '#142c28' : '#132240';
    ctx.fillRect(bx, by, btnW, btnH);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, btnW, btnH);

    ctx.fillStyle = color;
    ctx.font = 'bold 12px Menlo, Consolas, monospace';
    ctx.fillText(`[${idx + 1}] ${node.kind.toUpperCase()} NODE`, bx + 10, by + 22);
    ctx.fillStyle = PALETTE.ivory;
    ctx.font = 'bold 12px Menlo, Consolas, monospace';
    ctx.fillText(node.label, bx + 10, by + 44);
    ctx.fillStyle = node.sampled ? PALETTE.lime : PALETTE.slate;
    ctx.font = 'bold 11px Menlo, Consolas, monospace';
    ctx.fillText(node.sampled ? 'CORE COLLECTED' : 'CLICK OR PRESS KEY', bx + 10, by + 62);

    if (!node.sampled) {
      registerButton(state.hud, bx, by, btnW, btnH, 'sampleNode', idx);
    }
  });

  const exitX = x + w - 230;
  const exitY = y + h - 56;
  ctx.fillStyle = PALETTE.ochreBright;
  ctx.fillRect(exitX, exitY, 208, 38);
  ctx.fillStyle = PALETTE.voidDeep;
  ctx.font = 'bold 14px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH TO ORBIT [E]', exitX + 104, exitY + 24);
  registerButton(state.hud, exitX, exitY, 208, 38, 'leaveSurface');

  ctx.restore();
}

function drawStarChartOverlay(ctx, state, width, height) {
  const { universe, ship, hud } = state;
  const w = 720;
  const h = 410;
  const x = (width - w) * 0.5;
  const y = (height - h) * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 22, 0.76)';
  ctx.fillRect(0, 0, width, height);
  drawPanel(ctx, x, y, w, h, PALETTE.teal);

  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 20px Menlo, Consolas, monospace';
  ctx.fillText('CALYX EXPANSE — SECTOR STAR CHART', x + 22, y + 36);

  ctx.fillStyle = PALETTE.slate;
  ctx.font = '13px Menlo, Consolas, monospace';
  ctx.fillText(`Outer sectors multiply Data & Ore yields. Transit cost: ${RESOURCES.fuelBurnJump} FUEL. Ciphers: ${universe.ciphersFound}/2`, x + 22, y + 58);

  const cardW = 206;
  const cardH = 236;
  universe.sectors.forEach((sec, idx) => {
    const cx = x + 26 + idx * (cardW + 25);
    const cy = y + 84;
    const isCurrent = universe.activeSectorId === sec.id;
    const unlocked = universe.ciphersFound >= sec.requiredCiphers;

    if (idx > 0) {
      ctx.strokeStyle = unlocked ? PALETTE.teal : '#394b6e';
      ctx.lineWidth = 3;
      ctx.setLineDash(unlocked ? [] : [6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy + 72);
      ctx.lineTo(cx, cy + 72);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = isCurrent ? '#172b4d' : '#0d172c';
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.strokeStyle = isCurrent ? PALETTE.ochreBright : unlocked ? PALETTE.teal : '#394b6e';
    ctx.lineWidth = isCurrent ? 3 : 2;
    ctx.strokeRect(cx, cy, cardW, cardH);

    ctx.fillStyle = sec.starColor;
    ctx.beginPath();
    ctx.arc(cx + cardW * 0.5, cy + 56, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ochreBright;
    ctx.font = 'bold 12px Menlo, Consolas, monospace';
    ctx.fillText(`${sec.code}  •  YIELD ${sec.rewardMultiplier.toFixed(1)}x`, cx + cardW * 0.5, cy + 104);

    ctx.fillStyle = PALETTE.ivory;
    ctx.font = 'bold 16px Menlo, Consolas, monospace';
    ctx.fillText(sec.name, cx + cardW * 0.5, cy + 126);

    const scanned = sec.bodies.filter((b) => b.scanned && b.kind !== 'station' && b.kind !== 'gate').length;
    const total = sec.bodies.filter((b) => b.kind !== 'station' && b.kind !== 'gate').length;
    ctx.fillStyle = PALETTE.slate;
    ctx.font = '12px Menlo, Consolas, monospace';
    ctx.fillText(`Surveyed: ${scanned}/${total}`, cx + cardW * 0.5, cy + 150);
    ctx.fillText(sec.subtitle, cx + cardW * 0.5, cy + 170);

    const bx = cx + 16;
    const by = cy + 188;
    const bw = cardW - 32;
    const bh = 34;

    if (isCurrent) {
      ctx.fillStyle = '#253c66';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = PALETTE.ochreBright;
      ctx.font = 'bold 12px Menlo, Consolas, monospace';
      ctx.fillText('CURRENT SECTOR', cx + cardW * 0.5, by + 22);
    } else if (unlocked && ship.fuel >= RESOURCES.fuelBurnJump) {
      ctx.fillStyle = PALETTE.teal;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = PALETTE.voidDeep;
      ctx.font = 'bold 12px Menlo, Consolas, monospace';
      ctx.fillText(`JUMP (-${RESOURCES.fuelBurnJump} FUEL)`, cx + cardW * 0.5, by + 22);
      registerButton(hud, bx, by, bw, bh, 'jumpSector', sec.id);
    } else {
      ctx.fillStyle = '#1b2438';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = PALETTE.vermilion;
      ctx.font = 'bold 11px Menlo, Consolas, monospace';
      ctx.fillText(unlocked ? 'LOW FUEL FOR JUMP' : `NEED ${sec.requiredCiphers} CIPHER`, cx + cardW * 0.5, by + 22);
    }
    ctx.textAlign = 'left';
  });

  const closeX = x + w - 186;
  const closeY = y + h - 54;
  ctx.fillStyle = PALETTE.ochreBright;
  ctx.fillRect(closeX, closeY, 164, 36);
  ctx.fillStyle = PALETTE.voidDeep;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CLOSE CHART [M]', closeX + 82, closeY + 23);
  registerButton(hud, closeX, closeY, 164, 36, 'toggleMap');

  ctx.restore();
}

function drawDebriefOverlay(ctx, state, width, height) {
  const { ship, universe, stats, endReason, hud } = state;
  const score = computeExpeditionScore(ship, universe, stats);
  const rating = RATINGS.find((r) => score >= r.minScore) || RATINGS[RATINGS.length - 1];

  const w = 660;
  const h = 420;
  const x = (width - w) * 0.5;
  const y = (height - h) * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.82)';
  ctx.fillRect(0, 0, width, height);
  drawPanel(ctx, x, y, w, h, rating.color);

  ctx.fillStyle = rating.color;
  ctx.font = 'bold 15px Menlo, Consolas, monospace';
  ctx.fillText(`CHARTER DEBRIEF  •  ${endReason.toUpperCase()}`, x + 24, y + 34);

  ctx.fillStyle = '#0d172e';
  ctx.fillRect(x + 24, y + 52, 134, 134);
  ctx.strokeStyle = rating.color;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 24, y + 52, 134, 134);

  ctx.textAlign = 'center';
  ctx.fillStyle = rating.color;
  ctx.font = 'bold 76px Menlo, Consolas, monospace';
  ctx.fillText(rating.grade, x + 91, y + 144);
  ctx.font = 'bold 11px Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText('CHARTER RANK', x + 91, y + 174);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 26px Menlo, Consolas, monospace';
  ctx.fillText(rating.title, x + 178, y + 86);

  ctx.fillStyle = PALETTE.ochreBright;
  ctx.font = 'bold 22px Menlo, Consolas, monospace';
  ctx.fillText(`TOTAL SCORE: ${score}`, x + 178, y + 120);

  ctx.fillStyle = PALETTE.slate;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.fillText(`DATA COLLECTED: ${Math.round(ship.data)}   •   RARE ORE: ${Math.round(ship.ore)}`, x + 178, y + 150);
  ctx.fillText(`WORLDS SCANNED: ${stats.scannedCount}   •   CORES SAMPLED: ${stats.sampledCount}`, x + 178, y + 174);

  const highlights = getRecentLogEntries(state.log, 4);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.fillText('EXPEDITION LOG HIGHLIGHTS', x + 24, y + 218);

  let ly = y + 244;
  for (const hItem of highlights) {
    const prefix = `[${hItem.sectorCode}] ${hItem.title}`;
    ctx.fillStyle = PALETTE.ochreBright;
    ctx.font = 'bold 12px Menlo, Consolas, monospace';
    ctx.fillText(prefix, x + 24, ly);

    const prefixW = ctx.measureText(prefix).width;
    const detailX = x + 36 + prefixW;
    const availChars = Math.max(12, Math.floor((x + w - 24 - detailX) / 7.3));
    const detailStr = hItem.detail.length > availChars
      ? `${hItem.detail.slice(0, availChars - 1)}…`
      : hItem.detail;
    ctx.fillStyle = PALETTE.slate;
    ctx.font = '12px Menlo, Consolas, monospace';
    ctx.fillText(`— ${detailStr}`, detailX, ly);
    ly += 26;
  }

  const bx = x + w * 0.5 - 140;
  const by = y + h - 62;
  ctx.fillStyle = rating.color;
  ctx.fillRect(bx, by, 280, 42);
  ctx.fillStyle = PALETTE.voidDeep;
  ctx.font = 'bold 15px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH NEW CHARTER [R]', x + w * 0.5, by + 27);
  registerButton(hud, bx, by, 280, 42, 'restart');

  ctx.restore();
}
