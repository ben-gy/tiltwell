// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

/** Shared types across modules. */

export type MeasureMode = 'level' | 'angle' | 'photo';

/** A single captured reading the user keeps. */
export interface Measurement {
  id: number;
  label: string;
  mode: MeasureMode;
  /** Primary angle in degrees: tilt-from-horizontal (level) or slope (angle/photo). */
  angle: number;
  /** Per-axis tilt, level mode only. */
  tiltX?: number;
  tiltY?: number;
  /** Percent grade of `angle`. */
  grade: number;
  /** Roof-pitch label, e.g. "5:12". */
  roofPitch: string;
  /** Run-per-rise ratio label, e.g. "1:12". */
  ratio: string;
  /** Capture time (epoch ms). */
  at: number;
}
