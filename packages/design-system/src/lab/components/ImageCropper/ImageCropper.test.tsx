// The DS ImageCropper unit cases (`components/ImageCropper/ImageCropper.test.tsx`, 8) and e2e
// scenarios (`ImageCropper.e2e.ts`, 13) ported onto the lab twin by test id, plus the lab-only cases:
// part ids (R199), the named fixes (OB-IC*), the controlled anchor (R185), the cached-load
// notification (R196), the type pins (R132), the exports, look parity and the slider pattern.
// DS cases that read Zag CSS variables (`--crop-x`, `--image-zoom`, `--image-offset-x`) assert the
// image `transform`, the selection rect or the selection ARIA instead, named at each case.

import { createRef, type ReactNode, StrictMode, useLayoutEffect, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ChangeSource } from '@wallarm-org/behaviors';
import { patternProblems } from '@wallarm-org/behaviors/testing';

import * as Ds from '../../../components/ImageCropper';
import { defined, ofType } from '../../testing/dom';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { Slider, SliderControl, SliderThumb } from '../Slider';
import * as LabStories from './ImageCropper.stories';
import * as LabIndex from './index';
import {
  type CropImageOptions,
  cropImage,
  ImageCropper,
  type ImageCropperCrop,
  type ImageCropperCropChangeDetails,
  type ImageCropperCropChangeReason,
  ImageCropperGrid,
  type ImageCropperGridProps,
  ImageCropperImage,
  type ImageCropperImageProps,
  type ImageCropperProps,
  ImageCropperSelection,
  type ImageCropperSelectionProps,
  ImageCropperViewport,
  type ImageCropperViewportProps,
  type ImageCropperZoomChangeDetails,
  type ImageCropperZoomChangeReason,
} from './index';

// The DS jsdom mock (`ImageCropper.test.tsx:13-21`): a box measures its inline size, else 100. A
// box with only an inline `aspect-ratio` (the frame) takes its height from it, as a browser lays it
// out, so a non-square DS cropper gets ready too. The ResizeObserver keeps its callbacks so a test
// can resize the frame (OB-IC7).
const width = (el: HTMLElement) => Number.parseFloat(el.style.width) || 100;
const height = (el: HTMLElement) => {
  const own = Number.parseFloat(el.style.height);
  if (own) return own;
  const [w, h = 1] = el.style.aspectRatio.split('/').map(Number);
  return w ? (width(el) * h) / w : 100;
};
let observers: ResizeObserverCallback[] = [];
const NativeObserver = window.ResizeObserver;
class FakeResizeObserver implements ResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    observers.push(callback);
  }
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
}
beforeEach(() => {
  rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return new DOMRect(0, 0, width(this), height(this));
  });
  observers = [];
  window.ResizeObserver = FakeResizeObserver;
});
let restore: (() => void)[] = [];
afterEach(async () => {
  await act(async () => {
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  });
  for (const undo of restore.reverse()) undo();
  restore = [];
  rs.restoreAllMocks();
  window.ResizeObserver = NativeObserver;
});

/** DS `completeImage` (`ImageCropper.test.tsx:30-37`): a decoded size, then `load`. */
const completeImage = (image: HTMLElement, width = 400, height = 200) => {
  Object.defineProperties(image, {
    complete: { configurable: true, value: true },
    naturalWidth: { configurable: true, value: width },
    naturalHeight: { configurable: true, value: height },
  });
  fireEvent.load(image);
};

/** Stubs `HTMLImageElement` getters before mount (a cached image), restored after the test. */
const stubImages = (values: Record<string, unknown>) => {
  const proto = HTMLImageElement.prototype;
  for (const [key, value] of Object.entries(values)) {
    const own = Object.getOwnPropertyDescriptor(proto, key);
    Object.defineProperty(proto, key, { configurable: true, get: () => value });
    restore.push(() => {
      if (own) Object.defineProperty(proto, key, own);
      else Reflect.deleteProperty(proto, key);
    });
  }
};

// jsdom has no PointerEvent (`behaviors/drag.test.ts:11-21`): a MouseEvent with the pointer fields.
const pointer = (type: string, { x = 50, y = 50, id = 1 } = {}) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: 1,
  });
  return Object.assign(event, { pointerId: id, pointerType: 'mouse', isPrimary: true });
};
const press = (target: HTMLElement, at = { x: 50, y: 50 }) =>
  act(() => {
    target.dispatchEvent(pointer('pointerdown', at));
  });
const follow = (type: 'pointermove' | 'pointerup', at: { x: number; y: number }) =>
  act(() => {
    document.dispatchEvent(pointer(type, at));
  });
const drag = (target: HTMLElement, dx: number, dy: number) => {
  press(target);
  follow('pointermove', { x: 50 + dx, y: 50 + dy });
  follow('pointerup', { x: 50 + dx, y: 50 + dy });
};
const wheel = (target: HTMLElement, deltaY = -100) =>
  act(() => {
    target.dispatchEvent(
      new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaY,
        clientX: 25,
        clientY: 25,
      }),
    );
  });
const key = (target: HTMLElement, init: KeyboardEventInit) =>
  act(() => {
    fireEvent.keyDown(target, init);
  });

/** A src change is seen by the kernel's MutationObserver, a microtask after the commit. */
const flush = () => act(() => Promise.resolve());

const byId = (slot = '', base = 'cropper') => screen.getByTestId(slot ? `${base}--${slot}` : base);
type CropSpy = ReturnType<typeof rs.fn<NonNullable<ImageCropperProps['onCropChange']>>>;
const lastCrop = (spy: CropSpy) => spy.mock.calls.at(-1)?.[0];
const reasons = (spy: CropSpy) => spy.mock.calls.map(([, details]) => details.reason);

// A 400 × 200 source in the mocked 100 × 100 frame: cover viewport 200 × 100, 2 source px per
// viewport px at zoom 1, the full square crop 200 × 200 at x 100.
const FULL = { x: 100, y: 0, width: 200, height: 200 };

function Cropper({
  src = '/landscape.png',
  onLoad,
  onError,
  children,
  ...props
}: Omit<ImageCropperProps, 'onLoad' | 'onError'> & {
  src?: string;
  onLoad?: () => void;
  onError?: () => void;
}) {
  return (
    <ImageCropper data-testid='cropper' {...props}>
      <ImageCropperViewport>
        <ImageCropperImage src={src} onLoad={onLoad} onError={onError} />
        <ImageCropperSelection>
          <ImageCropperGrid />
        </ImageCropperSelection>
      </ImageCropperViewport>
      {children}
    </ImageCropper>
  );
}

/** Renders, loads the 400 × 200 source and returns the crop spy. */
const loaded = (
  props: Omit<ImageCropperProps, 'onLoad' | 'onError'> & {
    src?: string;
    onLoad?: () => void;
    onError?: () => void;
  } = {},
) => {
  const onCropChange = rs.fn<NonNullable<ImageCropperProps['onCropChange']>>();
  const view = render(<Cropper onCropChange={onCropChange} {...props} />);
  completeImage(byId('image'));
  return { ...view, onCropChange };
};

// Test components live at module scope: React Compiler outlines a callback that reads only an
// enclosing test's locals, and the outlined copy loses them (ReferenceError).

// DS drives the "prop request" leg through `api.setZoom(2)` (removed, spec §4 row 1): a lab Slider
// asks, and the owner never takes a value.
const Locked = ({ asked }: { asked: (value: number | 'slider', reason?: string) => void }) => {
  const [zoom] = useState(1);
  const handleZoom = (next: number, details: ImageCropperZoomChangeDetails) =>
    asked(next, details.reason);
  const handleSlider = () => asked('slider');
  return (
    <Cropper zoom={zoom} onZoomChange={handleZoom}>
      <Slider
        value={[zoom]}
        min={1}
        max={5}
        step={0.1}
        onValueChange={handleSlider}
        data-testid='zoom'
      >
        <SliderControl>
          <SliderThumb aria-label='Zoom image' />
        </SliderControl>
      </Slider>
    </Cropper>
  );
};

/** Calls `onCommit` from a layout effect of the commit that mounts it, after its children's refs. */
const Probe = ({ onCommit, children }: { onCommit: () => void; children: ReactNode }) => {
  useLayoutEffect(() => onCommit(), [onCommit]);
  return children;
};

describe('ImageCropper (DS unit cases, ported)', () => {
  it('cascades test ids and starts unavailable until measured', () => {
    const onCropChange = rs.fn<NonNullable<ImageCropperProps['onCropChange']>>();
    render(<Cropper onCropChange={onCropChange} />);
    for (const slot of ['frame', 'viewport', 'image', 'selection', 'grid']) {
      expect(byId(slot)).toBeInTheDocument();
    }
    // DS `api.ready` false → no crop yet, and busy.
    expect(onCropChange).not.toHaveBeenCalled();
    expect(byId()).toHaveAttribute('aria-busy', 'true');
    completeImage(byId('image'));
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(lastCrop(onCropChange)).toEqual(FULL);
    expect(byId()).not.toHaveAttribute('aria-busy');
    expect(byId('viewport').style.width).toBe('200px');
    expect(byId('viewport').style.height).toBe('100px');
    // Replaces DS `--crop-x: 50px` (a Zag CSS variable): the selection rect.
    expect(byId('selection').style.left).toBe('50px');
    expect(byId('selection').style.width).toBe('100px');
  });

  it('a source change and a failure send null and reset the transform', async () => {
    const { onCropChange, rerender } = loaded();
    key(byId('selection'), { key: '+' });
    // Replaces DS `zoom` output 2 via `api.setZoom(2)` (removed, spec §4 row 1): a zoom key.
    expect(byId('image').style.transform).toMatch(/^matrix\(1\.1, /);
    onCropChange.mockClear();
    rerender(<Cropper onCropChange={onCropChange} src='/portrait.png' />);
    await flush();
    expect(onCropChange).toHaveBeenCalledWith(null, {
      reason: 'image-load',
      source: 'programmatic',
    });
    expect(byId()).toHaveAttribute('aria-busy', 'true');
    // Replaces the `--crop-x` reset: no transform until loaded, then zoom 1 again.
    expect(byId('image').style.transform).toBe('');
    fireEvent.error(byId('image'));
    expect(onCropChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'image-error' }),
    );
    expect(byId()).toHaveAttribute('aria-busy', 'true');
    rerender(<Cropper onCropChange={onCropChange} src='/landscape-2.png' />);
    completeImage(byId('image'));
    expect(byId('image').style.transform).toBe('matrix(1, 0, 0, 1, 0, 0)');
  });

  it('composes onLoad / onError with the internal state', () => {
    const onLoad = rs.fn();
    const onError = rs.fn();
    const { onCropChange, rerender } = loaded({ onLoad, onError });
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(lastCrop(onCropChange)).toEqual(FULL);
    rerender(<Cropper onCropChange={onCropChange} onLoad={onLoad} onError={onError} src='/x' />);
    fireEvent.error(byId('image'));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(byId('image')).toHaveAttribute('data-state', 'error');
  });

  it('forwards attributes and refs to the selection and viewport (DS :95-125)', () => {
    const selectionRef = createRef<HTMLDivElement>();
    const viewportRef = createRef<HTMLDivElement>();
    const imageRef = createRef<HTMLImageElement>();
    const onKeyDown = rs.fn();
    const onPointerDown = rs.fn();
    render(
      <ImageCropper data-testid='c'>
        <ImageCropperViewport
          ref={viewportRef}
          data-analytics-id='viewport'
          aria-roledescription='crop area'
          id='custom-viewport'
          onPointerDown={onPointerDown}
        >
          <ImageCropperImage src='/image.png' id='custom-image' ref={imageRef} />
          <ImageCropperSelection
            ref={selectionRef}
            id='custom-selection'
            data-analytics-id='selection'
            aria-label='Position photo'
            onKeyDown={onKeyDown}
            data-testid='selection-override'
          />
        </ImageCropperViewport>
      </ImageCropper>,
    );
    expect(selectionRef.current).toBe(screen.getByTestId('selection-override'));
    expect(viewportRef.current).toBe(byId('viewport', 'c'));
    expect(imageRef.current).toBe(byId('image', 'c'));
    expect(selectionRef.current).toHaveAttribute('data-analytics-id', 'selection');
    expect(selectionRef.current).toHaveAccessibleName('Position photo');
    expect(viewportRef.current).toHaveAttribute('data-analytics-id', 'viewport');
    expect(viewportRef.current).toHaveAttribute('aria-roledescription', 'crop area');
    expect(selectionRef.current).toHaveAttribute('id', 'custom-selection');
    expect(viewportRef.current).toHaveAttribute('id', 'custom-viewport');
    expect(byId('image', 'c')).toHaveAttribute('id', 'custom-image');
    // R199: the root controls the ids the parts carry.
    expect(byId('', 'c')).toHaveAttribute('aria-controls', 'custom-viewport custom-selection');
    fireEvent.keyDown(defined(selectionRef.current, 'selection'), { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    press(defined(viewportRef.current, 'viewport'));
    expect(onPointerDown).toHaveBeenCalledTimes(1);
  });

  it('controlled zoom reports (zoom, details) and follows the prop', () => {
    const reported = rs.fn<NonNullable<ImageCropperProps['onZoomChange']>>();
    const Controlled = () => {
      const [zoom, setZoom] = useState(1);
      return (
        <Cropper
          zoom={zoom}
          onZoomChange={(next, details) => {
            reported(next, details);
            setZoom(next);
          }}
        >
          <output data-testid='zoom'>{zoom}</output>
        </Cropper>
      );
    };
    render(<Controlled />);
    completeImage(byId('image'));
    // Replaces DS `api.setZoom(2)` (removed): the zoom key asks the owner.
    key(byId('selection'), { key: '+' });
    expect(reported).toHaveBeenCalledTimes(1);
    expect(reported.mock.calls[0]?.[0]).toBe(1.1);
    expect(reported.mock.calls[0]?.[1]).toMatchObject({ reason: 'zoom-key', canceled: false });
    expect(screen.getByTestId('zoom')).toHaveTextContent('1.1');
    expect(byId('image').style.transform).toMatch(/^matrix\(1\.1, /);
    expect(byId('selection')).toHaveAttribute(
      'aria-valuetext',
      expect.stringContaining('Zoom 110%'),
    );
  });

  it('omits derived test ids without a root test id', () => {
    const { container } = render(
      <ImageCropper>
        <ImageCropperViewport>
          <ImageCropperImage src='/image.png' />
          <ImageCropperSelection>
            <ImageCropperGrid />
          </ImageCropperSelection>
        </ImageCropperViewport>
      </ImageCropper>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('a rejected controlled zoom keeps zoom and position for a prop request, keyboard and wheel', () => {
    // The DS CSS-variable assertions become the image `transform` and the selection aria-valuetext.
    const asked = rs.fn();
    render(<Locked asked={asked} />);
    completeImage(byId('image'));
    const transform = byId('image').style.transform;
    const text = byId('selection').getAttribute('aria-valuetext');
    key(byId('thumb', 'zoom'), { key: 'ArrowRight' });
    expect(asked).toHaveBeenCalledWith('slider');
    expect(byId('thumb', 'zoom')).toHaveAttribute('aria-valuenow', '1');
    asked.mockClear();
    key(byId('selection'), { key: '+' });
    expect(asked.mock.calls).toEqual([[1.1, 'zoom-key']]);
    expect(byId('image').style.transform).toBe(transform);
    asked.mockClear();
    wheel(byId('viewport'));
    expect(asked.mock.calls).toEqual([[1.1, 'wheel']]);
    expect(byId('image').style.transform).toBe(transform);
    expect(byId('selection').getAttribute('aria-valuetext')).toBe(text);
  });

  it('a pressed selection is focused, and arrow keys change aria-valuetext', () => {
    loaded();
    const selection = byId('selection');
    press(selection);
    expect(selection).toHaveFocus();
    follow('pointerup', { x: 50, y: 50 });
    const before = selection.getAttribute('aria-valuetext');
    key(selection, { key: 'ArrowRight' });
    expect(selection.getAttribute('aria-valuetext')).not.toBe(before);
  });
});

describe('ImageCropper part ids (R199)', () => {
  it('a root id seeds the part ids and aria-controls', () => {
    render(
      <ImageCropper id='crop' data-testid='cropper'>
        <ImageCropperViewport>
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropper>,
    );
    expect(byId()).toHaveAttribute('id', 'crop');
    expect(byId('viewport')).toHaveAttribute('id', 'crop-viewport');
    expect(byId('selection')).toHaveAttribute('id', 'crop-selection');
    expect(byId()).toHaveAttribute('aria-controls', 'crop-viewport crop-selection');
  });

  it('a part id wins over the seeded one', () => {
    render(
      <ImageCropper id='crop' data-testid='cropper'>
        <ImageCropperViewport>
          <ImageCropperSelection id='mine' />
        </ImageCropperViewport>
      </ImageCropper>,
    );
    expect(byId('selection')).toHaveAttribute('id', 'mine');
    expect(byId()).toHaveAttribute('aria-controls', 'crop-viewport mine');
  });

  it('without a root id the kernel ids stand, still matching aria-controls', () => {
    render(
      <ImageCropper data-testid='cropper'>
        <ImageCropperViewport>
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropper>,
    );
    const viewportId = byId('viewport').id;
    const selectionId = byId('selection').id;
    expect(viewportId).not.toBe('');
    expect(selectionId).not.toBe('');
    expect(byId()).not.toHaveAttribute('id');
    expect(byId()).toHaveAttribute('aria-controls', `${viewportId} ${selectionId}`);
  });

  it('an unmounted part id goes back to the seeded one', () => {
    const { rerender } = render(
      <ImageCropper id='crop' data-testid='cropper'>
        <ImageCropperViewport id='own' />
      </ImageCropper>,
    );
    expect(byId()).toHaveAttribute('aria-controls', 'own crop-selection');
    rerender(
      <ImageCropper id='crop' data-testid='cropper'>
        <ImageCropperViewport />
      </ImageCropper>,
    );
    expect(byId('viewport')).toHaveAttribute('id', 'crop-viewport');
    expect(byId()).toHaveAttribute('aria-controls', 'crop-viewport crop-selection');
  });
});

describe('ImageCropper (DS e2e scenarios as jsdom geometry; pixels are probes P3–P5)', () => {
  // `Geometry` story: WIDE_BANDS 400 × 200 in a 1:1 frame (`ImageCropper.e2e.ts:68-87`).
  it('centred landscape crop = the full crop, image box ratio 2', () => {
    const { onCropChange } = loaded();
    expect(lastCrop(onCropChange)).toEqual(FULL);
    const viewport = byId('viewport');
    expect(Number.parseFloat(viewport.style.width) / Number.parseFloat(viewport.style.height)).toBe(
      2,
    );
  });

  it('a drag of +40 moves the crop by −40·s/z (e2e :89-105)', () => {
    const { onCropChange } = loaded();
    drag(byId('selection'), 40, 0);
    expect(lastCrop(onCropChange)).toEqual({ ...FULL, x: FULL.x - (40 * 2) / 1 });
    expect(reasons(onCropChange).at(-1)).toBe('drag');
    expect(byId('image').style.transform).toBe('matrix(1, 0, 0, 1, 40, 0)');
  });

  it('at max zoom a drag past the edge is clamped inside the image (e2e :107-129)', () => {
    const { onCropChange } = loaded({ defaultZoom: 4, maxZoom: 4 });
    drag(byId('selection'), 500, 200);
    expect(lastCrop(onCropChange)).toEqual({ x: 0, y: 0, width: 50, height: 50 });
  });

  it('a portrait switch resets to zoom 1, keeps the image box ratio, portrait-centred (e2e :131-150)', () => {
    const onZoomChange = rs.fn();
    const { onCropChange, rerender } = loaded({ maxZoom: 4, onZoomChange });
    // The e2e presses End on the zoom slider; here the zoom key, past the max.
    for (let step = 0; step < 31; step += 1) key(byId('selection'), { key: '+' });
    expect(byId('image').style.transform).toMatch(/^matrix\(4, /);
    rerender(
      <Cropper
        onCropChange={onCropChange}
        maxZoom={4}
        onZoomChange={onZoomChange}
        src='/tall.png'
      />,
    );
    completeImage(byId('image'), 200, 400);
    expect(onZoomChange).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ reason: 'image-load' }),
    );
    const viewport = byId('viewport');
    expect(Number.parseFloat(viewport.style.width) / Number.parseFloat(viewport.style.height)).toBe(
      0.5,
    );
    expect(lastCrop(onCropChange)).toEqual({ x: 0, y: 100, width: 200, height: 200 });
  });

  it('cropImage(img, crop, { width: 512, height: 256 }) draws the crop at that size (e2e :152-165)', async () => {
    const { onCropChange } = loaded();
    const drawImage = rs.fn();
    const context: Pick<
      CanvasRenderingContext2D,
      'drawImage' | 'imageSmoothingEnabled' | 'imageSmoothingQuality'
    > = { drawImage, imageSmoothingEnabled: false, imageSmoothingQuality: 'low' };
    // jsdom has no 2D context, and a whole CanvasRenderingContext2D is more than a stub can
    // honestly be: patch getContext to hand out the part cropImage uses.
    const proto = HTMLCanvasElement.prototype;
    const own = Object.getOwnPropertyDescriptor(proto, 'getContext');
    Object.defineProperty(proto, 'getContext', { configurable: true, value: () => context });
    restore.push(() => {
      if (own) Object.defineProperty(proto, 'getContext', own);
    });
    const blob = new Blob(['cropped'], { type: 'image/png' });
    let size: number[] = [];
    rs.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback,
    ) {
      size = [this.width, this.height];
      callback(blob);
    });
    const image = ofType(byId('image'), HTMLImageElement);
    const crop = defined(lastCrop(onCropChange), 'crop');
    await expect(cropImage(image, crop, { width: 512, height: 256 })).resolves.toBe(blob);
    expect(size).toEqual([512, 256]);
    expect(drawImage).toHaveBeenCalledWith(image, 100, 0, 200, 200, 0, 0, 512, 256);
    expect(context.imageSmoothingQuality).toBe('high');
  });

  it('an unreadable file → null and data-state=error, then a good file recovers (e2e :167-201)', () => {
    const { onCropChange, rerender } = loaded();
    rerender(<Cropper onCropChange={onCropChange} src='blob:broken' />);
    fireEvent.error(byId('image'));
    expect(lastCrop(onCropChange)).toBeNull();
    expect(reasons(onCropChange).at(-1)).toBe('image-error');
    expect(byId('image')).toHaveAttribute('data-state', 'error');
    rerender(<Cropper onCropChange={onCropChange} src='blob:purple' />);
    completeImage(byId('image'), 80, 40);
    expect(byId('image')).toHaveAttribute('data-state', 'loaded');
    expect(lastCrop(onCropChange)).toEqual({ x: 20, y: 0, width: 40, height: 40 });
  });

  it('a 240 px frame keeps the aspect (e2e :203-216)', () => {
    render(
      <ImageCropper aspectRatio={320 / 180} data-testid='cropper'>
        <ImageCropperViewport style={{ width: '240px', height: '135px' }}>
          <ImageCropperImage src='/landscape.png' />
          <ImageCropperSelection />
        </ImageCropperViewport>
      </ImageCropper>,
    );
    completeImage(byId('image'), 600, 300);
    // jsdom 31 serializes the ratio to five decimals.
    expect(byId('frame').style.aspectRatio).toBe(`${Number((320 / 180).toFixed(5))} / 1`);
    const selection = byId('selection');
    const width = Number.parseFloat(selection.style.width);
    expect(width).toBe(240);
    expect(width / Number.parseFloat(selection.style.height)).toBeCloseTo(320 / 180, 9);
  });

  it('click focus + Shift+Arrow ×4 moves crop.x by −40·s/z (e2e :220-232)', () => {
    const { onCropChange } = loaded();
    const selection = byId('selection');
    press(selection);
    follow('pointerup', { x: 50, y: 50 });
    expect(selection).toHaveFocus();
    for (let step = 0; step < 4; step += 1) key(selection, { key: 'ArrowRight', shiftKey: true });
    expect(lastCrop(onCropChange)).toEqual({ ...FULL, x: FULL.x - 80 });
    expect(reasons(onCropChange).at(-1)).toBe('step-key');
  });

  it('aria-valuetext changes after a nudge (e2e :234-245)', () => {
    loaded();
    const selection = byId('selection');
    const before = selection.getAttribute('aria-valuetext');
    expect(before).toBe('Image position X 100, Y 0 pixels. Zoom 100%.');
    key(selection, { key: 'ArrowRight', shiftKey: true });
    expect(selection).toHaveAttribute(
      'aria-valuetext',
      'Image position X 80, Y 0 pixels. Zoom 100%.',
    );
  });

  const ControlledStory = ({ locked = false }: { locked?: boolean }) => {
    const [zoom, setZoom] = useState(1.5);
    const handleZoom = (next: number) => {
      if (!locked) setZoom(next);
    };
    const handleSlider = ([next]: number[]) => {
      if (next !== undefined) handleZoom(next);
    };
    return (
      <Cropper zoom={zoom} onZoomChange={handleZoom}>
        <Slider
          value={[zoom]}
          min={1}
          max={4}
          step={0.1}
          onValueChange={handleSlider}
          data-testid='zoom'
        >
          <SliderControl>
            <SliderThumb aria-label='Zoom image' />
          </SliderControl>
        </Slider>
      </Cropper>
    );
  };

  it('controlled keyboard sync: 1.5 → slider → 1.6 → + → 1.7 (e2e :247-260)', () => {
    render(<ControlledStory />);
    completeImage(byId('image'));
    const thumb = byId('thumb', 'zoom');
    expect(thumb).toHaveAttribute('aria-valuenow', '1.5');
    key(thumb, { key: 'ArrowRight' });
    expect(thumb).toHaveAttribute('aria-valuenow', '1.6');
    key(byId('selection'), { key: '+' });
    expect(Number(thumb.getAttribute('aria-valuenow'))).toBeCloseTo(1.7, 9);
    expect(byId('image').style.transform).toMatch(/^matrix\(1\.7/);
  });

  it('controlled reject: + and the wheel leave the transform unchanged (e2e :262-277)', () => {
    render(<ControlledStory locked />);
    completeImage(byId('image'));
    const before = byId('image').style.transform;
    expect(before).toMatch(/^matrix\(1\.5, /);
    key(byId('selection'), { key: '+' });
    wheel(byId('viewport'));
    expect(byId('thumb', 'zoom')).toHaveAttribute('aria-valuenow', '1.5');
    expect(byId('image').style.transform).toBe(before);
  });
});

describe('ImageCropper named fixes (Task 0: all reproduced or code-verified)', () => {
  it('OB-IC1: data-panning is on the viewport during a pan', () => {
    loaded();
    press(byId('selection'));
    expect(byId('viewport')).toHaveAttribute('data-panning', '');
    follow('pointerup', { x: 50, y: 50 });
    expect(byId('viewport')).not.toHaveAttribute('data-panning');
  });

  it('OB-IC2: no data-disabled on the viewport or the selection', () => {
    render(<Cropper />);
    expect(byId('viewport')).not.toHaveAttribute('data-disabled');
    expect(byId('selection')).not.toHaveAttribute('data-disabled');
    expect(byId('selection')).toHaveAttribute('aria-disabled', 'true');
    completeImage(byId('image'));
    expect(byId('viewport')).not.toHaveAttribute('data-disabled');
    expect(byId('selection')).not.toHaveAttribute('data-disabled');
    expect(byId('selection')).not.toHaveAttribute('aria-disabled');
  });

  it('OB-IC7: a resize keeps the crop and zoom, with no callback', () => {
    const onZoomChange = rs.fn();
    const { onCropChange } = loaded({ defaultZoom: 2, onZoomChange });
    const crop = lastCrop(onCropChange);
    onCropChange.mockClear();
    byId('frame').style.width = '60px';
    byId('frame').style.height = '60px';
    act(() => {
      const observer = new FakeResizeObserver(() => undefined);
      for (const callback of observers) callback([], observer);
    });
    expect(onCropChange).not.toHaveBeenCalled();
    expect(onZoomChange).not.toHaveBeenCalled();
    expect(byId('selection').style.width).toBe('60px');
    expect(byId('image').style.transform).toMatch(/^matrix\(2, /);
    expect(crop).toEqual({ x: 150, y: 50, width: 100, height: 100 });
  });

  it('OB-IC10: no aria-live on the root', () => {
    loaded();
    expect(byId()).not.toHaveAttribute('aria-live');
  });

  it('OB-IC11: a controlled source change asks for clamp(defaultZoom), before load', async () => {
    const onZoomChange = rs.fn();
    const view = loaded({ zoom: 2, onZoomChange });
    view.rerender(
      <Cropper
        zoom={2}
        onZoomChange={onZoomChange}
        onCropChange={view.onCropChange}
        src='/b.png'
      />,
    );
    await flush();
    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'image-load' }));
  });

  it('OB-IC14: no root dir', () => {
    loaded();
    expect(byId()).not.toHaveAttribute('dir');
  });

  it('OB-IC16: the loading description during a swap', async () => {
    const { rerender, onCropChange } = loaded();
    expect(byId().getAttribute('aria-description')).toMatch(/^Image cropper preview, 1\.00x zoom/);
    rerender(<Cropper onCropChange={onCropChange} src='/next.png' />);
    await flush();
    expect(byId()).toHaveAttribute('aria-description', 'Image cropper preview loading');
  });
});

describe('ImageCropper controlled anchor (R185)', () => {
  it('an accepted controlled wheel keeps the anchor: the transform equals the uncontrolled run', () => {
    const free = loaded();
    wheel(byId('viewport'));
    const expected = byId('image').style.transform;
    const expectedCrop = lastCrop(free.onCropChange);
    free.unmount();
    const onCropChange = rs.fn<NonNullable<ImageCropperProps['onCropChange']>>();
    const Owner = () => {
      const [zoom, setZoom] = useState(1);
      return <Cropper zoom={zoom} onZoomChange={setZoom} onCropChange={onCropChange} />;
    };
    render(<Owner />);
    completeImage(byId('image'));
    wheel(byId('viewport'));
    expect(byId('image').style.transform).toBe(expected);
    expect(lastCrop(onCropChange)).toEqual(expectedCrop);
    expect(expected).not.toBe('matrix(1.1, 0, 0, 1.1, 0, 0)');
  });
});

describe('ImageCropper cached image (R196)', () => {
  it('fires onCropChange(crop, image-load) within the mount commit, once', () => {
    // R196: a load notification, also for a cached image, in the commit that mounts it.
    stubImages({
      complete: true,
      naturalWidth: 400,
      naturalHeight: 200,
      currentSrc: new URL('/landscape.png', document.baseURI).href,
    });
    const onCropChange = rs.fn<NonNullable<ImageCropperProps['onCropChange']>>();
    const seenInCommit: number[] = [];
    const onCommit = () => {
      seenInCommit.push(onCropChange.mock.calls.length);
    };
    render(
      <StrictMode>
        <Probe onCommit={onCommit}>
          <Cropper onCropChange={onCropChange} />
        </Probe>
      </StrictMode>,
    );
    expect(seenInCommit[0]).toBe(1);
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onCropChange).toHaveBeenCalledWith(FULL, {
      reason: 'image-load',
      source: 'programmatic',
    });
  });
});

describe('ImageCropper types (R132)', () => {
  it('pins the props, callbacks, reasons and removals', () => {
    type Pins = [
      Equals<
        Parameters<NonNullable<ImageCropperProps['onZoomChange']>>,
        [number, ImageCropperZoomChangeDetails]
      >,
      // R196: a notification, also on mount for a cached image; no cancel().
      Equals<
        Parameters<NonNullable<ImageCropperProps['onCropChange']>>,
        [ImageCropperCrop | null, ImageCropperCropChangeDetails]
      >,
      Equals<
        ImageCropperZoomChangeReason,
        'wheel' | 'pinch' | 'zoom-key' | 'image-load' | 'imperative'
      >,
      Equals<
        ImageCropperCropChangeReason,
        | 'image-load'
        | 'image-error'
        | 'drag'
        | 'pinch'
        | 'wheel'
        | 'step-key'
        | 'zoom-key'
        | 'zoom-input'
        | 'aspect-ratio-change'
        | 'imperative'
      >,
      Equals<
        ImageCropperCropChangeDetails,
        { reason: ImageCropperCropChangeReason; event?: Event; source: ChangeSource }
      >,
      Equals<ImageCropperZoomChangeDetails['reason'], ImageCropperZoomChangeReason>,
      Equals<ImageCropperCrop, { x: number; y: number; width: number; height: number }>,
      Equals<ImageCropperProps['aspectRatio'], number | undefined>,
      Equals<Extract<keyof ImageCropperProps, 'outputSize'>, never>,
      Equals<Extract<keyof typeof LabIndex, 'ImageCropperContext'>, never>,
      Equals<ImageCropperProps['minZoom'], Ds.ImageCropperProps['minZoom']>,
      Equals<ImageCropperProps['maxZoom'], Ds.ImageCropperProps['maxZoom']>,
      Equals<ImageCropperProps['zoom'], Ds.ImageCropperProps['zoom']>,
      Equals<ImageCropperProps['defaultZoom'], Ds.ImageCropperProps['defaultZoom']>,
      Equals<ImageCropperViewportProps, Ds.ImageCropperViewportProps>,
      Equals<ImageCropperImageProps, Ds.ImageCropperImageProps>,
      Equals<ImageCropperSelectionProps, Ds.ImageCropperSelectionProps>,
      Equals<ImageCropperGridProps, Ds.ImageCropperGridProps>,
      Equals<
        CropImageOptions,
        {
          width?: number;
          height?: number;
          type?: 'image/png' | 'image/jpeg' | 'image/webp';
          quality?: number;
        }
      >,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('exports exactly the value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'ImageCropper',
      'ImageCropperGrid',
      'ImageCropperImage',
      'ImageCropperSelection',
      'ImageCropperViewport',
      'cropImage',
    ]);
  });
});

describe('ImageCropper look and pattern', () => {
  const ready = async (testId = 'cropper') => {
    await act(async () => {
      completeImage(screen.getByTestId(`${testId}--image`));
    });
    await waitFor(() => expect(screen.getByTestId(testId)).not.toHaveAttribute('aria-busy'));
  };
  const options = {
    prepare: () => ready(),
    // OB-IC14 (no root dir), OB-IC2 (no data-disabled on the viewport and the selection).
    ignoreAttrs: {
      'image-cropper': ['dir'],
      'image-cropper-viewport': ['data-disabled'],
      'image-cropper-selection': ['data-disabled'],
    },
    extraAttrs: ['data-panning'],
  };

  it.each([
    ['Avatar', 1, { width: 256, height: 256 }, 'w-[100px] rounded-[32px]'],
    ['Landscape', 320 / 180, { width: 320, height: 180 }, 'w-[280px] rounded-12'],
  ] as const)(
    '%s fixture: lab and DS look the same, loaded and measured',
    async (_name, aspect, size, frame) => {
      const lab = (
        <ImageCropper
          aspectRatio={aspect}
          data-testid='cropper'
          className='flex flex-col items-center gap-24'
        >
          <ImageCropperViewport className={frame}>
            <ImageCropperImage src='/landscape.png' alt='Image to crop' />
            <ImageCropperSelection aria-label='Crop image'>
              <ImageCropperGrid />
            </ImageCropperSelection>
          </ImageCropperViewport>
        </ImageCropper>
      );
      const ds = (
        <Ds.ImageCropper
          outputSize={size}
          data-testid='cropper'
          className='flex flex-col items-center gap-24'
        >
          <Ds.ImageCropperViewport className={frame}>
            <Ds.ImageCropperImage src='/landscape.png' alt='Image to crop' />
            <Ds.ImageCropperSelection aria-label='Crop image'>
              <Ds.ImageCropperGrid />
            </Ds.ImageCropperSelection>
          </Ds.ImageCropperViewport>
        </Ds.ImageCropper>
      );
      expect(await lookParity(lab, ds, options)).toBe('');
    },
  );

  it('slider pattern problems are the copied oracle structure', async () => {
    loaded({ id: 'crop' });
    // Every entry is copied oracle structure (DS/Zag): a 2D slider whose value is the source X,
    // so the vertical arrows move Y (no X change, and Y has no range in a landscape crop),
    // ArrowRight moves the image right so the crop X falls, and there is no Home / End.
    expect(await patternProblems(byId(), 'slider', { act })).toEqual([
      // Copied: ArrowUp nudges Y, which is clamped (no vertical range), not X.
      "div#crop-selection[role=slider]: ArrowUp should raise the value from 100, but it's 100 (APG slider).",
      // Copied: as ArrowUp.
      "div#crop-selection[role=slider]: ArrowDown should lower the value from 100, but it's 100 (APG slider).",
      // Copied: ArrowRight moves the image right, so the crop X falls by 1 viewport px (2 source px).
      "div#crop-selection[role=slider]: ArrowRight should raise the value from 100, but it's 98 (APG slider).",
      // Copied: ArrowLeft moves the image left, so the crop X rises back.
      "div#crop-selection[role=slider]: ArrowLeft should lower the value from 98, but it's 100 (APG slider).",
      // Copied: Zag handles no End.
      "div#crop-selection[role=slider]: End should set the value to its maximum, 200, but it's 100 (APG slider).",
      // Copied: Zag handles no Home.
      "div#crop-selection[role=slider]: Home should set the value to its minimum, 0, but it's 100 (APG slider).",
    ]);
  });
});

describe('ImageCropper Controlled story', () => {
  it('Reset is a no-op while zoom is locked, as in DS (Zag rejects the reset zoom)', () => {
    render(labStory(LabStories.Controlled));
    const lab = within(screen.getByTestId('lab'));
    completeImage(lab.getByTestId('cropper--image'));
    const selection = lab.getByTestId('cropper--selection');
    key(selection, { key: '+' });
    key(selection, { key: '+' });
    const before = selection.getAttribute('aria-valuetext');
    expect(before).toMatch(/Zoom 170%/);
    fireEvent.click(lab.getByTestId('cropper-lock-zoom'));
    fireEvent.click(lab.getByRole('button', { name: 'Reset' }));
    expect(lab.getByTestId('cropper--selection')).toHaveAttribute('aria-valuetext', before ?? '');
    fireEvent.click(lab.getByTestId('cropper-lock-zoom'));
    fireEvent.click(lab.getByRole('button', { name: 'Reset' }));
    expect(lab.getByTestId('cropper--selection').getAttribute('aria-valuetext')).toMatch(
      /Zoom 150%/,
    );
  });
});
