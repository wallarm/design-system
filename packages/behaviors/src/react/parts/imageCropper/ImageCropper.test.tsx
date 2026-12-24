// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type ComponentProps, type ReactNode, StrictMode, startTransition, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { isRecord, prop } from '../../../kernel/narrow';
import {
  cropAt,
  fullCrop,
  paint,
  panBy,
  pinchStep,
  viewportToSource,
  zoomAbout,
} from '../../../primitives/imageCropper/imageCropperGeometry';
import { imageCropper } from '../../../primitives/imageCropper/imageCropperPrimitive';
import { ofType } from '../../../tests/dom';
import {
  ImageCropperFrame,
  ImageCropperGrid,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperSelection,
  ImageCropperViewport,
} from './ImageCropper';

type RootProps = ComponentProps<typeof ImageCropperRoot>;

function Cropper({
  src = '/landscape.png',
  viewport,
  selection,
  ...props
}: RootProps & {
  src?: string;
  viewport?: ComponentProps<typeof ImageCropperViewport>;
  selection?: ComponentProps<typeof ImageCropperSelection>;
}) {
  return (
    <ImageCropperRoot data-testid='cropper' {...props}>
      <ImageCropperFrame>
        <ImageCropperViewport {...viewport}>
          <ImageCropperImage src={src} alt='' />
          <ImageCropperSelection {...selection}>
            <ImageCropperGrid />
          </ImageCropperSelection>
        </ImageCropperViewport>
      </ImageCropperFrame>
    </ImageCropperRoot>
  );
}

const el = (slot = '') => screen.getByTestId(slot ? `cropper--${slot}` : 'cropper');
const flush = () => act(() => Promise.resolve());

// The DS jsdom mock (`ImageCropper.test.tsx:13-21`): a box measures its inline size, else 100.
// `origin` moves every box, as a page scroll does.
class TestResizeObserver implements ResizeObserver {
  constructor(readonly callback: ResizeObserverCallback) {
    observers.push(this);
  }
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
}
let observers: TestResizeObserver[] = [];
let origin = { x: 0, y: 0 };
beforeEach(() => {
  origin = { x: 0, y: 0 };
  rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return new DOMRect(
      origin.x,
      origin.y,
      Number.parseFloat(this.style.width) || 100,
      Number.parseFloat(this.style.height) || 100,
    );
  });
  observers = [];
  window.ResizeObserver = TestResizeObserver;
});
let restore: (() => void)[] = [];
afterEach(() => {
  for (const undo of restore.reverse()) undo();
  restore = [];
  rs.restoreAllMocks();
  Reflect.deleteProperty(window, 'ResizeObserver');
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

/** Stubs prototype getters before mount (a cached image), restored after the test. */
function stubImages(values: Record<string, unknown>) {
  const proto = HTMLImageElement.prototype;
  for (const [key, value] of Object.entries(values)) {
    const own = Object.getOwnPropertyDescriptor(proto, key);
    Object.defineProperty(proto, key, { configurable: true, get: () => value });
    restore.push(() => {
      if (own) Object.defineProperty(proto, key, own);
      else Reflect.deleteProperty(proto, key);
    });
  }
}

const natural = { width: 400, height: 200 };
const frame = { width: 100, height: 100 };
// A style value as the CSSOM reads it back: jsdom 31, like browsers, rounds numbers to 6 digits.
function asCss(property: string, value: string) {
  const probe = document.createElement('div');
  probe.style.setProperty(property, value);
  return probe.style.getPropertyValue(property);
}
const matrix = (zoom: number, x: number, y: number) =>
  asCss('transform', `matrix(${zoom}, 0, 0, ${zoom}, ${x}, ${y})`);
const transformAt = (zoom: number, size = frame) => {
  const crop = cropAt(natural, 1, zoom, { x: 200, y: 100 });
  const { offset } = paint(crop, zoom, natural, size);
  return matrix(zoom, offset.x, offset.y);
};

describe('imageCropper primitive (UI SDK frame-mode cases, Zag numbers)', () => {
  it('shows no crop until the image loads, then the largest centred crop at the ratio, once', () => {
    const onCropChange = rs.fn();
    render(<Cropper onCropChange={onCropChange} />);
    expect(el()).toHaveAttribute('aria-busy', 'true');
    expect(onCropChange).not.toHaveBeenCalled();
    completeImage(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onCropChange).toHaveBeenCalledWith(fullCrop(natural, 1), {
      reason: 'image-load',
      source: 'programmatic',
      event: expect.any(Event),
    });
    expect(onCropChange.mock.calls[0]?.[0]).toEqual({ x: 100, y: 0, width: 200, height: 200 });
    expect(el()).not.toHaveAttribute('aria-busy');
    expect(el('selection')).toHaveAttribute('tabindex', '0');
    expect(el('selection')).toHaveAttribute('aria-valuenow', '100');
    expect(el('selection')).toHaveAttribute('aria-valuemax', '200');
    // A repeated load of the same src keeps the crop and does not notify again.
    fireEvent.load(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('a wider aspect crops the full height band', () => {
    const onCropChange = rs.fn();
    render(<Cropper aspectRatio={16 / 9} onCropChange={onCropChange} />);
    completeImage(el('image'), 1000, 1000);
    expect(onCropChange.mock.calls[0]?.[0]).toEqual(
      fullCrop({ width: 1000, height: 1000 }, 16 / 9),
    );
    expect(el('frame').style.aspectRatio).toBe(asCss('aspect-ratio', `${16 / 9} / 1`));
  });
});

describe('imageCropper options', () => {
  it('keeps aspectRatio, minZoom and maxZoom off the root element, with no React warning', () => {
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<Cropper aspectRatio={2} minZoom={1} maxZoom={3} />);
    for (const attr of ['aspectratio', 'aspectRatio', 'minzoom', 'minZoom', 'maxzoom', 'maxZoom']) {
      expect(el()).not.toHaveAttribute(attr);
    }
    expect(error).not.toHaveBeenCalled();
  });

  it('throws a RangeError for an invalid aspect, zoom range or controlled zoom (DS)', () => {
    for (const options of [
      { aspectRatio: 0 },
      { aspectRatio: Number.POSITIVE_INFINITY },
      { minZoom: 0.5 },
      { minZoom: 3, maxZoom: 2 },
      { maxZoom: Number.NaN },
      { zoom: Number.NaN },
    ]) {
      expect(() => imageCropper.create(options, 'c')).toThrow(RangeError);
    }
  });

  it('sync is pure: unchanged re-renders of a loaded cropper under StrictMode fire nothing', () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const ui = () => (
      <StrictMode>
        <Cropper onCropChange={onCropChange} onZoomChange={onZoomChange} />
      </StrictMode>
    );
    const { rerender } = render(ui());
    completeImage(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 3; i++) rerender(ui());
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).not.toHaveBeenCalled();
  });
});

describe('imageCropper before load', () => {
  it('is busy and the selection is inert, hidden and at the DS loading fallback', () => {
    render(<Cropper />);
    expect(el()).toHaveAttribute('aria-busy', 'true');
    expect(el()).toHaveAttribute('data-state', 'loading');
    expect(el()).toHaveAttribute('aria-description', 'Image cropper preview loading');
    const selection = el('selection');
    expect(selection).toHaveAttribute('tabindex', '-1');
    expect(selection).toHaveAttribute('aria-disabled', 'true');
    expect(selection).toHaveAttribute('aria-valuenow', '0');
    expect(selection).toHaveAttribute('aria-valuemax', '0');
    expect(selection).toHaveAttribute(
      'aria-valuetext',
      'Image position X 0, Y 0 pixels. Zoom 100%.',
    );
    expect(el('image')).toHaveAttribute('data-state', 'loading');
  });

  it('hides the selection until the frame is measured', () => {
    Reflect.deleteProperty(window, 'ResizeObserver');
    const html = renderToString(<Cropper />);
    expect(html).toContain('visibility:hidden');
  });

  it('renders on the server without throwing and hydrates with no mismatch', () => {
    const html = renderToString(<Cropper />);
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);
    const onRecoverableError = rs.fn();
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    let root: ReturnType<typeof hydrateRoot> | undefined;
    act(() => {
      root = hydrateRoot(container, <Cropper />, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });

  it('emits the static inline styles (R198)', () => {
    render(<Cropper />);
    const viewport = el('viewport');
    expect(viewport.style.overflow).toBe('hidden');
    expect(viewport.style.touchAction).toBe('none');
    expect(viewport.style.userSelect).toBe('none');
    expect(el('image').style.pointerEvents).toBe('none');
    expect(el('image').style.willChange).toBe('transform');
    expect(el('selection').style.touchAction).toBe('none');
    expect(el('selection').style.position).toBe('absolute');
  });

  it('marks the parts (roles, ids, grid hidden) and the root controls the viewport and selection', () => {
    render(<Cropper />);
    expect(el()).toHaveAttribute('role', 'group');
    expect(el()).toHaveAttribute('aria-label', 'Image cropper');
    expect(el()).toHaveAttribute('aria-roledescription', 'Image cropper');
    expect(el()).not.toHaveAttribute('aria-live');
    expect(el()).not.toHaveAttribute('dir');
    expect(el()).toHaveAttribute('aria-controls', `${el('viewport').id} ${el('selection').id}`);
    expect(el('viewport')).toHaveAttribute('role', 'presentation');
    expect(el('image')).toHaveAttribute('role', 'presentation');
    expect(el('image')).toHaveAttribute('aria-hidden', 'true');
    expect(el('image')).toHaveAttribute('draggable', 'false');
    expect(el('grid')).toHaveAttribute('aria-hidden', 'true');
    const selection = screen.getByRole('slider', { hidden: true });
    expect(selection).toBe(el('selection'));
    expect(selection).toHaveAttribute('aria-label', 'Position image');
    expect(selection).toHaveAttribute('aria-roledescription', '2d slider');
    expect(selection).toHaveAttribute('aria-valuemin', '0');
    expect(selection).toHaveAttribute(
      'aria-description',
      'Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.',
    );
  });

  it("lets the consumer's aria-label and aria-valuetext win", () => {
    render(
      <ImageCropperRoot data-testid='cropper'>
        <ImageCropperSelection aria-label='Move' aria-valuetext='Custom' />
      </ImageCropperRoot>,
    );
    expect(el('selection')).toHaveAttribute('aria-label', 'Move');
    expect(el('selection')).toHaveAttribute('aria-valuetext', 'Custom');
  });
});

describe('imageCropper cached image (R196)', () => {
  it('is ready without a load event for a relative src whose currentSrc resolves to it', () => {
    stubImages({
      complete: true,
      naturalWidth: 400,
      naturalHeight: 200,
      currentSrc: new URL('/landscape.png', document.baseURI).href,
    });
    const onCropChange = rs.fn();
    render(<Cropper onCropChange={onCropChange} />);
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onCropChange).toHaveBeenCalledWith(fullCrop(natural, 1), {
      reason: 'image-load',
      source: 'programmatic',
    });
    expect(el()).not.toHaveAttribute('aria-busy');
    expect(el('image')).toHaveAttribute('data-state', 'loaded');
  });

  it('fires once under a StrictMode double mount', () => {
    stubImages({
      complete: true,
      naturalWidth: 400,
      naturalHeight: 200,
      currentSrc: new URL('/landscape.png', document.baseURI).href,
    });
    const onCropChange = rs.fn();
    render(
      <StrictMode>
        <Cropper onCropChange={onCropChange} />
      </StrictMode>,
    );
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('is ready without a load event when the image completes in the microtask after mount', async () => {
    const onCropChange = rs.fn();
    render(<Cropper onCropChange={onCropChange} />);
    const image = ofType(el('image'), HTMLImageElement);
    // The browser finishes an available image right after the src is set, with no load event.
    Object.defineProperties(image, {
      complete: { configurable: true, value: true },
      naturalWidth: { configurable: true, value: 400 },
      naturalHeight: { configurable: true, value: 200 },
      currentSrc: { configurable: true, value: image.src },
    });
    expect(onCropChange).not.toHaveBeenCalled();
    await flush();
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onCropChange).toHaveBeenCalledWith(fullCrop(natural, 1), {
      reason: 'image-load',
      source: 'programmatic',
    });
  });

  it('waits for the load event when currentSrc is another URL', async () => {
    stubImages({
      complete: true,
      naturalWidth: 400,
      naturalHeight: 200,
      currentSrc: new URL('/other.png', document.baseURI).href,
    });
    const onCropChange = rs.fn();
    render(<Cropper onCropChange={onCropChange} />);
    await flush();
    expect(onCropChange).not.toHaveBeenCalled();
    expect(el()).toHaveAttribute('aria-busy', 'true');
    fireEvent.load(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });
});

describe('imageCropper load', () => {
  it('fires once under a StrictMode double mount and requests no zoom', () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    render(
      <StrictMode>
        <Cropper onCropChange={onCropChange} onZoomChange={onZoomChange} />
      </StrictMode>,
    );
    completeImage(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('a controlled first zoom stands: the crop is at it and onZoomChange never fires', () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    render(<Cropper zoom={1.5} onCropChange={onCropChange} onZoomChange={onZoomChange} />);
    completeImage(el('image'));
    expect(onCropChange.mock.calls[0]?.[0]).toEqual(cropAt(natural, 1, 1.5, { x: 200, y: 100 }));
    expect(onZoomChange).not.toHaveBeenCalled();
    expect(el('image').style.transform).toBe(transformAt(1.5));
  });

  it('paints the DS transform, viewport and selection from the source-px state', () => {
    render(<Cropper />);
    completeImage(el('image'));
    expect(el('image').style.transform).toBe(transformAt(1));
    expect(el('image').style.transform).toBe(matrix(1, 0, 0));
    expect(el('viewport').style.width).toBe('200px');
    expect(el('viewport').style.height).toBe('100px');
    const selection = el('selection');
    expect(selection.style.left).toBe('50px');
    expect(selection.style.top).toBe('0px');
    expect(selection.style.width).toBe('100px');
    expect(selection.style.height).toBe('100px');
    expect(selection.style.visibility).toBe('');
    expect(el()).toHaveAttribute(
      'aria-description',
      'Image cropper preview, 1.00x zoom, 0 degrees rotation. Crop positioned at 50px from the left and 0px from the top with a size of 100px by 100px.',
    );
    expect(el()).toHaveAttribute('data-state', 'loaded');
  });

  it('paints a defaultZoom of 2', () => {
    const onCropChange = rs.fn();
    render(<Cropper defaultZoom={2} onCropChange={onCropChange} />);
    completeImage(el('image'));
    expect(onCropChange.mock.calls[0]?.[0]).toEqual({ x: 150, y: 50, width: 100, height: 100 });
    expect(el('image').style.transform).toBe(transformAt(2));
    expect(el('selection')).toHaveAttribute(
      'aria-valuetext',
      'Image position X 150, Y 50 pixels. Zoom 200%.',
    );
  });

  it('clamps defaultZoom and a controlled zoom into [minZoom, maxZoom]', () => {
    const onCropChange = rs.fn();
    render(<Cropper zoom={9} maxZoom={4} onCropChange={onCropChange} />);
    completeImage(el('image'));
    expect(onCropChange.mock.calls[0]?.[0]).toMatchObject({ width: 50, height: 50 });
    expect(el('image').style.transform).toBe(transformAt(4));
  });
});

describe('imageCropper resize (OB-IC7)', () => {
  it('keeps the crop and zoom with no callback, and repaints', async () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    render(<Cropper defaultZoom={2} onCropChange={onCropChange} onZoomChange={onZoomChange} />);
    completeImage(el('image'));
    const before = el('selection').getAttribute('aria-valuetext');
    const frameEl = el('frame');
    frameEl.style.width = '200px';
    frameEl.style.height = '200px';
    act(() => {
      for (const observer of observers) observer.callback([], observer);
    });
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).not.toHaveBeenCalled();
    expect(el('selection').getAttribute('aria-valuetext')).toBe(before);
    expect(el('image').style.transform).toBe(transformAt(2, { width: 200, height: 200 }));
    expect(el('viewport').style.width).toBe('400px');
    expect(el('selection').style.left).toBe('100px');
  });
});

describe('imageCropper source change (OB-IC11, OB-IC16)', () => {
  function Owned({
    src,
    onCropChange,
    onZoomChange,
  }: {
    src: string;
    onCropChange: RootProps['onCropChange'];
    onZoomChange: (zoom: number, details: unknown) => void;
  }) {
    const [zoom, setZoom] = useState(2);
    const handleZoomChange: RootProps['onZoomChange'] = (next, details) => {
      onZoomChange(next, details);
      setZoom(next);
    };
    return (
      <Cropper src={src} zoom={zoom} onZoomChange={handleZoomChange} onCropChange={onCropChange} />
    );
  }

  it('resets the zoom and clears the crop at the change, before the new image loads', async () => {
    const order: string[] = [];
    const onCropChange = rs.fn((crop: unknown, details: { reason: string }) =>
      order.push(`crop:${crop === null ? 'null' : 'rect'}:${details.reason}`),
    );
    const onZoomChange = rs.fn((zoom: number, details: unknown) =>
      order.push(`zoom:${zoom}:${String(prop(details, 'reason'))}`),
    );
    const { rerender } = render(
      <Owned src='/a.png' onCropChange={onCropChange} onZoomChange={onZoomChange} />,
    );
    completeImage(el('image'));
    expect(onCropChange.mock.calls[0]?.[0]).toEqual(cropAt(natural, 1, 2, { x: 200, y: 100 }));
    await act(async () => {
      rerender(<Owned src='/b.png' onCropChange={onCropChange} onZoomChange={onZoomChange} />);
    });
    expect(order).toEqual(['crop:rect:image-load', 'crop:null:image-load', 'zoom:1:image-load']);
    expect(el('image')).toHaveAttribute('data-state', 'loading');
    expect(el()).toHaveAttribute('aria-busy', 'true');
    completeImage(el('image'));
    expect(onCropChange).toHaveBeenLastCalledWith(fullCrop(natural, 1), {
      reason: 'image-load',
      source: 'programmatic',
      event: expect.any(Event),
    });
    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(el('image').style.transform).toBe(transformAt(1));
  });

  it('a change followed by an error: zoom already reset, then the error, and the loading fallbacks', async () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const { rerender } = render(
      <Owned src='/a.png' onCropChange={onCropChange} onZoomChange={onZoomChange} />,
    );
    completeImage(el('image'));
    await act(async () => {
      rerender(<Owned src='/broken.png' onCropChange={onCropChange} onZoomChange={onZoomChange} />);
    });
    expect(onZoomChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'image-load' }));
    fireEvent.error(el('image'));
    expect(onCropChange).toHaveBeenLastCalledWith(null, {
      reason: 'image-error',
      source: 'programmatic',
      event: expect.any(Event),
    });
    expect(onCropChange).toHaveBeenCalledTimes(3);
    expect(el()).toHaveAttribute('data-state', 'error');
    expect(el('image')).toHaveAttribute('data-state', 'error');
    expect(el()).toHaveAttribute('aria-description', 'Image cropper preview loading');
    expect(el('selection')).toHaveAttribute('aria-valuenow', '0');
    expect(el('selection')).toHaveAttribute('aria-valuemax', '0');
    expect(el('selection')).toHaveAttribute(
      'aria-valuetext',
      'Image position X 0, Y 0 pixels. Zoom 100%.',
    );
    expect(el('image').style.transform).toBe('');
  });
});

describe('imageCropper requestZoom', () => {
  const loaded = (options: Parameters<typeof imageCropper.create>[0]) => {
    const instance = imageCropper.create(options, 'c');
    const crop = cropAt(natural, 1, 1, { x: 200, y: 100 });
    instance.store.set({ src: 'a', status: 'loaded', natural, frame, crop });
    return { instance, crop };
  };
  const anchored = { x: 120, y: 20, width: 100, height: 100 };

  it('uncontrolled: an accepted request writes the zoom and the anchored crop, and notifies', () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const { instance } = loaded({ onCropChange, onZoomChange });
    instance.api.requestZoom(2, anchored, 'wheel');
    expect(onZoomChange).toHaveBeenCalledWith(2, expect.objectContaining({ reason: 'wheel' }));
    expect(instance.api.getZoom()).toBe(2);
    expect(instance.api.getCrop()).toEqual(anchored);
    expect(onCropChange).toHaveBeenCalledWith(anchored, {
      reason: 'wheel',
      source: 'programmatic',
    });
  });

  it('cancel() moves nothing; an unchanged request asks nothing', () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn((_zoom: number, details: { cancel(): void }) => details.cancel());
    const { instance, crop } = loaded({ onCropChange, onZoomChange });
    instance.api.requestZoom(2, anchored, 'zoom-key');
    expect(instance.api.getZoom()).toBe(1);
    expect(instance.api.getCrop()).toBe(crop);
    expect(onCropChange).not.toHaveBeenCalled();
    onZoomChange.mockClear();
    instance.api.requestZoom(1, crop, 'zoom-key');
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('uncontrolled with no crop (an agent setZoom): the crop shrinks about its centre', () => {
    const { instance, crop } = loaded({});
    instance.api.requestZoom(2, null, 'imperative');
    expect(instance.api.getZoom()).toBe(2);
    const next = instance.api.getCrop();
    expect(next?.width).toBeCloseTo(crop.width / 2);
    expect((next?.x ?? 0) + (next?.width ?? 0) / 2).toBeCloseTo(crop.x + crop.width / 2);
  });

  it('controlled: asks the owner and writes nothing itself', () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const { instance, crop } = loaded({ zoom: 1, onCropChange, onZoomChange });
    instance.api.requestZoom(2, anchored, 'pinch');
    expect(onZoomChange).toHaveBeenCalledWith(2, expect.objectContaining({ reason: 'pinch' }));
    expect(instance.store.get().zoom).toBe(1);
    expect(instance.api.getCrop()).toBe(crop);
    expect(onCropChange).not.toHaveBeenCalled();
  });
});

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields (`drag.test.ts:11-21`).
type PointerInit = { x?: number; y?: number; id?: number; button?: number; touch?: boolean };
function pointer(type: string, { x = 0, y = 0, id = 1, button = 0, touch }: PointerInit = {}) {
  const e = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button,
    buttons: 1,
  });
  const primary = touch ? id === 1 : true;
  return Object.assign(e, {
    pointerId: id,
    pointerType: touch ? 'touch' : 'mouse',
    isPrimary: primary,
  });
}
/** The press on the element (React's delegated onPointerDown), the rest on the document. */
const press = (target: HTMLElement, init?: PointerInit) => {
  const e = pointer('pointerdown', init);
  act(() => {
    target.dispatchEvent(e);
  });
  return e;
};
const follow = (type: 'pointermove' | 'pointerup' | 'pointercancel', init?: PointerInit) =>
  act(() => {
    document.dispatchEvent(pointer(type, init));
  });
const wheel = (target: HTMLElement, init: WheelEventInit) => {
  const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  act(() => {
    target.dispatchEvent(e);
  });
  return e;
};
const key = (init: KeyboardEventInit) => {
  let handled = false;
  act(() => {
    handled = !fireEvent.keyDown(el('selection'), init);
  });
  return handled;
};

// natural 400×200, frame 100×100: the viewport covers 200×100, so s = 2 source px per viewport
// px at zoom 1, and the selection sits at viewport (50, 0).
const s = 2;
const isCrop = (value: unknown): value is ImageCropRect =>
  isRecord(value) && ['x', 'y', 'width', 'height'].every(key => typeof value[key] === 'number');
function lastCrop(onCropChange: { mock: { lastCall?: unknown[] | undefined } }): ImageCropRect {
  const crop = onCropChange.mock.lastCall?.[0];
  if (!isCrop(crop)) throw new Error('Expected the last call to pass a crop');
  return crop;
}
function loaded(props: ComponentProps<typeof Cropper> = {}) {
  const onCropChange = rs.fn();
  const onZoomChange = rs.fn();
  const view = render(
    <Cropper onCropChange={onCropChange} onZoomChange={onZoomChange} {...props} />,
  );
  completeImage(el('image'));
  return { ...view, onCropChange, onZoomChange, crop: lastCrop(onCropChange) };
}
const sourceUnder = (point: { x: number; y: number }, crop: ImageCropRect, zoom: number) =>
  viewportToSource({ x: point.x - origin.x, y: point.y - origin.y }, crop, zoom, natural, frame);
type ImageCropRect = ReturnType<typeof fullCrop>;

describe('imageCropper wheel (Zag numbers, OB-IC3)', () => {
  it('steps +0.1 at the pointer, keeping the source point under it', () => {
    const { onZoomChange, onCropChange, crop } = loaded();
    const e = wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    expect(e.defaultPrevented).toBe(true);
    expect(onZoomChange).toHaveBeenCalledWith(1.1, expect.objectContaining({ reason: 'wheel' }));
    const anchor = sourceUnder({ x: 25, y: 25 }, crop, 1);
    const next = zoomAbout(crop, natural, 1, 1.1, anchor);
    expect(onCropChange).toHaveBeenLastCalledWith(next, {
      reason: 'wheel',
      event: e,
      source: 'programmatic',
    });
    const after = sourceUnder({ x: 25, y: 25 }, next, 1.1);
    expect(after.x).toBeCloseTo(anchor.x, 9);
    expect(after.y).toBeCloseTo(anchor.y, 9);
    expect(el('image').style.transform).toContain('matrix(1.1,');
    wheel(el('viewport'), { deltaY: 100, clientX: 25, clientY: 25 });
    expect(onZoomChange.mock.lastCall?.[0]).toBeCloseTo(1, 12);
  });

  it('a deltaX-only wheel is prevented and changes nothing (OB-IC3)', () => {
    // Above minZoom, so a deltaY of 0 read as a zoom-out would move it.
    const { onZoomChange, onCropChange } = loaded({ defaultZoom: 2 });
    const e = wheel(el('viewport'), { deltaY: 0, deltaX: 40 });
    expect(e.defaultPrevented).toBe(true);
    expect(onZoomChange).not.toHaveBeenCalled();
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('before ready it is prevented and changes nothing', () => {
    const onZoomChange = rs.fn();
    render(<Cropper onZoomChange={onZoomChange} />);
    const e = wheel(el('viewport'), { deltaY: -100 });
    expect(e.defaultPrevented).toBe(true);
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('listens non-passively (React wheel listeners are passive) and stops on unmount', () => {
    const add = rs.spyOn(EventTarget.prototype, 'addEventListener');
    const remove = rs.spyOn(EventTarget.prototype, 'removeEventListener');
    const { unmount } = render(<Cropper />);
    const viewport = el('viewport');
    expect(
      add.mock.calls.some(
        ([type, , opts], i) =>
          type === 'wheel' && add.mock.contexts[i] === viewport && prop(opts, 'passive') === false,
      ),
    ).toBe(true);
    unmount();
    expect(
      remove.mock.calls.some(
        ([type], i) => type === 'wheel' && remove.mock.contexts[i] === viewport,
      ),
    ).toBe(true);
  });
});

describe('imageCropper keys (UI SDK frame-mode cases, Zag numbers)', () => {
  it('+ = - _ step 0.1 about the crop centre (UI SDK "zoom shrinks the crop about its middle")', () => {
    const { onZoomChange, onCropChange } = loaded();
    for (const k of ['+', '=']) expect(key({ key: k })).toBe(true);
    expect(onZoomChange.mock.calls.map(([z, d]) => [z, d.reason])).toEqual([
      [1.1, 'zoom-key'],
      [1.2000000000000002, 'zoom-key'],
    ]);
    const crop = lastCrop(onCropChange);
    expect(crop.x + crop.width / 2).toBeCloseTo(200, 9);
    expect(crop.y + crop.height / 2).toBeCloseTo(100, 9);
    for (const k of ['-', '_']) expect(key({ key: k })).toBe(true);
    expect(onZoomChange.mock.lastCall?.[0]).toBeCloseTo(1, 12);
    expect(lastCrop(onCropChange).x).toBeCloseTo(100, 9);
  });

  it('browser zoom shortcuts pass through (OB-IC4)', () => {
    const { onZoomChange } = loaded();
    expect(key({ key: '=', ctrlKey: true })).toBe(false);
    expect(key({ key: '-', metaKey: true })).toBe(false);
    expect(key({ key: '=', altKey: true })).toBe(false);
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('arrows move the image by 1, Shift 10, Ctrl/Meta 50 viewport px (UI SDK "arrows move the crop")', () => {
    // At zoom 2 one viewport px is s / z = 1 source px; ArrowRight moves the image right.
    const { onCropChange, crop } = loaded({ defaultZoom: 2 });
    const xs = [crop.x];
    for (const init of [{}, { shiftKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      expect(key({ key: 'ArrowRight', ...init })).toBe(true);
      xs.push(lastCrop(onCropChange).x);
    }
    expect(xs.slice(1).map((x, i) => (x - (xs[i] ?? 0)) / (s / 2))).toEqual([-1, -10, -50, -50]);
    expect(onCropChange.mock.lastCall?.[1]).toEqual({
      reason: 'step-key',
      source: 'programmatic',
      event: expect.any(Event),
    });
    expect(key({ key: 'ArrowRight', altKey: true })).toBe(false);
    expect(key({ key: 'ArrowDown' })).toBe(true);
    expect(lastCrop(onCropChange).y).toBe(crop.y - 1);
  });

  it('in RTL ArrowRight moves the crop the other way (OB-IC14)', () => {
    const onCropChange = rs.fn();
    render(
      <div dir='rtl'>
        <Cropper defaultZoom={2} onCropChange={onCropChange} />
      </div>,
    );
    completeImage(el('image'));
    const before = lastCrop(onCropChange).x;
    key({ key: 'ArrowRight' });
    expect(lastCrop(onCropChange).x).toBe(before + s / 2);
  });

  it('a consumer onKeyDown that prevents vetoes (OB-IC9)', () => {
    const handlePreventKeyDown = (event: { preventDefault(): void }) => event.preventDefault();
    const { onZoomChange, onCropChange } = loaded({
      selection: { onKeyDown: handlePreventKeyDown },
    });
    key({ key: '+' });
    key({ key: 'ArrowRight' });
    expect(onZoomChange).not.toHaveBeenCalled();
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('keys before ready do nothing and are not prevented', () => {
    const onZoomChange = rs.fn();
    render(<Cropper onZoomChange={onZoomChange} />);
    expect(key({ key: '+' })).toBe(false);
    expect(key({ key: 'ArrowRight' })).toBe(false);
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('an uncontrolled source change after zooming to 2 asks for zoom 1 at the change (OB-IC11)', async () => {
    const { onZoomChange, rerender } = loaded();
    for (let i = 0; i < 10; i++) key({ key: '+' });
    expect(onZoomChange.mock.lastCall?.[0]).toBeCloseTo(2, 9);
    await act(async () => {
      rerender(<Cropper src='/other.png' onZoomChange={onZoomChange} />);
    });
    expect(onZoomChange).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ reason: 'image-load' }),
    );
    expect(el()).toHaveAttribute('aria-busy', 'true');
  });
});

describe('imageCropper pan (R187)', () => {
  it('a mouse button-0 press pans on document moves, clamped at the edge, with data-panning', () => {
    const capture = rs.fn();
    Reflect.set(Element.prototype, 'setPointerCapture', capture);
    restore.push(() => {
      Reflect.deleteProperty(Element.prototype, 'setPointerCapture');
    });
    const { onCropChange, crop } = loaded();
    press(el('viewport'), { x: 20, y: 50 });
    expect(el()).toHaveAttribute('data-panning');
    expect(el('viewport')).toHaveAttribute('data-panning');
    expect(el('selection')).toHaveAttribute('data-panning');
    follow('pointermove', { x: 60, y: 50 });
    expect(lastCrop(onCropChange)).toEqual({ ...crop, x: crop.x - (40 * s) / 1 });
    expect(onCropChange.mock.lastCall?.[1]).toEqual({
      reason: 'drag',
      event: expect.any(Event),
      source: 'programmatic',
    });
    follow('pointermove', { x: 160, y: 50 });
    expect(lastCrop(onCropChange).x).toBe(0);
    follow('pointerup', { x: 160, y: 50 });
    expect(el()).not.toHaveAttribute('data-panning');
    const calls = onCropChange.mock.calls.length;
    follow('pointermove', { x: 0, y: 50 });
    expect(onCropChange).toHaveBeenCalledTimes(calls);
    expect(capture).not.toHaveBeenCalled();
  });

  it('ignores button 2 and a non-primary touch', () => {
    const { onCropChange } = loaded();
    press(el('viewport'), { x: 20, button: 2 });
    press(el('viewport'), { x: 20, id: 7, touch: true });
    expect(el()).not.toHaveAttribute('data-panning');
    follow('pointermove', { x: 60 });
    follow('pointermove', { x: 60, id: 7 });
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('pointercancel ends the pan where it is (OB-IC6)', () => {
    const { onCropChange } = loaded();
    press(el('viewport'), { x: 20, touch: true });
    follow('pointermove', { x: 30, touch: true });
    const at = lastCrop(onCropChange);
    follow('pointercancel', { touch: true });
    expect(el()).not.toHaveAttribute('data-panning');
    follow('pointermove', { x: 90, touch: true });
    expect(lastCrop(onCropChange)).toBe(at);
  });

  it('the window losing focus ends the pan where it is, as pointercancel does (UI SDK 3e5593a0)', () => {
    const { onCropChange } = loaded();
    press(el('viewport'), { x: 20 });
    follow('pointermove', { x: 30 });
    const at = lastCrop(onCropChange);
    act(() => {
      window.dispatchEvent(new FocusEvent('blur'));
    });
    expect(el()).not.toHaveAttribute('data-panning');
    follow('pointermove', { x: 90 });
    follow('pointerup', { x: 90 });
    expect(lastCrop(onCropChange)).toBe(at);
  });

  it('a wheel, + or an arrow during a pan works and the next move continues from it (OB-IC15)', () => {
    const { onCropChange, onZoomChange } = loaded();
    press(el('viewport'), { x: 100, y: 50 });
    follow('pointermove', { x: 110, y: 50 });
    const e = wheel(el('viewport'), { deltaY: -1, clientX: 110, clientY: 50 });
    expect(e.defaultPrevented).toBe(true);
    expect(onZoomChange).toHaveBeenLastCalledWith(
      1.1,
      expect.objectContaining({ reason: 'wheel' }),
    );
    let base = lastCrop(onCropChange);
    follow('pointermove', { x: 115, y: 50 });
    expect(lastCrop(onCropChange)).toEqual(panBy(base, natural, { x: 5, y: 0 }, s, 1.1));
    expect(key({ key: '+' })).toBe(true);
    base = lastCrop(onCropChange);
    follow('pointermove', { x: 118, y: 50 });
    expect(lastCrop(onCropChange)).toEqual(
      panBy(base, natural, { x: 3, y: 0 }, s, 1.2000000000000002),
    );
    expect(key({ key: 'ArrowLeft' })).toBe(true);
    base = lastCrop(onCropChange);
    follow('pointermove', { x: 116, y: 50 });
    expect(lastCrop(onCropChange)).toEqual(
      panBy(base, natural, { x: -2, y: 0 }, s, 1.2000000000000002),
    );
    follow('pointerup');
  });

  it('a disconnect mid-pan removes the document listeners', () => {
    const { unmount } = loaded();
    press(el('viewport'), { x: 20 });
    const remove = rs.spyOn(document, 'removeEventListener');
    unmount();
    const types = remove.mock.calls.map(([type]) => type);
    expect(types).toEqual(expect.arrayContaining(['pointermove', 'pointerup', 'pointercancel']));
  });
});

describe('imageCropper pinch (R187, Zag curve)', () => {
  /** Finger 1 at x1, finger 2 at x2, both at y; returns the crop and zoom at the second press. */
  const pinchFrom = (x1: number, x2: number, y = 50) => {
    press(el('viewport'), { x: x1, y, id: 1, touch: true });
    press(el('viewport'), { x: x2, y, id: 2, touch: true });
  };

  it('spreading 40 → 60 zooms to 1·1.5² about the live midpoint, panning by its delta', () => {
    const { onZoomChange, onCropChange, crop } = loaded();
    pinchFrom(80, 120);
    expect(el()).not.toHaveAttribute('data-panning');
    follow('pointermove', { x: 140, y: 50, id: 2, touch: true });
    expect(onZoomChange).toHaveBeenLastCalledWith(
      2.25,
      expect.objectContaining({ reason: 'pinch' }),
    );
    const expected = pinchStep(
      crop,
      natural,
      1,
      1,
      2.25,
      sourceUnder({ x: 110, y: 50 }, crop, 1),
      { x: 10, y: 0 },
      s,
    );
    expect(lastCrop(onCropChange)).toEqual(expected);
    expect(onCropChange.mock.lastCall?.[1]).toEqual({
      reason: 'pinch',
      event: expect.any(Event),
      source: 'programmatic',
    });
  });

  it('clamps the scale to [0.5, 2] before squaring', () => {
    const { onZoomChange } = loaded();
    pinchFrom(80, 120);
    follow('pointermove', { x: 180, y: 50, id: 2, touch: true }); // 40 → 100: scale 2 → zoom 4
    expect(onZoomChange).toHaveBeenLastCalledWith(4, expect.anything());
    follow('pointermove', { x: 85, y: 50, id: 2, touch: true }); // 100 → 5: scale 0.5 → zoom 1
    expect(onZoomChange).toHaveBeenLastCalledWith(1, expect.anything());
  });

  it('a spread of 1 px or less only pans by the midpoint delta; ten 0.9 px steps never zoom', () => {
    const { onZoomChange, onCropChange } = loaded({ defaultZoom: 2 });
    pinchFrom(80, 120);
    let x2 = 120;
    for (let i = 0; i < 10; i++) {
      const before = lastCrop(onCropChange);
      x2 += 0.9;
      follow('pointermove', { x: x2, y: 50, id: 2, touch: true });
      expect(lastCrop(onCropChange)).toEqual(panBy(before, natural, { x: 0.45, y: 0 }, s, 2));
    }
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('a zoom-out at an edge with a pull-back pan clamps once (pinchStep), not twice', () => {
    const { onCropChange } = loaded({ defaultZoom: 2 });
    press(el('viewport'), { x: 60, id: 1, touch: true });
    follow('pointermove', { x: 400, id: 1, touch: true });
    const atEdge = lastCrop(onCropChange);
    expect(atEdge.x).toBe(0);
    press(el('viewport'), { x: 100, id: 2, touch: true }); // distance 300, midpoint 250
    follow('pointermove', { x: 200, id: 1, touch: true }); // distance 100: scale 0.5 → zoom 1
    const anchor = sourceUnder({ x: 150, y: 0 }, atEdge, 2);
    const once = pinchStep(atEdge, natural, 1, 2, 1, anchor, { x: -100, y: 0 }, s);
    const twice = panBy(zoomAbout(atEdge, natural, 1, 1, anchor), natural, { x: -100, y: 0 }, s, 1);
    expect(once).not.toEqual(twice);
    expect(lastCrop(onCropChange)).toEqual(once);
  });

  it('after one finger lifts, the remaining finger does nothing until a new press', () => {
    const { onCropChange } = loaded({ defaultZoom: 2 });
    pinchFrom(80, 120);
    follow('pointerup', { x: 120, id: 2, touch: true });
    const calls = onCropChange.mock.calls.length;
    follow('pointermove', { x: 20, id: 1, touch: true });
    expect(onCropChange).toHaveBeenCalledTimes(calls);
    expect(el()).not.toHaveAttribute('data-panning');
  });

  it('anchors at the live viewport rect after a page scroll (OB-IC5)', () => {
    const { onCropChange, onZoomChange } = loaded({ defaultZoom: 2 });
    pinchFrom(80, 120, 60);
    origin = { x: 0, y: -30 };
    const crop = lastCrop(onCropChange);
    follow('pointermove', { x: 140, y: 60, id: 2, touch: true });
    expect(onZoomChange).toHaveBeenLastCalledWith(4.5, expect.anything());
    const anchor = sourceUnder({ x: 110, y: 60 }, crop, 2);
    expect(lastCrop(onCropChange)).toEqual(
      pinchStep(crop, natural, 1, 2, 4.5, anchor, { x: 10, y: 0 }, s),
    );
  });
});

describe('imageCropper press routing (R197, OB-IC9)', () => {
  it('a plain press on the selection focuses without scrolling, pans and is prevented', () => {
    loaded();
    const focus = rs.spyOn(HTMLElement.prototype, 'focus');
    const e = press(el('selection'), { x: 100, y: 50 });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(el()).toHaveAttribute('data-panning');
    expect(e.defaultPrevented).toBe(true);
    follow('pointerup');
  });

  it('a press on the viewport outside the selection is not prevented', () => {
    loaded();
    const e = press(el('viewport'), { x: 10, y: 50 });
    expect(el()).toHaveAttribute('data-panning');
    expect(e.defaultPrevented).toBe(false);
    follow('pointerup');
  });

  it('a consumer selection onPointerDown that prevents skips the focus and the pan', () => {
    const handlePreventPointerDown = (event: { preventDefault(): void }) => event.preventDefault();
    loaded({ selection: { onPointerDown: handlePreventPointerDown } });
    const focus = rs.spyOn(HTMLElement.prototype, 'focus');
    press(el('selection'), { x: 100, y: 50 });
    expect(focus).not.toHaveBeenCalled();
    expect(el()).not.toHaveAttribute('data-panning');
  });

  it('a consumer viewport onPointerDown that prevents skips the pan', () => {
    const handlePreventPointerDown = (event: { preventDefault(): void }) => event.preventDefault();
    loaded({ viewport: { onPointerDown: handlePreventPointerDown } });
    press(el('viewport'), { x: 10, y: 50 });
    expect(el()).not.toHaveAttribute('data-panning');
  });
});

describe('imageCropper controlled zoom transaction (R185, R195)', () => {
  /** A zoom owner: accepts (optionally in a transition) or rejects; a button sets `slider`. */
  function Owned({
    accept = true,
    transition = false,
    slider = 1.1,
    initial = 1,
    onZoomChange,
    ...props
  }: RootProps & {
    accept?: boolean;
    transition?: boolean;
    slider?: number;
    initial?: number;
    src?: string;
  }) {
    const [zoom, setZoom] = useState(initial);
    const handleZoomChange: RootProps['onZoomChange'] = (next, details) => {
      onZoomChange?.(next, details);
      if (!accept) return;
      if (transition) startTransition(() => setZoom(next));
      else setZoom(next);
    };
    const handleSlider = () => setZoom(slider);
    return (
      <>
        <Cropper {...props} zoom={zoom} onZoomChange={handleZoomChange} />
        <button type='button' aria-label='Slider' data-testid='slider' onClick={handleSlider} />
      </>
    );
  }
  const owned = (props: ComponentProps<typeof Owned> = {}) => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const view = render(
      <Owned onCropChange={onCropChange} onZoomChange={onZoomChange} {...props} />,
    );
    completeImage(el('image'));
    return { ...view, onCropChange, onZoomChange, crop: lastCrop(onCropChange) };
  };
  const wheelEvent = (deltaY = -100) =>
    new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY, clientX: 25, clientY: 25 });
  const centre = (crop: ImageCropRect) => ({
    x: crop.x + crop.width / 2,
    y: crop.y + crop.height / 2,
  });

  it('an accepted wheel lands at the commit with its pointer anchor (same as uncontrolled)', () => {
    const free = loaded();
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    const expected = el('image').style.transform;
    const expectedCrop = lastCrop(free.onCropChange);
    free.unmount();

    const { onCropChange, onZoomChange } = owned();
    const e = wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(el('image').style.transform).toBe(expected);
    expect(onCropChange).toHaveBeenCalledTimes(2);
    expect(onCropChange).toHaveBeenLastCalledWith(expectedCrop, {
      reason: 'wheel',
      event: e,
      source: 'programmatic',
    });
  });

  it('a rejected wheel moves nothing and asks once', () => {
    const { onCropChange, onZoomChange, crop } = owned({ accept: false });
    const before = el('image').style.transform;
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).toHaveBeenCalledWith(1.1, expect.objectContaining({ reason: 'wheel' }));
    expect(el('image').style.transform).toBe(before);
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(lastCrop(onCropChange)).toBe(crop);
  });

  it('two wheels before one commit compound from the pending request (equal to two uncontrolled)', () => {
    const free = loaded();
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    const expected = el('image').style.transform;
    const expectedCrop = lastCrop(free.onCropChange);
    free.unmount();

    const { onCropChange, onZoomChange } = owned();
    act(() => {
      el('viewport').dispatchEvent(wheelEvent());
      el('viewport').dispatchEvent(wheelEvent());
    });
    expect(onZoomChange.mock.calls.map(([zoom]) => zoom)).toEqual([1.1, 1.2000000000000002]);
    expect(el('image').style.transform).toBe(expected);
    expect(lastCrop(onCropChange)).toEqual(expectedCrop);
    expect(onCropChange).toHaveBeenCalledTimes(2);
  });

  it('pinch moves before one commit compound from the pending request (equal to uncontrolled)', () => {
    // Two zoom steps, then a pan-only step (0.5 px spread) that extends the pending request.
    const moves = [
      { x: 130, id: 2 },
      { x: 140, id: 2 },
      { x: 80.5, id: 1 },
    ];
    const pinchFrom = () => {
      press(el('viewport'), { x: 80, y: 50, id: 1, touch: true });
      press(el('viewport'), { x: 120, y: 50, id: 2, touch: true });
    };
    const free = loaded();
    pinchFrom();
    for (const m of moves) follow('pointermove', { ...m, y: 50, touch: true });
    const expected = el('image').style.transform;
    const expectedCrop = lastCrop(free.onCropChange);
    free.unmount();

    const { onCropChange } = owned();
    pinchFrom();
    act(() => {
      for (const m of moves) {
        document.dispatchEvent(pointer('pointermove', { ...m, y: 50, touch: true }));
      }
    });
    expect(el('image').style.transform).toBe(expected);
    expect(lastCrop(onCropChange)).toEqual(expectedCrop);
    expect(onCropChange.mock.calls.slice(1).map(([, d]) => d.reason)).toEqual(['pinch']);
  });

  it('an owner zoom or aspect change mid-pan rebases the pan: the crop size follows them', () => {
    const { onCropChange, onZoomChange, rerender } = owned({ slider: 1.5 });
    press(el('viewport'), { x: 100, y: 50 });
    follow('pointermove', { x: 99, y: 50 });
    fireEvent.click(screen.getByTestId('slider'));
    const zoomed = lastCrop(onCropChange);
    expect(onCropChange.mock.lastCall?.[1]).toEqual({
      reason: 'zoom-input',
      source: 'programmatic',
    });
    follow('pointermove', { x: 97, y: 50 });
    expect(lastCrop(onCropChange)).toEqual(panBy(zoomed, natural, { x: -2, y: 0 }, s, 1.5));
    rerender(
      <Owned
        slider={1.5}
        aspectRatio={2}
        onCropChange={onCropChange}
        onZoomChange={onZoomChange}
      />,
    );
    const aspected = lastCrop(onCropChange);
    expect(onCropChange.mock.lastCall?.[1]).toEqual({
      reason: 'aspect-ratio-change',
      source: 'programmatic',
    });
    follow('pointermove', { x: 96, y: 50 });
    expect(lastCrop(onCropChange)).toEqual(panBy(aspected, natural, { x: -1, y: 0 }, s, 1.5));
    follow('pointerup');
  });

  it('a rejection is settled at its commit: a later slider value re-centres (zoom-input)', () => {
    const { onCropChange, crop } = owned({ accept: false });
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    fireEvent.click(screen.getByTestId('slider'));
    const expected = zoomAbout(crop, natural, 1, 1.1, centre(crop));
    expect(onCropChange).toHaveBeenCalledTimes(2);
    expect(onCropChange).toHaveBeenLastCalledWith(expected, {
      reason: 'zoom-input',
      source: 'programmatic',
    });
    expect(el('image').style.transform).toBe(transformAt(1.1));
  });

  it('an owner that accepts in startTransition re-centres (zoom-input), as DS', async () => {
    const { onCropChange, crop } = owned({ transition: true });
    await act(async () => {
      el('viewport').dispatchEvent(wheelEvent());
    });
    expect(el('image').style.transform).toBe(transformAt(1.1));
    expect(onCropChange).toHaveBeenCalledTimes(2);
    expect(onCropChange).toHaveBeenLastCalledWith(zoomAbout(crop, natural, 1, 1.1, centre(crop)), {
      reason: 'zoom-input',
      source: 'programmatic',
    });
  });

  it('StrictMode: an owner zoom change and an aspect change each notify exactly once', () => {
    const onCropChange = rs.fn();
    const ui = (zoom: number, aspectRatio: number) => (
      <StrictMode>
        <Cropper zoom={zoom} aspectRatio={aspectRatio} onCropChange={onCropChange} />
      </StrictMode>
    );
    const { rerender } = render(ui(1, 1));
    completeImage(el('image'));
    const crop = lastCrop(onCropChange);
    rerender(ui(1.5, 1));
    expect(onCropChange).toHaveBeenCalledTimes(2);
    const zoomed = zoomAbout(crop, natural, 1, 1.5, centre(crop));
    expect(onCropChange).toHaveBeenLastCalledWith(zoomed, {
      reason: 'zoom-input',
      source: 'programmatic',
    });
    rerender(ui(1.5, 2));
    expect(onCropChange).toHaveBeenCalledTimes(3);
    expect(onCropChange).toHaveBeenLastCalledWith(cropAt(natural, 2, 1.5, centre(zoomed)), {
      reason: 'aspect-ratio-change',
      source: 'programmatic',
    });
    expect(el('selection').getAttribute('aria-valuetext')).toContain('Zoom 150%.');
  });

  it('an uncontrolled aspect change re-centres at the same zoom, once, without asking for a zoom', () => {
    const { onCropChange, onZoomChange, rerender, crop } = loaded({ defaultZoom: 2 });
    rerender(
      <Cropper
        defaultZoom={2}
        aspectRatio={2}
        onCropChange={onCropChange}
        onZoomChange={onZoomChange}
      />,
    );
    expect(onCropChange).toHaveBeenCalledTimes(2);
    expect(onCropChange).toHaveBeenLastCalledWith(cropAt(natural, 2, 2, centre(crop)), {
      reason: 'aspect-ratio-change',
      source: 'programmatic',
    });
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('details.cancel() uncontrolled moves nothing', () => {
    const handleCancel = (_zoom: number, details: { cancel(): void }) => details.cancel();
    const { onCropChange } = loaded({ onZoomChange: handleCancel });
    const before = el('image').style.transform;
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    expect(el('image').style.transform).toBe(before);
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('a pan after a rejected request: a later owner value equal to it re-centres', () => {
    const { onCropChange } = owned({ accept: false });
    wheel(el('viewport'), { deltaY: -100, clientX: 25, clientY: 25 });
    press(el('viewport'), { x: 100, y: 50 });
    follow('pointermove', { x: 90, y: 50 });
    follow('pointerup', { x: 90, y: 50 });
    const panned = lastCrop(onCropChange);
    fireEvent.click(screen.getByTestId('slider'));
    expect(onCropChange).toHaveBeenLastCalledWith(
      zoomAbout(panned, natural, 1, 1.1, centre(panned)),
      { reason: 'zoom-input', source: 'programmatic' },
    );
  });

  it('a nudge before the commit drops the pending wheel: it moves the committed crop, then re-centres', () => {
    const { onCropChange, crop } = owned();
    act(() => {
      el('viewport').dispatchEvent(wheelEvent());
      fireEvent.keyDown(el('selection'), { key: 'ArrowLeft' });
    });
    const nudged = panBy(crop, natural, { x: -1, y: 0 }, s, 1);
    expect(onCropChange.mock.calls.slice(1).map(([c, d]) => [c, d.reason])).toEqual([
      [nudged, 'step-key'],
      [zoomAbout(nudged, natural, 1, 1.1, centre(nudged)), 'zoom-input'],
    ]);
  });

  const swap = async (rerender: (ui: ReactNode) => void, props: ComponentProps<typeof Owned>) =>
    act(async () => {
      rerender(<Owned {...props} src='/b.png' />);
    });

  it('source change, accepted: one null, the reset zoom before load, then one crop at it', async () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const props = { initial: 2, onCropChange, onZoomChange };
    const { rerender } = render(<Owned {...props} src='/a.png' />);
    completeImage(el('image'));
    onCropChange.mockClear();
    await swap(rerender, props);
    expect(onCropChange.mock.calls).toEqual([
      [null, { reason: 'image-load', source: 'programmatic' }],
    ]);
    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(onZoomChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'image-load' }));
    completeImage(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(2);
    expect(lastCrop(onCropChange)).toEqual(cropAt(natural, 1, 1, { x: 200, y: 100 }));
    expect(onCropChange.mock.lastCall?.[1]).toEqual({
      reason: 'image-load',
      source: 'programmatic',
      event: expect.any(Event),
    });
  });

  it('source change, rejected: one null, then one crop at the old zoom', async () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    const props = { initial: 2, accept: false, onCropChange, onZoomChange };
    const { rerender } = render(<Owned {...props} src='/a.png' />);
    completeImage(el('image'));
    onCropChange.mockClear();
    await swap(rerender, props);
    expect(onCropChange.mock.calls).toEqual([
      [null, { reason: 'image-load', source: 'programmatic' }],
    ]);
    expect(onZoomChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'image-load' }));
    completeImage(el('image'));
    expect(onCropChange).toHaveBeenCalledTimes(2);
    expect(lastCrop(onCropChange)).toEqual(cropAt(natural, 1, 2, { x: 200, y: 100 }));
  });

  /** A source change to an image already decoded: `check()` loads it in the request's microtask. */
  const cachedSwap = async (
    props: ComponentProps<typeof Owned> & { onCropChange: { mockClear(): void } },
  ) => {
    const { rerender } = render(<Owned {...props} src='/a.png' />);
    const image = ofType(el('image'), HTMLImageElement);
    completeImage(image);
    Object.defineProperty(image, 'currentSrc', { configurable: true, get: () => image.src });
    props.onCropChange.mockClear();
    await swap(rerender, props);
  };

  it('cached source change, accepted: one null, then one crop at the reset zoom (R186)', async () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    await cachedSwap({ initial: 2, onCropChange, onZoomChange });
    expect(onZoomChange).toHaveBeenCalledTimes(1);
    expect(onCropChange.mock.calls).toEqual([
      [null, { reason: 'image-load', source: 'programmatic' }],
      [cropAt(natural, 1, 1, { x: 200, y: 100 }), { reason: 'image-load', source: 'programmatic' }],
    ]);
    expect(el('selection').getAttribute('aria-valuetext')).toContain('Zoom 100%.');
    expect(el('image').style.transform).toBe(transformAt(1));
  });

  it('cached source change, rejected: one null, then one crop at the old zoom (R186)', async () => {
    const onCropChange = rs.fn();
    const onZoomChange = rs.fn();
    await cachedSwap({ initial: 2, accept: false, onCropChange, onZoomChange });
    expect(onZoomChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'image-load' }));
    expect(onCropChange.mock.calls).toEqual([
      [null, { reason: 'image-load', source: 'programmatic' }],
      [cropAt(natural, 1, 2, { x: 200, y: 100 }), { reason: 'image-load', source: 'programmatic' }],
    ]);
    expect(el('selection').getAttribute('aria-valuetext')).toContain('Zoom 200%.');
    expect(el('image').style.transform).toBe(transformAt(2));
  });

  it('a wheel up then down before one commit asks for both and ends at the committed zoom (DS)', () => {
    const { onCropChange, onZoomChange, crop } = owned();
    act(() => {
      el('viewport').dispatchEvent(wheelEvent(-100));
      el('viewport').dispatchEvent(wheelEvent(100));
    });
    expect(onZoomChange.mock.calls.map(([zoom]) => zoom)).toEqual([1.1, 1]);
    expect(el('selection').getAttribute('aria-valuetext')).toContain('Zoom 100%.');
    expect(onCropChange.mock.calls.slice(1).map(([, d]) => d.reason)).toEqual(['wheel']);
    const back = lastCrop(onCropChange);
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(back[key]).toBeCloseTo(crop[key]);
    }
  });

  it('an unmount with a request pending sends nothing afterwards', () => {
    const { onCropChange, unmount } = owned();
    act(() => {
      el('viewport').dispatchEvent(wheelEvent());
      unmount();
    });
    expect(onCropChange).toHaveBeenCalledTimes(1);
  });

  it('keeps the request counter off the DOM', () => {
    owned({ accept: false });
    wheel(el('viewport'), { deltaY: -100 });
    expect(el()).not.toHaveAttribute('requests');
  });
});
