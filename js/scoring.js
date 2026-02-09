const Scoring = {
  score: 0,
  shotScore: 0,
  pegsHitThisShot: 0,
  pegPointsThisShot: 0,
  totalOrange: 25,
  orangeCleared: 0,
  ballsRemaining: 10,
  freeBallThresholds: [25000, 75000, 125000],
  freeBallsAwarded: 0,

  reset() {
    this.score = 0;
    this.shotScore = 0;
    this.pegsHitThisShot = 0;
    this.pegPointsThisShot = 0;
    this.orangeCleared = 0;
    this.ballsRemaining = 10;
    this.freeBallsAwarded = 0;
  },

  getFeverMultiplier() {
    const pct = this.orangeCleared / this.totalOrange;
    if (pct >= 1.0) return 10;
    if (pct >= 0.8) return 5;
    if (pct >= 0.6) return 3;
    if (pct >= 0.4) return 2;
    return 1;
  },

  getFeverLevel() {
    const pct = this.orangeCleared / this.totalOrange;
    if (pct >= 1.0) return 4;
    if (pct >= 0.8) return 3;
    if (pct >= 0.6) return 2;
    if (pct >= 0.4) return 1;
    return 0;
  },

  pegPoints(peg) {
    switch (peg.type) {
      case PEG_ORANGE: return 100;
      case PEG_PURPLE: return 500;
      default: return 10;
    }
  },

  onPegHit(peg, onFreeBall) {
    this.pegsHitThisShot++;
    const pts = this.pegPoints(peg);
    this.pegPointsThisShot += pts;
    if (peg.type === PEG_ORANGE) this.orangeCleared++;

    // Check for free ball threshold in real-time using projected score
    const projected = this.getProjectedScore();
    while (this.freeBallsAwarded < this.freeBallThresholds.length &&
           projected >= this.freeBallThresholds[this.freeBallsAwarded]) {
      this.ballsRemaining++;
      this.freeBallsAwarded++;
      if (onFreeBall) onFreeBall();
    }
  },

  getProjectedScore() {
    const mult = this.getFeverMultiplier();
    return this.score + this.pegsHitThisShot * this.pegPointsThisShot * mult;
  },

  getNextThreshold() {
    if (this.freeBallsAwarded >= this.freeBallThresholds.length) return null;
    return this.freeBallThresholds[this.freeBallsAwarded];
  },

  getPrevThreshold() {
    if (this.freeBallsAwarded <= 0) return 0;
    return this.freeBallThresholds[this.freeBallsAwarded - 1];
  },

  calculateShotScore() {
    const mult = this.getFeverMultiplier();
    this.shotScore = this.pegsHitThisShot * this.pegPointsThisShot * mult;
    this.score += this.shotScore;
    this.checkFreeBalls();
    const result = this.shotScore;
    this.pegsHitThisShot = 0;
    this.pegPointsThisShot = 0;
    return result;
  },

  checkFreeBalls() {
    while (this.freeBallsAwarded < this.freeBallThresholds.length &&
           this.score >= this.freeBallThresholds[this.freeBallsAwarded]) {
      this.ballsRemaining++;
      this.freeBallsAwarded++;
    }
  },

  awardFreeBall() {
    this.ballsRemaining++;
  },

  useBall() {
    this.ballsRemaining--;
  },

  isWin() {
    return this.orangeCleared >= this.totalOrange;
  },

  isLose() {
    return this.ballsRemaining <= 0 && this.orangeCleared < this.totalOrange;
  }
};
