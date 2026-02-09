// Power-up definitions
const POWER_MULTIBALL   = 'multiball';
const POWER_SPACEBLAST  = 'spaceblast';
const POWER_SUPERGUIDE  = 'superguide';
const POWER_FIREBALL    = 'fireball';

const POWERS = [
  { id: POWER_MULTIBALL,  name: 'Multiball',   desc: 'Green peg spawns a second ball', color: '#55aaff' },
  { id: POWER_SPACEBLAST, name: 'Space Blast', desc: 'Green peg explodes nearby pegs', color: '#ff5555' },
  { id: POWER_SUPERGUIDE, name: 'Super Guide', desc: 'See extended trajectory',        color: '#55ff77' },
  { id: POWER_FIREBALL,   name: 'Fireball',    desc: 'Ball burns through pegs',        color: '#ff8800' }
];

const PowerUps = {
  selected: null,
  active: false,
  turnsRemaining: 0,

  select(powerId) {
    this.selected = powerId;
    this.active = false;
    this.turnsRemaining = 0;
  },

  // Called when a green peg is hit
  activate(game) {
    if (!this.selected) return;
    // Re-hitting green while active refreshes the duration
    this.turnsRemaining = 2;
    if (this.active) return;
    this.active = true;

    switch (this.selected) {
      case POWER_MULTIBALL:
        this.doMultiball(game);
        break;
      case POWER_SPACEBLAST:
        this.doSpaceBlast(game);
        break;
      case POWER_SUPERGUIDE:
        this.doSuperGuide(game);
        break;
      case POWER_FIREBALL:
        this.doFireball(game);
        break;
    }
  },

  deactivate(game) {
    this.active = false;
    if (this.selected === POWER_SUPERGUIDE) {
      game.launcher.superGuide = false;
    }
  },

  doMultiball(game) {
    // Spawn a second ball with mirrored X velocity
    const b = game.balls[0];
    if (!b) return;
    const newBall = new Ball(b.pos.x, b.pos.y, -b.vel.x, b.vel.y);
    game.balls.push(newBall);
    game.audio.playPowerUp();
  },

  doSpaceBlast(game) {
    // Find the green peg that was hit and blast around it
    for (const peg of game.pegs) {
      if (peg.type === PEG_GREEN && peg.hitThisTurn && !peg.removed) {
        // Light up all pegs within blast radius
        for (const other of game.pegs) {
          if (other.removed || other.hitThisTurn) continue;
          const dx = other.pos.x - peg.pos.x;
          const dy = other.pos.y - peg.pos.y;
          if (dx * dx + dy * dy < BLAST_RADIUS * BLAST_RADIUS) {
            other.hitThisTurn = true;
            other.lit = true;
            Scoring.onPegHit(other);
            game.particles.spawnHit(other.pos.x, other.pos.y, other.getColor());
          }
        }
        game.particles.spawnExplosion(peg.pos.x, peg.pos.y);
        game.audio.playPowerUp();
        break;
      }
    }
  },

  doSuperGuide(game) {
    game.launcher.superGuide = true;
    game.audio.playPowerUp();
  },

  doFireball(game) {
    for (const b of game.balls) {
      b.fireball = true;
      b.fireballTimer = 10; // lasts for the whole shot
      b.radius = BALL_RADIUS * FIREBALL_SCALE;
    }
    game.audio.playPowerUp();
  }
};
