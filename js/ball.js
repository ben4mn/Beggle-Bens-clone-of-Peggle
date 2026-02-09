class Ball {
  constructor(x, y, vx, vy) {
    this.pos = new Vec2(x, y);
    this.vel = new Vec2(vx, vy);
    this.radius = BALL_RADIUS;
    this.active = true;
    this.fireball = false;
    this.fireballTimer = 0;
    this.trail = []; // recent positions for trail effect
    this.maxTrail = 12;
    this.prevPos = new Vec2(x, y); // for interpolation
  }

  update(dt) {
    this.prevPos = this.pos.clone();
    // Trail
    this.trail.push(this.pos.clone());
    if (this.trail.length > this.maxTrail) this.trail.shift();

    if (this.fireball) {
      this.radius = BALL_RADIUS * FIREBALL_SCALE;
      this.fireballTimer -= dt;
      if (this.fireballTimer <= 0) {
        this.fireball = false;
        this.radius = BALL_RADIUS;
      }
    }
  }

  isOffScreen() {
    return this.pos.y - this.radius > GAME_H + 20;
  }

  getInterpolatedPos(alpha) {
    return new Vec2(
      lerp(this.prevPos.x, this.pos.x, alpha),
      lerp(this.prevPos.y, this.pos.y, alpha)
    );
  }
}
