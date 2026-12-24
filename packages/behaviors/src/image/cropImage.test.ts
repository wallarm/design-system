// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { ofType } from '../tests/dom';
import { cropImage } from './cropImage';

// Canvas mocks as in DS `components/ImageCropper/lib/exportCrop.test.ts`.
const loadedImage = () => {
  const image = document.createElement('img');
  Object.defineProperties(image, {
    complete: { value: true },
    naturalWidth: { value: 400 },
    naturalHeight: { value: 200 },
  });
  return image;
};

// What a stubbed 2D context has: the part of `CanvasRenderingContext2D` that `cropImage` uses.
type DrawContext = Pick<
  CanvasRenderingContext2D,
  'drawImage' | 'imageSmoothingEnabled' | 'imageSmoothingQuality'
>;

const restores: (() => void)[] = [];

// Every canvas's `getContext` hands out `context`, until the test ends. jsdom has no canvas, and
// the full `CanvasRenderingContext2D` is more than a stub can honestly be, so it's patched in.
const stubContext = (context: Partial<DrawContext> | null) => {
  const prototype = HTMLCanvasElement.prototype;
  const original = Object.getOwnPropertyDescriptor(prototype, 'getContext');
  Reflect.set(prototype, 'getContext', () => context);
  restores.push(() => {
    if (original) Object.defineProperty(prototype, 'getContext', original);
  });
};

const mockCanvas = () => {
  const drawImage = rs.fn<(image: CanvasImageSource, ...geometry: number[]) => void>();
  const context: DrawContext = {
    drawImage,
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  };
  stubContext(context);
  const blob = new Blob(['cropped'], { type: 'image/png' });
  const encoded: { size: number[]; type?: string; quality?: unknown }[] = [];
  rs.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    callback,
    type,
    quality,
  ) {
    encoded.push({ size: [this.width, this.height], type, quality });
    callback(blob);
  });
  return { drawImage, context, blob, encoded };
};

// jsdom has no `HTMLImageElement#decode` and never decodes, so a decoded image is faked.
const fakeDecode = (outcome: 'resolve' | 'reject') => {
  const proto = HTMLImageElement.prototype;
  Reflect.set(proto, 'decode', () =>
    outcome === 'resolve' ? Promise.resolve() : Promise.reject(new Error('decode')),
  );
  rs.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(400);
  rs.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(200);
  return () => Reflect.deleteProperty(proto, 'decode');
};

let cleanup: (() => void) | undefined;
afterEach(() => {
  for (const restore of restores.splice(0)) restore();
  cleanup?.();
  cleanup = undefined;
  rs.restoreAllMocks();
});

const rect = { x: 0, y: 0, width: 100, height: 100 };

describe('cropImage', () => {
  describe('DS exportCrop cases', () => {
    it('returns null if the source is not loaded, drawing nothing', async () => {
      const { drawImage } = mockCanvas();
      expect(
        await cropImage(
          document.createElement('img'),
          { x: 0, y: 0, width: 10, height: 10 },
          {
            width: 100,
            height: 100,
          },
        ),
      ).toBeNull();
      expect(drawImage).not.toHaveBeenCalled();
    });

    it('returns null when canvas access is blocked by a cross-origin source', async () => {
      stubContext({ drawImage: rs.fn() });
      rs.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {
        throw new DOMException('Tainted canvas', 'SecurityError');
      });
      expect(await cropImage(loadedImage(), rect, { width: 100, height: 100 })).toBeNull();
    });

    it('returns null when canvas creation or encoding fails', async () => {
      stubContext(null);
      expect(await cropImage(loadedImage(), rect, { width: 100, height: 100 })).toBeNull();
    });
  });

  it('draws the exact float source rect at the exact output size, smoothed, as PNG 0.92', async () => {
    const { drawImage, context, blob, encoded } = mockCanvas();
    const image = loadedImage();
    const result = await cropImage(
      image,
      { x: 10.5, y: 20.25, width: 100.5, height: 50.25 },
      { width: 256, height: 128 },
    );
    expect(result).toBe(blob);
    expect(drawImage).toHaveBeenCalledWith(image, 10.5, 20.25, 100.5, 50.25, 0, 0, 256, 128);
    expect(context.imageSmoothingEnabled).toBe(true);
    expect(context.imageSmoothingQuality).toBe('high');
    expect(encoded).toEqual([{ size: [256, 128], type: 'image/png', quality: 0.92 }]);
  });

  it('defaults the output to the rounded crop size', async () => {
    const { encoded } = mockCanvas();
    await cropImage(loadedImage(), { x: 10.5, y: 20.25, width: 100.5, height: 50.25 });
    expect(encoded[0]?.size).toEqual([101, 50]);
  });

  it('passes type and quality through to the encoder', async () => {
    const { encoded } = mockCanvas();
    await cropImage(loadedImage(), rect, { type: 'image/webp', quality: 0.9 });
    expect(encoded[0]).toMatchObject({ type: 'image/webp', quality: 0.9 });
  });

  // DS `lib/geometry.test.ts` validateOutputSize cases, on the options.
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1.5])(
    'rejects invalid output dimensions: %s',
    async value => {
      await expect(cropImage(loadedImage(), rect, { width: value, height: 256 })).rejects.toThrow(
        RangeError,
      );
      await expect(cropImage(loadedImage(), rect, { width: 256, height: value })).rejects.toThrow(
        RangeError,
      );
    },
  );

  it('accepts integer output dimensions independently from the display size', async () => {
    const { encoded } = mockCanvas();
    await expect(
      cropImage(loadedImage(), rect, { width: 1024, height: 512 }),
    ).resolves.not.toBeNull();
    expect(encoded[0]?.size).toEqual([1024, 512]);
  });

  it('rejects a crop with no area or a non-finite field (UI SDK)', async () => {
    await expect(cropImage(loadedImage(), { ...rect, width: 0 })).rejects.toThrow(RangeError);
    await expect(cropImage(loadedImage(), { ...rect, x: Number.NaN })).rejects.toThrow(RangeError);
  });

  it('returns null when the browser clamps the canvas size', async () => {
    const { drawImage } = mockCanvas();
    rs.spyOn(HTMLCanvasElement.prototype, 'width', 'set').mockImplementation(() => {
      // The browser keeps its own size: the requested width does not stick.
    });
    expect(await cropImage(loadedImage(), rect, { width: 64, height: 64 })).toBeNull();
    expect(drawImage).not.toHaveBeenCalled();
  });

  describe('Blob source', () => {
    const stubUrls = () => {
      const create = rs.fn(() => 'blob:photo');
      const revoke = rs.fn();
      const saved = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
      URL.createObjectURL = create;
      URL.revokeObjectURL = revoke;
      const restoreDecode = cleanup;
      cleanup = () => {
        URL.createObjectURL = saved.create;
        URL.revokeObjectURL = saved.revoke;
        restoreDecode?.();
      };
      return { create, revoke };
    };

    it('decodes through an image, draws it and revokes the URL once', async () => {
      cleanup = fakeDecode('resolve');
      const { create, revoke } = stubUrls();
      const { drawImage, blob } = mockCanvas();
      const file = new Blob(['photo'], { type: 'image/jpeg' });
      expect(await cropImage(file, rect)).toBe(blob);
      expect(create).toHaveBeenCalledWith(file);
      const drawn = ofType(drawImage.mock.calls[0]?.[0], HTMLImageElement, 'the drawn image');
      expect(drawn).toBeInstanceOf(HTMLImageElement);
      expect(drawn.src).toBe('blob:photo');
      expect(revoke).toHaveBeenCalledTimes(1);
      expect(revoke).toHaveBeenCalledWith('blob:photo');
    });

    it('returns null when the object URL cannot be created', async () => {
      const { create, revoke } = stubUrls();
      create.mockImplementation(() => {
        throw new TypeError('revoked');
      });
      expect(await cropImage(new Blob(['x']), rect)).toBeNull();
      expect(revoke).not.toHaveBeenCalled();
    });

    it('returns null on a decode failure and still revokes the URL once', async () => {
      cleanup = fakeDecode('reject');
      const { revoke } = stubUrls();
      const { drawImage } = mockCanvas();
      expect(await cropImage(new Blob(['x']), rect)).toBeNull();
      expect(drawImage).not.toHaveBeenCalled();
      expect(revoke).toHaveBeenCalledTimes(1);
    });
  });

  describe('string source', () => {
    it('loads the URL anonymously and draws it', async () => {
      cleanup = fakeDecode('resolve');
      const { drawImage } = mockCanvas();
      await cropImage('https://example.com/photo.png', rect);
      const drawn = ofType(drawImage.mock.calls[0]?.[0], HTMLImageElement, 'the drawn image');
      expect(drawn.crossOrigin).toBe('anonymous');
      expect(drawn.src).toBe('https://example.com/photo.png');
    });

    it('returns null on a decode failure', async () => {
      cleanup = fakeDecode('reject');
      const { drawImage } = mockCanvas();
      expect(await cropImage('https://example.com/photo.png', rect)).toBeNull();
      expect(drawImage).not.toHaveBeenCalled();
    });
  });
});
