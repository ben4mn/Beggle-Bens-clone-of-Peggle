class Launcher {
  constructor() {
    this.x = GAME_W / 2;
    this.y = 30;
    this.angle = 0; // radians, 0 = straight down
    this.minAngle = -Math.PI * 0.42;
    this.maxAngle = Math.PI * 0.42;
    this.guideLength = 120;
    this.canFire = true;
    this.superGuide = false;
    this.superGuideBounces = 4;
  }

  aimAt(mouseX, mouseY) {
    const dx = mouseX - this.x;
    const dy = mouseY - this.y;
    this.angle = Math.atan2(dx, dy); // note: sin/cos order for down=0
    this.angle = clamp(this.angle, this.minAngle, this.maxAngle);
  }

  getFireDirection() {
    return new Vec2(Math.sin(this.angle), Math.cos(this.angle));
  }

  fire() {
    if (!this.canFire) return null;
    this.canFire = false;
    const dir = this.getFireDirection();
    return new Ball(
      this.x + dir.x * 20,
      this.y + dir.y * 20,
      dir.x * BALL_SPEED,
      dir.y * BALL_SPEED
    );
  }

  // Compute trajectory for guide line
  computeTrajectory(pegs, bounceCount) {
    const dir = this.getFireDirection();
    const points = [];
    let px = this.x + dir.x * 20;
    let py = this.y + dir.y * 20;
    let vx = dir.x * BALL_SPEED;
    let vy = dir.y * BALL_SPEED;
    const dt = 1 / 120;
    let bounces = 0;

    for (let step = 0; step < 600 && bounces <= bounceCount; step++) {
      points.push(new Vec2(px, py));
      vy += GRAVITY * dt;
      px += vx * dt;
      py += vy * dt;

      // Walls
      if (px - BALL_RADIUS < 0) { px = BALL_RADIUS; vx = Math.abs(vx) * RESTITUTION_WALL; bounces++; }
      if (px + BALL_RADIUS > GAME_W) { px = GAME_W - BALL_RADIUS; vx = -Math.abs(vx) * RESTITUTION_WALL; bounces++; }
      if (py - BALL_RADIUS < 0) { py = BALL_RADIUS; vy = Math.abs(vy) * RESTITUTION_WALL; bounces++; }

      // Peg collisions for super guide
      if (bounceCount > 1) {
        for (let i = 0; i < pegs.length; i++) {
          const peg = pegs[i];
          if (peg.removed) continue;
          if (peg.shape === 'circle') {
            const dx = px - peg.pos.x;
            const dy = py - peg.pos.y;
            const distSq = dx * dx + dy * dy;
            const minDist = BALL_RADIUS + peg.radius;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist, ny = dy / dist;
              px = peg.pos.x + nx * minDist;
              py = peg.pos.y + ny * minDist;
              const dot = vx * nx + vy * ny;
              vx = (vx - 2 * dot * nx) * RESTITUTION_PEG;
              vy = (vy - 2 * dot * ny) * RESTITUTION_PEG;
              bounces++;
              break;
            }
          }
        }
      }

      if (py > GAME_H) break;
    }
    return points;
  }
}
