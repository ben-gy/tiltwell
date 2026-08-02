// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PhotoProtractor } from '../src/photo';

/** Canvas and photo are the same size, so a client coordinate is an image pixel. */
const SIZE = 300;

/** A 2D context that records nothing — jsdom has no canvas backend, and these
 *  tests are about the drag bookkeeping rather than the pixels. */
function stubContext(): CanvasRenderingContext2D {
  return new Proxy({} as CanvasRenderingContext2D, {
    get: (_target, prop) => (prop === 'measureText' ? () => ({ width: 0 }) : () => {}),
    set: () => true,
  });
}

class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = SIZE;
  naturalHeight = SIZE;
  set src(_url: string) {
    queueMicrotask(() => this.onload?.());
  }
}

const realImage = globalThis.Image;
const ctx = stubContext();

/** A protractor over a decoded photo, ready for presses. */
async function loaded(): Promise<PhotoProtractor> {
  const canvas = document.createElement('canvas');
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE);
  canvas.getContext = (() => ctx) as HTMLCanvasElement['getContext'];
  const protractor = new PhotoProtractor(canvas);
  await protractor.load(new Blob());
  return protractor;
}

/** The current reading, rounded — null when there is nothing to measure. */
function angle(protractor: PhotoProtractor): number | null {
  const m = protractor.measurement();
  return m === null ? null : Math.round(m.angle * 10) / 10;
}

beforeEach(() => {
  globalThis.Image = FakeImage as unknown as typeof Image;
  URL.createObjectURL = () => 'blob:photo';
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  globalThis.Image = realImage;
});

describe('PhotoProtractor presses', () => {
  it('places a point where the press landed', async () => {
    const p = await loaded();
    expect(p.grabOrAdd(100, 100, 1)).toBe(false);
    expect(p.grabOrAdd(200, 100, 1)).toBe(false);
    expect(p.pointCount).toBe(2);
    expect(angle(p)).toBe(0);
  });

  it('grabs a point already down rather than adding a fourth', async () => {
    const p = await loaded();
    p.grabOrAdd(100, 100, 1);
    p.grabOrAdd(200, 100, 1);
    p.grabOrAdd(200, 200, 1);
    expect(p.pointCount).toBe(3);
    // Pressing the vertex itself must grab it, not count as a 4th tap.
    expect(p.grabOrAdd(200, 100, 1)).toBe(true);
    expect(p.pointCount).toBe(3);
    expect(p.dragging).toBe(true);
  });

  it('starts over on a press in empty space with three points down', async () => {
    const p = await loaded();
    p.grabOrAdd(100, 100, 1);
    p.grabOrAdd(200, 100, 1);
    p.grabOrAdd(200, 200, 1);
    expect(p.grabOrAdd(20, 280, 1)).toBe(false);
    expect(p.pointCount).toBe(1);
    expect(angle(p)).toBeNull();
  });

  it('drags the grabbed point and follows live', async () => {
    const p = await loaded();
    p.grabOrAdd(100, 100, 1);
    p.grabOrAdd(200, 100, 1);
    expect(p.grabOrAdd(200, 100, 1)).toBe(true);
    p.dragTo(200, 150, 1);
    expect(angle(p)).toBe(26.6);
    p.dragTo(200, 200, 1);
    expect(angle(p)).toBe(45);
    p.endDrag(1);
    expect(p.dragging).toBe(false);
    expect(angle(p)).toBe(45);
  });
});

describe('PhotoProtractor multi-touch', () => {
  /** Two points down, the second one held by pointer 1 and dragged to 45°. */
  async function midDrag(): Promise<PhotoProtractor> {
    const p = await loaded();
    p.grabOrAdd(100, 100, 1);
    p.grabOrAdd(200, 100, 1);
    p.grabOrAdd(200, 100, 1);
    p.dragTo(200, 200, 1);
    expect(angle(p)).toBe(45);
    return p;
  }

  it('ignores a second finger landing in empty space', async () => {
    const p = await midDrag();
    // No grab, so the caller never captures it — and no stray point either.
    expect(p.grabOrAdd(280, 20, 2)).toBe(false);
    expect(p.pointCount).toBe(2);
    expect(angle(p)).toBe(45);
  });

  it('ignores a second finger landing on another point', async () => {
    const p = await midDrag();
    expect(p.grabOrAdd(100, 100, 2)).toBe(false);
    expect(p.pointCount).toBe(2);
    expect(angle(p)).toBe(45);
  });

  it('never lets a second finger move the held point', async () => {
    const p = await midDrag();
    p.grabOrAdd(280, 20, 2);
    // A pinch: the second finger spreads away. The reading must not follow it.
    p.dragTo(290, 10, 2);
    p.dragTo(299, 0, 2);
    expect(angle(p)).toBe(45);
  });

  it('keeps the drag alive when the second finger lifts', async () => {
    const p = await midDrag();
    p.grabOrAdd(280, 20, 2);
    p.endDrag(2);
    expect(p.dragging).toBe(true);
    // The first finger is still down and still in charge.
    p.dragTo(200, 300, 1);
    expect(angle(p)).toBe(63.4);
    p.endDrag(1);
    expect(p.dragging).toBe(false);
  });

  it('frees the point for a fresh grab once the first finger lifts', async () => {
    const p = await midDrag();
    p.endDrag(1);
    expect(p.grabOrAdd(200, 200, 2)).toBe(true);
    p.dragTo(200, 100, 2);
    expect(angle(p)).toBe(0);
  });
});
