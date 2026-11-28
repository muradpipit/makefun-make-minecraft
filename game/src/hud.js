// The interface, drawn over the world: the depth gauge, the day counter, hearts and score, the six
// gem chips, the hotbar, the day toast; then the title screen, the pause card, the collection log and
// the two endings. Everything is drawn with canvas paths and the game's own block and gem art.
import {
  BLOCKS, DAY_SECONDS, GEMS, HAZE_DEPTH, HOTBAR, MAX_HEARTS, START_DAY, VIEW, WORLD,
} from './config.js';
import { drawBlockIcon, drawGem, hostShade } from './blocks-art.js';

const SANS = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO = '"Consolas", "Menlo", "DejaVu Sans Mono", monospace';

export function formatDay(day) {
  return day.toLocaleString('en-US');
}

function panel(g, x, y, w, h, radius, fill, stroke, lineWidth = 1) {
  g.beginPath();
  const r = Math.min(radius, w / 2, h / 2);
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lineWidth;
    g.stroke();
  }
}

function spaced(g, text, x, y, spacing, align = 'left') {
  const widths = [...text].map((ch) => g.measureText(ch).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0) - spacing;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let i = 0; i < text.length; i += 1) {
    g.fillText(text[i], cx, y);
    cx += widths[i];
  }
}

function heart(g, x, y, s, filled) {
  g.beginPath();
  g.moveTo(x, y + s * 0.34);
  g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x - s * 0.5, y + s * 0.62, x, y + s * 0.76, x, y + s);
  g.bezierCurveTo(x, y + s * 0.76, x + s * 0.5, y + s * 0.62, x + s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.34);
  g.closePath();
  if (filled) {
    g.fillStyle = '#ff5d6c';
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 1.5;
    g.stroke();
  } else {
    g.strokeStyle = 'rgba(255,255,255,0.3)';
    g.lineWidth = 2;
    g.stroke();
  }
}

/** The vertical gauge on the left: every stratum and tier band, and where the delver is on it. */
function drawDepthGauge(g, game) {
  const { run, world } = game;
  const x = 26;
  const y = 150;
  const w = 16;
  const h = 470;
  const maxDepth = WORLD.height - WORLD.surface - 4;
  const depth = Math.min(maxDepth, run.deepest);

  panel(g, x - 8, y - 34, 92, h + 62, 12, 'rgba(12,14,24,0.62)', 'rgba(255,255,255,0.1)');
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.font = `10px ${MONO}`;
  g.textAlign = 'center';
  spaced(g, 'DEPTH', x + w / 2, y - 16, 1.6, 'center');

  const grad = g.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#8a6a50');
  grad.addColorStop(0.25, '#4f5468');
  grad.addColorStop(0.55, '#5a4760');
  grad.addColorStop(0.8, '#332c4a');
  grad.addColorStop(1, '#1d3a35');
  panel(g, x, y, w, h, 6, grad, 'rgba(0,0,0,0.5)');

  GEMS.forEach((gem) => {
    const ty = y + Math.min(1, gem.minDepth / maxDepth) * h;
    const th = Math.max(3, ((Math.min(maxDepth, gem.maxDepth) - gem.minDepth) / maxDepth) * h);
    g.fillStyle = gem.color;
    g.globalAlpha = 0.5;
    g.fillRect(x + w + 3, ty, 3, th);
    g.globalAlpha = 1;
  });

  for (let d = 0; d <= maxDepth; d += 50) {
    const ty = y + (d / maxDepth) * h;
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + w + 1, ty);
    g.lineTo(x + w + 9, ty);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.font = `9px ${MONO}`;
    g.textAlign = 'left';
    g.fillText(`${d}`, x + w + 12, ty + 3);
  }

  const my = y + Math.min(1, depth / maxDepth) * h;
  g.fillStyle = '#ffe6a3';
  g.beginPath();
  g.moveTo(x + w + 10, my);
  g.lineTo(x + w + 20, my - 6);
  g.lineTo(x + w + 20, my + 6);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,230,163,0.65)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x + 1, my);
  g.lineTo(x + w - 1, my);
  g.stroke();

  const hazeY = y + Math.min(1, HAZE_DEPTH / maxDepth) * h;
  g.fillStyle = 'rgba(120,60,200,0.35)';
  g.fillRect(x, hazeY, w, y + h - hazeY);
}

function drawStatus(g, game) {
  const { run, world } = game;
  const b = game.player.body;
  const depth = world.depthAt(Math.floor(b.x + 0.36), Math.floor(b.y + 1.5));
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `bold 11px ${MONO}`;
  spaced(g, 'DEEPDELVE', 140, 46, 3.4);
  g.fillStyle = '#ffe6a3';
  g.font = `bold 42px ${SANS}`;
  g.fillText(`${depth} m`, 138, 90);
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.font = `11px ${MONO}`;
  g.fillText(`DEEPEST ${run.deepest} m`, 140, 108);

  // Day counter and its clock.
  g.textAlign = 'right';
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `bold 11px ${MONO}`;
  spaced(g, 'DAY IN THE DEEP', 1148, 46, 2.4, 'right');
  g.fillStyle = '#9ff5e4';
  g.font = `bold 30px ${SANS}`;
  g.fillText(formatDay(run.day), 1150, 80);
  const dayFrac = Math.min(1, run.dayTimer / DAY_SECONDS);
  panel(g, 960, 90, 190, 6, 3, 'rgba(255,255,255,0.14)');
  panel(g, 960, 90, 190 * dayFrac, 6, 3, '#7dffe0');
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.font = `10px ${MONO}`;
  g.fillText(`next vein in ${Math.max(0, Math.ceil(DAY_SECONDS - run.dayTimer))}s`, 1150, 112);

  // Score and hearts.
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `bold 11px ${MONO}`;
  spaced(g, 'HOARD', 140, 136, 2.4);
  g.fillStyle = '#ffcf7a';
  g.font = `bold 22px ${SANS}`;
  g.fillText(String(run.score), 138, 158);
  for (let i = 0; i < MAX_HEARTS; i += 1) heart(g, 208 + i * 30, 142, 22, i < run.hearts);

  if (depth >= HAZE_DEPTH) {
    const pulse = 0.5 + Math.sin(run.time * 6) * 0.3;
    g.fillStyle = `rgba(160,90,255,${0.55 + pulse * 0.3})`;
    g.font = `bold 12px ${MONO}`;
    spaced(g, 'VOID HAZE', 140, 186, 2.4);
  }

  // The emerald's song: once the shaft runs past 150 m the last seam hums, so the hunt at the very
  // bottom is a chase with a direction rather than a blind dig into the haze.
  const voidAt = world.state.voidAt;
  if (voidAt && !voidAt.found && run.deepest > 150) {
    const dx = voidAt.x - Math.floor(b.x + 0.36);
    const dy = voidAt.y - Math.floor(b.y + 1.5);
    const dist = Math.round(Math.hypot(dx, dy));
    const arrow = dx < -2 ? '◀' : dx > 2 ? '▶' : dy < 0 ? '▲' : '▼';
    const pulse = 0.65 + Math.sin(run.time * 3.6) * 0.3;
    g.globalAlpha = pulse;
    g.fillStyle = '#8dffdc';
    g.font = `bold 12px ${MONO}`;
    g.fillText(`EMERALD SONG ${arrow} ${dist} m`, 140, depth >= HAZE_DEPTH ? 208 : 186);
    g.globalAlpha = 1;
  }
}

/** Six chips on the right: each tier's colour, its count, and a lock until it is found. */
function drawTierChips(g, game) {
  const { run } = game;
  const x = 1030;
  const y = 146;
  panel(g, x - 14, y - 20, 232, 248, 12, 'rgba(12,14,24,0.62)', 'rgba(255,255,255,0.1)');
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `bold 10px ${MONO}`;
  spaced(g, 'GEM LOG', x, y - 4, 2.2);
  GEMS.forEach((gem, i) => {
    const ry = y + 12 + i * 33;
    const found = run.found[i];
    g.fillStyle = found ? gem.color : 'rgba(255,255,255,0.12)';
    if (found) {
      g.shadowColor = gem.glow;
      g.shadowBlur = 10;
    }
    g.beginPath();
    g.moveTo(x + 7, ry);
    g.lineTo(x + 15, ry + 7);
    g.lineTo(x + 7, ry + 15);
    g.lineTo(x - 1, ry + 7);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = found ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.3)';
    g.font = `12px ${SANS}`;
    g.fillText(gem.name, x + 26, ry + 12);
    g.textAlign = 'right';
    g.fillStyle = found ? gem.glow : 'rgba(255,255,255,0.25)';
    g.font = `bold 13px ${MONO}`;
    g.fillText(found ? `x${found}` : '—', x + 202, ry + 12);
    g.textAlign = 'left';
  });
  const y6 = y + 12 + 5 * 33 + 30;
  g.fillStyle = game.world.state.voidAt && game.world.state.voidAt.found ? '#baffee' : 'rgba(255,255,255,0.32)';
  g.font = `10px ${MONO}`;
  g.textAlign = 'left';
  g.fillText(game.world.state.voidAt && game.world.state.voidAt.found ? 'VOID EMERALD RECOVERED' : `VOID EMERALD WAITS AT ${HAZE_DEPTH} m+`, x, y6);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.font = `9px ${MONO}`;
  g.fillText('L opens the full log', x, y6 + 15);
}

function drawToast(g, game) {
  const { run } = game;
  if (!run.message || run.messageLife <= 0) return;
  g.globalAlpha = Math.min(1, run.messageLife * 2.2);
  g.font = `bold 15px ${SANS}`;
  const width = Math.min(900, g.measureText(run.message).width + 48);
  panel(g, VIEW.width / 2 - width / 2, 196, width, 38, 19, 'rgba(10,12,20,0.82)', 'rgba(255,230,163,0.35)');
  g.fillStyle = '#ffe6a3';
  g.textAlign = 'center';
  g.fillText(run.message, VIEW.width / 2, 221);
  g.textAlign = 'left';
  g.globalAlpha = 1;
}

function drawHotbar(g, game) {
  const { run } = game;
  const size = 52;
  const gap = 6;
  const total = HOTBAR.length * (size + gap) - gap;
  const x = VIEW.width / 2 - total / 2;
  const y = VIEW.height - 82;
  HOTBAR.forEach((id, i) => {
    const sx = x + i * (size + gap);
    const selected = i === run.slot;
    panel(g, sx, y, size, size, 8, selected ? 'rgba(255,230,163,0.16)' : 'rgba(10,12,20,0.66)', selected ? '#ffe6a3' : 'rgba(255,255,255,0.14)', selected ? 2 : 1);
    drawBlockIcon(g, id, sx + 8, y + 6, size - 16, run.time);
    if ((run.carried[id] ?? 0) <= 0 && i !== run.slot) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(sx + 1, y + 1, size - 2, size - 2);
    }
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.font = `9px ${MONO}`;
    g.textAlign = 'left';
    g.fillText(String(i + 1), sx + 4, y + 12);
    g.textAlign = 'right';
    g.fillStyle = (run.carried[id] ?? 0) > 0 ? '#ffffff' : 'rgba(255,255,255,0.28)';
    g.font = `bold 11px ${MONO}`;
    g.fillText(String(run.carried[id] ?? 0), sx + size - 4, y + size - 5);
  });
  const id = HOTBAR[run.slot];
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.72)';
  g.font = `12px ${SANS}`;
  g.fillText(`${BLOCKS[id].name}  ·  click to place  ·  ${BLOCKS[id].loose ? 'it falls' : 'holds'}`, VIEW.width / 2, y - 12);
  g.textAlign = 'left';
}

function drawHints(g, game) {
  g.fillStyle = 'rgba(255,255,255,0.38)';
  g.font = `11px ${MONO}`;
  g.textAlign = 'left';
  g.fillText('A/D move · W jump · hold LMB mine · RMB place · 1-8 select · L log · M mute', 140, VIEW.height - 22);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(255,255,255,0.32)';
  g.fillText(game.audioMuted ? 'sound off' : 'sound on', 1150, VIEW.height - 22);
  g.textAlign = 'left';
}

export function drawHud(g, game) {
  drawDepthGauge(g, game);
  drawStatus(g, game);
  drawTierChips(g, game);
  drawHotbar(g, game);
  drawToast(g, game);
  drawHints(g, game);
  if (game.run.invuln > 0) {
    g.fillStyle = `rgba(255,60,80,${0.05 + game.run.invuln * 0.05})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (game.world.depthAt(Math.floor(game.player.body.x), Math.floor(game.player.body.y)) >= HAZE_DEPTH) {
    const pulse = 0.5 + Math.sin(game.run.time * 4) * 0.5;
    const vig = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.3, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(110,40,190,${0.18 + pulse * 0.2})`);
    g.fillStyle = vig;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function tierLadder(g, x, y, w) {
  panel(g, x, y, w, 118, 10, 'rgba(8,10,18,0.6)', 'rgba(125,255,224,0.18)');
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.font = `10px ${MONO}`;
  spaced(g, 'DEEPER IS RARER', x + 18, y + 22, 2.2);
  const cell = (w - 36) / GEMS.length;
  GEMS.forEach((gem, i) => {
    const cx = x + 18 + cell * i + cell / 2;
    drawGem(g, i + 1, cx - 13, y + 32, 26, 1.2);
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,0.82)';
    g.font = `10px ${SANS}`;
    const words = gem.name.split(' ');
    g.fillText(words[0], cx, y + 76);
    g.fillText(words.slice(1).join(' '), cx, y + 88);
    g.fillStyle = 'rgba(255,255,255,0.36)';
    g.font = `9px ${MONO}`;
    g.fillText(gem.tier === 6 ? `${gem.minDepth}m+` : `${gem.minDepth}-${gem.maxDepth}m`, cx, y + 104);
  });
  g.textAlign = 'left';
}

export function drawTitleScreen(g, game, best) {
  const t = performance.now() / 1000;
  g.fillStyle = 'rgba(6,8,16,0.32)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const beam = g.createLinearGradient(0, 0, 0, VIEW.height);
  beam.addColorStop(0, 'rgba(10,8,22,0.55)');
  beam.addColorStop(0.45, 'rgba(10,8,22,0.12)');
  beam.addColorStop(1, 'rgba(10,8,22,0.8)');
  g.fillStyle = beam;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,230,163,0.8)';
  g.font = `bold 13px ${MONO}`;
  spaced(g, 'A RARE-ORE HUNT  ·  DAY 96,024 IN THE DEEP', VIEW.width / 2, 158, 4, 'center');

  // The wordmark: two shadow passes and a vertical gem-coloured fill.
  const title = 'DEEPDELVE';
  g.font = `bold 118px ${SANS}`;
  g.save();
  g.shadowColor = 'rgba(60,255,200,0.5)';
  g.shadowBlur = 46;
  g.fillStyle = '#0a1c1a';
  g.fillText(title, VIEW.width / 2, 278);
  g.restore();
  const ink = g.createLinearGradient(0, 180, 0, 285);
  ink.addColorStop(0, '#ffffff');
  ink.addColorStop(0.55, '#c8fff0');
  ink.addColorStop(1, '#4fe3bd');
  g.fillStyle = ink;
  g.fillText(title, VIEW.width / 2, 274);
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 2;
  g.strokeText(title, VIEW.width / 2, 274);

  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.font = `italic 21px ${SANS}`;
  g.fillText('Six gem tiers under the ground. One Void Emerald at the very bottom.', VIEW.width / 2, 318);
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.font = `14px ${SANS}`;
  g.fillText('Dig. Build a way back. The deep seeds a new vein every day, and the rare ones bloom deeper.', VIEW.width / 2, 344);

  tierLadder(g, VIEW.width / 2 - 430, 372, 860);

  g.textAlign = 'center';
  const pulse = 0.62 + Math.sin(t * 3.4) * 0.25;
  g.globalAlpha = pulse;
  panel(g, VIEW.width / 2 - 168, 524, 336, 52, 26, 'rgba(20,60,54,0.85)', 'rgba(125,255,224,0.6)', 2);
  g.fillStyle = '#d8fff6';
  g.font = `bold 18px ${MONO}`;
  spaced(g, 'CLICK TO DESCEND', VIEW.width / 2, 557, 3.6, 'center');
  g.globalAlpha = 1;

  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.font = `12px ${MONO}`;
  g.fillText('A / D walk   ·   SPACE jump   ·   CLICK mine   ·   RIGHT-CLICK place   ·   1-8 blocks   ·   L log', VIEW.width / 2, 612);
  g.fillStyle = 'rgba(255,230,163,0.6)';
  g.font = `13px ${SANS}`;
  g.fillText(best > 0 ? `Best hoard ${best}  ·  R restarts` : 'Sand and rubble fall. Ember vents burn. The void haze eats hearts.', VIEW.width / 2, 638);
}

export function drawPauseCard(g, game) {
  g.fillStyle = 'rgba(5,7,14,0.7)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(g, VIEW.width / 2 - 240, 250, 480, 210, 16, 'rgba(12,16,26,0.95)', 'rgba(125,255,224,0.35)', 2);
  g.textAlign = 'center';
  g.fillStyle = '#c8fff0';
  g.font = `bold 40px ${SANS}`;
  g.fillText('Camp', VIEW.width / 2, 318);
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.font = `14px ${SANS}`;
  g.fillText('The deep waits. Press P or Space to go back down.', VIEW.width / 2, 356);
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.font = `12px ${MONO}`;
  g.fillText(`Day ${formatDay(game.run.day)}   ·   ${game.run.deepest} m   ·   hoard ${game.run.score}`, VIEW.width / 2, 392);
  g.fillText('R restarts the shaft', VIEW.width / 2, 420);
  g.textAlign = 'left';
}

function statRow(g, x, y, label, value, color = '#ffffff') {
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.font = `11px ${MONO}`;
  g.fillText(label, x, y);
  g.textAlign = 'right';
  g.fillStyle = color;
  g.font = `bold 13px ${MONO}`;
  g.fillText(value, x + 240, y);
  g.textAlign = 'left';
}

export function drawEndCard(g, game, kind, best) {
  const won = kind === 'won';
  const { run } = game;
  g.fillStyle = won ? 'rgba(3,16,14,0.82)' : 'rgba(18,4,10,0.82)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  if (won) {
    const glow = g.createRadialGradient(VIEW.width / 2, 210, 10, VIEW.width / 2, 210, 520);
    glow.addColorStop(0, 'rgba(60,255,190,0.28)');
    glow.addColorStop(1, 'rgba(60,255,190,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  const px = VIEW.width / 2 - 330;
  panel(g, px, 120, 660, 500, 18, 'rgba(9,12,20,0.92)', won ? 'rgba(125,255,224,0.5)' : 'rgba(255,110,120,0.4)', 2);
  g.textAlign = 'center';
  g.fillStyle = won ? '#baffee' : '#ff9aa4';
  g.font = `bold 12px ${MONO}`;
  spaced(g, won ? 'THE RAREST ORE IN THE WORLD' : 'THE DEEP KEEPS YOU', VIEW.width / 2, 166, 3.4, 'center');
  g.fillStyle = won ? '#ffffff' : '#ffd0d4';
  g.font = `bold 62px ${SANS}`;
  g.fillText(won ? 'Void Emerald' : 'Run over', VIEW.width / 2, 232);
  if (won) {
    drawGem(g, 6, VIEW.width / 2 - 46, 148, 92, run.time);
  } else {
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.font = `15px ${SANS}`;
    g.fillText(run.message || 'The dark took its toll.', VIEW.width / 2, 268);
  }
  g.fillStyle = '#ffcf7a';
  g.font = `bold 26px ${SANS}`;
  g.fillText(`Hoard ${run.score}`, VIEW.width / 2, won ? 292 : 300);
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.font = `12px ${MONO}`;
  g.fillText(
    won ? `FOUND ON DAY ${formatDay(run.day)}  ·  ${run.deepest} m DEEP` : `DAY ${formatDay(run.day)}  ·  ${run.deepest} m DEEP  ·  ${run.hearts} HEARTS LEFT`,
    VIEW.width / 2, won ? 314 : 320,
  );

  // The run's collection log, compact.
  const rowY = won ? 344 : 344;
  g.textAlign = 'left';
  GEMS.forEach((gem, i) => {
    const x = px + 48 + (i % 3) * 196;
    const y = rowY + Math.floor(i / 3) * 62;
    drawGem(g, i + 1, x, y, 30, run.time + i);
    g.fillStyle = run.found[i] ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.3)';
    g.font = `12px ${SANS}`;
    g.fillText(gem.name, x + 36, y + 14);
    g.fillStyle = run.found[i] ? gem.glow : 'rgba(255,255,255,0.25)';
    g.font = `bold 12px ${MONO}`;
    g.fillText(run.found[i] ? `x${run.found[i]}` : 'not found', x + 36, y + 31);
  });

  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.font = `12px ${MONO}`;
  g.fillText(`${run.dug} blocks dug  ·  ${run.placed} placed  ·  ${formatDay(run.day - START_DAY)} days below`, VIEW.width / 2, 494);
  panel(g, VIEW.width / 2 - 150, 526, 300, 46, 23, 'rgba(30,70,64,0.8)', 'rgba(125,255,224,0.5)', 1.5);
  g.fillStyle = '#d8fff6';
  g.font = `bold 15px ${MONO}`;
  spaced(g, 'SPACE  ·  DIG AGAIN', VIEW.width / 2, 554, 2.6, 'center');
  if (best > 0) {
    g.fillStyle = 'rgba(255,230,163,0.6)';
    g.font = `11px ${MONO}`;
    g.fillText(`best hoard ${best}`, VIEW.width / 2, 594);
  }
  g.textAlign = 'left';
}

export function drawCollectionLog(g, game) {
  const { run } = game;
  g.fillStyle = 'rgba(4,6,12,0.75)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = VIEW.width / 2 - 440;
  const y = 92;
  const w = 880;
  const h = 536;
  panel(g, x, y, w, h, 18, 'rgba(9,12,20,0.96)', 'rgba(125,255,224,0.35)', 2);
  g.textAlign = 'left';
  g.fillStyle = '#c8fff0';
  g.font = `bold 12px ${MONO}`;
  spaced(g, `COLLECTION LOG  ·  DAY ${formatDay(run.day)}`, x + 34, y + 46, 2.6);
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.font = `12px ${SANS}`;
  g.fillText('Six tiers, deeper and rarer. The deep blooms a new vein each day.', x + 34, y + 70);
  g.textAlign = 'right';
  g.fillStyle = '#ffcf7a';
  g.font = `bold 24px ${SANS}`;
  g.fillText(String(run.score), x + w - 34, y + 48);
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.font = `10px ${MONO}`;
  g.fillText('HOARD', x + w - 34, y + 64);

  GEMS.forEach((gem, i) => {
    const ry = y + 104 + i * 62;
    const found = run.found[i];
    panel(g, x + 30, ry, w - 60, 52, 10, found ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.02)', found ? `${gem.color}55` : 'rgba(255,255,255,0.07)');
    g.fillStyle = hostShade(gem.tier);
    g.fillRect(x + 42, ry + 6, 40, 40);
    drawGem(g, gem.tier, x + 42, ry + 6, 40, run.time + i);
    g.fillStyle = found ? '#ffffff' : 'rgba(255,255,255,0.45)';
    g.font = `bold 17px ${SANS}`;
    g.textAlign = 'left';
    g.fillText(gem.name, x + 98, ry + 24);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.font = `10px ${MONO}`;
    g.fillText(`TIER ${gem.tier}  ·  ${gem.minDepth}–${gem.maxDepth} m  ·  WORTH ${gem.value}`, x + 98, ry + 40);
    g.textAlign = 'right';
    g.fillStyle = found ? gem.glow : 'rgba(255,255,255,0.25)';
    g.font = `bold 20px ${MONO}`;
    g.fillText(found ? `x${found}` : '—', x + w - 60, ry + 33);
    if (!found) {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.font = `10px ${MONO}`;
      g.fillText('not yet', x + w - 112, ry + 33);
    }
  });

  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.font = `11px ${MONO}`;
  g.fillText(
    `DEEPEST ${run.deepest} m   ·   ${run.dug} DUG   ·   ${run.placed} PLACED   ·   ${run.hearts}/${MAX_HEARTS} HEARTS`,
    x + 34, y + h - 52,
  );
  g.fillStyle = 'rgba(255,230,163,0.75)';
  g.font = `12px ${SANS}`;
  g.fillText('L closes the log  ·  the shaft keeps its own time', x + 34, y + h - 26);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.font = `10px ${MONO}`;
  g.fillText('DEEP DELVE', x + w - 34, y + h - 26);
  g.textAlign = 'left';
}
