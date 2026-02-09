const Levels = {
  data: [],

  init() {
    this.data = [
      this.level1(),
      this.level2(),
      this.level3(),
      this.level4(),
      this.level5()
    ];
  },

  // Helper: assign types to peg positions
  assignTypes(positions, orangeCount = 25, greenCount = 2) {
    const pegs = positions.map(p => {
      if (p.shape === 'brick') {
        return new Peg(p.x, p.y, PEG_BLUE, 'brick', p.angle || 0);
      }
      return new Peg(p.x, p.y, PEG_BLUE, 'circle');
    });

    // Shuffle indices for random assignment
    const indices = [];
    for (let i = 0; i < pegs.length; i++) indices.push(i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    // Assign orange
    let assigned = 0;
    for (let i = 0; i < indices.length && assigned < orangeCount; i++) {
      pegs[indices[i]].type = PEG_ORANGE;
      assigned++;
    }

    // Assign green (from remaining)
    let greenAssigned = 0;
    for (let i = assigned; i < indices.length && greenAssigned < greenCount; i++) {
      pegs[indices[i]].type = PEG_GREEN;
      greenAssigned++;
    }

    return pegs;
  },

  // Assign purple peg for this turn (moves each turn)
  assignPurple(pegs) {
    // Remove previous purple
    for (const p of pegs) {
      if (p.type === PEG_PURPLE) p.type = PEG_BLUE;
    }
    // Pick a random non-removed blue peg
    const candidates = pegs.filter(p => !p.removed && p.type === PEG_BLUE);
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      pick.type = PEG_PURPLE;
    }
  },

  // ── Level 1: Pyramid ──
  level1() {
    const positions = [];
    const startY = 120;
    const rows = 10;
    const spacingX = 32;
    const spacingY = 32;

    for (let row = 0; row < rows; row++) {
      const count = row + 3;
      const offsetX = (GAME_W - (count - 1) * spacingX) / 2;
      for (let col = 0; col < count; col++) {
        positions.push({ x: offsetX + col * spacingX, y: startY + row * spacingY });
      }
    }

    // Angled brick ramps embedded inside the pyramid at rows 4 and 7
    const rampRows = [3, 6];
    for (const rr of rampRows) {
      const count = rr + 3;
      const offsetX = (GAME_W - (count - 1) * spacingX) / 2;
      // Left ramp — angled down-right
      positions.push({ x: offsetX + spacingX * 0.5, y: startY + rr * spacingY + 16, shape: 'brick', angle: 0.3 });
      // Right ramp — angled down-left
      positions.push({ x: offsetX + (count - 1) * spacingX - spacingX * 0.5, y: startY + rr * spacingY + 16, shape: 'brick', angle: -0.3 });
    }

    // Scattered pegs below pyramid base to bridge gap to bucket
    const baseY = startY + rows * spacingY;
    const scatterPositions = [
      { x: GAME_W / 2, y: baseY + 30 },
      { x: GAME_W / 2 - 60, y: baseY + 50 },
      { x: GAME_W / 2 + 60, y: baseY + 50 },
      { x: GAME_W / 2 - 120, y: baseY + 40 },
      { x: GAME_W / 2 + 120, y: baseY + 40 },
      { x: GAME_W / 2 - 30, y: baseY + 70 },
      { x: GAME_W / 2 + 30, y: baseY + 70 },
    ];
    for (const sp of scatterPositions) {
      if (sp.y < GAME_H - 50) positions.push(sp);
    }

    return { name: 'Pyramid', pegs: positions };
  },

  // ── Level 2: Arches ──
  level2() {
    const positions = [];
    const archCount = 5;
    const archWidth = 120;
    const totalWidth = archCount * archWidth;
    const startX = (GAME_W - totalWidth) / 2 + archWidth / 2;
    const baseY = 460;

    for (let a = 0; a < archCount; a++) {
      const cx = startX + a * archWidth;
      // Stagger alternate arches 20px lower
      const yOff = (a % 2 === 0) ? 0 : 20;
      const colHeight = 5;
      const colSpacing = 42;
      const archBaseY = baseY + yOff;

      // Left column
      for (let r = 0; r < colHeight; r++) {
        positions.push({ x: cx - archWidth / 2 + 10, y: archBaseY - r * colSpacing });
      }
      // Right column
      for (let r = 0; r < colHeight; r++) {
        positions.push({ x: cx + archWidth / 2 - 10, y: archBaseY - r * colSpacing });
      }

      // Semicircular arch top connecting column tops
      const archTopY = archBaseY - (colHeight - 1) * colSpacing;
      const archRadius = archWidth / 2 - 10;
      const archPegs = 5;
      for (let i = 1; i < archPegs; i++) { // skip endpoints (overlap with column tops)
        const angle = Math.PI * (i / archPegs); // 0 to PI
        const x = cx + Math.cos(Math.PI - angle) * archRadius;
        const y = archTopY - Math.sin(angle) * archRadius * 0.6;
        if (y > 80) {
          positions.push({ x, y });
        }
      }

      // Brick keystone at arch apex
      const keystoneY = archTopY - archRadius * 0.6;
      if (keystoneY > 80) {
        positions.push({ x: cx, y: keystoneY, shape: 'brick', angle: 0 });
      }
    }

    // Floor row across bottom
    const floorY = 530;
    const floorCount = 12;
    for (let i = 0; i < floorCount; i++) {
      const x = 60 + i * ((GAME_W - 120) / (floorCount - 1));
      positions.push({ x, y: floorY });
    }

    return { name: 'Arches', pegs: positions };
  },

  // ── Level 3: Spiral ──
  level3() {
    const positions = [];
    const cx = GAME_W / 2;
    const cy = 300;
    const turns = 3;
    const totalPegs = 70;

    // Main spiral — increased starting radius for looser center
    for (let i = 0; i < totalPegs; i++) {
      const t = i / totalPegs;
      const angle = t * turns * Math.PI * 2;
      const radius = 65 + t * 200;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius * 0.65;
      if (x > 30 && x < GAME_W - 30 && y > 80 && y < GAME_H - 60) {
        positions.push({ x, y });
      }
    }

    // Helper to check min distance from existing positions
    const tooClose = (nx, ny, minD) => positions.some(p => {
      const dx = p.x - nx, dy = p.y - ny;
      return dx * dx + dy * dy < minD * minD;
    });

    // Outer ring fill — extra pegs along the outer edge to balance density
    const outerRadius = 250;
    const outerCount = 14;
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2;
      const x = cx + Math.cos(angle) * outerRadius;
      const y = cy + Math.sin(angle) * outerRadius * 0.65;
      if (x > 30 && x < GAME_W - 30 && y > 80 && y < GAME_H - 60 && !tooClose(x, y, 18)) {
        positions.push({ x, y });
      }
    }

    // Brick pegs along a secondary spiral arm
    for (let i = 0; i < 10; i++) {
      const t = i / 10;
      const angle = t * turns * Math.PI * 2 + 0.5;
      const radius = 80 + t * 180;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius * 0.65;
      if (x > 30 && x < GAME_W - 30 && y > 80 && y < GAME_H - 60 && !tooClose(x, y, 18)) {
        positions.push({ x, y, shape: 'brick', angle: angle });
      }
    }

    return { name: 'Spiral', pegs: positions };
  },

  // ── Level 4: Starburst ──
  level4() {
    const positions = [];
    const cx = 400;
    const cy = 320;
    const rayCount = 8;
    const pegsPerRay = 9;
    const innerRadius = 40;
    const outerRadius = 220;

    // Rays emanating from center
    for (let r = 0; r < rayCount; r++) {
      const angle = (r / rayCount) * Math.PI * 2;
      for (let p = 0; p < pegsPerRay; p++) {
        const t = p / (pegsPerRay - 1);
        const radius = innerRadius + t * (outerRadius - innerRadius);
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        if (x > 30 && x < GAME_W - 30 && y > 80 && y < GAME_H - 50) {
          positions.push({ x, y });
        }
      }
    }

    // Inner ring
    const innerRingCount = 8;
    const innerRingRadius = 28;
    for (let i = 0; i < innerRingCount; i++) {
      const angle = (i / innerRingCount) * Math.PI * 2 + Math.PI / rayCount;
      const x = cx + Math.cos(angle) * innerRingRadius;
      const y = cy + Math.sin(angle) * innerRingRadius;
      positions.push({ x, y });
    }

    // Outer ring between ray tips
    const outerRingCount = 16;
    const outerRingRadius = 240;
    for (let i = 0; i < outerRingCount; i++) {
      const angle = (i / outerRingCount) * Math.PI * 2;
      const x = cx + Math.cos(angle) * outerRingRadius;
      const y = cy + Math.sin(angle) * outerRingRadius;
      if (x > 30 && x < GAME_W - 30 && y > 80 && y < GAME_H - 50) {
        positions.push({ x, y });
      }
    }

    // Brick pegs forming hexagonal hub at center
    const hubRadius = 18;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = cx + Math.cos(angle) * hubRadius;
      const y = cy + Math.sin(angle) * hubRadius;
      positions.push({ x, y, shape: 'brick', angle: angle });
    }

    return { name: 'Starburst', pegs: positions };
  },

  // ── Level 5: Constellation ──
  level5() {
    const positions = [];

    // --- Triangle cluster (top-left) ---
    const triCx = 220, triCy = 190;
    const triRows = [7, 5, 3, 1];
    const triSpacing = 28;
    for (let r = 0; r < triRows.length; r++) {
      const count = triRows[r];
      const rowY = triCy - (triRows.length / 2 - r) * triSpacing;
      const offsetX = triCx - (count - 1) * triSpacing / 2;
      for (let c = 0; c < count; c++) {
        positions.push({ x: offsetX + c * triSpacing, y: rowY });
      }
    }

    // --- Diamond cluster (center-right) ---
    const diaCx = 580, diaCy = 300;
    const diaSpacing = 26;
    const diaRows = [1, 3, 5, 7, 5, 3, 1];
    for (let r = 0; r < diaRows.length; r++) {
      const count = diaRows[r];
      const rowY = diaCy + (r - 3) * diaSpacing;
      const offsetX = diaCx - (count - 1) * diaSpacing / 2;
      for (let c = 0; c < count; c++) {
        positions.push({ x: offsetX + c * diaSpacing, y: rowY });
      }
    }

    // --- Hexagon cluster (bottom-center) ---
    const hexCx = 330, hexCy = 470;
    const hexRings = [0, 1, 2, 3];
    const hexSpacing = 26;
    for (const ring of hexRings) {
      if (ring === 0) {
        positions.push({ x: hexCx, y: hexCy });
      } else {
        const count = ring * 6;
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          const x = hexCx + Math.cos(angle) * ring * hexSpacing;
          const y = hexCy + Math.sin(angle) * ring * hexSpacing;
          if (x > 30 && x < GAME_W - 30 && y > 80 && y < GAME_H - 50) {
            positions.push({ x, y });
          }
        }
      }
    }

    // Helper to avoid overlaps with existing pegs
    const tooClose = (nx, ny, minD) => positions.some(p => {
      const dx = p.x - nx, dy = p.y - ny;
      return dx * dx + dy * dy < minD * minD;
    });

    // --- Bridge pegs connecting clusters ---
    const addBridge = (x1, y1, x2, y2, count) => {
      for (let i = 1; i <= count; i++) {
        const t = i / (count + 1);
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        if (!tooClose(x, y, 18)) {
          positions.push({ x, y });
        }
      }
    };
    // Triangle → Diamond bridge
    addBridge(triCx, triCy, diaCx, diaCy, 5);
    // Triangle → Hexagon bridge
    addBridge(triCx, triCy, hexCx, hexCy, 4);
    // Diamond → Hexagon bridge
    addBridge(diaCx, diaCy, hexCx, hexCy, 4);

    // Brick pegs along the bridges (also deduped)
    const brickBridges = [
      { x: (triCx + diaCx) / 2, y: (triCy + diaCy) / 2, angle: 0.4 },
      { x: (triCx + hexCx) / 2, y: (triCy + hexCy) / 2, angle: -0.5 },
      { x: (diaCx + hexCx) / 2, y: (diaCy + hexCy) / 2, angle: 0.2 },
    ];
    for (const b of brickBridges) {
      if (!tooClose(b.x, b.y, 18)) {
        positions.push({ x: b.x, y: b.y, shape: 'brick', angle: b.angle });
      }
    }

    return { name: 'Constellation', pegs: positions };
  },

  // Build peg instances for a level
  build(levelIndex) {
    const level = this.data[levelIndex];
    const orangeCount = Math.min(25, level.pegs.length - 3); // 25 orange, room for 2 green + blue
    return this.assignTypes(level.pegs, orangeCount, 2);
  }
};
