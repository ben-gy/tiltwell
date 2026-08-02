// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson <hi@ben.gy>
// Additional permissions under AGPL-3.0 section 7 apply — see ADDITIONAL-TERMS.md.

import { describe, expect, it } from 'vitest';
import { buildPdfBytes, contentStream, fitBox, pageSizeFor, pdfText, type PdfDoc } from '../src/pdf';

/** A stand-in for the JPEG payload — the writer embeds the bytes verbatim. */
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x28, 0x29, 0x5c, 0xff, 0xd9]);

const doc: PdfDoc = {
  jpeg,
  imgW: 1600,
  imgH: 1200,
  title: 'Tiltwell — annotated photo',
  lines: ['Slope 22.5° · 41.4 % · 5:12 · 1:2.4', 'Measured 2 Aug 2026'],
  footer: 'Measured on-device. Nothing was uploaded.',
};

const latin1 = (bytes: Uint8Array): string => String.fromCharCode(...bytes);

describe('pdfText', () => {
  it('leaves plain ASCII untouched', () => {
    expect(pdfText('Slope 22.5 deg')).toBe('Slope 22.5 deg');
  });
  it('escapes the string delimiters and the backslash', () => {
    expect(pdfText('a(b)c\\d')).toBe('a\\(b\\)c\\\\d');
  });
  it('keeps the Latin-1 punctuation the angle readout uses', () => {
    // ° is 0xB0 and · is 0xB7 in WinAnsi, exactly as in Latin-1.
    expect(pdfText('22.5° · ok')).toBe('22.5° · ok');
  });
  it('maps an em dash to its WinAnsi code rather than dropping it', () => {
    const out = pdfText('a — b');
    expect(out).toHaveLength(5);
    expect(out.charCodeAt(2)).toBe(0x97);
  });
  it('replaces characters WinAnsi cannot show with a question mark', () => {
    expect(pdfText('角')).toBe('?');
  });
  it('flattens control characters to spaces', () => {
    expect(pdfText('a\nb')).toBe('a b');
  });
});

describe('pageSizeFor', () => {
  it('uses portrait A4 for a portrait photo', () => {
    expect(pageSizeFor(1200, 1600)).toEqual({ width: 595, height: 842 });
  });
  it('turns the page landscape for a landscape photo', () => {
    expect(pageSizeFor(1600, 1200)).toEqual({ width: 842, height: 595 });
  });
  it('treats a square photo as portrait', () => {
    expect(pageSizeFor(1000, 1000)).toEqual({ width: 595, height: 842 });
  });
});

describe('fitBox', () => {
  it('shrinks to fit the limiting dimension and keeps the aspect', () => {
    const { w, h } = fitBox(1600, 1200, 800, 800);
    expect(w).toBeCloseTo(800, 6);
    expect(h).toBeCloseTo(600, 6);
  });
  it('is limited by height when the box is wide', () => {
    const { w, h } = fitBox(1000, 2000, 900, 400);
    expect(h).toBeCloseTo(400, 6);
    expect(w).toBeCloseTo(200, 6);
  });
  it('enlarges a small image up to the box', () => {
    expect(fitBox(100, 100, 500, 500)).toEqual({ w: 500, h: 500 });
  });
  it('returns nothing for a degenerate image or box', () => {
    expect(fitBox(0, 100, 500, 500)).toEqual({ w: 0, h: 0 });
    expect(fitBox(100, 100, 500, -1)).toEqual({ w: 0, h: 0 });
  });
});

describe('contentStream', () => {
  it('draws the image inside the page margins', () => {
    const page = pageSizeFor(doc.imgW, doc.imgH);
    const cm = /q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm \/Im0 Do Q/.exec(contentStream(doc, page));
    expect(cm).not.toBeNull();
    const [w, h, x, y] = cm!.slice(1).map(Number);
    expect(x).toBeGreaterThanOrEqual(40);
    expect(y).toBeGreaterThanOrEqual(40);
    expect(x + w).toBeLessThanOrEqual(page.width - 40);
    expect(y + h).toBeLessThanOrEqual(page.height - 40);
    expect(w / h).toBeCloseTo(doc.imgW / doc.imgH, 2);
  });
  it('writes one text run per note line plus the title and footer', () => {
    const ops = contentStream(doc, pageSizeFor(doc.imgW, doc.imgH));
    expect(ops.match(/ Tj ET/g)).toHaveLength(4);
    expect(ops).toContain('(Measured on-device. Nothing was uploaded.)');
    expect(ops).toMatch(/\(Tiltwell . annotated photo\)/);
  });
  it('still places the image when there are no note lines', () => {
    const page = pageSizeFor(doc.imgW, doc.imgH);
    const ops = contentStream({ ...doc, lines: [] }, page);
    const cm = /q ([\d.]+) 0 0 ([\d.]+) /.exec(ops);
    expect(Number(cm![1])).toBeGreaterThan(0);
    expect(Number(cm![2])).toBeGreaterThan(0);
  });
});

describe('buildPdfBytes', () => {
  const bytes = buildPdfBytes(doc);
  const text = latin1(bytes);

  it('starts with a PDF header and ends with the EOF marker', () => {
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.endsWith('%%EOF\n')).toBe(true);
  });

  it('embeds the JPEG verbatim as a DCTDecode XObject', () => {
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain(`/Width ${doc.imgW} /Height ${doc.imgH}`);
    expect(text).toContain(`/Length ${jpeg.length} >>\nstream\n`);
    const at = text.indexOf(latin1(jpeg));
    expect(at).toBeGreaterThan(0);
    expect(bytes.slice(at, at + jpeg.length)).toEqual(jpeg);
  });

  it('writes an xref whose offsets each land on their object header', () => {
    const startxref = Number(/startxref\n(\d+)\n/.exec(text)![1]);
    expect(text.slice(startxref, startxref + 4)).toBe('xref');
    const entries = [...text.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(entries).toHaveLength(7);
    entries.forEach((offset, i) => {
      expect(text.slice(offset, offset + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`);
    });
  });

  it('declares a trailer sized to match the objects written', () => {
    expect(text).toContain('/Size 8 /Root 1 0 R');
    expect(text).toContain('7 0 obj');
    expect(text).not.toContain('8 0 obj');
  });

  it('escapes the title so a bracket cannot break the string', () => {
    const odd = latin1(buildPdfBytes({ ...doc, title: 'Roof (north) \\ side' }));
    expect(odd).toContain('(Roof \\(north\\) \\\\ side)');
  });

  it('keeps the content-stream /Length in step with the stream it wrote', () => {
    const declared = Number(/<< \/Length (\d+) >>\nstream\n/.exec(text)![1]);
    const start = text.indexOf('<< /Length ');
    const streamAt = text.indexOf('stream\n', start) + 'stream\n'.length;
    expect(text.slice(streamAt + declared, streamAt + declared + '\nendstream'.length)).toBe('\nendstream');
  });
});
