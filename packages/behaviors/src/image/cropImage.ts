// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
/**
 * Cuts a region out of an image on a canvas and encodes it, with DS `exportCrop` semantics:
 * the exact float source rect, an exact integer output size, `high` smoothing, PNG 0.92 by
 * default, and `null` on any failure (not loaded, no context, a clamped canvas, a tainted
 * canvas, a decode failure).
 *
 * Dropped from UI SDK `cropImage`: rotation, flips, the circle shape, `name` and the `File`
 * result, and `ImageBitmap` / `OffscreenCanvas` sources and encoding.
 */

/**
 * A region of an image, in the image's own pixels (floats).
 * @stable
 */
export type ImageCrop = { x: number; y: number; width: number; height: number };

/**
 * A loaded `<img>` (never re-decoded), an image file, or a URL.
 * @experimental
 */
export type ImageSource = HTMLImageElement | Blob | string;

/** @stable */
export type CropImageOptions = {
  /** Output width in px, a positive integer. Defaults to the crop width, rounded. */
  width?: number;
  /** Output height in px, a positive integer. Defaults to the crop height, rounded. */
  height?: number;
  /** Defaults to lossless PNG. Browser support determines WebP availability. */
  type?: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Encoding quality for JPEG or WebP, between 0 and 1. Defaults to 0.92. */
  quality?: number;
};

const isSize = (n: number) => Number.isSafeInteger(n) && n > 0;

const decoded = async (src: string, anonymous: boolean) => {
  const image = new Image();
  // A URL from another origin would taint the canvas without CORS.
  if (anonymous) image.crossOrigin = 'anonymous';
  image.src = src;
  await image.decode();
  return image;
};

const draw = async (
  image: HTMLImageElement,
  crop: ImageCrop,
  width: number,
  height: number,
  { type = 'image/png', quality = 0.92 }: CropImageOptions,
) => {
  const canvas = (image.ownerDocument ?? document).createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  if (canvas.width !== width || canvas.height !== height) return null;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));
};

/**
 * Crops `source` to `crop` and encodes it. Throws (rejects with) a `RangeError` for a crop
 * with no area or a non-finite field, and for an output size that is not a positive integer.
 * @stable
 */
export async function cropImage(
  source: ImageSource,
  crop: ImageCrop,
  options: CropImageOptions = {},
): Promise<Blob | null> {
  const { x, y, width: w, height: h } = crop;
  if (![x, y, w, h].every(Number.isFinite) || !(w > 0 && h > 0)) {
    throw new RangeError('A crop needs finite coordinates and a width and a height above 0.');
  }
  const width = options.width ?? Math.max(1, Math.round(w));
  const height = options.height ?? Math.max(1, Math.round(h));
  if (!isSize(width) || !isSize(height)) {
    throw new RangeError('cropImage width and height must be positive integers.');
  }
  const element = typeof source !== 'string' && !(source instanceof Blob) ? source : null;
  if (element && !(element.complete && element.naturalWidth && element.naturalHeight)) return null;
  let url: string | undefined;
  try {
    let image = element;
    if (typeof source === 'string') image = await decoded(source, true);
    else if (source instanceof Blob) {
      url = URL.createObjectURL(source);
      image = await decoded(url, false);
    }
    if (!image) return null;
    return await draw(image, crop, width, height, options);
  } catch {
    // An object URL or decode failure, or a cross-origin image without CORS read back from canvas.
    return null;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
