// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Read from the project root — the jsdom environment gives modules an http:
// import.meta.url, so a file URL cannot be derived from it here.
const read = (rel: string): string => readFileSync(resolve(process.cwd(), rel), 'utf8');
const css = read('src/styles/main.css').replace(/\/\*[\s\S]*?\*\//g, '');

/** The value declared for `prop` in the last top-level block whose selector matches. */
function declared(selector: string, prop: string): string | null {
  const blocks = css.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  let value: string | null = null;
  for (const [, sel, body] of blocks) {
    if (sel.trim() !== selector) continue;
    const decl = body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
    if (decl) value = decl[1].trim();
  }
  return value;
}

describe('touch handling', () => {
  // A measuring instrument is tapped constantly — double-tap-to-zoom (and its
  // ~300ms click delay) has to be off everywhere. iOS ignores the viewport
  // `user-scalable` lock, so `touch-action` is the only lever that works.
  it('disables double-tap zoom on the document', () => {
    expect(declared('html', 'touch-action')).toBe('manipulation');
    expect(declared('body', 'touch-action')).toBe('manipulation');
  });

  it('keeps pinch zoom available', () => {
    expect(declared('html', 'touch-action')).not.toBe('none');
    expect(declared('body', 'touch-action')).not.toBe('none');
  });

  it('leaves the photo canvas fully owning its gestures', () => {
    expect(declared('#photo-canvas', 'touch-action')).toBe('none');
  });

  it('does not lock scaling in the viewport meta', () => {
    const viewport = read('index.html').match(/name="viewport"\s+content="([^"]*)"/)?.[1] ?? '';
    expect(viewport).not.toMatch(/user-scalable|maximum-scale/);
  });
});

describe('live readout layout', () => {
  // The readout is redrawn 30 times a second, so anything whose size follows the
  // value re-lays out the page several times a second under the user's finger.
  // Every live element has to reserve its space instead.
  it('keeps a conversion value on a single line', () => {
    expect(declared('.conv-val', 'white-space')).toBe('nowrap');
    expect(declared('.conv-val', 'overflow')).toBe('hidden');
  });

  it('stops a long value widening its column and re-wrapping the tile', () => {
    expect(declared('.conv-strip', 'grid-template-columns')).toBe('repeat(3, minmax(0, 1fr))');
  });

  it('reserves room for the tallest ramp verdict on a phone', () => {
    expect(declared('.ramp-verdict', 'min-height')).toBe('4.65em');
  });

  it('reserves the widest headline reading', () => {
    expect(declared('.readout-main', 'min-width')).toBe('5ch');
    expect(declared('.readout-main', 'font-variant-numeric')).toBe('tabular-nums');
  });
});
