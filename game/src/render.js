import { PALETTE } from './config.js';
import { predictBallisticArc } from './physics.js';
import { getShipScanRange } from './ship.js';

export function createCamera() {
  return {
    x: 0,
    y: 0,
    zoom: 0.9,
  };
}

export function updateCamera(camera, ship, dt, instant = false) {
  const leadX = ship.x + ship.vx * 0.24;
  const leadY = ship.y + ship.vy * 0.24;
  if (instant) {
    camera.x = leadX;
    camera.y = leadY;
    return;
  }
  const factor = 1 - Math.exp(-5.2 * dt);
  camera.x += (leadX - camera.x) * factor;
  camera.y += (leadY - camera.y) * factor;
}

export function worldToScreen(wx, wy, camera, width, height) {
  return {
    x: (wx - camera.x) * camera.zoom + width * 0.5,
    y: (wy - camera.y) * camera.zoom + height * 0.5,
  };
}

export function renderSpaceScene(ctx, state, width, height) {
  const { sector, ship, scanner, camera, sprites, universe } = state;
  const t = universe.elapsedTime;

  ctx.fillStyle = PALETTE.voidDeep;
  ctx.fillRect(0, 0, width, height);

  drawBackdropNebulae(ctx, sector, camera, width, height, sprites);
  drawStarfield(ctx, sector, camera, width, height, t);
  drawChartGrid(ctx, sector, camera, width, height);

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  drawOrbitTracks(ctx, sector);
  drawDiscoveredRoutes(ctx, sector, scanner, t);
  drawAsteroidBelt(ctx, sector, sprites);
  drawCentralStar(ctx, sector.star, t, sprites);
  drawCelestialBodies(ctx, sector, ship, scanner, t, sprites);
  drawScannerWave(ctx, ship, sector, scanner, t);
  drawShipTrailAndVector(ctx, ship, sector);
  drawPlayerShip(ctx, ship, sprites, t);
  drawWorldCallouts(ctx, scanner);

  ctx.restore();

  drawOffscreenWaypoints(ctx, sector, ship, camera, width, height);
}

function drawBackdropNebulae(ctx, sector, camera, width, height, sprites) {
  const bgSprite = sprites?.get?.('nebula_backdrop');
  if (bgSprite && bgSprite.complete && bgSprite.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    const parallaxX = ((camera.x * 0.04) % 90) - 45;
    const parallaxY = ((camera.y * 0.04) % 60) - 30;
    ctx.drawImage(bgSprite, -60 - parallaxX, -40 - parallaxY, width + 120, height + 80);
    ctx.restore();
  }

  for (const cloud of sector.nebulae) {
    const sx = (cloud.x - camera.x * 0.35) * camera.zoom + width * 0.5;
    const sy = (cloud.y - camera.y * 0.35) * camera.zoom + height * 0.5;
    const r = cloud.radius * camera.zoom;
    if (sx + r < -40 || sx - r > width + 40 || sy + r < -40 || sy - r > height + 40) continue;

    ctx.save();
    ctx.globalAlpha = cloud.alpha;
    ctx.fillStyle = cloud.color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawStarfield(ctx, sector, camera, width, height, t) {
  for (let i = 0; i < sector.stars.length; i += 1) {
    const s = sector.stars[i];
    const sx = (s.x - camera.x * s.parallax) + width * 0.5;
    const sy = (s.y - camera.y * s.parallax) + height * 0.5;
    if (sx < -4 || sx > width + 4 || sy < -4 || sy > height + 4) continue;
    const twinkle = 0.78 + 0.22 * Math.sin(t * 2.1 + i * 1.7);
    ctx.globalAlpha = s.alpha * twinkle;
    ctx.fillStyle = s.tint;
    ctx.fillRect(Math.round(sx), Math.round(sy), Math.ceil(s.size), Math.ceil(s.size));
  }
  ctx.globalAlpha = 1;
}

function drawChartGrid(ctx, sector, camera, width, height) {
  const spacing = 220 * camera.zoom;
  const startX = ((-camera.x * camera.zoom + width * 0.5) % spacing + spacing) % spacing;
  const startY = ((-camera.y * camera.zoom + height * 0.5) % spacing + spacing) % spacing;

  ctx.save();
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  for (let x = startX; x < width; x += spacing) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = startY; y < height; y += spacing) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  const origin = worldToScreen(0, 0, camera, width, height);
  ctx.strokeStyle = PALETTE.gridMajor;
  ctx.setLineDash([6, 10]);
  for (const ring of [450, 950, 1450, sector.worldRadius]) {
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, ring * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrbitTracks(ctx, sector) {
  ctx.save();
  for (const body of sector.bodies) {
    ctx.strokeStyle = body.kind === 'gate'
      ? 'rgba(44, 230, 200, 0.25)'
      : body.kind === 'vault'
        ? 'rgba(255, 209, 102, 0.32)'
        : 'rgba(130, 165, 220, 0.16)';
    ctx.lineWidth = body.kind === 'vault' ? 2 : 1.25;
    ctx.beginPath();
    ctx.arc(0, 0, body.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAsteroidBelt(ctx, sector) {
  ctx.save();
  ctx.fillStyle = '#5d6b85';
  ctx.strokeStyle = '#97a7c6';
  ctx.lineWidth = 1;
  for (const rock of sector.asteroidBelt) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    ctx.moveTo(-rock.size, -rock.size * 0.4);
    ctx.lineTo(0, -rock.size);
    ctx.lineTo(rock.size, -rock.size * 0.2);
    ctx.lineTo(rock.size * 0.6, rock.size * 0.8);
    ctx.lineTo(-rock.size * 0.7, rock.size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawCentralStar(ctx, star, t, sprites) {
  ctx.save();
  ctx.translate(star.x, star.y);

  const pulse = 1 + Math.sin(t * 2.4) * 0.04;
  ctx.strokeStyle = star.corona;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, star.radius * 1.48 * pulse, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.45;
  ctx.fillStyle = star.corona;
  ctx.beginPath();
  ctx.arc(0, 0, star.radius * 1.22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const sprite = sprites?.get?.('star_core');
  if (sprite && sprite.complete && sprite.naturalWidth > 0) {
    const size = star.radius * 2.5;
    ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
  } else {
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(0, 0, star.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(-star.radius * 0.18, -star.radius * 0.18, star.radius * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.ivory;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(star.name.toUpperCase(), 0, star.radius + 24);
  ctx.restore();
}

function drawCelestialBodies(ctx, sector, ship, scanner, t, sprites) {
  for (const body of sector.bodies) {
    ctx.save();
    ctx.translate(body.x, body.y);

    if (body.kind === 'planet') {
      ctx.strokeStyle = 'rgba(143, 227, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, body.radius + 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (body.kind === 'comet') {
      const tailAngle = Math.atan2(body.y, body.x);
      ctx.save();
      ctx.rotate(tailAngle);
      ctx.fillStyle = 'rgba(94, 242, 230, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, -body.radius * 0.65);
      ctx.lineTo(body.radius * 4.4, -body.radius * 0.2);
      ctx.lineTo(body.radius * 4.4, body.radius * 0.35);
      ctx.lineTo(0, body.radius * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(226, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.moveTo(0, -body.radius * 0.28);
      ctx.lineTo(body.radius * 2.8, 0);
      ctx.lineTo(0, body.radius * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (body.ringed) {
      ctx.save();
      ctx.rotate(-0.36);
      ctx.strokeStyle = body.accent;
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(0, 0, body.radius * 1.82, body.radius * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const sprite = sprites?.get?.(body.spriteKey);
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      const drawSize = body.radius * (body.kind === 'planet' ? 2.15 : 2.35);
      ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.imageSmoothingEnabled = prevSmooth;
    } else {
      drawFallbackBody(ctx, body, t);
    }

    if (body.ringed) {
      ctx.save();
      ctx.rotate(-0.36);
      ctx.strokeStyle = body.accent;
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.ellipse(0, 0, body.radius * 1.82, body.radius * 0.52, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, body.radius * 1.56, body.radius * 0.42, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    if (body.moons) {
      for (const moon of body.moons) {
        const mx = Math.cos(moon.angle) * moon.orbit;
        const my = Math.sin(moon.angle) * moon.orbit;
        ctx.fillStyle = moon.color;
        ctx.beginPath();
        ctx.arc(mx, my, moon.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.voidDeep;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    if (scanner.targetBodyId === body.id && !body.scanned) {
      const prog = body.scanProgress || 0;
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, body.radius + 16, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * prog);
      ctx.stroke();
    }

    if (ship.orbitingBodyId === body.id) {
      ctx.strokeStyle = PALETTE.ochreBright;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, body.radius + 22, t * 0.8, t * 0.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawBodyLabel(ctx, body);
    ctx.restore();
  }
}

function drawFallbackBody(ctx, body, t) {
  if (body.kind === 'station') {
    ctx.strokeStyle = PALETTE.ochre;
    ctx.lineWidth = 4;
    ctx.strokeRect(-22, -22, 44, 44);
    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (body.kind === 'gate') {
    ctx.rotate(t * (body.unlocked ? 1.1 : 0.2));
    ctx.strokeStyle = body.unlocked ? PALETTE.teal : PALETTE.slate;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = body.unlocked ? PALETTE.ochreBright : '#465878';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, body.radius * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (body.kind === 'beacon' || body.kind === 'vault') {
    ctx.rotate(Math.PI * 0.25);
    ctx.fillStyle = body.color;
    ctx.strokeStyle = body.accent;
    ctx.lineWidth = 3;
    const s = body.radius * 0.82;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    return;
  }

  if (body.kind === 'derelict') {
    ctx.rotate(0.42);
    ctx.fillStyle = body.color;
    ctx.strokeStyle = body.accent;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-24, -10, 48, 20);
    ctx.strokeRect(-24, -10, 48, 20);
    ctx.fillRect(-8, -18, 16, 36);
    return;
  }

  if (body.kind === 'comet') {
    ctx.save();
    ctx.fillStyle = 'rgba(94, 242, 230, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(86, -4);
    ctx.lineTo(86, 12);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body.accent;
  ctx.beginPath();
  ctx.arc(-body.radius * 0.28, -body.radius * 0.22, body.radius * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.voidDeep;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBodyLabel(ctx, body) {
  const statusTag = body.kind === 'station'
    ? 'HOME DOCK'
    : body.kind === 'gate'
      ? (body.unlocked ? 'GATE OPEN [E]' : 'LOCKED GATE')
      : body.sampled
        ? 'SAMPLED'
        : body.scanned
          ? 'SCANNED • [E] LAND'
          : 'UNSCANNED';

  const tagColor = body.kind === 'station'
    ? PALETTE.ochreBright
    : body.kind === 'gate'
      ? (body.unlocked ? PALETTE.teal : PALETTE.vermilion)
      : body.sampled
        ? PALETTE.lime
        : body.scanned
          ? PALETTE.teal
          : PALETTE.ochre;

  const yOffset = body.radius + 22;
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  const nameWidth = Math.max(ctx.measureText(body.name).width, ctx.measureText(statusTag).width) + 18;

  ctx.fillStyle = 'rgba(8, 13, 26, 0.82)';
  ctx.fillRect(-nameWidth * 0.5, yOffset - 13, nameWidth, 32);
  ctx.strokeStyle = tagColor;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-nameWidth * 0.5, yOffset - 13, nameWidth, 32);

  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(body.name, 0, yOffset);
  ctx.font = 'bold 10px Menlo, Consolas, monospace';
  ctx.fillStyle = tagColor;
  ctx.fillText(statusTag, 0, yOffset + 14);
}

function drawDiscoveredRoutes(ctx, sector, scanner, t) {
  if (!scanner.revealedLinks || scanner.revealedLinks.length === 0) return;
  ctx.save();
  for (const link of scanner.revealedLinks) {
    const a = sector.bodies.find((b) => b.id === link.fromId);
    const b = sector.bodies.find((b) => b.id === link.toId);
    if (!a || !b) continue;

    ctx.strokeStyle = link.color;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 28;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    ctx.font = 'bold 10px Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(link.label).width + 12;
    ctx.fillStyle = 'rgba(8, 13, 26, 0.85)';
    ctx.fillRect(mx - tw * 0.5, my - 9, tw, 18);
    ctx.strokeStyle = link.color;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mx - tw * 0.5, my - 9, tw, 18);
    ctx.fillStyle = link.color;
    ctx.fillText(link.label, mx, my + 3);
  }
  ctx.restore();
}

function drawScannerWave(ctx, ship, sector, scanner, t) {
  const maxRange = getShipScanRange(ship);
  ctx.save();
  ctx.translate(ship.x, ship.y);

  ctx.strokeStyle = 'rgba(44, 230, 200, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, maxRange, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (scanner.pulseAlpha > 0.02) {
    ctx.strokeStyle = PALETTE.teal;
    ctx.globalAlpha = scanner.pulseAlpha;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, scanner.pulseRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(44, 230, 200, 0.09)';
    ctx.beginPath();
    ctx.arc(0, 0, scanner.pulseRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (scanner.active && scanner.targetBodyId) {
    const target = sector.bodies.find((b) => b.id === scanner.targetBodyId);
    if (target) {
      ctx.save();
      const angle = Math.atan2(target.y - ship.y, target.x - ship.x);
      const dist = Math.hypot(target.x - ship.x, target.y - ship.y);

      ctx.fillStyle = 'rgba(44, 230, 200, 0.11)';
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.arc(ship.x, ship.y, Math.max(40, dist - target.radius * 0.5), angle - 0.16, angle + 0.16);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -t * 55;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 4; i += 1) {
        const p = ((t * 1.1 + i * 0.25) % 1);
        const px = ship.x + (target.x - ship.x) * p;
        const py = ship.y + (target.y - ship.y) * p;
        ctx.fillStyle = PALETTE.ochreBright;
        ctx.fillRect(px - 3, py - 3, 6, 6);
      }

      const pct = Math.round((target.scanProgress || 0) * 100);
      ctx.fillStyle = PALETTE.teal;
      ctx.font = 'bold 14px Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING ${pct}%`, target.x, target.y - target.radius - 24);
      ctx.restore();
    }
  }
}

function drawWorldCallouts(ctx, scanner) {
  if (!scanner.callouts || scanner.callouts.length === 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px Menlo, Consolas, monospace';
  for (const c of scanner.callouts) {
    ctx.globalAlpha = Math.min(1, c.life / (c.maxLife * 0.45));
    const tw = ctx.measureText(c.text).width + 16;
    ctx.fillStyle = 'rgba(8, 13, 26, 0.90)';
    ctx.fillRect(c.x - tw * 0.5, c.y - 13, tw, 22);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(c.x - tw * 0.5, c.y - 13, tw, 22);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y + 2);
  }
  ctx.restore();
}

function drawShipTrailAndVector(ctx, ship, sector) {
  const arc = predictBallisticArc(ship, sector, 14, 0.13);
  if (arc.length > 0) {
    ctx.save();
    for (let i = 0; i < arc.length; i += 1) {
      const pt = arc[i];
      const frac = 1 - i / arc.length;
      ctx.globalAlpha = frac * 0.65;
      ctx.fillStyle = PALETTE.teal;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.8 + frac * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (ship.trail.length > 1) {
    ctx.save();
    for (let i = 1; i < ship.trail.length; i += 1) {
      const a = ship.trail[i - 1];
      const b = ship.trail[i];
      const frac = i / ship.trail.length;
      ctx.strokeStyle = b.thrusting ? PALETTE.ochreBright : PALETTE.teal;
      ctx.globalAlpha = frac * 0.55;
      ctx.lineWidth = 1.5 + frac * 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const p of ship.exhaustParticles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    ctx.restore();
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 18) {
    const vxNorm = ship.vx / speed;
    const vyNorm = ship.vy / speed;
    const len = Math.min(92, 26 + speed * 0.22);
    ctx.save();
    ctx.strokeStyle = PALETTE.teal;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(ship.x + vxNorm * 22, ship.y + vyNorm * 22);
    ctx.lineTo(ship.x + vxNorm * len, ship.y + vyNorm * len);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(ship.x + vxNorm * len, ship.y + vyNorm * len, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayerShip(ctx, ship, sprites, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  if (ship.thrusting) {
    const flameLen = 20 + Math.sin(t * 48) * 6;
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(-14 - flameLen, 0);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.ochreBright;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-14 - flameLen * 0.65, 0);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();
  }

  if (ship.braking || ship.reversing) {
    ctx.fillStyle = PALETTE.ice;
    ctx.fillRect(10, -10, 7, 3);
    ctx.fillRect(10, 7, 7, 3);
  }

  const shipSprite = sprites?.get?.('ship_cutter');
  if (shipSprite && shipSprite.complete && shipSprite.naturalWidth > 0) {
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.rotate(Math.PI * 0.5);
    ctx.drawImage(shipSprite, -26, -26, 52, 52);
    ctx.imageSmoothingEnabled = prevSmooth;
  } else {
    ctx.fillStyle = PALETTE.ivory;
    ctx.strokeStyle = PALETTE.voidDeep;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-15, 0);
    ctx.lineTo(-8, 5);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.ochre;
    ctx.fillRect(-7, -11, 9, 4);
    ctx.fillRect(-7, 7, 9, 4);

    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOffscreenWaypoints(ctx, sector, ship, camera, width, height) {
  const marginX = 76;
  const marginTop = 188;
  const marginBottom = 188;
  const placedLabels = [];
  const candidates = [];

  for (const body of sector.bodies) {
    if (body.kind !== 'beacon' && body.kind !== 'vault' && body.kind !== 'gate' && body.scanned) {
      continue;
    }
    const screen = worldToScreen(body.x, body.y, camera, width, height);
    if (
      screen.x > 40 &&
      screen.x < width - 40 &&
      screen.y > 40 &&
      screen.y < height - 40
    ) {
      continue;
    }
    const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
    const priority = body.kind === 'vault' ? 0 : body.kind === 'beacon' ? 1 : body.kind === 'gate' ? 2 : 3;
    candidates.push({ body, screen, dist, priority });
  }

  candidates.sort((a, b) => a.priority - b.priority || a.dist - b.dist);

  for (const { body, screen, dist } of candidates) {
    const angle = Math.atan2(screen.y - height * 0.5, screen.x - width * 0.5);
    const rx = width * 0.5 - marginX;
    const ry = height * 0.5 - marginTop;
    const scale = Math.min(
      Math.abs(rx / (Math.cos(angle) || 0.0001)),
      Math.abs(ry / (Math.sin(angle) || 0.0001)),
    );
    const px = Math.max(marginX, Math.min(width - marginX, width * 0.5 + Math.cos(angle) * scale));
    const py = Math.max(marginTop, Math.min(height - marginBottom, height * 0.5 + Math.sin(angle) * scale));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = body.kind === 'vault'
      ? PALETTE.ochreBright
      : body.kind === 'beacon'
        ? PALETTE.violet
        : body.kind === 'gate'
          ? PALETTE.teal
          : PALETTE.ochre;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const distAu = (dist / 600).toFixed(1);
    const shortName = body.name.replace('Gate -> ', 'Gate: ');
    const label = `${shortName} ${distAu}AU`;
    ctx.save();
    ctx.font = 'bold 10px Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width + 10;
    const lx = Math.max(marginX, Math.min(width - marginX, px));
    const ly = py + 17;

    const overlaps = placedLabels.some(
      (box) => Math.abs(lx - box.x) < (tw + box.w) * 0.5 + 8 && Math.abs(ly - box.y) < 18,
    );
    if (!overlaps) {
      placedLabels.push({ x: lx, y: ly, w: tw });
      ctx.fillStyle = 'rgba(8, 13, 26, 0.85)';
      ctx.fillRect(lx - tw * 0.5, ly - 10, tw, 14);
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }
}
