// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { ImageCrop } from '../../image/cropImage';
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { notify as notifyCallback } from '../../kernel/dispatch';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails, ChangeSource } from '../../kernel/types';
import { imageStatus } from '../avatar/avatarPrimitive';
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

/** @experimental */
export type ImageCropperZoomReason = 'wheel' | 'pinch' | 'zoom-key' | 'image-load' | 'imperative';
/** @experimental */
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

/** @stable */
export interface ImageCropperOptions {
  /** The frame's width / height; finite and above 0. Default 1. */
  aspectRatio?: number;
  /** Clamped to [minZoom, maxZoom]; a non-finite value throws (DS). */
  zoom?: number;
  /** Default 1, clamped. */
  defaultZoom?: number;
  /** Called before the zoom changes; `details.cancel()` keeps it. */
  onZoomChange?: (zoom: number, details: ChangeDetails<ImageCropperZoomReason>) => void;
  /** Default 1; `1 <= minZoom <= maxZoom`, both finite, else `RangeError` (DS). */
  minZoom?: number;
  /** Default 5. */
  maxZoom?: number;
  /** A notification (no `cancel`): once per loaded src, including in the mount commit for a cached image (R196). */
  onCropChange?: (
    crop: ImageCrop | null,
    details: { reason: ImageCropperCropReason; event?: Event; source: ChangeSource },
  ) => void;
  /**
   * @internal The kernel React root's request counter (R195): bumped with every controlled zoom
   * request so the root commits, and the transaction settles, after each one. Not a public prop.
   */
  requests?: number;
}

/** @experimental */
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
  /** Whether a controlled zoom request waits for the owner's next commit. */
  isPending(): boolean;
  /** Asks for `zoom` (and, uncontrolled, writes `crop` with it); `cancel()` writes nothing. */
  requestZoom(
    zoom: number,
    crop: ImageCrop | null,
    reason: ImageCropperZoomReason,
    event?: Event,
  ): void;
  /**
   * Moves the crop to `crop` (source px) at the zoom its width asks, kept to the aspect ratio, the
   * zoom limits and the image (UI SDK c0159a7b `setCrop`, frame mode: the top-left corner stays).
   * Throws a `TypeError` unless x, y, width and height are finite numbers; returns whether it changed.
   */
  setCrop(crop: ImageCrop, reason?: ImageCropperZoomReason): boolean;
  bindFrame(el: HTMLElement): () => void;
  watchImage(img: HTMLImageElement): () => void;
  /** The viewport's wheel (non-passive) and the gesture's cleanup on disconnect. */
  bindViewport(el: HTMLElement): () => void;
  /** The viewport's `pointerdown`: starts a pan, or a pinch with a second pointer (R187). */
  press(event: PointerEvent, viewport: HTMLElement, onSelection: boolean): void;
  /** The selection's `keydown`: zoom keys and arrow nudges. */
  keydown(event: KeyboardEvent, selection: HTMLElement): void;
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
const ZOOM_KEYS = new Map<string, 1 | -1>([
  ['+', 1],
  ['=', 1],
  ['-', -1],
  ['_', -1],
]);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** The ready state's parts, or `null` (every gesture guards on it). */
const readyParts = (state: ImageCropperState) =>
  isReady(state) && state.crop && state.natural && state.frame
    ? { crop: state.crop, natural: state.natural, frame: state.frame, zoom: zoomOf(state) }
    : null;
const centreOf = (crop: ImageCrop) => ({
  x: crop.x + crop.width / 2,
  y: crop.y + crop.height / 2,
});
/** Source px per viewport px at zoom 1. */
const scaleOf = (natural: Size, frame: Size) => natural.width / coverSize(natural, frame).width;

/**
 * Image cropper, frame mode (UI SDK's state and lifecycle, Zag's numbers and ARIA, DS's look): the
 * image pans and zooms under a fixed selection the size of the frame. The state is in source px
 * (R186); the viewport-px paint is derived. Pointer pan and pinch, the wheel and the keys follow
 * R187 / R197; a controlled zoom settles at the commit after each request (R185, R195).
 * @experimental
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
  options: {
    aspectRatio: 'number',
    minZoom: 'number',
    maxZoom: 'number',
    requests: 'number',
    zoom: 'number',
  },
  api: (ctx): ImageCropperApi => {
    const change = createChange(ctx);
    const { store, options } = ctx;
    const notify = (crop: ImageCrop | null, reason: ImageCropperCropReason, event?: Event) =>
      notifyCallback(ctx, 'onCropChange', crop, event ? { reason, event } : { reason });
    // The controlled zoom transaction (R185): a request waits here for the commit after it, and
    // the next request before that commit builds on it, so back-to-back events compound (DS).
    let pending: {
      zoom: number;
      crop: ImageCrop | null;
      reason: ImageCropperCropReason;
      event?: Event;
    } | null = null;
    /** The ready parts a new request starts from: the pending request's zoom and crop over them. */
    const current = () => {
      const ready = readyParts(store.get());
      return ready && pending?.crop ? { ...ready, zoom: pending.zoom, crop: pending.crop } : ready;
    };
    /** Writes a moved crop (zoom unchanged) and notifies; a pan or nudge drops a pending request. */
    const move = (crop: ImageCrop, reason: ImageCropperCropReason, event: Event) => {
      pending = null;
      if (sameRect(crop, store.get().crop)) return;
      store.set({ crop });
      notify(crop, reason, event);
    };

    // The gesture (R187): the viewport-pressed pointers in client px, followed on the document
    // with no capture (Zag). `pan.crop` null means "rebased: take the crop in effect at the next
    // move", so a wheel, key or nudge during a pan (OB-IC15) never jumps, also once a controlled
    // zoom lands a commit later (UI SDK `begin()`).
    const pointers = new Map<number, Point>();
    let pan: { start: Point; crop: ImageCrop | null; last: Point } | null = null;
    let pinch: { distance: number; midpoint: Point } | null = null;
    let stop: (() => void) | undefined;
    const rebase = () => {
      if (pan) pan = { start: pan.last, crop: null, last: pan.last };
    };
    const end = () => {
      stop?.();
      stop = undefined;
      pointers.clear();
      pan = null;
      pinch = null;
      const { panning, pinching } = store.get();
      if (panning || pinching) store.set({ panning: false, pinching: false });
    };
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return a && b
        ? { distance: Math.hypot(b.x - a.x, b.y - a.y), midpoint: midpoint(a, b) }
        : null;
    };
    /** A source point under a client point, against the live viewport rect (OB-IC5, OB-IC13). */
    const sourceAt = (
      client: Point,
      viewport: HTMLElement,
      ready: NonNullable<ReturnType<typeof readyParts>>,
    ) => {
      const rect = viewport.getBoundingClientRect();
      return viewportToSource(
        { x: client.x - rect.left, y: client.y - rect.top },
        ready.crop,
        ready.zoom,
        ready.natural,
        ready.frame,
      );
    };

    // Settles each commit (R195): runs after `setOptions` in the root's layout effect, never in
    // `sync`, so it fires once per commit (also under StrictMode) and can see the previous options.
    ctx.onConnect(() => {
      let previous = { zoom: zoomOf(store.get()), aspectRatio: store.get().aspectRatio };
      const stop = ctx.onOptions(() => {
        const state = store.get();
        const was = previous;
        const asked = pending;
        previous = { zoom: zoomOf(state), aspectRatio: state.aspectRatio };
        pending = null;
        // Any crop written here rebases a pan in progress, so its size follows the zoom and aspect.
        const write = (next: ImageCrop, reason: ImageCropperCropReason, event?: Event) => {
          store.set({ crop: next });
          rebase();
          notify(next, reason, event);
        };
        const { crop, natural, aspectRatio } = state;
        const zoom = previous.zoom;
        if (asked && !asked.crop) {
          // A source change: an image that loaded before this commit (a cached src) gets its one
          // crop here, at the zoom the owner committed, accepted or not (R186).
          if (state.status !== 'loaded' || crop || !natural) return;
          const middle = { x: natural.width / 2, y: natural.height / 2 };
          const loadCrop = cropAt(natural, aspectRatio, zoom, middle);
          write(loadCrop, 'image-load', asked.event);
          return;
        }
        if (aspectRatio !== was.aspectRatio) {
          // Re-centred at the zoom in force, with no zoom reset (OB-IC7).
          if (!crop || !natural) return;
          const centred = cropAt(natural, aspectRatio, zoom, centreOf(crop));
          write(centred, 'aspect-ratio-change');
          return;
        }
        if (asked?.crop && zoom === asked.zoom) {
          // Accepted: the request's anchored crop lands.
          write(asked.crop, asked.reason, asked.event);
          return;
        }
        // Unchanged is a rejection (or nothing happened): nothing moves. Uncontrolled, the zoom only
        // moves with its own crop.
        if (options().zoom === undefined || zoom === was.zoom || !crop || !natural) return;
        // Behavior: Zag SET_ZOOM (machine.mjs:665-671): any other controlled value, about the centre.
        const scaled = zoomAbout(crop, natural, aspectRatio, zoom, centreOf(crop));
        write(scaled, 'zoom-input');
      });
      return () => {
        stop();
        pending = null;
      };
    });

    const api: ImageCropperApi = {
      getCrop: () => store.get().crop,
      getZoom: () => zoomOf(store.get()),
      isReady: () => isReady(store.get()),
      isPending: () => pending !== null,
      setCrop(crop, reason = 'imperative') {
        // UI SDK c0159a7b: a crop from outside the types, like an agent's, would turn every edge
        // into NaN.
        if (
          !crop ||
          typeof crop !== 'object' ||
          !(['x', 'y', 'width', 'height'] as const).every(edge => Number.isFinite(crop[edge]))
        ) {
          throw new TypeError('A crop has a number for each of x, y, width and height.');
        }
        const ready = current();
        if (!ready || crop.width <= 0) return false;
        const state = store.get();
        const full = fullCrop(ready.natural, state.aspectRatio);
        // The width it has keeps the zoom it has: `full / (full / zoom)` can miss `zoom` by a bit.
        const zoom =
          crop.width === ready.crop.width ? ready.zoom : clampZoom(state, full.width / crop.width);
        const next = clampCrop(
          { x: crop.x, y: crop.y, width: full.width / zoom, height: full.height / zoom },
          ready.natural,
        );
        if (zoom === ready.zoom && sameRect(next, ready.crop)) return false;
        if (zoom === ready.zoom) {
          pending = null;
          store.set({ crop: next });
          rebase();
          notify(next, reason);
        } else api.requestZoom(zoom, next, reason);
        return true;
      },
      requestZoom(zoom, crop, reason, event) {
        const state = store.get();
        const base = pending ?? { zoom: zoomOf(state), crop: state.crop };
        if (zoom === base.zoom && (crop === null || sameRect(crop, base.crop))) return;
        const details = event ? { reason, event } : { reason };
        if (options().zoom !== undefined) {
          // Controlled: settled at the commit after this request (the onOptions listener below).
          // Back to the committed zoom while another request waits still asks the owner, as DS does.
          const before = pending;
          const force = before !== null && zoom !== before.zoom;
          pending = { zoom, crop, ...details };
          if (!change('zoom', zoom, details, force)) pending = before;
          return;
        }
        // Uncontrolled with no crop (an agent's `setZoom`): resize the crop about its centre, so
        // the crop and the zoom move together.
        const ready = crop === null ? current() : null;
        if (!change('zoom', zoom, details)) return;
        const next = ready
          ? zoomAbout(
              ready.crop,
              ready.natural,
              store.get().aspectRatio,
              zoomOf(store.get()),
              centreOf(ready.crop),
            )
          : crop;
        if (next === null) return;
        store.set({ crop: next });
        notify(next, reason, event);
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
          end();
          pending = null;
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
          // A source-change request still open: its commit computes the crop (onOptions above).
          const waiting = pending !== null && pending.crop === null;
          // Once per src: a re-bind or a repeated load keeps the crop.
          if (state.status === 'loaded' && (state.crop || waiting)) return;
          if (waiting && pending) {
            if (event) pending = { ...pending, event };
            store.set({ natural, status: 'loaded' });
            return;
          }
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
      bindViewport(el) {
        // Behavior: Zag wheel (machine.mjs:725-739, :460-536): ±0.1 by sign at the pointer,
        // always prevented; a deltaX-only wheel does nothing (OB-IC3).
        const wheel = (event: WheelEvent) => {
          event.preventDefault();
          const ready = current();
          if (!ready || event.deltaY === 0) return;
          const { minZoom, maxZoom, aspectRatio } = store.get();
          const next = stepZoom(ready.zoom, event.deltaY < 0 ? 1 : -1, minZoom, maxZoom);
          const anchor = sourceAt({ x: event.clientX, y: event.clientY }, el, ready);
          api.requestZoom(
            next,
            zoomAbout(ready.crop, ready.natural, aspectRatio, next, anchor),
            'wheel',
            event,
          );
          rebase();
        };
        // React wheel listeners are passive, so it is native.
        el.addEventListener('wheel', wheel, { passive: false });
        return () => {
          el.removeEventListener('wheel', wheel);
          end();
        };
      },
      press(event, viewport, onSelection) {
        if (!isReady(store.get())) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        const point = { x: event.clientX, y: event.clientY };
        if (pointers.size === 1 && !pinch && !pointers.has(event.pointerId)) {
          // A second pointer on the viewport ends the pan and starts a pinch (OB-IC15).
          pointers.set(event.pointerId, point);
          pan = null;
          pinch = spread();
          store.set({ panning: false, pinching: true });
        } else if (pointers.size === 0 && event.isPrimary !== false) {
          pointers.set(event.pointerId, point);
          pan = { start: point, crop: store.get().crop, last: point };
          store.set({ panning: true });
          const doc = viewport.ownerDocument;
          const follow = (moved: PointerEvent) => {
            if (!pointers.has(moved.pointerId)) return;
            const at = { x: moved.clientX, y: moved.clientY };
            pointers.set(moved.pointerId, at);
            // A pinch builds on a pending controlled request, as the wheel and keys do (R185).
            const ready = pan ? readyParts(store.get()) : current();
            if (!ready) return;
            const s = scaleOf(ready.natural, ready.frame);
            if (pan) {
              pan.last = at;
              pan.crop ??= ready.crop;
              const delta = { x: at.x - pan.start.x, y: at.y - pan.start.y };
              move(panBy(pan.crop, ready.natural, delta, s, ready.zoom), 'drag', moved);
            } else if (pinch) {
              // Behavior: Zag pinch (machine.mjs:540-578), anchored at the live midpoint.
              const now = spread();
              if (!now) return;
              const { minZoom, maxZoom, aspectRatio } = store.get();
              const next = pinchZoom(ready.zoom, now.distance, pinch.distance, minZoom, maxZoom);
              const crop = pinchStep(
                ready.crop,
                ready.natural,
                aspectRatio,
                ready.zoom,
                next,
                sourceAt(now.midpoint, viewport, ready),
                { x: now.midpoint.x - pinch.midpoint.x, y: now.midpoint.y - pinch.midpoint.y },
                s,
              );
              // A pan-only step during a pending request extends that request instead.
              if (next === ready.zoom && !pending) move(crop, 'pinch', moved);
              else api.requestZoom(next, crop, 'pinch', moved);
              // Stored on every move, so sub-threshold steps never add up to a zoom (Zag).
              pinch = now;
            }
          };
          // A lift ends a pinch too: the remaining finger does not pan until a new press.
          const up = (lifted: PointerEvent) => {
            if (pointers.has(lifted.pointerId)) end();
          };
          // The window losing focus ends it like a pointercancel, where it is: the release can
          // then happen where the page never hears it (UI SDK 3e5593a0).
          const view = doc.defaultView ?? window;
          doc.addEventListener('pointermove', follow);
          doc.addEventListener('pointerup', up);
          doc.addEventListener('pointercancel', up);
          view.addEventListener('blur', end);
          stop = () => {
            doc.removeEventListener('pointermove', follow);
            doc.removeEventListener('pointerup', up);
            doc.removeEventListener('pointercancel', up);
            view.removeEventListener('blur', end);
          };
        } else {
          return;
        }
        // Zag's selection prevents its press (connect.mjs:271-275); here, after the pan starts.
        if (onSelection) event.preventDefault();
      },
      keydown(event, selection) {
        const ready = current();
        if (event.defaultPrevented || !ready) return;
        const { minZoom, maxZoom, aspectRatio } = store.get();
        const direction = ZOOM_KEYS.get(event.key);
        if (direction) {
          // Browser zoom shortcuts pass through (OB-IC4).
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          const next = stepZoom(ready.zoom, direction, minZoom, maxZoom);
          api.requestZoom(
            next,
            zoomAbout(ready.crop, ready.natural, aspectRatio, next, centreOf(ready.crop)),
            'zoom-key',
            event,
          );
        } else {
          const rtl = getComputedStyle(selection).direction === 'rtl';
          const delta = nudge(event, rtl);
          if (!delta) return;
          // A nudge moves the committed crop and drops a pending request (R185).
          const at = readyParts(store.get()) ?? ready;
          const s = scaleOf(at.natural, at.frame);
          move(panBy(at.crop, at.natural, delta, s, at.zoom), 'step-key', event);
        }
        event.preventDefault();
        rebase();
      },
    };
    return api;
  },
  agent: {
    actions: {
      setZoom: (api, zoom: number) => api.requestZoom(zoom, null, 'imperative'),
      // Ours: a zoom change on a controlled zoom lands only if the owner commits it, so the action
      // waits for that commit and rejects when the crop stayed. It checks on every task, not every
      // frame, so a prompt commit's rejection lands inside the bridge's two-frame wait. The bridge
      // reads a rejection only in that wait: an owner that commits later than that (the wait runs
      // up to a second) fails as the page's unhandled error, not as the step's.
      setCrop: (api, crop: ImageCrop) => {
        const before = api.getCrop();
        if (!api.setCrop(crop) || !api.isPending()) return api.getCrop() !== before;
        return (async () => {
          const until = Date.now() + 1000;
          while (api.isPending() && Date.now() < until) {
            await new Promise(resolve => setTimeout(resolve));
          }
          if (sameRect(api.getCrop(), before)) {
            throw new Error('the owner of the zoom kept it, so the crop stayed.');
          }
        })();
      },
    },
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
      on: {
        pointerdown: (event, { api, el, id }) => {
          const selection = el.ownerDocument.getElementById(id('selection'));
          const { target } = event;
          api.press(
            event,
            el,
            !!selection && target instanceof viewOf(el).Node && selection.contains(target),
          );
        },
      },
      bind: (el, { api }) => api.bindViewport(el),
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
      bind: (el, { api }) =>
        el instanceof viewOf(el).HTMLImageElement ? api.watchImage(el) : undefined,
    },
    selection: {
      role: 'slider',
      focus: 'tab-stop',
      on: {
        // Only focuses (DS `ImageCropperSelection.tsx:31-42`); the viewport starts the pan (R197).
        pointerdown: (event, { el, store }) => {
          if (isReady(store.get()) && event.button === 0 && event.isPrimary !== false) {
            el.focus({ preventScroll: true });
          }
        },
        keydown: (event, { api, el }) => api.keydown(event, el),
      },
      attrs: (state, view) => {
        const paintNow = painted(state);
        const values = selectionValues(state.crop, state.natural, zoomOf(state));
        const rect = paintNow?.selection;
        return {
          id: view.id('selection'),
          tabIndex: paintNow ? 0 : -1,
          'aria-label': 'Position image',
          'aria-roledescription': '2d slider',
          'aria-valuemin': 0,
          'aria-valuenow': values.now,
          'aria-valuemax': values.max,
          'aria-valuetext': values.text,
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
