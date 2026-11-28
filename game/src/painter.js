// Draws the mine's visible slice: backdrop, tiles, lamp light, gems, dust, and
// the delver with a pick. The HUD lives in panel.js.

import {
  TILE, VIEW_W, VIEW_H, PHYS, BLOCKS, GEM_BY_ID, COLS, metersAt, bandFor,
} from './tuning.js';
import { clamp } from './rngx.js';

const DEEP_TINT = [
  { at: 0, top: '#171c26', bottom: '#0d1016' },
  { at: 40, top: '#141722', bottom: '#0b0d13' },
  { at: 110, top: '#101420', bottom: '#090b11' },
  { at: 220, top: '#0c1018', bottom: '#07080d' },
];

export class Painter {
  constructor(canvas, tiles, cracks, halo, cave) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tiles = tiles;
    this.cracks = cracks;
    this.halo = halo;
    this.cave = this.ctx.createPattern(cave, 'repeat');
  }

  backdrop(meters, cam) {
    const ctx = this.ctx;
    let base = DEEP_TINT[0];
    for (const band of DEEP_TINT) if (meters >= band.at) base = band;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, base.top);
    g.addColorStop(1, base.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Faint strata behind the blocks, drifting slower than the world.
    ctx.save();
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 7; i += 1) {
      const y = (i * 190 - (cam.y * 0.18) % 190 + 190 * 7) % (190 * 7) - 120;
      ctx.fillStyle = i % 2 ? '#1c2231' : '#151a26';
      ctx.beginPath();
      ctx.ellipse(150 + ((i * 431 + cam.x * 0.12) % 1400) - 60, y, 330, 70, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  sky(cam) {
    const surface = (4 + 3) * TILE;
    const top = -cam.y;
    if (top > surface) return;
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, -cam.y, 0, surface - cam.y);
    g.addColorStop(0, '#101a2c');
    g.addColorStop(0.65, '#1c2233');
    g.addColorStop(1, '#3b3140');
    ctx.fillStyle = g;
    ctx.fillRect(0, Math.max(0, -cam.y), VIEW_W, Math.min(surface - cam.y, VIEW_H) - Math.max(0, -cam.y));
    ctx.fillStyle = 'rgba(255,240,205,0.8)';
    for (let i = 0; i < 34; i += 1) {
      const x = (i * 397) % VIEW_W;
      const y = ((i * 233) % 200) - cam.y * 0.2;
      if (y < surface - cam.y) ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  draw(session) {
    const ctx = this.ctx;
    const cam = session.cam;
    const meters = metersAt(session.delver.row);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.backdrop(meters, cam);
    this.sky(cam);

    const shakeX = (Math.random() - 0.5) * session.shake * 18;
    const shakeY = (Math.random() - 0.5) * session.shake * 18;
    ctx.save();
    ctx.translate(Math.round(-cam.x + shakeX), Math.round(-cam.y + shakeY));
    ctx.fillStyle = this.cave;
    ctx.fillRect(cam.x - 40, cam.y - 40, VIEW_W + 80, VIEW_H + 80);

    this.tilesInView(session);
    this.glints(session);
    this.aim(session);
    this.delver(session);
    this.dust(session);
    this.floating(session);
    ctx.restore();

    this.light(session, cam);
    this.vignette();
    if (session.dawnGlow > 0) {
      ctx.fillStyle = `rgba(255,232,170,${session.dawnGlow * 0.12})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (session.flash > 0) {
      ctx.fillStyle = `rgba(180,30,40,${session.flash * 0.22})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  tilesInView(session) {
    const ctx = this.ctx;
    const cam = session.cam;
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
    const x1 = Math.min(session.mine.cols - 1, Math.ceil((cam.x + VIEW_W) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const y1 = Math.min(session.mine.rows - 1, Math.ceil((cam.y + VIEW_H) / TILE) + 1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = session.mine.get(x, y);
        if (id === 0) continue;
        const tile = this.tiles.get(id);
        if (tile) ctx.drawImage(tile, x * TILE, y * TILE);
      }
    }
    const cut = session.cut;
    if (cut.x >= 0 && cut.t > 0) {
      const def = BLOCKS[session.mine.get(cut.x, cut.y)];
      if (def.cut && Number.isFinite(def.cut)) {
        const stage = Math.min(3, Math.floor((cut.t / def.cut) * 4));
        ctx.drawImage(this.cracks[stage], cut.x * TILE, cut.y * TILE);
      }
    }
  }

  glints(session) {
    const ctx = this.ctx;
    const cam = session.cam;
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
    const x1 = Math.min(session.mine.cols - 1, Math.ceil((cam.x + VIEW_W) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const y1 = Math.min(session.mine.rows - 1, Math.ceil((cam.y + VIEW_H) / TILE) + 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const gem = GEM_BY_ID.get(session.mine.get(x, y));
        if (!gem) continue;
        const pulse = 0.22 + 0.12 * Math.sin(session.time * 2.2 + x * 1.7 + y * 0.9);
        ctx.globalAlpha = gem.key === 'voidemerald' ? pulse * 2 : pulse;
        const size = gem.key === 'voidemerald' ? 92 : 62;
        ctx.drawImage(this.halo, (x + 0.5) * TILE - size / 2, (y + 0.5) * TILE - size / 2, size, size);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  aim(session) {
    if (session.aim.x < 0) return;
    const ctx = this.ctx;
    const { x, y, valid, reach } = session.aim;
    ctx.lineWidth = 2;
    ctx.strokeStyle = valid ? 'rgba(255,236,190,0.85)' : reach ? 'rgba(255,120,110,0.5)' : 'rgba(255,255,255,0.18)';
    ctx.setLineDash(valid ? [] : [4, 4]);
    ctx.strokeRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
    ctx.setLineDash([]);
  }

  delver(session) {
    const ctx = this.ctx;
    const d = session.delver;
    const bob = d.onGround ? Math.sin(d.step * 3.2) * 1.2 : 0;
    ctx.save();
    ctx.translate(d.x + d.w / 2, d.y + d.h / 2 + bob);
    ctx.scale(d.facing, 1);

    // Lamp glow behind the figure.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 + 0.08 * Math.sin(session.time * 3);
    ctx.drawImage(this.halo, -78, -78, 156, 156);
    ctx.restore();

    const hurtBlink = d.invuln > 0 && Math.floor(d.invuln * 20) % 2 === 0;
    // Boots and legs.
    ctx.fillStyle = '#2b2a33';
    ctx.fillRect(-7, 8, 5, 8);
    ctx.fillRect(2, 8, 5, 8);
    // Cloak.
    ctx.fillStyle = hurtBlink ? '#b8494a' : '#2f5560';
    ctx.beginPath();
    ctx.moveTo(-9, -7);
    ctx.lineTo(8, -7);
    ctx.lineTo(10, 9);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hurtBlink ? '#d46461' : '#3d6f7a';
    ctx.fillRect(-9, -7, 6, 13);
    // Belt and pouch.
    ctx.fillStyle = '#1e2a2e';
    ctx.fillRect(-9, 1, 19, 3);
    ctx.fillStyle = '#c49a55';
    ctx.fillRect(4, 1, 4, 3);
    // Head under a hood.
    ctx.fillStyle = '#e0b48a';
    ctx.beginPath();
    ctx.arc(0, -13, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hurtBlink ? '#d46461' : '#24444c';
    ctx.beginPath();
    ctx.arc(0, -14, 8, Math.PI, 0);
    ctx.lineTo(8, -10);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    // Eye and a hanging lamp.
    ctx.fillStyle = '#101317';
    ctx.fillRect(3, -14, 2, 2);
    ctx.fillStyle = '#ffdb8a';
    ctx.fillRect(-2, -9, 3, 6);
    ctx.fillStyle = 'rgba(255,219,138,0.35)';
    ctx.fillRect(-3, -10, 5, 8);

    // Pick.
    const swing = session.cut.x >= 0 ? Math.sin(session.time * 22) * 0.5 : -0.35;
    ctx.save();
    ctx.translate(8, -2);
    ctx.rotate(swing);
    ctx.strokeStyle = '#9c7a4c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(13, -9);
    ctx.stroke();
    ctx.strokeStyle = '#c8d2dc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(9, -12);
    ctx.lineTo(17, -6);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  dust(session) {
    const ctx = this.ctx;
    for (const p of session.particles) {
      const alpha = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  floating(session) {
    const ctx = this.ctx;
    ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    for (const f of session.floaters) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = 'rgba(8,10,14,0.7)';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  light(session, cam) {
    const ctx = this.ctx;
    const meters = metersAt(session.delver.row);
    const darkness = clamp(0.05 + meters / 900, 0.05, 0.4);
    const lx = session.delver.cx - cam.x;
    const ly = session.delver.cy - cam.y;
    const g = ctx.createRadialGradient(lx, ly, 40, lx, ly, 560);
    g.addColorStop(0, `rgba(4,6,10,0)`);
    g.addColorStop(0.5, `rgba(4,6,10,${darkness * 0.4})`);
    g.addColorStop(1, `rgba(4,6,10,${darkness * 1.05})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const warm = ctx.createRadialGradient(lx, ly - 4, 4, lx, ly - 4, 240);
    warm.addColorStop(0, 'rgba(255,206,130,0.2)');
    warm.addColorStop(1, 'rgba(255,206,130,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
    void bandFor;
    void COLS;
    void PHYS;
  }

  vignette() {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.84);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
