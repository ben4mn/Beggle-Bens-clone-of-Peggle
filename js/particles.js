class Particle {
  constructor() {
    this.active = false;
    this.x = 0; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.life = 0; this.maxLife = 1;
    this.size = 3;
    this.color = '#fff';
    this.type = 'spark'; // spark, popup, trail
    this.text = '';
    this.gravity = 0;
    this.alpha = 1;
  }

  reset(x, y, vx, vy, life, size, color, type, text) {
    this.active = true;
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.size = size;
    this.color = color;
    this.type = type || 'spark';
    this.text = text || '';
    this.gravity = type === 'popup' ? -40 : 100;
    this.alpha = 1;
  }

  update(dt) {
    if (!this.active) return;
    this.life -= dt;
    if (this.life <= 0) { this.active = false; return; }

    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.alpha = clamp(this.life / this.maxLife, 0, 1);
  }
}

class ParticleSystem {
  constructor(poolSize = 500) {
    this.pool = [];
    for (let i = 0; i < poolSize; i++) {
      this.pool.push(new Particle());
    }
  }

  _get() {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    return null; // pool exhausted
  }

  update(dt) {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].update(dt);
    }
  }

  spawnHit(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const p = this._get();
      if (!p) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 80;
      p.reset(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
              0.4 + Math.random() * 0.3, 2 + Math.random() * 3, color, 'spark');
    }
  }

  spawnScorePopup(x, y, score) {
    const p = this._get();
    if (!p) return;
    p.reset(x, y - 10, 0, -30, 1.0, 14, '#fff', 'popup', score.toString());
  }

  spawnExplosion(x, y) {
    for (let i = 0; i < 24; i++) {
      const p = this._get();
      if (!p) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 150;
      const hue = Math.floor(Math.random() * 360);
      p.reset(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
              0.6 + Math.random() * 0.4, 3 + Math.random() * 4, `hsl(${hue},100%,60%)`, 'spark');
    }
  }

  spawnTrail(x, y, color) {
    const p = this._get();
    if (!p) return;
    p.reset(x, y, rand(-10, 10), rand(-10, 10), 0.2, 2 + Math.random() * 2, color, 'spark');
  }

  spawnFireTrail(x, y) {
    for (let i = 0; i < 3; i++) {
      const p = this._get();
      if (!p) return;
      const hue = 20 + Math.random() * 30;
      p.reset(x + rand(-4, 4), y + rand(-4, 4),
              rand(-30, 30), rand(-50, -10),
              0.3 + Math.random() * 0.2, 3 + Math.random() * 4,
              `hsl(${hue},100%,50%)`, 'spark');
    }
  }

  spawnRemoval(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const p = this._get();
      if (!p) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 60;
      p.reset(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
              0.5 + Math.random() * 0.3, 2 + Math.random() * 3, color, 'spark');
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      ctx.globalAlpha = p.alpha;

      if (p.type === 'popup') {
        ctx.fillStyle = p.color;
        ctx.font = `bold ${p.size}px 'Segoe UI', Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(p.text, p.x, p.y);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
