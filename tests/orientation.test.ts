// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { describe, expect, it } from 'vitest';
import {
  gravityFromOrientation,
  gravityFromMotion,
  getScreenAngle,
  isOrientationSupported,
  OrientationCapture,
  type GravitySample,
} from '../src/orientation';

describe('gravityFromOrientation', () => {
  it('returns null when beta and gamma are both null', () => {
    expect(gravityFromOrientation({ beta: null, gamma: null })).toBeNull();
  });
  it('flat → (0,0,-1)', () => {
    const g = gravityFromOrientation({ beta: 0, gamma: 0 })!;
    expect(g.z).toBeCloseTo(-1);
  });
  it('treats a missing axis as zero', () => {
    const g = gravityFromOrientation({ beta: 0, gamma: null })!;
    expect(g).not.toBeNull();
    expect(g.z).toBeCloseTo(-1);
  });
});

describe('gravityFromMotion', () => {
  it('returns null with no gravity vector', () => {
    expect(gravityFromMotion({})).toBeNull();
    expect(gravityFromMotion({ accelerationIncludingGravity: null })).toBeNull();
  });
  it('derives a unit gravity direction', () => {
    const g = gravityFromMotion({ accelerationIncludingGravity: { x: 0, y: 0, z: 9.81 } })!;
    expect(Math.hypot(g.x, g.y, g.z)).toBeCloseTo(1);
    expect(g.z).toBeCloseTo(-1);
  });
});

describe('getScreenAngle', () => {
  it('is a finite number (0 in jsdom)', () => {
    expect(Number.isFinite(getScreenAngle())).toBe(true);
  });
});

describe('isOrientationSupported', () => {
  it('returns a boolean', () => {
    expect(typeof isOrientationSupported()).toBe('boolean');
  });
});

describe('OrientationCapture', () => {
  it('delivers fed samples through onSample and stops cleanly', () => {
    const got: GravitySample[] = [];
    const cap = new OrientationCapture({ onSample: (s) => got.push(s) });
    cap.start();
    expect(cap.active).toBe(true);
    cap.feed({ gravity: { x: 0, y: 0, z: -1 }, source: 'orientation' });
    expect(got.length).toBe(1);
    cap.stop();
    expect(cap.active).toBe(false);
    // No more samples after stop.
    cap.feed({ gravity: { x: 1, y: 0, z: 0 }, source: 'orientation' });
    expect(got.length).toBe(1);
  });

  it('does not fire onNoData once a sample has been fed', async () => {
    let noData = false;
    const cap = new OrientationCapture({ onSample: () => {}, onNoData: () => (noData = true) });
    cap.start();
    cap.feed({ gravity: { x: 0, y: 0, z: -1 }, source: 'orientation' });
    await new Promise((r) => setTimeout(r, 30));
    cap.stop();
    expect(noData).toBe(false);
  });
});
