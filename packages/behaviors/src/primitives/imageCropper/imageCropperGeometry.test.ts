import { describe, expect, it } from '@rstest/core';
import type { ImageCrop } from '../../image/cropImage';
import {
  clampCrop,
  coverSize,
  cropAt,
  fullCrop,
  nudge,
  type Point,
  paint,
  panBy,
  pinchStep,
  pinchZoom,
  rootDescription,
  type Size,
  selectionValues,
  stepZoom,
  viewportToSource,
  zoomAbout,
} from './imageCropperGeometry';

const key = (
  k: string,
  mods: Partial<Record<'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey', boolean>> = {},
) => ({
  key: k,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('coverSize and paint().selection (DS lib/geometry.test.ts)', () => {
  it('covers a square frame with an undistorted landscape image', () => {
    const natural = { width: 400, height: 200 };
    const frame = { width: 100, height: 100 };
    expect(coverSize(natural, frame)).toEqual({ width: 200, height: 100 });
    expect(paint(fullCrop(natural, 1), 1, natural, frame).selection).toEqual({
      x: 50,
      y: 0,
      width: 100,
      height: 100,
    });
  });

  it('covers a square frame with an undistorted portrait image', () => {
    const natural = { width: 200, height: 400 };
    const frame = { width: 100, height: 100 };
    expect(coverSize(natural, frame)).toEqual({ width: 100, height: 200 });
    expect(paint(fullCrop(natural, 1), 1, natural, frame).selection).toEqual({
      x: 0,
      y: 50,
      width: 100,
      height: 100,
    });
  });

  it('covers a rectangular frame without changing the source aspect ratio', () => {
    const natural = { width: 300, height: 300 };
    const frame = { width: 200, height: 100 };
    expect(coverSize(natural, frame)).toEqual({ width: 200, height: 200 });
    expect(paint(fullCrop(natural, 2), 1, natural, frame).selection).toEqual({
      x: 0,
      y: 50,
      width: 200,
      height: 100,
    });
  });

  it('paints a centred zoom-1 crop with no offset', () => {
    const natural = { width: 400, height: 200 };
    expect(paint(fullCrop(natural, 1), 1, natural, { width: 100, height: 100 }).offset).toEqual({
      x: 0,
      y: 0,
    });
  });
});

describe('fullCrop and cropAt', () => {
  it('takes the largest centred crop of the aspect', () => {
    expect(fullCrop({ width: 400, height: 200 }, 1)).toEqual({
      x: 100,
      y: 0,
      width: 200,
      height: 200,
    });
    const wide = fullCrop({ width: 600, height: 300 }, 16 / 9);
    expect(wide.width).toBeCloseTo(533.3333333333, 9);
    expect(wide.height).toBe(300);
    expect(wide.x).toBeCloseTo((600 - wide.width) / 2, 12);
    expect(wide.y).toBe(0);
  });

  it('sizes the crop fullCrop/zoom and keeps it inside the image', () => {
    expect(cropAt({ width: 400, height: 200 }, 1, 2, { x: 200, y: 100 })).toEqual({
      x: 150,
      y: 50,
      width: 100,
      height: 100,
    });
    expect(cropAt({ width: 400, height: 200 }, 1, 2, { x: 0, y: 500 })).toEqual({
      x: 0,
      y: 100,
      width: 100,
      height: 100,
    });
  });

  it('clampCrop keeps a crop inside the image', () => {
    expect(
      clampCrop({ x: -5, y: 300, width: 100, height: 100 }, { width: 400, height: 200 }),
    ).toEqual({
      x: 0,
      y: 100,
      width: 100,
      height: 100,
    });
  });
});

describe('zoomAbout', () => {
  const natural = { width: 400, height: 200 };

  it('keeps the anchor still on a zoom-in about an interior anchor, with no clamp needed', () => {
    const crop = fullCrop(natural, 1); // 100,0 200×200
    const anchor = { x: 150, y: 40 };
    const next = zoomAbout(crop, natural, 1, 2, anchor);
    expect(next.width).toBe(100);
    // the anchor keeps its fraction of the crop
    expect((anchor.x - next.x) / next.width).toBeCloseTo((anchor.x - crop.x) / crop.width, 12);
    expect((anchor.y - next.y) / next.height).toBeCloseTo((anchor.y - crop.y) / crop.height, 12);
    expect(next).toEqual({ x: 125, y: 20, width: 100, height: 100 });
  });

  it('stays inside the image on a zoom-out at an edge', () => {
    const crop = { x: 0, y: 0, width: 100, height: 100 }; // zoom 2 at the top left
    const next = zoomAbout(crop, natural, 1, 1, { x: 100, y: 100 }); // unclamped: -100, -100
    expect(next).toEqual({ x: 0, y: 0, width: 200, height: 200 });
  });
});

describe('nudge', () => {
  it.each([
    ['ArrowRight 1', 'ArrowRight', {}, { x: 1, y: 0 }],
    ['ArrowLeft 1', 'ArrowLeft', {}, { x: -1, y: 0 }],
    ['ArrowDown 1', 'ArrowDown', {}, { x: 0, y: 1 }],
    ['ArrowUp 1', 'ArrowUp', {}, { x: 0, y: -1 }],
    ['ArrowRight Shift 10', 'ArrowRight', { shiftKey: true }, { x: 10, y: 0 }],
    ['ArrowUp Ctrl 50', 'ArrowUp', { ctrlKey: true }, { x: 0, y: -50 }],
    ['ArrowLeft Meta 50', 'ArrowLeft', { metaKey: true }, { x: -50, y: 0 }],
    ['ArrowDown Ctrl+Shift 50', 'ArrowDown', { ctrlKey: true, shiftKey: true }, { x: 0, y: 50 }],
  ] as const)('%s', (_label, k, mods, expected) => {
    expect(nudge(key(k, mods), false)).toEqual(expected);
  });

  it('leaves Alt+arrow and other keys unhandled', () => {
    expect(nudge(key('ArrowRight', { altKey: true }), false)).toBeNull();
    expect(nudge(key('Enter'), false)).toBeNull();
    expect(nudge(key('+'), false)).toBeNull();
  });

  it('swaps Left and Right in RTL', () => {
    expect(nudge(key('ArrowRight'), true)).toEqual({ x: -1, y: 0 });
    expect(nudge(key('ArrowLeft', { shiftKey: true }), true)).toEqual({ x: 10, y: 0 });
    expect(nudge(key('ArrowUp'), true)).toEqual({ x: 0, y: -1 });
  });
});

describe('stepZoom and pinchZoom', () => {
  it('steps by 0.1 and clamps at min and max', () => {
    expect(stepZoom(1, 1, 1, 5)).toBe(1.1);
    expect(stepZoom(1, -1, 1, 5)).toBe(1);
    expect(stepZoom(4.95, 1, 1, 5)).toBe(5);
  });

  it('follows the threshold, the scale clamp, the square and min/max', () => {
    expect(pinchZoom(2, 101, 100, 1, 5)).toBe(2); // |Δ| = 1, not past the threshold
    expect(pinchZoom(2, 102, 100, 1, 5)).toBeCloseTo(2.0808, 12);
    expect(pinchZoom(1, 300, 100, 1, 5)).toBe(4); // scale 3 → 2, squared
    expect(pinchZoom(4, 10, 100, 1, 5)).toBe(1); // scale 0.1 → 0.5, squared
    expect(pinchZoom(2, 300, 100, 1, 5)).toBe(5); // max
    expect(pinchZoom(1.2, 80, 100, 1, 5)).toBe(1); // min
  });
});

describe('selectionValues and rootDescription (Task 0 Avatar ARIA literals)', () => {
  const PORTRAIT = { width: 200, height: 300 };
  const frame = { width: 100, height: 100 };

  it('matches DS at zoom 1', () => {
    const crop = fullCrop(PORTRAIT, 1);
    expect(selectionValues(crop, PORTRAIT, 1)).toEqual({
      now: 50,
      max: 100,
      text: 'Image position X 0, Y 50 pixels. Zoom 100%.',
    });
    expect(rootDescription(1, paint(crop, 1, PORTRAIT, frame).selection)).toBe(
      'Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 25px from the top with a size of 100px by 100px.',
    );
  });

  it('matches DS at zoom 2.3 (+ ×13)', () => {
    let zoom = 1;
    let crop = fullCrop(PORTRAIT, 1);
    for (let i = 0; i < 13; i++) {
      const next = stepZoom(zoom, 1, 1, 5);
      crop = zoomAbout(crop, PORTRAIT, 1, next, {
        x: crop.x + crop.width / 2,
        y: crop.y + crop.height / 2,
      });
      zoom = next;
    }
    expect(selectionValues(crop, PORTRAIT, zoom)).toEqual({
      now: 107,
      max: 213,
      text: 'Image position X 57, Y 107 pixels. Zoom 230%.',
    });
    expect(rootDescription(zoom, paint(crop, zoom, PORTRAIT, frame).selection)).toBe(
      'Image cropper preview, 2.30x zoom, 0 degrees rotation. Crop positioned at 0px from the left and 25px from the top with a size of 100px by 100px.',
    );
  });

  it('gives the DS before-ready values', () => {
    expect(selectionValues(null, null, 1)).toEqual({
      now: 0,
      max: 0,
      text: 'Image position X 0, Y 0 pixels. Zoom 100%.',
    });
    expect(rootDescription(1, null)).toBe('Image cropper preview loading');
  });

  it('rounds the Landscape selection rect (Task 0 dump: --crop-x 17.5px in a 280×157.5 frame)', () => {
    const natural = { width: 600, height: 300 };
    const landscapeFrame = { width: 280, height: 157.5 };
    expect(
      rootDescription(1, paint(fullCrop(natural, 16 / 9), 1, natural, landscapeFrame).selection),
    ).toBe(
      'Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 18px from the left and 0px from the top with a size of 280px by 158px.',
    );
  });
});

// ---------------------------------------------------------------------------------------------
// Zag equivalence (R186): a reference viewport-px model written from the cited Zag lines.
// ---------------------------------------------------------------------------------------------

type Ref = { zoom: number; offset: Point };
type Fixture = { natural: Size; frame: Size; min: number; max: number };

const clampValue = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Zag's world for one fixture: the cover viewport, its centre and the fixed crop (viewport px). */
const world = (f: Fixture) => {
  const viewport = coverSize(f.natural, f.frame);
  return {
    viewport,
    center: { x: viewport.width / 2, y: viewport.height / 2 },
    crop: {
      x: (viewport.width - f.frame.width) / 2,
      y: (viewport.height - f.frame.height) / 2,
      width: f.frame.width,
      height: f.frame.height,
    },
  };
};

/** Zag `clampOffset`, fixed branch, rotation 0 (utils/crop.mjs:329-345); AABB = viewport·zoom. */
const refClampOffset = (f: Fixture, zoom: number, offset: Point): Point => {
  const { viewport, center, crop } = world(f);
  const aw = viewport.width * zoom;
  const ah = viewport.height * zoom;
  return {
    x: clampValue(offset.x, crop.x + crop.width - center.x - aw / 2, crop.x - center.x + aw / 2),
    y: clampValue(offset.y, crop.y + crop.height - center.y - ah / 2, crop.y - center.y + ah / 2),
  };
};

/** Zag `updateZoom` (machine.mjs:460-536), fixed crop, rotation 0. */
const refUpdateZoom = (f: Fixture, s: Ref, next: number, point: Point, panDelta?: Point): Ref => {
  if (next === s.zoom && panDelta) {
    return {
      zoom: s.zoom,
      offset: refClampOffset(f, s.zoom, { x: s.offset.x + panDelta.x, y: s.offset.y + panDelta.y }),
    };
  }
  if (next === s.zoom) return s;
  const { center } = world(f);
  const k = next / s.zoom;
  let offset = {
    x: (1 - k) * (point.x - center.x) + k * s.offset.x,
    y: (1 - k) * (point.y - center.y) + k * s.offset.y,
  };
  if (panDelta) {
    offset = refClampOffset(f, next, { x: offset.x + panDelta.x, y: offset.y + panDelta.y });
  } else if (next < s.zoom) {
    offset = refClampOffset(f, next, offset);
  }
  return { zoom: next, offset };
};

const refWheel = (f: Fixture, s: Ref, deltaY: number, point: Point) =>
  refUpdateZoom(
    f,
    s,
    clampValue(s.zoom + 0.1 * (Math.sign(deltaY) < 0 ? 1 : -1), f.min, f.max),
    point,
  );

/** Key zoom: Zag's `point` defaults to the crop centre (machine.mjs:469-471). */
const refKeyZoom = (f: Fixture, s: Ref, dir: 1 | -1) => {
  const { crop } = world(f);
  return refUpdateZoom(f, s, clampValue(s.zoom + 0.1 * dir, f.min, f.max), {
    x: crop.x + crop.width / 2,
    y: crop.y + crop.height / 2,
  });
};

/** Pan: `offsetStart + Δ`, clamped (machine.mjs:388-405); nudge: offset + step (:604-618). */
const refMove = (f: Fixture, s: Ref, d: Point): Ref => ({
  zoom: s.zoom,
  offset: refClampOffset(f, s.zoom, { x: s.offset.x + d.x, y: s.offset.y + d.y }),
});

/** One pinch move (machine.mjs:562-577, :478-482). */
const refPinch = (
  f: Fixture,
  s: Ref,
  lastDistance: number,
  lastMid: Point,
  distance: number,
  mid: Point,
) => {
  const scale = Math.abs(lastDistance - distance) > 1 ? distance / lastDistance : 1;
  const next = clampValue(s.zoom * clampValue(scale, 0.5, 2) ** 2, f.min, f.max);
  return refUpdateZoom(f, s, next, mid, { x: mid.x - lastMid.x, y: mid.y - lastMid.y });
};

/** DS closed form (ImageCropper.tsx:107-119): Zag state → source crop x/y. */
const dsSource = (f: Fixture, s: Ref): Point => {
  const { viewport, crop } = world(f);
  const scale = f.natural.width / viewport.width;
  return {
    x: ((crop.x - s.offset.x - viewport.width / 2) / s.zoom + viewport.width / 2) * scale,
    y: ((crop.y - s.offset.y - viewport.height / 2) / s.zoom + viewport.height / 2) * scale,
  };
};

/** Seeded PRNG (mulberry32), so a failing sequence replays. */
const mulberry32 = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

describe('Zag equivalence (R186)', () => {
  const fixtures = {
    landscape: {
      natural: { width: 600, height: 300 },
      frame: { width: 280, height: 157.5 },
      min: 1,
      max: 4,
    },
    portrait: {
      natural: { width: 200, height: 300 },
      frame: { width: 100, height: 100 },
      min: 1,
      max: 4,
    },
    square: {
      natural: { width: 300, height: 300 },
      frame: { width: 64, height: 64 },
      min: 1,
      max: 4,
    },
  } satisfies Record<string, Fixture>;

  it.each(Object.keys(fixtures) as (keyof typeof fixtures)[])(
    '%s: 200 random sequences paint as Zag within 1e-9',
    name => {
      const f = fixtures[name];
      const aspect = f.frame.width / f.frame.height;
      const { viewport, crop: sel } = world(f);
      const scale = f.natural.width / viewport.width;
      const rand = mulberry32(name.length * 7919);
      const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
      const framePoint = () => ({
        x: between(sel.x, sel.x + sel.width),
        y: between(sel.y, sel.y + sel.height),
      });
      const viewportPoint = () => ({
        x: between(0, viewport.width),
        y: between(0, viewport.height),
      });
      let steps = 0;

      for (let seq = 0; seq < 200; seq++) {
        let ref: Ref = { zoom: 1, offset: { x: 0, y: 0 } };
        let zoom = 1;
        let crop: ImageCrop = fullCrop(f.natural, aspect);
        const length = 5 + Math.floor(rand() * 25);

        for (let i = 0; i < length; i++) {
          const op = Math.floor(rand() * 5);
          if (op === 0) {
            // wheel at a frame point
            const p = framePoint();
            const deltaY = rand() < 0.5 ? -100 : 100;
            ref = refWheel(f, ref, deltaY, p);
            const next = stepZoom(zoom, deltaY < 0 ? 1 : -1, f.min, f.max);
            crop = zoomAbout(
              crop,
              f.natural,
              aspect,
              next,
              viewportToSource(p, crop, zoom, f.natural, f.frame),
            );
            zoom = next;
          } else if (op === 1) {
            // pan by a random delta
            const d = { x: between(-150, 150), y: between(-150, 150) };
            ref = refMove(f, ref, d);
            crop = panBy(crop, f.natural, d, scale, zoom);
          } else if (op === 2) {
            // nudge
            const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'] as const;
            const event = key(keys[Math.floor(rand() * 4)] ?? 'ArrowUp', {
              shiftKey: rand() < 0.3,
              ctrlKey: rand() < 0.2,
            });
            const d = nudge(event, false) as Point;
            ref = refMove(f, ref, d);
            crop = panBy(crop, f.natural, d, scale, zoom);
          } else if (op === 3) {
            // + / -
            const dir = rand() < 0.5 ? 1 : -1;
            ref = refKeyZoom(f, ref, dir);
            const next = stepZoom(zoom, dir, f.min, f.max);
            crop = zoomAbout(crop, f.natural, aspect, next, {
              x: crop.x + crop.width / 2,
              y: crop.y + crop.height / 2,
            });
            zoom = next;
          } else {
            // one pinch: a start, then 1-3 moves with a random spread and midpoint
            let lastDistance = between(20, 200);
            let lastMid = viewportPoint();
            const moves = 1 + Math.floor(rand() * 3);
            for (let m = 0; m < moves; m++) {
              const distance = rand() < 0.2 ? lastDistance + between(-1, 1) : between(10, 400);
              const mid = viewportPoint();
              ref = refPinch(f, ref, lastDistance, lastMid, distance, mid);
              const next = pinchZoom(zoom, distance, lastDistance, f.min, f.max);
              crop = pinchStep(
                crop,
                f.natural,
                aspect,
                zoom,
                next,
                viewportToSource(mid, crop, zoom, f.natural, f.frame),
                { x: mid.x - lastMid.x, y: mid.y - lastMid.y },
                scale,
              );
              zoom = next;
              lastDistance = distance;
              lastMid = mid;
            }
          }

          const painted = paint(crop, zoom, f.natural, f.frame);
          expect(Math.abs(zoom - ref.zoom)).toBeLessThan(1e-9);
          expect(Math.abs(painted.offset.x - ref.offset.x)).toBeLessThan(1e-9);
          expect(Math.abs(painted.offset.y - ref.offset.y)).toBeLessThan(1e-9);
          const back = dsSource(f, ref);
          expect(Math.abs(back.x - crop.x)).toBeLessThan(1e-9);
          expect(Math.abs(back.y - crop.y)).toBeLessThan(1e-9);
          const full = fullCrop(f.natural, aspect);
          expect(crop.width).toBe(full.width / zoom);
          expect(crop.height).toBe(full.height / zoom);
          steps++;
        }
      }
      expect(steps).toBeGreaterThan(1000);
    },
  );

  it('pinchStep clamps once, as Zag does; zoomAbout then panBy would clamp twice', () => {
    // 200² source in a 100² frame (s = 2). Zoom 4 → 2 about the crop's right edge at x = 0
    // overshoots to x = −50; the pan pulls the crop 30 source px right.
    const f: Fixture = {
      natural: { width: 200, height: 200 },
      frame: { width: 100, height: 100 },
      min: 1,
      max: 4,
    };
    const crop = cropAt(f.natural, 1, 4, { x: 25, y: 100 }); // x 0, width 50
    expect(crop.x).toBe(0);
    const mid = { x: 100, y: 50 }; // the crop's right edge in viewport px
    const anchor = viewportToSource(mid, crop, 4, f.natural, f.frame);
    expect(anchor.x).toBe(50);
    const panDelta = { x: -30, y: 0 }; // crop moves +30·2/2 = +30

    const once = pinchStep(crop, f.natural, 1, 4, 2, anchor, panDelta, 2);
    const twice = panBy(zoomAbout(crop, f.natural, 1, 2, anchor), f.natural, panDelta, 2, 2);
    expect(once.x).toBe(0);
    expect(twice.x).toBe(30);

    // Zag's reference agrees with pinchStep: start at zoom 4 with the matching offset.
    const start: Ref = { zoom: 4, offset: paint(crop, 4, f.natural, f.frame).offset };
    const ref = refUpdateZoom(f, start, 2, mid, panDelta);
    expect(paint(once, 2, f.natural, f.frame).offset.x).toBeCloseTo(ref.offset.x, 9);
    expect(paint(twice, 2, f.natural, f.frame).offset.x).not.toBeCloseTo(ref.offset.x, 3);
  });

  it('never rounds: a 0.3 px pan at zoom 4 moves crop.x by exactly −0.3·s/4', () => {
    const natural = { width: 300, height: 300 };
    const s = 3; // 300 source px over a 100 px viewport
    const crop = cropAt(natural, 1, 4, { x: 150, y: 150 });
    const next = panBy(crop, natural, { x: 0.3, y: 0 }, s, 4);
    expect(next.x).toBe(crop.x - (0.3 * s) / 4);
    expect(next.y).toBe(crop.y);
  });
});
