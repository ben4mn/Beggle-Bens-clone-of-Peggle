const Renderer = {
  canvas: null,
  ctx: null,
  alpha: 1, // interpolation alpha

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  },

  clear() {
    const ctx = this.ctx;
    // Gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, GAME_H);
    grad.addColorStop(0, '#0a0a2e');
    grad.addColorStop(0.5, '#1a1a4e');
    grad.addColorStop(1, '#0a0a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
  },

  drawPegs(pegs, time) {
    const ctx = this.ctx;
    for (let i = 0; i < pegs.length; i++) {
      const peg = pegs[i];
      if (peg.removed) continue;

      ctx.save();
      ctx.translate(peg.pos.x, peg.pos.y);

      if (peg.scale !== 1) {
        ctx.scale(peg.scale, peg.scale);
      }

      const color = peg.getColor();
      ctx.fillStyle = color;

      // Glow for lit pegs
      if (peg.lit) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 12 + Math.sin(time * 8) * 4;
      }

      if (peg.shape === 'brick') {
        if (peg.angle) ctx.rotate(peg.angle);
        ctx.fillRect(-peg.brickW / 2, -peg.brickH / 2, peg.brickW, peg.brickH);
        // Border
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-peg.brickW / 2, -peg.brickH / 2, peg.brickW, peg.brickH);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, peg.radius, 0, Math.PI * 2);
        ctx.fill();
        // Highlight
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(-peg.radius * 0.3, -peg.radius * 0.3, peg.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.restore();
    }
  },

  drawBalls(balls) {
    const ctx = this.ctx;
    for (const ball of balls) {
      if (!ball.active) continue;
      const pos = ball.getInterpolatedPos(this.alpha);

      // Trail
      if (ball.trail.length > 1) {
        ctx.strokeStyle = ball.fireball ? 'rgba(255,100,0,0.3)' : 'rgba(150,180,255,0.3)';
        ctx.lineWidth = ball.radius * 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
        for (let i = 1; i < ball.trail.length; i++) {
          ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
        }
        ctx.stroke();
      }

      // Ball body
      ctx.save();
      if (ball.fireball) {
        ctx.shadowColor = '#ff6600';
        ctx.shadowBlur = 15;
        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, ball.radius);
        grad.addColorStop(0, '#ffff00');
        grad.addColorStop(0.5, '#ff8800');
        grad.addColorStop(1, '#ff4400');
        ctx.fillStyle = grad;
      } else {
        ctx.shadowColor = '#aaccff';
        ctx.shadowBlur = 8;
        const grad = ctx.createRadialGradient(
          pos.x - ball.radius * 0.3, pos.y - ball.radius * 0.3, 0,
          pos.x, pos.y, ball.radius
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.5, '#aaccff');
        grad.addColorStop(1, '#4466aa');
        ctx.fillStyle = grad;
      }

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  },

  drawLauncher(launcher) {
    const ctx = this.ctx;
    const dir = launcher.getFireDirection();

    // Launcher body
    ctx.save();
    ctx.translate(launcher.x, launcher.y);

    // Base
    ctx.fillStyle = '#556';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    // Barrel - atan2(-x, y) because canvas rotate transforms (0,1) to (-sinθ, cosθ)
    ctx.rotate(Math.atan2(-dir.x, dir.y));
    ctx.fillStyle = '#889';
    ctx.fillRect(-5, 0, 10, 28);
    ctx.fillStyle = '#aab';
    ctx.fillRect(-3, 0, 6, 25);

    ctx.restore();
  },

  drawGuideLine(launcher, pegs) {
    const ctx = this.ctx;
    const bounces = launcher.superGuide ? launcher.superGuideBounces : 1;
    const pts = launcher.computeTrajectory(pegs, bounces);

    if (pts.length < 2) return;

    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = launcher.superGuide ? 'rgba(100,255,150,0.6)' : 'rgba(200,200,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    const maxLen = launcher.superGuide ? pts.length : Math.min(pts.length, 60);
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < maxLen; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  },

  drawBucket(bucket, time) {
    const ctx = this.ctx;

    if (bucket.extremeFever) {
      // Draw scoring slots
      const slotW = GAME_W / 5;
      const labels = ['10K', '50K', '100K', '50K', '10K'];
      const colors = ['#44aa44', '#4488ff', '#ff44ff', '#4488ff', '#44aa44'];

      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = colors[i];
        ctx.globalAlpha = 0.3;
        ctx.fillRect(i * slotW, GAME_H - 30, slotW, 30);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 2;
        ctx.strokeRect(i * slotW, GAME_H - 30, slotW, 30);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], i * slotW + slotW / 2, GAME_H - 10);
      }
      return;
    }

    // Normal bucket
    ctx.fillStyle = '#667';
    const bx = bucket.x - bucket.width / 2;
    const by = bucket.y - 5;

    // Bucket shape (trapezoid)
    ctx.beginPath();
    ctx.moveTo(bx - 4, by);
    ctx.lineTo(bx + bucket.width + 4, by);
    ctx.lineTo(bx + bucket.width - 2, by + bucket.height);
    ctx.lineTo(bx + 2, by + bucket.height);
    ctx.closePath();
    ctx.fillStyle = '#556';
    ctx.fill();
    ctx.strokeStyle = '#99a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner glow
    ctx.fillStyle = 'rgba(100,200,255,0.15)';
    ctx.fillRect(bx + 4, by + 3, bucket.width - 8, bucket.height - 6);
  },

  drawRainbowOverlay(time) {
    const ctx = this.ctx;
    const hue = (time * 60) % 360;
    ctx.fillStyle = `hsla(${hue}, 80%, 50%, 0.08)`;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
  },

  drawWalls() {
    const ctx = this.ctx;
    // Subtle side walls
    const wallGrad = ctx.createLinearGradient(0, 0, 8, 0);
    wallGrad.addColorStop(0, 'rgba(100,120,200,0.3)');
    wallGrad.addColorStop(1, 'rgba(100,120,200,0)');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 8, GAME_H);

    const wallGrad2 = ctx.createLinearGradient(GAME_W, 0, GAME_W - 8, 0);
    wallGrad2.addColorStop(0, 'rgba(100,120,200,0.3)');
    wallGrad2.addColorStop(1, 'rgba(100,120,200,0)');
    ctx.fillStyle = wallGrad2;
    ctx.fillRect(GAME_W - 8, 0, 8, GAME_H);
  }
};
