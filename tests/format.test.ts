// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { describe, expect, it } from 'vitest';
import {
  formatDeg,
  formatSignedDeg,
  formatGrade,
  describeLevel,
  summaryLine,
  formatClock,
} from '../src/format';
import type { Measurement } from '../src/types';

describe('formatDeg', () => {
  it('one decimal with a degree sign', () => {
    expect(formatDeg(1.234)).toBe('1.2°');
    expect(formatDeg(90)).toBe('90.0°');
  });
  it('non-finite → em dash', () => {
    expect(formatDeg(NaN)).toBe('—');
    expect(formatDeg(Infinity)).toBe('—');
  });
});

describe('formatSignedDeg', () => {
  it('adds an explicit + for positive', () => {
    expect(formatSignedDeg(1.2)).toBe('+1.2°');
  });
  it('keeps the minus for negative', () => {
    expect(formatSignedDeg(-1.2)).toBe('-1.2°');
  });
  it('zero has no plus', () => {
    expect(formatSignedDeg(0)).toBe('0.0°');
  });
});

describe('formatGrade', () => {
  it('one decimal under 10 %', () => {
    expect(formatGrade(5.5)).toBe('5.5 %');
  });
  it('whole numbers at 10 % and above', () => {
    expect(formatGrade(150)).toBe('150 %');
  });
  it('non-finite → em dash', () => {
    expect(formatGrade(NaN)).toBe('—');
  });
  it('a tan blow-up near vertical → em dash, never a 21-digit string', () => {
    expect(formatGrade(Math.tan((89.999 * Math.PI) / 180) * 100)).toBe('—');
    expect(formatGrade(Math.tan((90 * Math.PI) / 180) * 100)).toBe('—');
  });
});

describe('describeLevel', () => {
  it('within tolerance reads Level', () => {
    expect(describeLevel(0.1)).toBe('Level');
  });
  it('outside tolerance reports how far off', () => {
    expect(describeLevel(1.5)).toBe('1.5° off level');
  });
});

describe('summaryLine', () => {
  it('includes the label, the numbers and the URL', () => {
    const m: Measurement = {
      id: 1,
      label: 'Shelf',
      mode: 'level',
      angle: 1.2,
      grade: 2.1,
      roofPitch: '0.5:12',
      ratio: '1:48',
      at: 0,
    };
    const line = summaryLine(m);
    expect(line).toContain('Shelf');
    expect(line).toContain('1.2°');
    expect(line).toContain('tiltwell.benrichardson.dev');
  });
});

describe('formatClock', () => {
  it('formats as HH:MM:SS', () => {
    expect(formatClock(0)).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});
