// ── Vec2 ──
class Vec2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  add(v)   { return new Vec2(this.x + v.x, this.y + v.y); }
  sub(v)   { return new Vec2(this.x - v.x, this.y - v.y); }
  scale(s) { return new Vec2(this.x * s, this.y * s); }
  len()    { return Math.sqrt(this.x * this.x + this.y * this.y); }
  lenSq()  { return this.x * this.x + this.y * this.y; }
  norm()   { const l = this.len(); return l > 0 ? this.scale(1 / l) : new Vec2(); }
  dot(v)   { return this.x * v.x + this.y * v.y; }
  reflect(n) { return this.sub(n.scale(2 * this.dot(n))); }
  clone()  { return new Vec2(this.x, this.y); }
  rotate(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Vec2(this.x * c - this.y * s, this.x * s + this.y * c);
  }
}

// ── Utilities ──
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
function randInt(lo, hi) { return Math.floor(rand(lo, hi + 1)); }

// Easing
const ease = {
  inOut(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; },
  out(t) { return t * (2 - t); },
  inQuad(t) { return t * t; },
  outBounce(t) {
    if (t < 1/2.75) return 7.5625*t*t;
    if (t < 2/2.75) return 7.5625*(t-=1.5/2.75)*t+.75;
    if (t < 2.5/2.75) return 7.5625*(t-=2.25/2.75)*t+.9375;
    return 7.5625*(t-=2.625/2.75)*t+.984375;
  }
};

// Seeded RNG (mulberry32)
function seededRNG(seed) {
  let s = seed | 0;
  return function() {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Poisson disc sampling for procedural peg placement
function poissonDisc(width, height, minDist, rng, maxAttempts = 30) {
  const cellSize = minDist / Math.SQRT2;
  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const grid = new Array(cols * rows).fill(null);
  const points = [];
  const active = [];

  function gridIdx(x, y) {
    return Math.floor(x / cellSize) + Math.floor(y / cellSize) * cols;
  }

  // Seed point
  const p0 = new Vec2(width / 2, height / 2);
  points.push(p0);
  active.push(p0);
  grid[gridIdx(p0.x, p0.y)] = p0;

  while (active.length > 0) {
    const idx = Math.floor(rng() * active.length);
    const pt = active[idx];
    let found = false;

    for (let i = 0; i < maxAttempts; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = minDist + rng() * minDist;
      const nx = pt.x + Math.cos(angle) * dist;
      const ny = pt.y + Math.sin(angle) * dist;

      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;

      const ci = Math.floor(nx / cellSize);
      const ri = Math.floor(ny / cellSize);
      let tooClose = false;

      for (let di = -2; di <= 2 && !tooClose; di++) {
        for (let dj = -2; dj <= 2 && !tooClose; dj++) {
          const ni = ci + di, nj = ri + dj;
          if (ni < 0 || ni >= cols || nj < 0 || nj >= rows) continue;
          const neighbor = grid[ni + nj * cols];
          if (neighbor) {
            const dx = neighbor.x - nx, dy = neighbor.y - ny;
            if (dx * dx + dy * dy < minDist * minDist) tooClose = true;
          }
        }
      }

      if (!tooClose) {
        const np = new Vec2(nx, ny);
        points.push(np);
        active.push(np);
        grid[ci + ri * cols] = np;
        found = true;
        break;
      }
    }

    if (!found) active.splice(idx, 1);
  }

  return points;
}

// roundRect polyfill for older browsers
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    const [tl, tr, br, bl] = r;
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
  };
}

// Constants
const GAME_W = 800;
const GAME_H = 600;
const GRAVITY = 500;
const BALL_SPEED = 600;
const BALL_RADIUS = 6;
const PEG_RADIUS = 10;
const BRICK_W = 22;
const BRICK_H = 8;
const RESTITUTION_PEG = 0.7;
const RESTITUTION_WALL = 0.8;
const BUCKET_W = 140;
const BUCKET_SPEED = 100;
const BLAST_RADIUS = 80;
const FIREBALL_SCALE = 1.3;
