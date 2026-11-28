// Every piece of interface: the depth rail, day clock, hotbar, gem log, title
// card and the two endings. Drawn straight onto the game canvas.

import {
  VIEW_W, VIEW_H, GEMS, PLACE_SLOTS, BLOCKS, MAX_HEALTH, DAY_SECONDS,
  METERS_PER_TILE, SURFACE_ROW, depthMeters, bandAt, B,
} from './config.js';
import { clamp } from './rng.js';

const FONT = 'ui-monospace, "SF Mono", Menlo, monospace';

const COLORS = {
  ink: '#0b0e16',
  panel: 'rgba(12,16,26,0.82)',
  panelEdge: 'rgba(255,220,150,0.18)',
  gold: '#ffd98a',
  cream: '#f3e8cf',
  dim: '#8b94a8',
  green: '#39ff9e',
  red: '#ff6b6b',
};

export class Hud {
  constructor(art) {
    this.art = art;
  }

  draw(game) {
    const ctx = game.ctx;
    if (game.state === 'title') {
      this.drawTitle(game);
      return;
    }
    this.drawDepthRail(game);
    this.drawTopLeft(game);
    this.drawGemPanel(game);
    this.drawHotbar(game);
    this.drawHealth(game);
    this.drawScore(game);
    this.drawToasts(game);
    this.drawBanner(game);
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(180,20,30,${game.flash * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (game.logOpen) this.drawLog(game);
    if (game.paused && game.state === 'play') this.drawPause(game);
    if (game.state === 'dead') this.drawDead(game);
    if (game.state === 'win') this.drawWin(game);
  }

  // ----------------------------------------------------------------- title

  drawTitle(game) {
    const ctx = game.ctx;
    ctx.fillStyle = 'rgba(6,8,14,0.2)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const shade = ctx.createLinearGradient(0, 0, VIEW_W, 0);
    shade.addColorStop(0, 'rgba(6,8,14,0.92)');
    shade.addColorStop(0.42, 'rgba(6,8,14,0.6)');
    shade.addColorStop(0.63, 'rgba(6,8,14,0.12)');
    shade.addColorStop(1, 'rgba(6,8,14,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const glow = ctx.createRadialGradient(320, 250, 40, 320, 250, 620);
    glow.addColorStop(0, 'rgba(80,60,30,0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Floating gems.
    const bob = Math.sin(game.time * 1.4) * 6;
    GEMS.forEach((gem, i) => {
      const icon = this.art.gemIcon(gem.key, 30 + (i === GEMS.length - 1 ? 8 : 0));
      const x = 92 + i * 56;
      const y = 300 + Math.sin(game.time * 1.6 + i * 0.7) * 5 + bob * 0.3;
      ctx.globalAlpha = 0.9;
      if (icon) ctx.drawImage(icon, x, y);
      ctx.globalAlpha = 1;
    });

    // Logo plate.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(10,13,22,0.72)';
    roundRect(ctx, 62, 74, 726, 206, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = 'rgba(255,190,90,0.45)';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#ffd98a';
    drawSpaced(ctx, 'DEEPDELVE', 92, 190, 10, 'bold 88px ' + FONT, 'left');
    ctx.restore();
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText('SIX GEMS DOWN. ONE EMERALD AT THE VERY FLOOR.', 94, 234);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '14px ' + FONT;
    ctx.fillText('the deep grows richer every dawn', 94, 260);

    // Controls card.
    const cardX = 62;
    const cardY = 380;
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, cardX, cardY, 680, 150, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();

    const rows = [
      ['A  D / ← →', 'walk the tunnels'],
      ['W / SPACE', 'jump, hold on a wall to climb'],
      ['MOUSE', 'hold to mine · 1–5 place blocks · E log'],
    ];
    ctx.textAlign = 'left';
    rows.forEach((row, i) => {
      const y = cardY + 42 + i * 36;
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 17px ' + FONT;
      ctx.fillText(row[0], cardX + 34, y);
      ctx.fillStyle = COLORS.cream;
      ctx.font = '15px ' + FONT;
      ctx.fillText(row[1], cardX + 234, y);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dim;
    ctx.font = '13px ' + FONT;
    ctx.fillText('one Void Emerald forms per mine · find it before the dark finds you', 94, 560);

    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(game.time * 2.1));
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 26px ' + FONT;
    drawSpaced(ctx, 'CLICK TO DESCEND', 402, 612, 4, 'bold 26px ' + FONT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '12px ' + FONT;
    ctx.fillText('R = restart dive     M = mute     P = pause', 94, 656);
  }

  // ------------------------------------------------------------------ bars

  drawDepthRail(game) {
    const ctx = game.ctx;
    const x = 30;
    const top = 214;
    const height = 420;
    const meters = depthMeters(game.player.row);
    const maxMeters = depthMeters(168);

    ctx.fillStyle = 'rgba(8,10,17,0.55)';
    roundRect(ctx, x - 12, top - 26, 58, height + 58, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 14, top, 4, height);

    // Tier notches, one per depth band.
    const bands = [
      { at: 0, label: 'SURF' },
      { at: 80, label: '80' },
      { at: 160, label: '160' },
      { at: 240, label: '240' },
      { at: 330, label: 'FLOOR' },
    ];
    ctx.textAlign = 'left';
    ctx.font = '9px ' + FONT;
    for (const band of bands) {
      const y = top + height - (band.at / maxMeters) * height;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 8, y - 1, 18, 2);
      ctx.fillStyle = COLORS.dim;
      ctx.fillText(band.label, x + 30, y + 3);
    }

    const markerY = top + height - clamp(meters / maxMeters, 0, 1) * height;
    const band = bandAt(meters);
    ctx.fillStyle = band.color;
    ctx.beginPath();
    ctx.moveTo(x + 10, markerY);
    ctx.lineTo(x + 26, markerY - 7);
    ctx.lineTo(x + 26, markerY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(x - 6, markerY);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 10px ' + FONT;
    ctx.fillText(`${meters} M`, 8, 0);
    ctx.restore();
  }

  drawTopLeft(game) {
    const ctx = game.ctx;
    const x = 96;
    const y = 22;
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, 292, 148, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 13px ' + FONT;
    drawSpaced(ctx, 'DEEPDELVE', x + 20, y + 30, 3, 'bold 13px ' + FONT);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '10px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`seed ${game.world.seed}`, x + 272, y + 30);

    // Day clock.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText(`DAY ${game.day}`, x + 20, y + 62);
    const dayFrac = clamp(game.dayTime / DAY_SECONDS, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, x + 118, y + 48, 154, 10, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, x + 118, y + 48, 154 * dayFrac, 10, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.dim;
    ctx.font = '10px ' + FONT;
    ctx.fillText(`${Math.ceil(DAY_SECONDS - game.dayTime)}s to dawn`, x + 118, y + 74);
    ctx.fillStyle = COLORS.green;
    ctx.textAlign = 'right';
    ctx.fillText(`+${Math.round((game.surge - 1) * 100)}% veins`, x + 272, y + 74);

    ctx.textAlign = 'left';
    const meters = depthMeters(game.player.row);
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText(`${meters}`, x + 20, y + 114);
    const w = ctx.measureText(`${meters}`).width;
    ctx.fillStyle = COLORS.dim;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('m deep', x + 26 + w, y + 114);
    ctx.fillStyle = bandAt(meters).color;
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(bandAt(meters).name, x + 272, y + 112);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px ' + FONT;
    ctx.fillText(`best ${game.bestDepth} m`, x + 20, y + 138);
    ctx.textAlign = 'right';
    ctx.fillStyle = game.player.health <= 2 ? COLORS.red : COLORS.dim;
    ctx.fillText(`${game.player.health}/${MAX_HEALTH} hearts`, x + 272, y + 138);
  }

  drawGemPanel(game) {
    const ctx = game.ctx;
    const width = 352;
    const x = VIEW_W - width - 24;
    const y = 22;
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, width, 118, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 12px ' + FONT;
    drawSpaced(ctx, 'THE DELVE LOG', x + 18, y + 26, 2, 'bold 12px ' + FONT);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.dim;
    ctx.font = '11px ' + FONT;
    ctx.fillText(`${game.foundCount}/7 found · E to open`, x + width - 18, y + 26);

    const cell = 44;
    const total = GEMS.length * cell;
    const startX = x + (width - total) / 2 + 6;
    GEMS.forEach((gem, i) => {
      const count = game.gemCounts[gem.key] ?? 0;
      const cx = startX + i * cell;
      const cy = y + 36;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      roundRect(ctx, cx, cy, 38, 54, 5);
      ctx.fill();
      if (count > 0) {
        ctx.strokeStyle = hexAlpha(gem.colors[0], 0.65);
        ctx.stroke();
      }
      const icon = this.art.gemIcon(gem.key, 28);
      ctx.globalAlpha = count > 0 ? 1 : 0.22;
      if (icon) ctx.drawImage(icon, cx + 5, cy + 6);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px ' + FONT;
      ctx.fillStyle = count > 0 ? COLORS.cream : 'rgba(255,255,255,0.3)';
      ctx.fillText(gem.short, cx + 19, cy + 47);
      if (count > 0) {
        ctx.fillStyle = gem.colors[1];
        ctx.font = 'bold 11px ' + FONT;
        ctx.fillText(`×${count}`, cx + 34, cy + 16);
      }
    });
  }

  drawHotbar(game) {
    const ctx = game.ctx;
    const slots = PLACE_SLOTS.length;
    const cell = 62;
    const width = slots * cell + 20;
    const x = VIEW_W / 2 - width / 2;
    const y = VIEW_H - 92;
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, width, 74, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();

    ctx.textAlign = 'center';
    PLACE_SLOTS.forEach((id, i) => {
      const sx = x + 10 + i * cell;
      const sy = y + 7;
      const selected = game.selected === i;
      ctx.fillStyle = selected ? 'rgba(255,217,138,0.18)' : 'rgba(255,255,255,0.04)';
      roundRect(ctx, sx, sy, 54, 60, 5);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const icon = this.art.blockIcon(id);
      ctx.globalAlpha = game.inventory[id] > 0 ? 1 : 0.35;
      if (icon) ctx.drawImage(icon, sx + 9, sy + 10, 26, 26);
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS.dim;
      ctx.font = 'bold 9px ' + FONT;
      ctx.fillText(`${i + 1}`, sx + 12, sy + 16);
      ctx.fillStyle = COLORS.cream;
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillText(`${game.inventory[id] ?? 0}`, sx + 27, sy + 55);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '8px ' + FONT;
      ctx.fillText(BLOCKS[id].name.toUpperCase(), sx + 27, sy + 33);
    });
  }

  drawHealth(game) {
    const ctx = game.ctx;
    const x = 24;
    const y = VIEW_H - 68;
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, 190, 50, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();
    ctx.fillStyle = COLORS.dim;
    ctx.font = '9px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('HEALTH', x + 14, y + 16);
    for (let i = 0; i < MAX_HEALTH; i += 1) {
      const hx = x + 14 + i * 32;
      const hy = y + 22;
      const full = i < game.player.health;
      ctx.fillStyle = full ? (game.player.health <= 2 ? '#ff5b6e' : '#ff8d8d') : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy + 20);
      ctx.bezierCurveTo(hx - 4, hy + 8, hx + 2, hy - 3, hx + 10, hy + 5);
      ctx.bezierCurveTo(hx + 18, hy - 3, hx + 24, hy + 8, hx + 10, hy + 20);
      ctx.fill();
    }
  }

  drawScore(game) {
    const ctx = game.ctx;
    const x = VIEW_W - 234;
    const y = VIEW_H - 68;
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, 210, 50, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dim;
    ctx.font = '9px ' + FONT;
    ctx.fillText('VEIN VALUE', x + 14, y + 16);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText(`${game.score}`, x + 14, y + 40);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '10px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`mined ${game.stats.mined}`, x + 196, y + 24);
    ctx.fillText(`days ${game.day}`, x + 196, y + 40);
  }

  drawToasts(game) {
    const ctx = game.ctx;
    ctx.textAlign = 'right';
    game.toasts.forEach((toast, i) => {
      const alpha = clamp(toast.life / 0.5, 0, 1);
      const y = VIEW_H - 132 - i * 28;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(8,10,18,0.75)';
      const width = ctx.measureText(toast.text).width + 28;
      roundRect(ctx, VIEW_W - 24 - width, y - 20, width, 26, 5);
      ctx.fill();
      ctx.fillStyle = toast.color;
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText(toast.text, VIEW_W - 38, y - 2);
    });
    ctx.globalAlpha = 1;
  }

  drawBanner(game) {
    if (!game.banner || game.banner.life <= 0) return;
    const ctx = game.ctx;
    const { text, sub, life } = game.banner;
    const alpha = clamp(life / 0.6, 0, 1) * clamp((3.2 - life) * 2, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    const y = 300;
    const grad = ctx.createLinearGradient(0, y - 60, 0, y + 60);
    grad.addColorStop(0, 'rgba(10,13,22,0)');
    grad.addColorStop(0.5, 'rgba(10,13,22,0.82)');
    grad.addColorStop(1, 'rgba(10,13,22,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y - 64, VIEW_W, 128);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 34px ' + FONT;
    drawSpaced(ctx, text, VIEW_W / 2, y, 5, 'bold 34px ' + FONT);
    ctx.fillStyle = COLORS.cream;
    ctx.font = '15px ' + FONT;
    ctx.fillText(sub, VIEW_W / 2, y + 32);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // ------------------------------------------------------------------- log

  drawLog(game) {
    const ctx = game.ctx;
    ctx.fillStyle = 'rgba(4,6,12,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const x = 176;
    const y = 70;
    const w = 928;
    const h = 580;
    ctx.fillStyle = 'rgba(14,18,30,0.96)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 17px ' + FONT;
    drawSpaced(ctx, 'THE DELVE LOG', x + 34, y + 44, 4, 'bold 17px ' + FONT);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '12px ' + FONT;
    ctx.fillText('one of each gem completes the delve · the last only forms on the mine floor', x + 34, y + 68);
    ctx.textAlign = 'right';
    ctx.fillText('E / ESC to close', x + w - 34, y + 44);

    GEMS.forEach((gem, i) => {
      const rowY = y + 92 + i * 62;
      const count = game.gemCounts[gem.key] ?? 0;
      ctx.fillStyle = count > 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)';
      roundRect(ctx, x + 28, rowY, w - 56, 52, 6);
      ctx.fill();
      if (count > 0) {
        ctx.strokeStyle = hexAlpha(gem.colors[0], 0.4);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const icon = this.art.gemIcon(gem.key, 36);
      ctx.globalAlpha = count > 0 ? 1 : 0.25;
      if (icon) ctx.drawImage(icon, x + 42, rowY + 8);
      ctx.globalAlpha = 1;

      ctx.textAlign = 'left';
      ctx.fillStyle = count > 0 ? COLORS.cream : 'rgba(243,232,207,0.4)';
      ctx.font = 'bold 18px ' + FONT;
      ctx.fillText(gem.name, x + 94, rowY + 24);
      ctx.fillStyle = COLORS.dim;
      ctx.font = '11px ' + FONT;
      ctx.fillText(gem.hint, x + 94, rowY + 42);

      ctx.textAlign = 'right';
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillStyle = count > 0 ? gem.colors[1] : 'rgba(255,255,255,0.18)';
      ctx.fillText(count > 0 ? `×${count}` : '—', x + w - 190, rowY + 32);
      ctx.font = 'bold 12px ' + FONT;
      ctx.fillStyle = count > 0 ? COLORS.green : 'rgba(255,255,255,0.25)';
      ctx.fillText(count > 0 ? 'LOGGED' : 'UNFOUND', x + w - 60, rowY + 32);
      ctx.fillStyle = COLORS.dim;
      ctx.textAlign = 'right';
      ctx.font = '10px ' + FONT;
      ctx.fillText(`${gem.value} value`, x + w - 60, rowY + 46);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x + 28, y + h - 62, w - 56, 1);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillText(`GEMS ${game.foundCount}/7`, x + 34, y + h - 30);
    ctx.fillStyle = COLORS.cream;
    ctx.fillText(`VEIN VALUE ${game.score}`, x + 190, y + h - 30);
    ctx.fillText(`DEEPEST ${game.bestDepth} m`, x + 390, y + h - 30);
    ctx.fillText(`DAYS ${game.day}`, x + 580, y + h - 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`mined ${game.stats.mined} · placed ${game.stats.placed}`, x + w - 34, y + h - 30);
  }

  drawPause(game) {
    const ctx = game.ctx;
    ctx.fillStyle = 'rgba(4,6,12,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    drawSpaced(ctx, 'PAUSED', VIEW_W / 2, 340, 6, 'bold 40px ' + FONT);
    ctx.fillStyle = COLORS.cream;
    ctx.font = '14px ' + FONT;
    ctx.fillText('P to resume · the deep waits', VIEW_W / 2, 380);
    ctx.textAlign = 'left';
  }

  drawDead(game) {
    const ctx = game.ctx;
    ctx.fillStyle = 'rgba(30,4,8,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(8,8,14,0.88)';
    roundRect(ctx, VIEW_W / 2 - 300, 210, 600, 330, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,90,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a8a';
    drawSpaced(ctx, 'THE DEEP CLAIMS YOU', VIEW_W / 2, 288, 4, 'bold 32px ' + FONT);
    ctx.fillStyle = COLORS.cream;
    ctx.font = '15px ' + FONT;
    ctx.fillText(game.deathCause || 'The dark does not give back what it takes.', VIEW_W / 2, 330);
    statsBlock(ctx, game, 372);
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(game.time * 2.4));
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('PRESS R  ·  OR CLICK  ·  TO DIVE AGAIN', VIEW_W / 2, 494);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawWin(game) {
    const ctx = game.ctx;
    ctx.fillStyle = 'rgba(4,26,18,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(8,12,16,0.92)';
    roundRect(ctx, VIEW_W / 2 - 330, 180, 660, 380, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(57,255,158,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    const pulse = 1 + Math.sin(game.time * 2.2) * 0.03;
    ctx.save();
    ctx.translate(VIEW_W / 2, 262);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#39ff9e';
    drawSpaced(ctx, 'DELVE COMPLETE', 0, 0, 5, 'bold 38px ' + FONT);
    ctx.restore();
    ctx.fillStyle = COLORS.cream;
    ctx.font = '15px ' + FONT;
    ctx.fillText('The Void Emerald is yours — every seam in the mine is logged.', VIEW_W / 2, 306);
    statsBlock(ctx, game, 350);
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('PRESS R  ·  DIVE A NEW MINE', VIEW_W / 2, 500);
    ctx.textAlign = 'left';
  }
}

function statsBlock(ctx, game, top) {
  const rows = [
    ['GEMS', `${game.foundCount}/7`],
    ['VEIN VALUE', `${game.score}`],
    ['DEEPEST', `${game.bestDepth} m`],
    ['DAYS', `${game.day}`],
  ];
  rows.forEach((row, i) => {
    const x = VIEW_W / 2 - 220 + (i % 2) * 240;
    const y = top + Math.floor(i / 2) * 58;
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.dim;
    ctx.font = '10px ' + FONT;
    ctx.fillText(row[0], x, y);
    ctx.fillStyle = COLORS.cream;
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText(row[1], x, y + 28);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawSpaced(ctx, text, x, y, spacing, font, align = 'center') {
  if (font) ctx.font = font;
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cursor = align === 'left' ? x : x - total / 2;
  const previous = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cursor, y);
    cursor += widths[i] + spacing;
  });
  ctx.textAlign = previous;
}

function hexAlpha(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
