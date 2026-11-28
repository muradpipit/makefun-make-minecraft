// The page around the mine: hearts, depth gauge, day dial, pocket bar, gem log,
// title card and the two endings. Everything is canvas text and shapes.

import {
  VIEW_W, VIEW_H, PHYS, BLOCKS, LADDER, POCKET, metersAt, bandFor,
} from './tuning.js';

const INK = '#f2e7cf';
const DIM = 'rgba(242,231,207,0.55)';
const GOLD = '#ffd98a';

function font(ctx, size, weight = '600') {
  ctx.font = `${weight} ${size}px ui-monospace, "SF Mono", Menlo, monospace`;
}

function label(ctx, text, x, y, size = 12, color = DIM, align = 'left') {
  font(ctx, size);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

export class Panel {
  constructor(tiles) {
    this.tiles = tiles;
  }

  frame(session, ctx) {
    if (session.mode === 'title') {
      this.title(session, ctx);
      return;
    }
    this.hearts(session, ctx);
    this.gauge(session, ctx);
    this.dayDial(session, ctx);
    this.gemRail(session, ctx);
    this.pocket(session, ctx);
    this.toasts(session, ctx);
    if (session.mode === 'paused') this.pauseCard(ctx);
    if (session.mode === 'won') this.endCard(session, ctx, true);
    if (session.mode === 'lost') this.endCard(session, ctx, false);
    if (session.logOpen && (session.mode === 'play' || session.mode === 'shot')) this.log(session, ctx);
  }

  hearts(session, ctx) {
    const d = session.delver;
    for (let i = 0; i < PHYS.maxHealth; i += 1) {
      const x = 26 + i * 26;
      const y = 30;
      const full = i < d.health;
      this.heart(ctx, x, y, full);
    }
    label(ctx, `${session.delver.health}/${PHYS.maxHealth}`, 26 + PHYS.maxHealth * 26 + 4, 35, 11, DIM);
  }

  heart(ctx, x, y, full) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-10, -4, -6, -13, 0, -7);
    ctx.bezierCurveTo(6, -13, 10, -4, 0, 4);
    ctx.closePath();
    ctx.fillStyle = full ? '#d63d36' : 'rgba(120,110,105,0.35)';
    ctx.fill();
    ctx.strokeStyle = full ? '#ff8f7c' : 'rgba(200,190,180,0.25)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (full) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-4, -8, 2, 2);
    }
    ctx.restore();
  }

  gauge(session, ctx) {
    const w = 384;
    const x = VIEW_W / 2 - w / 2;
    const y = 22;
    const meters = metersAt(session.delver.row);
    const maxMeters = metersAt(session.mine.rows - 1);
    const band = bandFor(meters);
    label(ctx, `${meters} m`, x, y - 4, 20, INK, 'left');
    label(ctx, band.name, x + w, y - 4, 12, band.tint, 'right');

    ctx.fillStyle = 'rgba(8,10,15,0.55)';
    ctx.fillRect(x, y + 4, w, 10);
    const fill = (meters / maxMeters) * w;
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#9c8256');
    grad.addColorStop(0.45, '#7d8fa6');
    grad.addColorStop(1, '#39ffb0');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + 4, fill, 10);
    ctx.strokeStyle = 'rgba(255,240,200,0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 4.5, w - 1, 9);
    for (let i = 1; i < 20; i += 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + (w / 20) * i, y + 4, 1, 10);
    }
    ctx.fillStyle = GOLD;
    ctx.fillRect(x + fill - 1, y + 1, 3, 16);
    label(ctx, `DEEPEST ${session.stats.deepest} m`, x, y + 30, 10, DIM, 'left');
    label(ctx, `${session.found.size}/${LADDER.length} STONES`, x + w, y + 30, 10, DIM, 'right');
  }

  dayDial(session, ctx) {
    const cx = VIEW_W - 86;
    const cy = 56;
    const r = 30;
    const progress = Math.min(1, session.clock / PHYS.daySeconds);
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, '#ffcf7a');
    g.addColorStop(1, '#ff8f5e');
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = INK;
    font(ctx, 17, '700');
    ctx.textAlign = 'center';
    ctx.fillText(`DAY ${session.day}`, cx, cy + 2);
    label(ctx, `×${session.bloom.toFixed(1)} bloom`, cx, cy + 18, 9, 'rgba(255,220,160,0.8)', 'center');
    ctx.restore();
    label(ctx, `${Math.ceil(PHYS.daySeconds - session.clock)}s`, cx, cy + r + 16, 10, DIM, 'center');
  }

  gemRail(session, ctx) {
    const x = VIEW_W - 42;
    let y = 122;
    for (const gem of LADDER) {
      const held = session.found.has(gem.key);
      ctx.save();
      ctx.globalAlpha = held ? 1 : 0.28;
      ctx.fillStyle = 'rgba(8,10,15,0.6)';
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      if (held) {
        ctx.strokeStyle = gem.glow;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      this.gemGlyph(ctx, gem, x, y, 8);
      ctx.restore();
      y += 30;
    }
    label(ctx, 'LOG [E]', x, y + 6, 9, DIM, 'center');
  }

  gemGlyph(ctx, gem, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.72, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s * 0.72, y);
    ctx.closePath();
    ctx.fillStyle = gem.shades[0];
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.72, y);
    ctx.lineTo(x, y + s * 0.2);
    ctx.closePath();
    ctx.fillStyle = gem.shades[1];
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(x - 1, y - s * 0.5, 2, 2);
  }

  pocket(session, ctx) {
    const size = 56;
    const gap = 8;
    const total = POCKET.length * size + (POCKET.length - 1) * gap;
    const x0 = VIEW_W / 2 - total / 2;
    const y = VIEW_H - 78;
    ctx.fillStyle = 'rgba(8,10,15,0.55)';
    ctx.fillRect(x0 - 10, y - 10, total + 20, size + 20);
    POCKET.forEach((id, i) => {
      const x = x0 + i * (size + gap);
      const selected = session.slot === i;
      ctx.fillStyle = selected ? 'rgba(255,220,150,0.14)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = selected ? GOLD : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
      const tile = this.tiles.get(id);
      if (tile) ctx.drawImage(tile, x + 10, y + 8, 36, 36);
      label(ctx, String(i + 1), x + 5, y + 13, 10, selected ? GOLD : DIM);
      label(ctx, String(session.inventory[id] ?? 0), x + size - 5, y + size - 5, 11, INK, 'right');
    });
    label(ctx, BLOCKS[POCKET[session.slot]].label.toUpperCase(), VIEW_W / 2, y + size + 20, 10, DIM, 'center');
  }

  toasts(session, ctx) {
    let y = 78;
    for (const toast of session.toasts) {
      const alpha = Math.min(1, toast.life * 1.8);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(8,10,15,0.62)';
      font(ctx, 12);
      const w = ctx.measureText(toast.text).width + 22;
      const x = 22;
      ctx.fillRect(x, y - 13, w, 22);
      ctx.fillStyle = toast.tone === 'gem' ? '#b6ffd8'
        : toast.tone === 'dawn' ? '#ffe0a3'
          : toast.tone === 'warn' ? '#ffb0a4' : 'rgba(242,231,207,0.82)';
      ctx.fillText(toast.text, x + 11, y + 2);
      ctx.globalAlpha = 1;
      y += 27;
    }
  }

  title(session, ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, 'rgba(7,9,14,0.72)');
    g.addColorStop(0.55, 'rgba(7,9,14,0.55)');
    g.addColorStop(1, 'rgba(7,9,14,0.86)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.textAlign = 'center';
    font(ctx, 96, '800');
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText('DEEPDELVE', VIEW_W / 2 + 4, 224);
    const shine = ctx.createLinearGradient(0, 150, 0, 240);
    shine.addColorStop(0, '#fff3cf');
    shine.addColorStop(1, '#d9a961');
    ctx.fillStyle = shine;
    ctx.fillText('DEEPDELVE', VIEW_W / 2, 220);

    label(ctx, 'SIX STONES DOWN.  ONE EMERALD AT THE VERY FLOOR.', VIEW_W / 2, 258, 15, GOLD, 'center');
    label(ctx, 'every dawn the deep opens new seams — deeper rock blooms rarer finds', VIEW_W / 2, 284, 12, 'rgba(242,231,207,0.62)', 'center');

    const spread = 96;
    LADDER.forEach((gem, i) => {
      const x = VIEW_W / 2 - (spread * (LADDER.length - 1)) / 2 + i * spread;
      const y = 344;
      ctx.fillStyle = 'rgba(8,10,15,0.5)';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gem.glow;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;
      this.gemGlyph(ctx, gem, x, y, 14);
      label(ctx, gem.tab, x, y + 44, 9, gem.glow, 'center');
    });

    ctx.fillStyle = 'rgba(8,10,15,0.55)';
    ctx.fillRect(VIEW_W / 2 - 330, 438, 660, 96);
    const rows = [
      'A / D  or  ← / →   walk        W / ↑ / SPACE   jump, hold at a wall to climb',
      'HOLD LEFT CLICK   mine the highlighted block        RIGHT CLICK   set the selected block',
      '1 – 5   pick a block for your pocket        E   gem log        P   pause        M   mute',
    ];
    rows.forEach((row, i) => label(ctx, row, VIEW_W / 2, 468 + i * 24, 12, i === 2 ? DIM : INK, 'center'));

    const pulse = 0.62 + Math.sin(session.time * 3) * 0.28;
    ctx.globalAlpha = pulse;
    label(ctx, 'CLICK  or  PRESS ENTER  TO START THE DIVE', VIEW_W / 2, 588, 18, '#b6ffd8', 'center');
    ctx.globalAlpha = 1;
    label(ctx, 'R restarts a run', VIEW_W / 2, 620, 11, DIM, 'center');

    label(ctx, 'a 2D voxel sandbox of peat, slate and gloamstone', VIEW_W / 2, VIEW_H - 26, 10, 'rgba(242,231,207,0.35)', 'center');
    ctx.textAlign = 'left';
  }

  pauseCard(ctx) {
    ctx.fillStyle = 'rgba(5,7,11,0.68)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    label(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 8, 46, INK, 'center');
    label(ctx, 'P to go back down · R to abandon the run', VIEW_W / 2, VIEW_H / 2 + 28, 13, DIM, 'center');
    ctx.textAlign = 'left';
  }

  endCard(session, ctx, won) {
    ctx.fillStyle = won ? 'rgba(4,12,10,0.78)' : 'rgba(12,6,8,0.8)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const cx = VIEW_W / 2;
    ctx.textAlign = 'center';
    font(ctx, 58, '800');
    ctx.fillStyle = won ? '#b6ffd8' : '#ffb0a4';
    ctx.fillText(won ? 'THE DELVE IS CHARTED' : 'LOST IN THE DEEP', cx, 250);
    label(ctx, won
      ? 'All six stones and the Void Emerald, in one run.'
      : 'The dark kept you. The mine will keep the rest.', cx, 288, 14, INK, 'center');

    const rows = [
      ['STONES', `${session.found.size}/${LADDER.length}`],
      ['GEM VALUE', String(session.score)],
      ['DAYS ABOVE', String(session.day)],
      ['DEEPEST', `${session.stats.deepest} m`],
      ['BLOCKS MOVED', String(session.stats.mined)],
      ['BLOCKS SET', String(session.stats.placed)],
    ];
    rows.forEach(([key, value], i) => {
      const col = i % 3;
      const line = Math.floor(i / 3);
      const x = cx - 300 + col * 220;
      const y = 358 + line * 56;
      label(ctx, key, x, y, 10, DIM, 'left');
      label(ctx, value, x, y + 24, 22, INK, 'left');
    });

    if (won) {
      const spread = 78;
      LADDER.forEach((gem, i) => {
        const x = cx - (spread * (LADDER.length - 1)) / 2 + i * spread;
        this.gemGlyph(ctx, gem, x, 494, 13);
      });
    }
    label(ctx, 'PRESS  R  TO DIVE AGAIN', cx, 594, 17, GOLD, 'center');
    ctx.textAlign = 'left';
  }

  log(session, ctx) {
    const w = 720;
    const h = 476;
    const x = VIEW_W / 2 - w / 2;
    const y = VIEW_H / 2 - h / 2 - 10;
    ctx.fillStyle = 'rgba(6,8,12,0.9)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,217,138,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    label(ctx, 'DELVE LOG', x + 30, y + 46, 24, GOLD);
    label(ctx, `${session.found.size} of ${LADDER.length} stones logged`, x + w - 30, y + 44, 12, DIM, 'right');

    LADDER.forEach((gem, i) => {
      const ry = y + 84 + i * 51;
      const held = session.found.has(gem.key);
      ctx.globalAlpha = held ? 1 : 0.42;
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(x + 24, ry - 20, w - 48, 42);
      this.gemGlyph(ctx, gem, x + 52, ry, 11);
      label(ctx, gem.label, x + 78, ry + 5, 16, held ? INK : DIM);
      label(ctx, gem.note, x + 260, ry + 5, 11, DIM);
      label(ctx, held ? 'LOGGED' : '—', x + w - 60, ry + 5, 12, held ? gem.glow : DIM, 'right');
      ctx.globalAlpha = 1;
    });
    label(ctx, 'E closes the log · the counter at the top right counts the day', VIEW_W / 2, y + h - 14, 10, DIM, 'center');
  }
}


