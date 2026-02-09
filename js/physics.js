// ── Spatial Hash Grid ──
class SpatialGrid {
  constructor(cellSize, width, height) {
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    this.cells = new Array(this.cols * this.rows);
    this.clear();
  }

  clear() {
    for (let i = 0; i < this.cells.length; i++) this.cells[i] = [];
  }

  _key(x, y) {
    const c = clamp(Math.floor(x / this.cellSize), 0, this.cols - 1);
    const r = clamp(Math.floor(y / this.cellSize), 0, this.rows - 1);
    return c + r * this.cols;
  }

  insert(obj) {
    const k = this._key(obj.pos.x, obj.pos.y);
    this.cells[k].push(obj);
  }

  query(x, y, radius) {
    const results = [];
    const minC = clamp(Math.floor((x - radius) / this.cellSize), 0, this.cols - 1);
    const maxC = clamp(Math.floor((x + radius) / this.cellSize), 0, this.cols - 1);
    const minR = clamp(Math.floor((y - radius) / this.cellSize), 0, this.rows - 1);
    const maxR = clamp(Math.floor((y + radius) / this.cellSize), 0, this.rows - 1);
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const cell = this.cells[c + r * this.cols];
        for (let i = 0; i < cell.length; i++) results.push(cell[i]);
      }
    }
    return results;
  }
}

// ── Collision Detection ──
const Physics = {
  grid: null,

  init() {
    this.grid = new SpatialGrid(40, GAME_W, GAME_H);
  },

  rebuildGrid(pegs) {
    this.grid.clear();
    for (let i = 0; i < pegs.length; i++) {
      if (!pegs[i].removed) this.grid.insert(pegs[i]);
    }
  },

  // Circle vs circle peg
  circleVsCircle(ball, peg) {
    const dx = ball.pos.x - peg.pos.x;
    const dy = ball.pos.y - peg.pos.y;
    const distSq = dx * dx + dy * dy;
    const minDist = ball.radius + peg.radius;
    if (distSq >= minDist * minDist) return null;

    const dist = Math.sqrt(distSq);
    const overlap = minDist - dist;
    const nx = dist > 0 ? dx / dist : 0;
    const ny = dist > 0 ? dy / dist : 1;

    return { nx, ny, overlap, contactX: peg.pos.x + nx * peg.radius, contactY: peg.pos.y + ny * peg.radius };
  },

  // Circle vs axis-aligned rectangle (brick peg)
  circleVsRect(ball, peg) {
    const hw = peg.brickW / 2;
    const hh = peg.brickH / 2;

    // Rotate ball position into peg's local space if peg has rotation
    let localX = ball.pos.x - peg.pos.x;
    let localY = ball.pos.y - peg.pos.y;
    if (peg.angle) {
      const c = Math.cos(-peg.angle), s = Math.sin(-peg.angle);
      const rx = localX * c - localY * s;
      const ry = localX * s + localY * c;
      localX = rx; localY = ry;
    }

    const closestX = clamp(localX, -hw, hw);
    const closestY = clamp(localY, -hh, hh);
    const dx = localX - closestX;
    const dy = localY - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= ball.radius * ball.radius) return null;

    const dist = Math.sqrt(distSq);
    let nx, ny;
    if (dist > 0) {
      nx = dx / dist; ny = dy / dist;
    } else {
      // Ball center inside rect - push out via shortest axis
      const ox = hw - Math.abs(localX);
      const oy = hh - Math.abs(localY);
      if (ox < oy) { nx = localX >= 0 ? 1 : -1; ny = 0; }
      else { nx = 0; ny = localY >= 0 ? 1 : -1; }
    }

    const overlap = ball.radius - dist;

    // Rotate normal back to world space
    let wnx = nx, wny = ny;
    if (peg.angle) {
      const c = Math.cos(peg.angle), s = Math.sin(peg.angle);
      wnx = nx * c - ny * s;
      wny = nx * s + ny * c;
    }

    // Rotate contact point back to world space
    let wcx = closestX, wcy = closestY;
    if (peg.angle) {
      const c = Math.cos(peg.angle), s = Math.sin(peg.angle);
      wcx = closestX * c - closestY * s;
      wcy = closestX * s + closestY * c;
    }

    return {
      nx: wnx, ny: wny, overlap,
      contactX: peg.pos.x + wcx, contactY: peg.pos.y + wcy
    };
  },

  // Resolve ball vs peg collision
  resolveCollision(ball, col) {
    // Push ball out of overlap
    ball.pos.x += col.nx * col.overlap;
    ball.pos.y += col.ny * col.overlap;

    // Reflect velocity
    const n = new Vec2(col.nx, col.ny);
    const reflected = ball.vel.reflect(n);
    ball.vel.x = reflected.x * RESTITUTION_PEG;
    ball.vel.y = reflected.y * RESTITUTION_PEG;
  },

  // Wall collisions
  wallBounce(ball) {
    // Left wall
    if (ball.pos.x - ball.radius < 0) {
      ball.pos.x = ball.radius;
      ball.vel.x = Math.abs(ball.vel.x) * RESTITUTION_WALL;
    }
    // Right wall
    if (ball.pos.x + ball.radius > GAME_W) {
      ball.pos.x = GAME_W - ball.radius;
      ball.vel.x = -Math.abs(ball.vel.x) * RESTITUTION_WALL;
    }
    // Top wall
    if (ball.pos.y - ball.radius < 0) {
      ball.pos.y = ball.radius;
      ball.vel.y = Math.abs(ball.vel.y) * RESTITUTION_WALL;
    }
  },

  // Check ball vs all pegs
  checkPegCollisions(ball, pegs, onHit) {
    const candidates = this.grid.query(ball.pos.x, ball.pos.y, ball.radius + PEG_RADIUS + BRICK_W);
    for (let i = 0; i < candidates.length; i++) {
      const peg = candidates[i];
      if (peg.removed) continue;
      if (peg.hitCooldown > 0) continue; // brief cooldown to prevent multi-resolve per frame

      let col;
      if (peg.shape === 'circle') {
        col = this.circleVsCircle(ball, peg);
      } else {
        col = this.circleVsRect(ball, peg);
      }

      if (col) {
        if (!ball.fireball) {
          this.resolveCollision(ball, col);
        }
        peg.hitCooldown = 0.05; // 50ms cooldown before same peg can bounce again
        if (!peg.hitThisTurn) {
          // First hit this turn — score it
          peg.hitThisTurn = true;
          peg.lit = true;
          if (onHit) onHit(peg, col);
        }
      }
    }
  },

  // Step ball physics
  step(ball, dt) {
    // Semi-implicit Euler
    ball.vel.y += GRAVITY * dt;
    ball.pos.x += ball.vel.x * dt;
    ball.pos.y += ball.vel.y * dt;
  }
};
