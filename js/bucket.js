class Bucket {
  constructor() {
    this.width = BUCKET_W;
    this.height = 20;
    this.y = GAME_H - 18;
    this.extremeFever = false;

    // Sinusoidal movement
    this.t = 0;           // 0→1 parameter for cosine easing
    this.tSpeed = 0.45;   // full sweep in ~2.2s
    this.leftEdge = this.width / 2 + 10;
    this.rightEdge = GAME_W - this.width / 2 - 10;
    this.x = (this.leftEdge + this.rightEdge) / 2;

    // Extreme Fever slots
    this.slots = [
      { value: 10000,  width: 0 },
      { value: 50000,  width: 0 },
      { value: 100000, width: 0 },
      { value: 50000,  width: 0 },
      { value: 10000,  width: 0 }
    ];
    this.slotWidth = GAME_W / 5;
  }

  update(dt) {
    if (this.extremeFever) return; // slots are static

    this.t += this.tSpeed * dt;
    if (this.t >= 1) this.t -= 1;

    // Cosine easing: smooth deceleration at edges, peak speed in center
    this.x = this.leftEdge + (this.rightEdge - this.leftEdge) * (0.5 - 0.5 * Math.cos(Math.PI * 2 * this.t));
  }

  // Bounce ball off the side walls of the bucket
  checkSideBounce(ball) {
    if (this.extremeFever) return;

    const halfW = this.width / 2;
    const bucketTop = this.y - this.height / 2;
    const bucketBottom = this.y + this.height / 2;

    // Only check when ball is near bucket height
    if (ball.pos.y + ball.radius < bucketTop - 5 || ball.pos.y - ball.radius > bucketBottom + 5) return;

    const leftWall = this.x - halfW;
    const rightWall = this.x + halfW;
    const wallThick = 4;

    // Left wall of bucket
    if (ball.pos.x + ball.radius > leftWall - wallThick && ball.pos.x + ball.radius < leftWall + wallThick + 2 &&
        ball.vel.x > 0) {
      ball.pos.x = leftWall - wallThick - ball.radius;
      ball.vel.x = -Math.abs(ball.vel.x) * RESTITUTION_WALL;
      return;
    }

    // Right wall of bucket
    if (ball.pos.x - ball.radius < rightWall + wallThick && ball.pos.x - ball.radius > rightWall - wallThick - 2 &&
        ball.vel.x < 0) {
      ball.pos.x = rightWall + wallThick + ball.radius;
      ball.vel.x = Math.abs(ball.vel.x) * RESTITUTION_WALL;
      return;
    }
  },

  checkCatch(ball) {
    if (this.extremeFever) {
      // Check which slot ball lands in
      if (ball.pos.y + ball.radius >= this.y - 5) {
        const slotIdx = clamp(Math.floor(ball.pos.x / this.slotWidth), 0, 4);
        return { caught: true, feverSlot: this.slots[slotIdx].value };
      }
      return { caught: false };
    }

    // Normal bucket catch
    const dx = Math.abs(ball.pos.x - this.x);
    const dy = ball.pos.y - this.y;
    if (dx < this.width / 2 && dy > -ball.radius && dy < this.height / 2) {
      return { caught: true, feverSlot: null };
    }
    return { caught: false };
  }

  setExtremeFever(enabled) {
    this.extremeFever = enabled;
  }
}
