// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { describe, expect, it } from 'vitest';
import { csvField, toCsv } from '../src/csv';
import type { Measurement } from '../src/types';

const base: Measurement = {
  id: 1,
  label: 'Slope 1',
  mode: 'angle',
  angle: 22.5,
  grade: 41.4,
  roofPitch: '5:12',
  ratio: '1:2.4',
  at: Date.UTC(2026, 7, 2, 10, 30, 0),
};

describe('csvField', () => {
  it('leaves plain fields untouched', () => {
    expect(csvField('plain')).toBe('plain');
  });
  it('quotes fields with commas', () => {
    expect(csvField('a,b')).toBe('"a,b"');
  });
  it('escapes embedded quotes', () => {
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
  });
  it('quotes newlines', () => {
    expect(csvField('a\nb')).toBe('"a\nb"');
  });
});

describe('toCsv', () => {
  it('emits a header row', () => {
    const csv = toCsv([]);
    expect(csv.split('\n')[0]).toBe('label,mode,angle_deg,tilt_x_deg,tilt_y_deg,grade_pct,roof_pitch,ratio,iso_time');
  });
  it('serialises a measurement with ISO time', () => {
    const csv = toCsv([base]);
    const row = csv.split('\n')[1];
    expect(row).toContain('Slope 1');
    expect(row).toContain('22.5');
    expect(row).toContain('5:12');
    expect(row).toContain('2026-08-02T10:30:00.000Z');
  });
  it('leaves per-axis and grade blank when not applicable (NaN)', () => {
    const vertex: Measurement = { ...base, label: 'Angle 2', mode: 'photo', grade: NaN, roofPitch: '—', ratio: '—', tiltX: undefined };
    const row = toCsv([vertex]).split('\n')[1];
    // tilt_x, tilt_y and grade columns are empty.
    expect(row).toBe('Angle 2,photo,22.5,,,,—,—,2026-08-02T10:30:00.000Z');
  });
  it('quotes a label containing a comma', () => {
    const m: Measurement = { ...base, label: 'Shelf, kitchen', tiltX: 1, tiltY: -0.5 };
    const row = toCsv([m]).split('\n')[1];
    expect(row.startsWith('"Shelf, kitchen"')).toBe(true);
  });
  it('ends with a trailing newline', () => {
    expect(toCsv([base]).endsWith('\n')).toBe(true);
  });
});
