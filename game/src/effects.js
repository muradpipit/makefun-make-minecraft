// Small visual feedback: rock chips, gem sparks, ember motes, floating score text and the screen
// shake that goes with a hit. Particles are plain objects in tile space; the renderer paints them.
export function createEffects() {
  const particles = [];
  const floaters = [];

  function burst(x, y, color, count, spread = 2.2, life = 0.6) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * spread;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 2 + Math.random() * 3.5,
        color,
        life: life * (0.6 + Math.random() * 0.7),
        max: life,
        gravity: 12,
        glow: false,
      });
    }
  }

  function sparkle(x, y, color, count = 10) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.6;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 1.5 + Math.random() * 2.5,
        color,
        life: 0.7 + Math.random() * 0.7,
        max: 1.4,
        gravity: -0.4,
        glow: true,
      });
    }
  }

  function text(x, y, label, color = '#ffffff') {
    floaters.push({ x, y, label, color, life: 1.4, max: 1.4 });
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = floaters.length - 1; i >= 0; i -= 1) {
      const f = floaters[i];
      f.life -= dt;
      f.y -= dt * 1.4;
      if (f.life <= 0) floaters.splice(i, 1);
    }
  }

  return { particles, floaters, burst, sparkle, text, update, clear() { particles.length = 0; floaters.length = 0; } };
}
