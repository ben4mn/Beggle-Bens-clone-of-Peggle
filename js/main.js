// ── Game States ──
const STATE = {
  TITLE: 'title',
  LEVEL_SELECT: 'level_select',
  POWER_SELECT: 'power_select',
  AIMING: 'aiming',
  BALL_IN_PLAY: 'ball_in_play',
  PEG_CLEAR_ANIM: 'peg_clear_anim',
  EXTREME_FEVER: 'extreme_fever',
  TURN_RESOLVE: 'turn_resolve',
  WIN_SCREEN: 'win',
  LOSE_SCREEN: 'lose'
};

// ── Main Game ──
const Game = {
  state: STATE.TITLE,
  canvas: null,
  ctx: null,
  time: 0,
  dt: 1 / 120, // fixed timestep
  accumulator: 0,
  maxSubSteps: 4,
  lastTimestamp: 0,

  // Game objects
  launcher: null,
  balls: [],
  pegs: [],
  bucket: null,
  particles: null,
  audio: Audio,

  // Input
  mouseX: 0,
  mouseY: 0,
  mouseDown: false,
  clicked: false,

  // Level state
  currentLevel: 0,
  levelName: '',
  pegClearTimer: 0,
  turnResolveTimer: 0,
  extremeFeverTimer: 0,
  pegsToRemove: [],
  shotCalculated: false,

  init() {
    this.canvas = document.getElementById('gameCanvas');
    Renderer.init(this.canvas);
    Physics.init();
    Levels.init();

    this.launcher = new Launcher();
    this.bucket = new Bucket();
    this.particles = new ParticleSystem(500);

    // Input handlers
    this.canvas.addEventListener('mousemove', (e) => this._onMouseMove(e));
    this.canvas.addEventListener('mousedown', (e) => this._onMouseDown(e));
    this.canvas.addEventListener('mouseup', () => { this.mouseDown = false; });
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      this._updateMousePos(t);
      this._onMouseDown(t);
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this._updateMousePos(e.touches[0]);
    }, { passive: false });
    window.addEventListener('keydown', (e) => this._onKeyDown(e));

    // Handle resize
    this._resize();
    window.addEventListener('resize', () => this._resize());

    // Start loop
    this.lastTimestamp = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  },

  _resize() {
    // Canvas stays at 800x600 logical; CSS handles scaling
    const container = document.getElementById('game-container');
    const aspect = 4 / 3;
    let w = window.innerWidth;
    let h = window.innerHeight;

    if (w / h > aspect) {
      container.style.height = h + 'px';
      container.style.width = (h * aspect) + 'px';
    } else {
      container.style.width = w + 'px';
      container.style.height = (w / aspect) + 'px';
    }
  },

  _updateMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = (e.clientX - rect.left) * (GAME_W / rect.width);
    this.mouseY = (e.clientY - rect.top) * (GAME_H / rect.height);
  },

  _onMouseMove(e) {
    this._updateMousePos(e);
  },

  _onMouseDown(e) {
    if (e.clientX !== undefined) this._updateMousePos(e);

    // Initialize audio on first click
    if (!Audio.initialized) Audio.init();

    this.mouseDown = true;
    this.clicked = true;
  },

  _onKeyDown(e) {
    if (e.key === 'm' || e.key === 'M') {
      const muted = Audio.toggleMute();
      UI.showNotification(muted ? 'Sound Off' : 'Sound On', 1);
    }
  },

  // ── State transitions ──
  setState(newState) {
    this.state = newState;
  },

  startLevel(levelIdx) {
    this.currentLevel = levelIdx;
    this.levelName = Levels.data[levelIdx].name;
    this.pegs = Levels.build(levelIdx);
    Scoring.reset();
    Scoring.totalOrange = this.pegs.filter(p => p.type === PEG_ORANGE).length;
    this.balls = [];
    this.launcher = new Launcher();
    this.bucket = new Bucket();
    Physics.rebuildGrid(this.pegs);
    Levels.assignPurple(this.pegs);

    // Apply super guide if selected
    if (PowerUps.selected === POWER_SUPERGUIDE) {
      this.launcher.superGuide = true;
    }

    PowerUps.active = false;
    this.setState(STATE.AIMING);
    Audio.resetPegHitCount();
  },

  fire() {
    const ball = this.launcher.fire();
    if (!ball) return;
    this.balls = [ball];
    Scoring.useBall();
    Audio.playLaunch();
    this.shotCalculated = false;

    // Apply fireball if selected and green was already hit (persistent for the level)
    if (PowerUps.selected === POWER_FIREBALL && PowerUps.active) {
      ball.fireball = true;
      ball.fireballTimer = 15;
      ball.radius = BALL_RADIUS * FIREBALL_SCALE;
    }

    // Reset stuck ball tracking
    this.stuckTimer = 0;
    this.lastPegHit = null;

    this.setState(STATE.BALL_IN_PLAY);
  },

  // ── Game Loop ──
  _loop(timestamp) {
    const frameTime = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = timestamp;
    this.time += frameTime;

    // Fixed timestep accumulator
    this.accumulator += frameTime;
    let steps = 0;
    while (this.accumulator >= this.dt && steps < this.maxSubSteps) {
      this._update(this.dt);
      this.accumulator -= this.dt;
      steps++;
    }

    // Render with interpolation
    Renderer.alpha = this.accumulator / this.dt;
    this._render();

    // Reset single-frame inputs
    this.clicked = false;

    requestAnimationFrame((ts) => this._loop(ts));
  },

  // ── Update ──
  _update(dt) {
    UI.update(dt);
    this.particles.update(dt);

    switch (this.state) {
      case STATE.TITLE:
      case STATE.LEVEL_SELECT:
      case STATE.POWER_SELECT:
      case STATE.WIN_SCREEN:
      case STATE.LOSE_SCREEN:
        this._updateMenu(dt);
        break;

      case STATE.AIMING:
        this._updateAiming(dt);
        break;

      case STATE.BALL_IN_PLAY:
        this._updateBallInPlay(dt);
        break;

      case STATE.PEG_CLEAR_ANIM:
        this._updatePegClear(dt);
        break;

      case STATE.EXTREME_FEVER:
        this._updateExtremeFever(dt);
        break;

      case STATE.TURN_RESOLVE:
        this._updateTurnResolve(dt);
        break;
    }
  },

  _consumeClick() {
    this.clicked = false;
  },

  _updateMenu(dt) {
    if (!this.clicked) return;

    switch (this.state) {
      case STATE.TITLE:
        this.setState(STATE.LEVEL_SELECT);
        this._consumeClick();
        break;

      case STATE.LEVEL_SELECT: {
        const layout = this._levelSelectLayout();
        for (let i = 0; i < Levels.data.length; i++) {
          const col = i % layout.cols;
          const row = Math.floor(i / layout.cols);
          const x = layout.startX + col * layout.spacing;
          const y = layout.startY + row * 140;
          const bw = 120, bh = 80;
          if (this.mouseX > x - bw / 2 && this.mouseX < x + bw / 2 &&
              this.mouseY > y - bh / 2 && this.mouseY < y + bh / 2) {
            this.currentLevel = i;
            this.setState(STATE.POWER_SELECT);
            this._consumeClick();
            break;
          }
        }
        break;
      }

      case STATE.POWER_SELECT: {
        const layout = this._powerSelectLayout();
        for (let i = 0; i < POWERS.length; i++) {
          const x = layout.startX + i * layout.spacing;
          if (this.mouseX > x - 65 && this.mouseX < x + 65 &&
              this.mouseY > layout.y - 80 && this.mouseY < layout.y + 80) {
            PowerUps.select(POWERS[i].id);
            this.startLevel(this.currentLevel);
            this._consumeClick();
            break;
          }
        }
        break;
      }

      case STATE.WIN_SCREEN:
      case STATE.LOSE_SCREEN:
        this.setState(STATE.LEVEL_SELECT);
        this._consumeClick();
        break;
    }
  },

  _levelSelectLayout() {
    const cols = 3;
    const spacing = 160;
    const startX = (GAME_W - (Math.min(cols, Levels.data.length) - 1) * spacing) / 2;
    return { startX, startY: 200, spacing, cols };
  },

  _powerSelectLayout() {
    const spacing = 170;
    const startX = (GAME_W - (POWERS.length - 1) * spacing) / 2;
    return { startX, y: 280, spacing };
  },

  _updateAiming(dt) {
    this.launcher.aimAt(this.mouseX, this.mouseY);
    this.bucket.update(dt);

    if (this.clicked && this.mouseY > 50) {
      this.fire();
      this._consumeClick();
    }
  },

  _updateBallInPlay(dt) {
    this.bucket.update(dt);

    // Tick peg hit cooldowns so ball can re-bounce off lit pegs
    for (const peg of this.pegs) {
      if (peg.hitCooldown > 0) peg.hitCooldown -= dt;
    }

    const activeBalls = [];

    for (const ball of this.balls) {
      if (!ball.active) continue;

      ball.update(dt);
      Physics.step(ball, dt);
      Physics.wallBounce(ball);

      // Peg collisions
      Physics.checkPegCollisions(ball, this.pegs, (peg, col) => {
        this.lastPegHit = peg;
        Scoring.onPegHit(peg, () => {
          UI.triggerFreeBallFlash();
          UI.showNotification('FREE BALL!', 1.5);
          Audio.playFreeBall();
        });
        Audio.playPegHit();
        this.particles.spawnHit(col.contactX, col.contactY, peg.getColor());
        this.particles.spawnScorePopup(peg.pos.x, peg.pos.y - 15, Scoring.pegPoints(peg));

        // Green peg power-up activation
        if (peg.type === PEG_GREEN && !PowerUps.active) {
          PowerUps.activate(this);
        }
      });

      // Fireball trail
      if (ball.fireball) {
        this.particles.spawnFireTrail(ball.pos.x, ball.pos.y);
      }

      // Stuck ball detection — remove last peg hit to free the ball
      const speed = ball.vel.len();
      if (speed < 25) {
        this.stuckTimer += dt;
      } else {
        this.stuckTimer = 0;
      }
      if (this.stuckTimer >= 0.4 && this.lastPegHit && !this.lastPegHit.removed) {
        const peg = this.lastPegHit;
        peg.removed = true;
        peg.lit = true;
        this.particles.spawnRemoval(peg.pos.x, peg.pos.y, peg.getColor());
        if (!peg.hitThisTurn) {
          peg.hitThisTurn = true;
          Scoring.onPegHit(peg, () => {
            UI.triggerFreeBallFlash();
            UI.showNotification('FREE BALL!', 1.5);
            Audio.playFreeBall();
          });
        }
        Physics.rebuildGrid(this.pegs);
        this.stuckTimer = 0;
        this.lastPegHit = null;
      }

      // Bucket side bounce
      this.bucket.checkSideBounce(ball);

      // Check bucket catch
      const catchResult = this.bucket.checkCatch(ball);
      if (catchResult.caught && ball.pos.y > GAME_H - 40) {
        ball.active = false;
        if (catchResult.feverSlot) {
          Scoring.score += catchResult.feverSlot;
          this.particles.spawnScorePopup(ball.pos.x, ball.pos.y, catchResult.feverSlot);
        } else {
          Scoring.awardFreeBall();
          Audio.playCatch();
          UI.showNotification('FREE BALL!', 1.5);
          Audio.playFreeBall();
        }
      }

      // Ball fell off screen
      if (ball.isOffScreen()) {
        ball.active = false;
      }

      if (ball.active) activeBalls.push(ball);
    }

    // All balls done?
    if (activeBalls.length === 0 && this.balls.length > 0) {
      this._endShot();
    }
  },

  _endShot() {
    // Check extreme fever first
    if (Scoring.isWin() && !this.shotCalculated) {
      this.shotCalculated = true;
      const shotScore = Scoring.calculateShotScore();
      this.bucket.setExtremeFever(true);
      this.extremeFeverTimer = 0;
      // Spawn a new ball at top center for the scoring slot drop
      const feverBall = new Ball(GAME_W / 2, 30, 0, 50);
      feverBall.active = true;
      this.balls = [feverBall];
      Audio.playOdeToJoy();
      UI.showNotification('EXTREME FEVER!', 3);
      this.setState(STATE.EXTREME_FEVER);
      return;
    }

    if (!this.shotCalculated) {
      this.shotCalculated = true;
      Scoring.calculateShotScore();
    }

    // Start peg clear animation
    this.pegsToRemove = this.pegs.filter(p => p.lit && !p.removed);
    let delay = 0;
    for (const peg of this.pegsToRemove) {
      peg.startRemoval(delay);
      delay += 0.05;
    }
    this.pegClearTimer = 0;
    this.setState(STATE.PEG_CLEAR_ANIM);
  },

  _updatePegClear(dt) {
    this.pegClearTimer += dt;
    this.bucket.update(dt);

    let allDone = true;
    for (const peg of this.pegsToRemove) {
      peg.updateRemoval(dt);
      if (peg.lit && !peg.removed) {
        allDone = false;
      }
      if (peg.removed && !peg.removalParticlesSpawned) {
        peg.removalParticlesSpawned = true;
        this.particles.spawnRemoval(peg.pos.x, peg.pos.y, peg.getColor());
      }
    }

    if (allDone || this.pegClearTimer > 3) {
      // Rebuild grid without removed pegs
      Physics.rebuildGrid(this.pegs);
      this.turnResolveTimer = 0;
      this.setState(STATE.TURN_RESOLVE);
    }
  },

  _updateExtremeFever(dt) {
    this.extremeFeverTimer += dt;

    // Rainbow overlay handled in render
    // Slow-mo ball physics if any balls still in play
    for (const ball of this.balls) {
      if (!ball.active) continue;
      ball.update(dt);
      Physics.step(ball, dt * 0.3);
      Physics.wallBounce(ball);

      // Check fever scoring slots
      if (ball.pos.y + ball.radius >= GAME_H - 25) {
        const slotW = GAME_W / 5;
        const slotIdx = clamp(Math.floor(ball.pos.x / slotW), 0, 4);
        const values = [10000, 50000, 100000, 50000, 10000];
        Scoring.score += values[slotIdx];
        this.particles.spawnScorePopup(ball.pos.x, ball.pos.y, values[slotIdx]);
        this.particles.spawnExplosion(ball.pos.x, ball.pos.y);
        ball.active = false;
      }
    }

    // After 6 seconds, transition to win
    if (this.extremeFeverTimer > 6) {
      this.bucket.setExtremeFever(false);
      Audio.playWin();
      this.setState(STATE.WIN_SCREEN);
    }
  },

  _updateTurnResolve(dt) {
    this.turnResolveTimer += dt;

    if (this.turnResolveTimer > 0.5) {
      if (Scoring.isWin()) {
        Audio.playWin();
        this.setState(STATE.WIN_SCREEN);
      } else if (Scoring.isLose()) {
        Audio.playLose();
        this.setState(STATE.LOSE_SCREEN);
      } else {
        // Next turn
        this.launcher.canFire = true;
        this.balls = [];
        Audio.resetPegHitCount();
        Levels.assignPurple(this.pegs);

        // Reset peg hit flags
        for (const peg of this.pegs) {
          peg.hitThisTurn = false;
          peg.hitCooldown = 0;
        }

        // Tick down power-up duration; deactivate when expired
        if (PowerUps.active) {
          PowerUps.turnsRemaining--;
          if (PowerUps.turnsRemaining <= 0) {
            PowerUps.deactivate(this);
          }
        }
        if (PowerUps.selected === POWER_SUPERGUIDE && PowerUps.active) {
          this.launcher.superGuide = true;
        }

        this.setState(STATE.AIMING);
      }
    }
  },

  // ── Render ──
  _render() {
    const ctx = Renderer.ctx;

    switch (this.state) {
      case STATE.TITLE:
        UI.drawTitleScreen(ctx, this.time);
        break;

      case STATE.LEVEL_SELECT:
        UI.drawLevelSelect(ctx, Levels.data, this.time);
        break;

      case STATE.POWER_SELECT:
        UI.drawPowerSelect(ctx, POWERS, this.time);
        break;

      case STATE.WIN_SCREEN:
        Renderer.clear();
        Renderer.drawWalls();
        UI.drawWinScreen(ctx, Scoring.score, this.time);
        break;

      case STATE.LOSE_SCREEN:
        Renderer.clear();
        Renderer.drawWalls();
        UI.drawLoseScreen(ctx, Scoring.score, this.time);
        break;

      default:
        // Gameplay states
        Renderer.clear();
        Renderer.drawWalls();
        Renderer.drawPegs(this.pegs, this.time);
        Renderer.drawBucket(this.bucket, this.time);

        if (this.state === STATE.AIMING) {
          Renderer.drawGuideLine(this.launcher, this.pegs);
        }

        Renderer.drawLauncher(this.launcher);
        Renderer.drawBalls(this.balls);
        this.particles.draw(ctx);

        // Rainbow overlay for extreme fever
        if (this.state === STATE.EXTREME_FEVER) {
          Renderer.drawRainbowOverlay(this.time);
        }

        UI.drawHUD(ctx, Scoring, Scoring.ballsRemaining, this.levelName);
        break;
    }

    UI.drawNotification(ctx);
    UI.drawFade(ctx);
  }
};

// ── Boot ──
window.addEventListener('DOMContentLoaded', () => Game.init());
