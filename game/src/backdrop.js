// The backdrop behind the blocks: a dusk sky over the surface, then the colour of each stratum
// (clay brown, shale blue, granite violet, basalt, dusk) as the shaft goes down, with faint distant
// specks so a cave mouth reads as depth rather than a flat hole. Nothing here is a tile.
import { TILE, VIEW, WORLD } from './config.js';
import { cellNoise } from './random.js';

/** A vertical gradient in world space, so it scrolls with the camera. */
function strata(g, camera) {
  const top = -camera.y;
  const bottom = WORLD.height * TILE - camera.y;
  const grad = g.createLinearGradient(0, top, 0, bottom);
  const span = WORLD.height * TILE;
  const at = (tiles) => Math.min(1, Math.max(0, (tiles * TILE) / span));
  grad.addColorStop(0, '#2a2038');
  grad.addColorStop(at(6), '#4b3550');
  grad.addColorStop(at(WORLD.surface), '#6a4a3c');
  grad.addColorStop(at(34), '#4a3a36');
  grad.addColorStop(at(58), '#333541');
  grad.addColorStop(at(92), '#2d2b3c');
  grad.addColorStop(at(132), '#232134');
  grad.addColorStop(at(172), '#171426');
  grad.addColorStop(1, '#0b0814');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Pinned light specks and a low amber sun, above the ground only. */
function sky(g, camera) {
  const groundY = WORLD.surface * TILE - camera.y;
  if (groundY > VIEW.height + 200) return;
  const sunX = VIEW.width * 0.12;
  const sunY = groundY - 188;
  const halo = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, 220);
  halo.addColorStop(0, 'rgba(255,186,120,0.55)');
  halo.addColorStop(0.35, 'rgba(240,130,110,0.16)');
  halo.addColorStop(1, 'rgba(240,130,110,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.fillStyle = '#ffd9a0';
  g.beginPath();
  g.arc(sunX, sunY, 26, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 44; i += 1) {
    const x = cellNoise(i, 3, 41) * VIEW.width;
    const y = 20 + cellNoise(i, 7, 42) * Math.max(60, groundY - 120);
    if (y > groundY - 40) continue;
    g.fillStyle = `rgba(255,235,210,${0.15 + cellNoise(i, 9, 43) * 0.55})`;
    g.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
}

/** Faint distant rock specks and a few long seams, baked per 60 pixels of scroll. */
const rockLayers = new Map();
function distantRock(g, camera) {
  const seed = Math.floor(camera.y / 60);
  let layer = rockLayers.get(seed);
  if (!layer) {
    layer = document.createElement('canvas');
    layer.width = VIEW.width;
    layer.height = VIEW.height;
    const ctx = layer.getContext('2d');
    ctx.fillStyle = 'rgba(255,255,255,0.028)';
    for (let i = 0; i < 90; i += 1) {
      const x = cellNoise(i, seed, 61) * VIEW.width;
      const y = cellNoise(i, seed, 62) * VIEW.height;
      const s = 1 + cellNoise(i, seed, 63) * 3;
      ctx.fillRect(x, y, s, s);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i += 1) {
      const y = ((i * 173 + seed * 31) % VIEW.height) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y + (cellNoise(i, seed, 71) - 0.5) * 40);
      ctx.stroke();
    }
    if (rockLayers.size > 8) rockLayers.delete(rockLayers.keys().next().value);
    rockLayers.set(seed, layer);
  }
  g.drawImage(layer, 0, 0);
}

let vignetteLayer = null;
function vignette(g) {
  if (!vignetteLayer) {
    vignetteLayer = document.createElement('canvas');
    vignetteLayer.width = VIEW.width;
    vignetteLayer.height = VIEW.height;
    const ctx = vignetteLayer.getContext('2d');
    const grad = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.32, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  g.drawImage(vignetteLayer, 0, 0);
}

export function drawBackdrop(g, camera) {
  strata(g, camera);
  distantRock(g, camera);
  sky(g, camera);
  vignette(g);
}
