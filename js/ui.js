const UI = {
  fadeAlpha: 0,
  fadeTarget: 0,
  fadeSpeed: 3,
  notification: null,
  notificationTimer: 0,
  freeBallFlashTimer: 0,

  update(dt) {
    // Fade transition
    if (this.fadeAlpha < this.fadeTarget) {
      this.fadeAlpha = Math.min(this.fadeTarget, this.fadeAlpha + this.fadeSpeed * dt);
    } else if (this.fadeAlpha > this.fadeTarget) {
      this.fadeAlpha = Math.max(this.fadeTarget, this.fadeAlpha - this.fadeSpeed * dt);
    }

    if (this.notificationTimer > 0) {
      this.notificationTimer -= dt;
      if (this.notificationTimer <= 0) this.notification = null;
    }

    if (this.freeBallFlashTimer > 0) {
      this.freeBallFlashTimer -= dt;
    }
  },

  triggerFreeBallFlash() {
    this.freeBallFlashTimer = 1.5;
  },

  showNotification(text, duration = 2) {
    this.notification = text;
    this.notificationTimer = duration;
  },

  fadeIn() { this.fadeTarget = 1; this.fadeAlpha = 0; },
  fadeOut() { this.fadeTarget = 0; },

  drawTitleScreen(ctx, time) {
    ctx.fillStyle = '#0a0a2e';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    // Stars
    const rng = seededRNG(1234);
    for (let i = 0; i < 80; i++) {
      const sx = rng() * GAME_W;
      const sy = rng() * GAME_H;
      const brightness = 0.3 + Math.sin(time * 2 + i) * 0.2;
      ctx.fillStyle = `rgba(255,255,255,${brightness})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1 + rng(), 0, Math.PI * 2);
      ctx.fill();
    }

    // Title
    ctx.save();
    ctx.textAlign = 'center';

    // Glow
    ctx.shadowColor = '#ff8800';
    ctx.shadowBlur = 30 + Math.sin(time * 2) * 10;
    ctx.fillStyle = '#ff8800';
    ctx.font = 'bold 72px Arial';
    ctx.fillText('PEGGLE', GAME_W / 2, 200);

    ctx.shadowColor = '#ffcc44';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ffdd66';
    ctx.font = 'bold 72px Arial';
    ctx.fillText('PEGGLE', GAME_W / 2, 200);
    ctx.shadowBlur = 0;

    // Subtitle
    ctx.fillStyle = '#aabbcc';
    ctx.font = '18px Arial';
    ctx.fillText('A Canvas Clone', GAME_W / 2, 240);

    // Start prompt
    const promptAlpha = 0.5 + Math.sin(time * 3) * 0.5;
    ctx.fillStyle = `rgba(200,220,255,${promptAlpha})`;
    ctx.font = '22px Arial';
    ctx.fillText('Click to Start', GAME_W / 2, 380);

    // Mute hint
    ctx.fillStyle = 'rgba(150,150,180,0.6)';
    ctx.font = '13px Arial';
    ctx.fillText('Press M to toggle sound', GAME_W / 2, 560);

    ctx.restore();
  },

  drawLevelSelect(ctx, levels, time) {
    ctx.fillStyle = '#0a0a2e';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdd66';
    ctx.font = 'bold 36px Arial';
    ctx.fillText('Select Level', GAME_W / 2, 80);

    const cols = 3;
    const spacing = 160;
    const startX = (GAME_W - (Math.min(cols, levels.length) - 1) * spacing) / 2;
    const startY = 200;

    for (let i = 0; i < levels.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * spacing;
      const y = startY + row * 140;

      // Button
      const hover = Math.sin(time * 3 + i) * 3;
      ctx.fillStyle = '#223366';
      ctx.strokeStyle = '#5577aa';
      ctx.lineWidth = 2;
      const bw = 120, bh = 80;
      ctx.beginPath();
      ctx.roundRect(x - bw / 2, y - bh / 2 + hover, bw, bh, 8);
      ctx.fill();
      ctx.stroke();

      // Level number
      ctx.fillStyle = '#ffcc44';
      ctx.font = 'bold 28px Arial';
      ctx.fillText((i + 1).toString(), x, y + 5 + hover);

      // Level name
      ctx.fillStyle = '#99bbdd';
      ctx.font = '14px Arial';
      ctx.fillText(levels[i].name, x, y + 30 + hover);
    }

    return { startX, startY, spacing, cols };
  },

  drawPowerSelect(ctx, powers, time) {
    ctx.fillStyle = '#0a0a2e';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdd66';
    ctx.font = 'bold 36px Arial';
    ctx.fillText('Choose Power-Up', GAME_W / 2, 80);

    const spacing = 170;
    const startX = (GAME_W - (powers.length - 1) * spacing) / 2;
    const y = 280;

    for (let i = 0; i < powers.length; i++) {
      const x = startX + i * spacing;
      const hover = Math.sin(time * 2.5 + i * 1.5) * 4;

      // Card
      ctx.fillStyle = '#1a2244';
      ctx.strokeStyle = powers[i].color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 65, y - 80 + hover, 130, 160, 10);
      ctx.fill();
      ctx.stroke();

      // Icon circle
      ctx.fillStyle = powers[i].color;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(x, y - 30 + hover, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Power name
      ctx.fillStyle = powers[i].color;
      ctx.font = 'bold 14px Arial';
      ctx.fillText(powers[i].name, x, y + 20 + hover);

      // Description
      ctx.fillStyle = '#8899aa';
      ctx.font = '11px Arial';
      const words = powers[i].desc.split(' ');
      let line1 = '', line2 = '';
      for (const w of words) {
        if (line1.length < 20) line1 += (line1 ? ' ' : '') + w;
        else line2 += (line2 ? ' ' : '') + w;
      }
      ctx.fillText(line1, x, y + 42 + hover);
      if (line2) ctx.fillText(line2, x, y + 56 + hover);
    }

    return { startX, y, spacing };
  },

  drawFreeBallMeter(ctx, scoring) {
    const barX = GAME_W - 22;
    const barTop = 75;
    const barBottom = 425;
    const barH = barBottom - barTop;
    const barW = 14;
    const segments = 20;
    const segH = (barH - (segments - 1)) / segments; // 1px gap between segments

    const nextThreshold = scoring.getNextThreshold();
    const prevThreshold = scoring.getPrevThreshold();

    // Calculate fill
    let fill = 0;
    if (nextThreshold !== null) {
      const projected = scoring.getProjectedScore();
      const range = nextThreshold - prevThreshold;
      fill = range > 0 ? (projected - prevThreshold) / range : 0;
      fill = Math.max(0, Math.min(1, fill));
    } else {
      // All thresholds passed
      fill = 1;
    }

    // During flash, override fill to 1
    const flashing = this.freeBallFlashTimer > 0;
    const flashFill = flashing ? 1 : fill;
    const litSegments = Math.round(flashFill * segments);

    ctx.save();

    // Bar background
    ctx.fillStyle = '#0a0a1a';
    ctx.strokeStyle = '#334';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(barX - barW / 2 - 2, barTop - 2, barW + 4, barH + 4, 4);
    ctx.fill();
    ctx.stroke();

    // Segment colors: bottom=blue, then green, yellow, orange
    const segColors = [];
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1);
      if (t < 0.25) segColors.push('#2266cc');
      else if (t < 0.5) segColors.push('#22aa44');
      else if (t < 0.75) segColors.push('#ccaa22');
      else segColors.push('#cc6622');
    }

    // Draw segments (bottom to top: segment 0 = bottom)
    for (let i = 0; i < segments; i++) {
      const segIdx = segments - 1 - i; // draw from top, but index from bottom
      const y = barTop + i * (segH + 1);
      const isLit = segIdx < litSegments;

      if (isLit) {
        ctx.fillStyle = segColors[segIdx];
        if (flashing) {
          // Pulsing glow during flash
          const pulse = 0.7 + Math.sin(this.freeBallFlashTimer * 12) * 0.3;
          ctx.globalAlpha = pulse;
          ctx.shadowColor = segColors[segIdx];
          ctx.shadowBlur = 8;
        } else {
          ctx.shadowColor = segColors[segIdx];
          ctx.shadowBlur = 4;
        }
      } else {
        ctx.fillStyle = '#1a1a2e';
        ctx.shadowBlur = 0;
      }

      ctx.fillRect(barX - barW / 2, y, barW, segH);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    // Label: next threshold value above bar
    ctx.textAlign = 'center';
    if (flashing) {
      // "FREE BALL!" text pulses
      const pulse = 0.6 + Math.sin(this.freeBallFlashTimer * 10) * 0.4;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffdd44';
      ctx.font = 'bold 11px Arial';
      ctx.shadowColor = '#ffdd44';
      ctx.shadowBlur = 8;
      ctx.fillText('FREE', barX, barTop - 16);
      ctx.fillText('BALL!', barX, barTop - 5);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    } else if (nextThreshold !== null) {
      ctx.fillStyle = 'rgba(150,170,200,0.6)';
      ctx.font = '9px Arial';
      ctx.fillText(Math.floor(nextThreshold / 1000) + 'k', barX, barTop - 5);
    } else {
      ctx.fillStyle = 'rgba(150,170,200,0.4)';
      ctx.font = '9px Arial';
      ctx.fillText('MAX', barX, barTop - 5);
    }

    ctx.restore();
  },

  drawHUD(ctx, scoring, ballsRemaining, levelName) {
    ctx.save();
    ctx.textAlign = 'left';

    // Score
    ctx.fillStyle = '#ffdd66';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('Score: ' + scoring.score.toLocaleString(), 15, 22);

    // Balls remaining
    ctx.fillStyle = '#aaccff';
    ctx.font = '15px Arial';
    ctx.fillText('Balls: ' + ballsRemaining, 15, 44);

    // Orange pegs remaining
    const orangeLeft = scoring.totalOrange - scoring.orangeCleared;
    ctx.fillStyle = '#ffaa33';
    ctx.fillText('Orange: ' + orangeLeft + ' left', 15, 64);

    // Fever meter
    const feverLevel = scoring.getFeverLevel();
    const feverLabels = ['', 'FEVER x2', 'FEVER x3', 'FEVER x5', 'EXTREME x10'];
    if (feverLevel > 0) {
      ctx.fillStyle = feverLevel >= 3 ? '#ff4444' : '#ffaa00';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(feverLabels[feverLevel], GAME_W - 15, 22);
    }

    // Level name
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(150,170,200,0.5)';
    ctx.font = '13px Arial';
    ctx.fillText(levelName, GAME_W - 15, 44);

    // Free Ball Meter
    this.drawFreeBallMeter(ctx, scoring);

    ctx.restore();
  },

  drawWinScreen(ctx, score, time) {
    ctx.fillStyle = 'rgba(0,0,30,0.85)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    ctx.textAlign = 'center';

    ctx.shadowColor = '#ffcc00';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffdd44';
    ctx.font = 'bold 56px Arial';
    ctx.fillText('YOU WIN!', GAME_W / 2, 220);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.font = '24px Arial';
    ctx.fillText('Final Score: ' + score.toLocaleString(), GAME_W / 2, 290);

    const a = 0.5 + Math.sin(time * 3) * 0.5;
    ctx.fillStyle = `rgba(200,220,255,${a})`;
    ctx.font = '20px Arial';
    ctx.fillText('Click to Continue', GAME_W / 2, 400);
  },

  drawLoseScreen(ctx, score, time) {
    ctx.fillStyle = 'rgba(0,0,30,0.85)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    ctx.textAlign = 'center';

    ctx.fillStyle = '#ff6644';
    ctx.font = 'bold 48px Arial';
    ctx.fillText('GAME OVER', GAME_W / 2, 220);

    ctx.fillStyle = '#cccccc';
    ctx.font = '22px Arial';
    ctx.fillText('Score: ' + score.toLocaleString(), GAME_W / 2, 280);

    const orangeLeft = Scoring.totalOrange - Scoring.orangeCleared;
    ctx.fillStyle = '#ff8844';
    ctx.font = '18px Arial';
    ctx.fillText(orangeLeft + ' orange peg' + (orangeLeft !== 1 ? 's' : '') + ' remaining', GAME_W / 2, 320);

    const a = 0.5 + Math.sin(time * 3) * 0.5;
    ctx.fillStyle = `rgba(200,220,255,${a})`;
    ctx.font = '20px Arial';
    ctx.fillText('Click to Continue', GAME_W / 2, 400);
  },

  drawNotification(ctx) {
    if (!this.notification) return;
    const a = Math.min(1, this.notificationTimer);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdd44';
    ctx.font = 'bold 24px Arial';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 6;
    ctx.fillText(this.notification, GAME_W / 2, GAME_H / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.restore();
  },

  drawFade(ctx) {
    if (this.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(0,0,0,${this.fadeAlpha})`;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
    }
  }
};
