// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { ImageCrop } from '../../image/cropImage';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import { imageStatus } from '../avatar/avatarPrimitive';
import { cropAt, paint, rootDescription, type Size, selectionValues } from './imageCropperGeometry';

export type ImageCropperZoomReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load' | 'imperative';
export type ImageCropperCropReason =
  | 'image-load'
  | 'image-error'
  | 'drag'
  | 'pinch'
  | 'wheel'
  | 'step-key'
  | 'zoom-key'
  | 'zoom-input'
  | 'aspect-ratio-change'
  | 'imperative';

export interface ImageCropperOptions {
  /** The frame's width / height; finite and above 0. Default 1. */
  aspectRatio?: number;
  /** Clamped to [minZoom, maxZoom]; a non-finite value throws (DS). */
  zoom?: number;
  /** Default 1, clamped. */
  defaultZoom?: number;
  onZoomChange?: (zoom: number, details: ChangeDetails<ImageCropperZoomReason>) => void;
  /** Default 1; `1 <= minZoom <= maxZoom`, both finite, else `RangeError` (DS). */
  minZoom?: number;
  /** Default 5. */
  maxZoom?: number;
  /** A notification (no `cancel`): once per loaded src, including in the mount commit for a cached image (R196). */
  onCropChange?: (
    crop: ImageCrop | null,
    details: { reason: ImageCropperCropReason; event?: Event },
  ) => void;
}

export interface ImageCropperState {
  /** The `<img>`'s `src` attribute the state belongs to; `null` before the image binds. */
  src: string | null;
  status: 'loading' | 'loaded' | 'error';
  natural: Size | null;
  frame: Size | null;
  /** Stored exactly; a controlled value lands raw, so read it through `zoomOf`. */
  zoom: number;
  /** In source px, size `fullCrop / zoom` (R186). */
  crop: ImageCrop | null;
  panning: boolean;
  pinching: boolean;
  /** This render's options, mirrored by `sync` so attrs never lag a render behind them. */
  aspectRatio: number;
  minZoom: number;
  maxZoom: number;
}

export interface ImageCropperApi {
  getCrop(): ImageCrop | null;
  getZoom(): number;
  isReady(): boolean;
  /** Asks for `zoom` (and, uncontrolled, writes `crop` with it); `cancel()` writes nothing. */
  requestZoom(
    zoom: number,
    crop: ImageCrop | null,
    reason: ImageCropperZoomReason,
    event?: Event,
  ): void;
  bindFrame(el: HTMLElement): () => void;
  watchImage(img: HTMLImageElement): () => void;
}

const SELECTION_INSTRUCTIONS =
  'Use arrow keys to position the image. Hold Shift for larger steps. Press plus or minus to zoom.';

/** Validates the options (DS `ImageCropper.tsx:37-40,51-54`) and returns the mirrored ones. */
function limits(options: ImageCropperOptions) {
  const { aspectRatio = 1, minZoom = 1, maxZoom = 5, zoom, defaultZoom } = options;
  if (!(Number.isFinite(aspectRatio) && aspectRatio > 0)) {
    throw new RangeError('imageCropper aspectRatio must be a finite number above 0.');
  }
  if (!Number.isFinite(minZoom) || !Number.isFinite(maxZoom) || minZoom < 1 || maxZoom < minZoom) {
    throw new RangeError('imageCropper requires 1 <= minZoom <= maxZoom.');
  }
  for (const value of [zoom, defaultZoom]) {
    if (value !== undefined && !Number.isFinite(value)) {
      throw new RangeError('imageCropper zoom must be finite.');
    }
  }
  return { aspectRatio, minZoom, maxZoom };
}

const clampZoom = (state: Pick<ImageCropperState, 'minZoom' | 'maxZoom'>, zoom: number) =>
  Math.min(state.maxZoom, Math.max(state.minZoom, zoom));

/** The zoom in effect: the stored one clamped (a controlled value is stored raw). */
export const zoomOf = (state: ImageCropperState) => clampZoom(state, state.zoom);

export const isReady = (state: ImageCropperState) =>
  state.status === 'loaded' && !!state.natural && !!state.frame && !!state.crop;

/** The DS paint in viewport px once ready, else `null`. */
const painted = (state: ImageCropperState) =>
  isReady(state) && state.crop && state.natural && state.frame
    ? paint(state.crop, zoomOf(state), state.natural, state.frame)
    : null;

const px = (value: number) => `${value}px`;
const flag = (on: boolean) => (on ? '' : undefined);
const sameRect = (a: ImageCrop | null, b: ImageCrop | null) =>
  a === b ||
  (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/**
 * Image cropper, frame mode (UI SDK's state and lifecycle, Zag's numbers and ARIA, DS's look): the
 * image pans and zooms under a fixed selection the size of the frame. The state is in source px
 * (R186); the viewport-px paint is derived. Gestures, keys and the controlled transaction come in
 * later parts.
 */
export const imageCropper = definePrimitive({
  name: 'image-cropper',
  state: (options: ImageCropperOptions): ImageCropperState => {
    const mirrored = limits(options);
    return {
      src: null,
      status: 'loading',
      natural: null,
      frame: null,
      zoom: clampZoom(mirrored, options.zoom ?? options.defaultZoom ?? 1),
      crop: null,
      panning: false,
      pinching: false,
      ...mirrored,
    };
  },
  // Pure: validates and mirrors this render's options; never fires or computes a crop (R195).
  sync: options => limits(options),
  controlled: ['zoom'],
  options: ['aspectRatio', 'minZoom', 'maxZoom'],
  api: (ctx): ImageCropperApi => {
    const change = createChange(ctx);
    const { store, options } = ctx;
    const notify = (crop: ImageCrop | null, reason: ImageCropperCropReason, event?: Event) =>
      options().onCropChange?.(crop, event ? { reason, event } : { reason });

    const api: ImageCropperApi = {
      getCrop: () => store.get().crop,
      getZoom: () => zoomOf(store.get()),
      isReady: () => isReady(store.get()),
      requestZoom(zoom, crop, reason, event) {
        const state = store.get();
        if (zoom === zoomOf(state) && (crop === null || sameRect(crop, state.crop))) return;
        if (!change('zoom', zoom, event ? { reason, event } : { reason })) return;
        if (options().zoom !== undefined || crop === null) return;
        store.set({ crop });
        notify(crop, reason, event);
      },
      bindFrame(el) {
        const measure = () => {
          const rect = el.getBoundingClientRect();
          const frame =
            rect.width > 0 && rect.height > 0 ? { width: rect.width, height: rect.height } : null;
          const now = store.get().frame;
          if (frame?.width === now?.width && frame?.height === now?.height) return;
          // A resize changes only the paint: no zoom, crop or callback (OB-IC7).
          store.set({ frame });
        };
        measure();
        const Observer = el.ownerDocument.defaultView?.ResizeObserver;
        const observer = Observer ? new Observer(measure) : undefined;
        observer?.observe(el);
        return () => observer?.disconnect();
      },
      watchImage(img) {
        let bound = true;
        // A new src replaces the old state at once (DS resets at the change, not at load).
        const follow = () => {
          const src = img.getAttribute('src') ?? '';
          const state = store.get();
          if (src === state.src) return;
          store.set({ src, status: 'loading', natural: null, crop: null });
          if (state.crop) notify(null, 'image-load');
          // The first src asks for nothing, so a controlled first zoom stands (OB-IC11).
          if (state.src !== null) {
            api.requestZoom(clampZoom(state, options().defaultZoom ?? 1), null, 'image-load');
          }
        };
        const loaded = (event?: Event) => {
          follow();
          const natural = { width: img.naturalWidth, height: img.naturalHeight };
          if (!natural.width || !natural.height) return failed(event);
          const state = store.get();
          // Once per src: a re-bind or a repeated load keeps the crop.
          if (state.status === 'loaded') return;
          const crop = cropAt(natural, state.aspectRatio, zoomOf(state), {
            x: natural.width / 2,
            y: natural.height / 2,
          });
          store.set({ natural, status: 'loaded', crop });
          notify(crop, 'image-load', event);
        };
        const failed = (event?: Event) => {
          follow();
          if (store.get().status === 'error') return;
          store.set({ status: 'error', natural: null, crop: null });
          notify(null, 'image-error', event);
        };
        // An image already decoded counts at once when its pixels are this src's (DS
        // `ImageCropperImage.tsx:31-38`: both DOM properties, so a relative src compares resolved).
        const check = () => {
          follow();
          const status = imageStatus(
            img,
            !!(img.getAttribute('src') || img.getAttribute('srcset')),
          );
          if (status === 'error') failed();
          else if (status === 'loaded' && img.currentSrc && img.currentSrc === img.src) loaded();
        };
        check();
        // A browser completes an available image in a microtask after `src` is set (avatar).
        queueMicrotask(() => {
          if (bound && store.get().status === 'loading') check();
        });
        img.addEventListener('load', loaded);
        img.addEventListener('error', failed);
        const observer = new MutationObserver(check);
        observer.observe(img, { attributeFilter: ['src', 'srcset'] });
        return () => {
          bound = false;
          img.removeEventListener('load', loaded);
          img.removeEventListener('error', failed);
          observer.disconnect();
        };
      },
    };
    return api;
  },
  slots: {
    root: {
      role: 'group',
      attrs: (state, view) => {
        const paintNow = painted(state);
        return {
          'aria-label': 'Image cropper',
          'aria-roledescription': 'Image cropper',
          // The loading text whenever not ready, also during a swap and after an error (OB-IC16).
          'aria-description': rootDescription(zoomOf(state), paintNow?.selection ?? null),
          'aria-controls': `${view.id('viewport')} ${view.id('selection')}`,
          'aria-busy': paintNow ? undefined : 'true',
          'data-state': state.status,
          'data-panning': flag(state.panning),
        };
      },
    },
    frame: {
      attrs: state => ({ style: { aspectRatio: String(state.aspectRatio) } }),
      bind: (el, { api }) => api.bindFrame(el),
    },
    viewport: {
      role: 'presentation',
      attrs: (state, view) => {
        const viewport = painted(state)?.viewport;
        return {
          id: view.id('viewport'),
          'data-panning': flag(state.panning),
          style: {
            overflow: 'hidden',
            touchAction: 'none',
            userSelect: 'none',
            ...(viewport && { width: px(viewport.width), height: px(viewport.height) }),
          },
        };
      },
    },
    image: {
      role: 'presentation',
      attrs: (state, view) => {
        const paintNow = painted(state);
        const zoom = zoomOf(state);
        return {
          'aria-hidden': 'true',
          draggable: 'false',
          'data-state': state.src === (view.props.src ?? '') ? state.status : 'loading',
          style: {
            pointerEvents: 'none',
            userSelect: 'none',
            willChange: 'transform',
            ...(paintNow && {
              transform: `matrix(${zoom}, 0, 0, ${zoom}, ${paintNow.offset.x}, ${paintNow.offset.y})`,
            }),
          },
        };
      },
      bind: (el, { api }) => api.watchImage(el as HTMLImageElement),
    },
    selection: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: (state, view) => {
        const paintNow = painted(state);
        const values = selectionValues(state.crop, state.natural, zoomOf(state));
        const text = view.props['aria-valuetext'];
        const rect = paintNow?.selection;
        return {
          id: view.id('selection'),
          tabIndex: paintNow ? 0 : -1,
          'aria-label': 'Position image',
          'aria-roledescription': '2d slider',
          'aria-valuemin': 0,
          'aria-valuenow': values.now,
          'aria-valuemax': values.max,
          'aria-valuetext': typeof text === 'string' ? text : values.text,
          'aria-description': SELECTION_INSTRUCTIONS,
          'aria-disabled': paintNow ? undefined : 'true',
          'data-panning': flag(state.panning),
          style: {
            position: 'absolute',
            touchAction: 'none',
            ...(state.frame ? {} : { visibility: 'hidden' }),
            ...(rect && {
              left: px(rect.x),
              top: px(rect.y),
              width: px(rect.width),
              height: px(rect.height),
            }),
          },
        };
      },
    },
    grid: {
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
  },
});
