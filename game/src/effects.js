// Dust, sparks, floating pickups and screen shake: feedback for every swing,
// every gem and every hard landing.

import { TILE } from './config.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shakeTime = 0;
    this.shakePower = 0;
    this.moteTime = 0;
  }

  burst(px, py, colors, count = 10, opts = {}) {
    const { speed = 120, gravity = 520, size = 3, life = 0.7, spread = Math.PI * 2 } = opts;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * spread - spread / 2 - Math.PI / 2;
      const power = speed * (0.35 + Math.random() * 0.9);
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * power + (Math.random() - 0.5) * 60,
        vy: Math.sin(angle) * power,
        gravity,
        life: life * (0.6 + Math.random() * 0.8),
        max: life,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: size * (0.6 + Math.random() * 0.9),
        glow: Boolean(opts.glow),
      });
    }
  }

  floatText(px, py, text, color = '#ffe9a8') {
    this.texts.push({ x: px, y: py, text, color, life: 1.3, max: 1.3, vy: -34 });
  }

  shake(power) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, 0.22);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i -= 1) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.2, dt);
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.shakeTime === 0) this.shakePower *= Math.pow(0.001, dt);
    this.moteTime += dt;
  }

  shakeOffset() {
    if (this.shakePower < 0.2) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shakePower,
      y: (Math.random() - 0.5) * this.shakePower,
    };
  }

  draw(ctx, camera) {
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.max));
      ctx.globalAlpha = alpha;
      if (p.glow) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size, p.y - camera.y - p.size, p.size * 2, p.size * 2);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y - camera.y, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px ui-monospace, monospace';
    for (const t of this.texts) {
      const alpha = Math.max(0, Math.min(1, t.life / t.max));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillText(t.text, t.x + 1, t.y - camera.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y - camera.y);
    }
    ctx.globalAlpha = 1;
  }
}

export function dustAt(px, py, colors) {
  return {
    x: px + (Math.random() - 0.5) * TILE,
    y: py + (Math.random() - 0.5) * TILE,
    colors,
  };
}
