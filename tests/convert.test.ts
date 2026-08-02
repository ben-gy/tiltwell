// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { describe, expect, it } from 'vitest';
import {
  degToGrade,
  gradeToDeg,
  degToRoofRise,
  roofPitchLabel,
  degToRunRatio,
  ratioLabel,
  rampVerdict,
  isConvertible,
  MAX_CONV_DEG,
} from '../src/convert';

describe('grade', () => {
  it('45° is a 100 % grade', () => {
    expect(degToGrade(45)).toBeCloseTo(100);
  });
  it('0° is flat', () => {
    expect(degToGrade(0)).toBeCloseTo(0);
  });
  it('round-trips through gradeToDeg', () => {
    for (const d of [0, 2.86, 4.76, 10, 26.57]) {
      expect(gradeToDeg(degToGrade(d))).toBeCloseTo(d, 4);
    }
  });
  it('100 % grade is 45°', () => {
    expect(gradeToDeg(100)).toBeCloseTo(45);
  });
});

describe('roof pitch', () => {
  it('45° rises 12 in 12', () => {
    expect(degToRoofRise(45)).toBeCloseTo(12);
  });
  it('labels a 4:12 roof from its angle', () => {
    const deg = (Math.atan(4 / 12) * 180) / Math.PI;
    expect(roofPitchLabel(deg)).toBe('4:12');
  });
  it('labels a 6:12 roof', () => {
    const deg = (Math.atan(6 / 12) * 180) / Math.PI;
    expect(roofPitchLabel(deg)).toBe('6:12');
  });
  it('rounds to a half unit', () => {
    const deg = (Math.atan(4.5 / 12) * 180) / Math.PI;
    expect(roofPitchLabel(deg)).toBe('4.5:12');
  });
  it('flat is 0:12', () => {
    expect(roofPitchLabel(0)).toBe('0:12');
  });
});

describe('ratio', () => {
  it('a 1:12 ramp angle → ~12', () => {
    const deg = (Math.atan(1 / 12) * 180) / Math.PI;
    expect(degToRunRatio(deg)).toBeCloseTo(12, 4);
    expect(ratioLabel(deg)).toBe('1:12');
  });
  it('flat → Infinity / "flat"', () => {
    expect(degToRunRatio(0)).toBe(Infinity);
    expect(ratioLabel(0)).toBe('flat');
  });
  it('45° → 1:1', () => {
    expect(ratioLabel(45)).toBe('1:1.0');
  });
});

describe('near-vertical conversions', () => {
  it('converts up to the limit and no further', () => {
    expect(isConvertible(0)).toBe(true);
    expect(isConvertible(-45)).toBe(true);
    expect(isConvertible(MAX_CONV_DEG)).toBe(true);
    expect(isConvertible(MAX_CONV_DEG + 0.1)).toBe(false);
    expect(isConvertible(NaN)).toBe(false);
  });
  it('shallow slopes are unaffected', () => {
    expect(roofPitchLabel(30)).toBe('7:12');
    expect(ratioLabel(30)).toBe('1:1.7');
  });
  it('never emits a label longer than a conversion tile can hold', () => {
    // tan diverges towards 90°, so an unbounded label wraps or overflows its
    // fixed-width tile and shoves everything below it down the page. Sweep the
    // whole range the sensor can produce, not just the round numbers.
    for (let deg = 0; deg <= 90.0001; deg += 0.001) {
      expect(roofPitchLabel(deg).length).toBeLessThanOrEqual(8);
      expect(ratioLabel(deg).length).toBeLessThanOrEqual(8);
    }
  });
  it('a hair off plumb reads the same as plumb', () => {
    // A sensor jitter of 0.02° must not change the rendered width at all.
    expect(roofPitchLabel(89.98)).toBe(roofPitchLabel(90));
    expect(ratioLabel(89.98)).toBe(ratioLabel(90));
  });
});

describe('rampVerdict', () => {
  it('flat', () => {
    expect(rampVerdict(0).level).toBe('flat');
  });
  it('1:20 is gentle', () => {
    const deg = (Math.atan(1 / 20) * 180) / Math.PI;
    expect(rampVerdict(deg).level).toBe('gentle');
  });
  it('1:14 is preferred', () => {
    const deg = (Math.atan(1 / 14) * 180) / Math.PI;
    expect(rampVerdict(deg).level).toBe('preferred');
  });
  it('1:12 is the maximum', () => {
    const deg = (Math.atan(1 / 12) * 180) / Math.PI;
    expect(rampVerdict(deg).level).toBe('max');
  });
  it('steeper than 1:12 is steep', () => {
    expect(rampVerdict(10).level).toBe('steep');
  });
  it('is sign-agnostic', () => {
    expect(rampVerdict(-10).level).toBe('steep');
  });
});
