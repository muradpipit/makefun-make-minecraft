// The drawn look of a single block and of each gem, shared by the world renderer and the HUD: flat
// colours mixed from the block's three shades, a lit top edge, flecks that never move, and faceted
// gems with a glow that follows their colour. Original art, all of it drawn here.
import { BLOCKS, GEMS, GLOWCAP, ORE, ROPE, SAND, GRAVEL, tierOf } from './config.js';
import { cellNoise } from './random.js';

/** Corner lit and shaded edges, so a field of blocks still reads as tiles. */
function edges(g, x, y, size, shades) {
  g.fillStyle = 'rgba(255,255,255,0.10)';
  g.fillRect(x, y, size, Math.max(1, size * 0.09));
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.fillRect(x, y + size - Math.max(1, size * 0.12), size, Math.max(1, size * 0.12));
  g.strokeStyle = shades[2];
  g.globalAlpha = 0.5;
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  g.globalAlpha = 1;
}

/** A gem facet: a cut octagon with a bright crown and a darker bottom, plus a soft halo. */
export function drawGem(g, tier, x, y, size, time = 0) {
  const gem = GEMS[tier - 1];
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size * 0.34;
  const pulse = 0.72 + Math.sin(time * 2.2 + tier) * 0.16;
  g.save();
  g.shadowColor = gem.glow;
  g.shadowBlur = size * 0.7 * pulse;
  g.fillStyle = gem.color;
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.lineTo(cx + r * 0.78, cy - r * 0.25);
  g.lineTo(cx + r * 0.52, cy + r * 0.85);
  g.lineTo(cx - r * 0.52, cy + r * 0.85);
  g.lineTo(cx - r * 0.78, cy - r * 0.25);
  g.closePath();
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = gem.glow;
  g.beginPath();
  g.moveTo(cx, cy - r * 0.92);
  g.lineTo(cx + r * 0.5, cy - r * 0.18);
  g.lineTo(cx, cy + r * 0.22);
  g.lineTo(cx - r * 0.5, cy - r * 0.18);
  g.closePath();
  g.globalAlpha = 0.9;
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(Math.round(cx - r * 0.16), Math.round(cy - r * 0.6), Math.max(1, size * 0.06), Math.max(1, size * 0.12));
  g.restore();
}

/** The host rock behind an ore, coloured by how deep its tier lives. */
export function hostShade(tier) {
  if (tier <= 1) return '#6b5440';
  if (tier === 2) return '#545064';
  if (tier === 3) return '#4c4a5e';
  if (tier === 4) return '#554254';
  if (tier === 5) return '#413a58';
  return '#2c2644';
}

/** A block in the world at screen x, y and size. */
export function drawBlock(g, id, x, y, size, time = 0, seedX = x, seedY = y) {
  const tier = tierOf(id);
  if (tier) {
    g.fillStyle = hostShade(tier);
    g.fillRect(x, y, size, size);
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.fillRect(x, y, size, size * 0.1);
    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.fillRect(x, y + size * 0.88, size, size * 0.12);
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle = cellNoise(seedX, seedY, i + 17) < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.09)';
      g.fillRect(x + cellNoise(seedX, seedY, i + 30) * size * 0.9, y + cellNoise(seedX, seedY, i + 40) * size * 0.9, size * 0.12, size * 0.12);
    }
    drawGem(g, tier, x + size * 0.04, y + size * 0.04, size * 0.92, time);
    return;
  }
  const def = BLOCKS[id];
  if (!def || !def.shades) return;
  if (id === ROPE) {
    g.strokeStyle = def.shades[1];
    g.lineWidth = Math.max(2, size * 0.1);
    g.beginPath();
    g.moveTo(x + size * 0.3, y);
    g.lineTo(x + size * 0.3, y + size);
    g.moveTo(x + size * 0.7, y);
    g.lineTo(x + size * 0.7, y + size);
    g.stroke();
    g.lineWidth = Math.max(1.5, size * 0.07);
    g.strokeStyle = def.shades[0];
    for (let i = 0; i < 3; i += 1) {
      const yy = y + size * (0.16 + i * 0.3);
      g.beginPath();
      g.moveTo(x + size * 0.26, yy);
      g.lineTo(x + size * 0.74, yy + size * 0.06);
      g.stroke();
    }
    return;
  }
  if (id === GLOWCAP) {
    // A mushroom on the rock, not a teal tile: a stem and a glowing cap over the cave behind it.
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath();
    g.ellipse(x + size * 0.5, y + size * 0.9, size * 0.3, size * 0.1, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2c5c54';
    g.fillRect(x + size * 0.45, y + size * 0.5, size * 0.1, size * 0.38);
    g.save();
    g.shadowColor = def.shades[1];
    g.shadowBlur = size * 0.7;
    g.fillStyle = def.shades[1];
    g.beginPath();
    g.ellipse(x + size * 0.5, y + size * 0.52, size * 0.33, size * 0.27, 0, Math.PI, 0);
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 3; i += 1) {
      g.beginPath();
      g.arc(x + size * (0.36 + i * 0.14), y + size * (0.42 + (i % 2) * 0.06), size * 0.035, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  g.fillStyle = def.shades[1];
  g.fillRect(x, y, size, size);
  const flecks = id === SAND ? 5 : id === GRAVEL ? 6 : 4;
  for (let i = 0; i < flecks; i += 1) {
    const nx = cellNoise(seedX, seedY, i + 1);
    const ny = cellNoise(seedX, seedY, i + 9);
    const dark = cellNoise(seedX, seedY, i + 17) < 0.45;
    g.fillStyle = dark ? def.shades[2] : def.shades[0];
    const s = Math.max(1, size * (id === GRAVEL ? 0.14 : 0.11));
    g.fillRect(x + nx * (size - s), y + ny * (size - s), s, s);
  }
  edges(g, x, y, size, def.shades);
}

/** A square icon for the hotbar and the log, with a dark backing and the block's own art. */
export function drawBlockIcon(g, id, x, y, size, time = 0) {
  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(x, y, size, size);
  drawBlock(g, id, x, y, size, time);
}
