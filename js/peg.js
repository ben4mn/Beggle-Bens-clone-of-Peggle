// Peg types
const PEG_BLUE   = 'blue';
const PEG_ORANGE = 'orange';
const PEG_GREEN  = 'green';
const PEG_PURPLE = 'purple';

// Peg colors
const PEG_COLORS = {
  blue:   { normal: '#2266cc', lit: '#55aaff' },
  orange: { normal: '#cc6600', lit: '#ffaa33' },
  green:  { normal: '#22aa44', lit: '#55ff77' },
  purple: { normal: '#8833cc', lit: '#bb66ff' }
};

class Peg {
  constructor(x, y, type = PEG_BLUE, shape = 'circle', angle = 0) {
    this.pos = new Vec2(x, y);
    this.type = type;
    this.shape = shape; // 'circle' or 'brick'
    this.angle = angle; // rotation for bricks
    this.radius = PEG_RADIUS;
    this.brickW = BRICK_W;
    this.brickH = BRICK_H;
    this.lit = false;
    this.hitThisTurn = false;
    this.hitCooldown = 0; // seconds until re-hittable
    this.removed = false;
    this.removeTimer = 0;
    this.removeDelay = 0; // staggered removal
    this.glowAmount = 0;
    this.scale = 1;
    this.removalParticlesSpawned = false;
  }

  getColor() {
    const c = PEG_COLORS[this.type];
    return this.lit ? c.lit : c.normal;
  }

  startRemoval(delay) {
    this.removeDelay = delay;
    this.removeTimer = 0;
  }

  updateRemoval(dt) {
    if (!this.lit || this.removed) return;
    if (this.removeDelay > 0) {
      this.removeDelay -= dt;
      return;
    }
    this.removeTimer += dt;
    this.scale = Math.max(0, 1 - this.removeTimer / 0.3);
    this.glowAmount = Math.sin(this.removeTimer * 15) * 0.5 + 0.5;
    if (this.removeTimer > 0.3) {
      this.removed = true;
    }
  }
}
