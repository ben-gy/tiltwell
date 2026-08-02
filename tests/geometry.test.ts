// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { describe, expect, it } from 'vitest';
import {
  betaGammaToGravity,
  normalizeGravity,
  accelToGravity,
  rotateGravityForScreen,
  tiltFromGravity,
  tiltFromOrientation,
  applyCalibration,
  lineAngleFromHorizontal,
  angleAtVertex,
  measurePoints,
  nearestPoint,
  NO_CALIBRATION,
} from '../src/geometry';

describe('betaGammaToGravity', () => {
  it('flat, screen up → (0,0,-1)', () => {
    const g = betaGammaToGravity(0, 0);
    expect(g.x).toBeCloseTo(0);
    expect(g.y).toBeCloseTo(0);
    expect(g.z).toBeCloseTo(-1);
  });
  it('pitched fully forward (beta 90) → gravity toward bottom edge (0,-1,0)', () => {
    const g = betaGammaToGravity(90, 0);
    expect(g.x).toBeCloseTo(0);
    expect(g.y).toBeCloseTo(-1);
    expect(g.z).toBeCloseTo(0);
  });
  it('rolled fully onto right side (gamma 90) → (1,0,0)', () => {
    const g = betaGammaToGravity(0, 90);
    expect(g.x).toBeCloseTo(1);
    expect(g.y).toBeCloseTo(0);
    expect(g.z).toBeCloseTo(0);
  });
  it('always returns a unit vector', () => {
    for (const [b, gm] of [[13, 0], [0, 47], [30, 30], [-20, 65], [88, -12]]) {
      const g = betaGammaToGravity(b, gm);
      expect(Math.hypot(g.x, g.y, g.z)).toBeCloseTo(1);
    }
  });
});

describe('normalizeGravity / accelToGravity', () => {
  it('normalises a non-unit vector', () => {
    const g = normalizeGravity({ x: 0, y: 0, z: -9.81 });
    expect(g.z).toBeCloseTo(-1);
  });
  it('degenerate zero vector falls back to flat', () => {
    expect(normalizeGravity({ x: 0, y: 0, z: 0 })).toEqual({ x: 0, y: 0, z: -1 });
  });
  it('accelToGravity negates and normalises (rest reads +9.81 up)', () => {
    // A phone flat & face-up reads accelerationIncludingGravity z ≈ +9.81.
    const g = accelToGravity(0, 0, 9.81);
    expect(g.z).toBeCloseTo(-1);
  });
});

describe('tiltFromGravity', () => {
  it('flat → 0° from horizontal, 0° long axis', () => {
    const t = tiltFromGravity({ x: 0, y: 0, z: -1 });
    expect(t.fromHorizontal).toBeCloseTo(0);
    expect(t.longAxisFromHorizontal).toBeCloseTo(0);
    expect(t.tiltX).toBeCloseTo(0);
    expect(t.tiltY).toBeCloseTo(0);
  });
  it('on its edge → 90° from horizontal', () => {
    const t = tiltFromGravity({ x: 0, y: -1, z: 0 });
    expect(t.fromHorizontal).toBeCloseTo(90);
    expect(t.longAxisFromHorizontal).toBeCloseTo(90);
  });
  it('45° forward pitch → 45° slope', () => {
    const t = tiltFromGravity(betaGammaToGravity(45, 0));
    expect(t.fromHorizontal).toBeCloseTo(45);
    expect(t.longAxisFromHorizontal).toBeCloseTo(45);
    expect(t.tiltY).toBeCloseTo(-45);
  });
  it('screen-down flat still reads level (sign-agnostic)', () => {
    const t = tiltFromGravity({ x: 0, y: 0, z: 1 });
    expect(t.fromHorizontal).toBeCloseTo(0);
  });
  it('small roll shows on tiltX', () => {
    const t = tiltFromOrientation(0, 5);
    expect(t.tiltX).toBeCloseTo(5, 3);
    expect(t.fromHorizontal).toBeCloseTo(5, 3);
  });
});

describe('rotateGravityForScreen', () => {
  it('0° is a no-op', () => {
    const g = { x: 0.3, y: -0.4, z: -0.86 };
    const r = rotateGravityForScreen(g, 0);
    expect(r).toEqual(g);
  });
  it('90° maps a right-roll into a front-back tilt', () => {
    const r = rotateGravityForScreen({ x: 1, y: 0, z: 0 }, 90);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(-1);
    expect(r.z).toBeCloseTo(0);
  });
  it('preserves z (out-of-plane) component', () => {
    const r = rotateGravityForScreen({ x: 0.2, y: 0.1, z: -0.9 }, 180);
    expect(r.z).toBeCloseTo(-0.9);
  });
});

describe('applyCalibration', () => {
  it('subtracts a level zero so the reference reads flat', () => {
    const raw = tiltFromOrientation(0, 3);
    const cal = { x: raw.tiltX, y: raw.tiltY, angle: 0 };
    const c = applyCalibration(raw, cal);
    expect(c.tiltX).toBeCloseTo(0);
    expect(c.tiltY).toBeCloseTo(0);
    expect(c.fromHorizontal).toBeCloseTo(0);
  });
  it('subtracts an angle zero', () => {
    const raw = tiltFromGravity(betaGammaToGravity(30, 0));
    const c = applyCalibration(raw, { ...NO_CALIBRATION, angle: raw.longAxisFromHorizontal });
    expect(c.longAxisFromHorizontal).toBeCloseTo(0);
  });
  it('NO_CALIBRATION leaves the reading unchanged', () => {
    const raw = tiltFromOrientation(4, 2);
    const c = applyCalibration(raw, NO_CALIBRATION);
    expect(c.tiltX).toBeCloseTo(raw.tiltX);
    expect(c.tiltY).toBeCloseTo(raw.tiltY);
  });
});

describe('near-vertical (plumb) poses', () => {
  // A phone stood upright has g.z ≈ 0. Two poses a hair either side of plumb are
  // physically almost identical and must read almost identically — otherwise
  // Calibrate stores a meaningless zero and the reading leaps.
  const justBehindPlumb = { x: 0.02, y: -0.999, z: -0.03 };
  const justPastPlumb = { x: 0.02, y: -0.999, z: 0.03 };

  it('the per-axis tilts do not flip as g.z crosses zero', () => {
    const a = tiltFromGravity(justBehindPlumb);
    const b = tiltFromGravity(justPastPlumb);
    expect(Math.abs(a.tiltX - b.tiltX)).toBeLessThan(0.1);
    expect(Math.abs(a.tiltY - b.tiltY)).toBeLessThan(0.1);
  });

  it('a zero taken upright holds for a near-identical pose', () => {
    const raw = tiltFromGravity(justBehindPlumb);
    const zeroed = applyCalibration(tiltFromGravity(justPastPlumb), {
      x: raw.tiltX,
      y: raw.tiltY,
      angle: 0,
    });
    expect(zeroed.fromHorizontal).toBeLessThan(1);
  });

  it('a small tilt off plumb reads as a small angle once zeroed', () => {
    const plumb = tiltFromGravity({ x: 0, y: -1, z: 0 });
    const cal = { x: plumb.tiltX, y: plumb.tiltY, angle: 0 };
    // Leaned 2° out of the wall plane.
    const leaned = applyCalibration(
      tiltFromGravity({ x: 0, y: -Math.cos(2 * (Math.PI / 180)), z: -Math.sin(2 * (Math.PI / 180)) }),
      cal,
    );
    expect(leaned.fromHorizontal).toBeCloseTo(2, 1);
  });
});

describe('applyCalibration bounds', () => {
  it('never reports more than 90° from horizontal', () => {
    const t = applyCalibration(
      { tiltX: 80, tiltY: -80, fromHorizontal: 0, longAxisFromHorizontal: 0 },
      NO_CALIBRATION,
    );
    expect(t.fromHorizontal).toBe(90);
  });
});

describe('photo geometry', () => {
  it('horizontal line → 0°', () => {
    expect(lineAngleFromHorizontal({ x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(0);
  });
  it('vertical line → 90°', () => {
    expect(lineAngleFromHorizontal({ x: 0, y: 0 }, { x: 0, y: 10 })).toBeCloseTo(90);
  });
  it('45° line → 45° regardless of direction', () => {
    expect(lineAngleFromHorizontal({ x: 0, y: 0 }, { x: 10, y: 10 })).toBeCloseTo(45);
    expect(lineAngleFromHorizontal({ x: 10, y: 10 }, { x: 0, y: 0 })).toBeCloseTo(45);
  });
  it('degenerate (same point) → 0°', () => {
    expect(lineAngleFromHorizontal({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(0);
  });
  it('angleAtVertex: a right angle → 90°', () => {
    expect(angleAtVertex({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90);
  });
  it('angleAtVertex: a straight line → 180°', () => {
    expect(angleAtVertex({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(180);
  });
  it('angleAtVertex: coincident points → 0', () => {
    expect(angleAtVertex({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 1 })).toBe(0);
  });
});

describe('nearestPoint', () => {
  const pts = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
  ];

  it('finds nothing in an empty list', () => {
    expect(nearestPoint([], { x: 0, y: 0 }, 22)).toBeNull();
  });
  it('grabs the point under an exact hit', () => {
    expect(nearestPoint(pts, { x: 100, y: 0 }, 22)).toBe(1);
  });
  it('grabs a point a fingertip away', () => {
    expect(nearestPoint(pts, { x: 112, y: 12 }, 22)).toBe(1);
  });
  it('grabs nothing beyond the radius', () => {
    expect(nearestPoint(pts, { x: 50, y: 50 }, 22)).toBeNull();
  });
  it('includes a point exactly on the radius', () => {
    expect(nearestPoint(pts, { x: 22, y: 0 }, 22)).toBe(0);
    expect(nearestPoint(pts, { x: 22.5, y: 0 }, 22)).toBeNull();
  });
  it('picks the closest when two are within reach', () => {
    expect(nearestPoint([{ x: 0, y: 0 }, { x: 20, y: 0 }], { x: 6, y: 0 }, 22)).toBe(0);
    expect(nearestPoint([{ x: 0, y: 0 }, { x: 20, y: 0 }], { x: 14, y: 0 }, 22)).toBe(1);
  });
  it('breaks a tie towards the point drawn on top', () => {
    expect(nearestPoint([{ x: 0, y: 0 }, { x: 0, y: 0 }], { x: 0, y: 0 }, 22)).toBe(1);
  });
});

describe('measurePoints', () => {
  it('needs at least two points', () => {
    expect(measurePoints([])).toBeNull();
    expect(measurePoints([{ x: 0, y: 0 }])).toBeNull();
  });
  it('two points → a slope', () => {
    const r = measurePoints([{ x: 0, y: 0 }, { x: 10, y: 10 }]);
    expect(r?.kind).toBe('slope');
    expect(r?.angle).toBeCloseTo(45);
  });
  it('three points → a vertex angle', () => {
    const r = measurePoints([{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }]);
    expect(r?.kind).toBe('vertex');
    expect(r?.angle).toBeCloseTo(90);
  });
});
