// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type ComponentProps, StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  ImageCropperFrame,
  ImageCropperGrid,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperSelection,
  ImageCropperViewport,
} from './ImageCropper';
import { cropAt, fullCrop, paint } from './imageCropperGeometry';
import { imageCropper } from './imageCropperPrimitive';

type RootProps = ComponentProps<typeof ImageCropperRoot>;

function Cropper({ src = '/landscape.png', ...props }: RootProps & { src?: string }) {
  return (
    <ImageCropperRoot data-testid='cropper' {...props}>
      <ImageCropperFrame>
        <ImageCropperViewport>
          <ImageCropperImage src={src} alt='' />
          <ImageCropperSelection>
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
let observers: ResizeObserverCallback[] = [];
beforeEach(() => {
  rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return new DOMRect(
      0,
      0,
      Number.parseFloat(this.style.width) || 100,
      Number.parseFloat(this.style.height) || 100,
    );
  });
  observers = [];
  window.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      observers.push(callback);
    }
    observe = () => undefined;
    unobserve = () => undefined;
    disconnect = () => undefined;
  } as unknown as typeof ResizeObserver;
});
let restore: (() => void)[] = [];
afterEach(() => {
  for (const undo of restore.reverse()) undo();
  restore = [];
  rs.restoreAllMocks();
  delete (window as { ResizeObserver?: unknown }).ResizeObserver;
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
      else delete (proto as unknown as Record<string, unknown>)[key];
    });
  }
}

const natural = { width: 400, height: 200 };
const frame = { width: 100, height: 100 };
const matrix = (zoom: number, x: number, y: number) => `matrix(${zoom}, 0, 0, ${zoom}, ${x}, ${y})`;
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
    expect(el('frame').style.aspectRatio).toBe(`${16 / 9} / 1`);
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
    delete (window as { ResizeObserver?: unknown }).ResizeObserver;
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
    expect(onCropChange).toHaveBeenCalledWith(fullCrop(natural, 1), { reason: 'image-load' });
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
      for (const callback of observers) callback([], {} as ResizeObserver);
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
      order.push(`zoom:${zoom}:${(details as { reason: string }).reason}`),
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
    expect(onCropChange).toHaveBeenCalledWith(anchored, { reason: 'wheel' });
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
