// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { createChange } from '../../kernel/createChange';
import { definePrimitive } from '../../kernel/definePrimitive';
import { viewOf } from '../../kernel/narrow';
import type { ChangeDetails } from '../../kernel/types';

/** @experimental */
export type AvatarStatus = 'loading' | 'loaded' | 'error';
/** @experimental */
export type AvatarReason = 'image-load' | 'image-error';

/** @experimental */
export interface AvatarOptions {
  /** Called on a change into `loaded` or `error` (Zag's table); never for `loading`, nor on a repeat. */
  onStatusChange?: (status: 'loaded' | 'error', details: ChangeDetails<AvatarReason>) => void;
}

/** @experimental */
export interface AvatarState {
  /** Starts `loading`; there is no `idle` (Zag). */
  status: AvatarStatus;
}

/** @experimental */
export interface AvatarApi {
  getStatus(): AvatarStatus;
  /** Follows an `<img>`: its status now, its `load`/`error`, and a `src`/`srcset` change. */
  watchImage(img: HTMLImageElement): () => void;
}

/**
 * An image's status right now, without waiting for an event: one without a source has failed; a
 * complete one loaded when it has a natural size (Zag's width and height check), else broke.
 */
export function imageStatus(
  img: Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'naturalHeight'>,
  hasSource: boolean,
): AvatarStatus {
  if (!hasSource) return 'error';
  if (!img.complete) return 'loading';
  return img.naturalWidth && img.naturalHeight ? 'loaded' : 'error';
}

const hasSource = (img: HTMLImageElement) =>
  !!(img.getAttribute('src') || img.getAttribute('srcset'));

/**
 * Avatar image status (UI SDK's watcher, Zag's rules): checked at bind, so an image already decoded
 * never shows the fallback; a `src`/`srcset` change goes back to `loading` and checks again (a
 * removed `src` fires no event); an image leaving the page sets `error` with no callback. The image
 * and the fallback both stay mounted and toggle `hidden` / `data-state`.
 * @experimental
 */
export const avatar = definePrimitive({
  name: 'avatar',
  state: (_options: AvatarOptions): AvatarState => ({ status: 'loading' }),
  controlled: [],
  api: (ctx): AvatarApi => {
    const change = createChange(ctx);
    const { store } = ctx;
    const bound = new Set<HTMLImageElement>();
    const settle = (status: AvatarStatus, event?: Event) => {
      if (status === 'loading') store.set({ status });
      else {
        change('status', status, {
          reason: status === 'loaded' ? 'image-load' : 'image-error',
          event,
        });
      }
    };
    return {
      getStatus: () => store.get().status,
      watchImage(img) {
        bound.add(img);
        const check = () => settle(imageStatus(img, hasSource(img)));
        check();
        // A browser completes an available (data: or cached) image in a microtask after `src` is
        // set, after this bind; check again then, as Zag's machine does on start, so that image
        // never paints a fallback frame. Its later load event is a repeat (no second callback).
        queueMicrotask(() => {
          if (bound.has(img) && store.get().status === 'loading') check();
        });
        const onLoad = (event: Event) => settle('loaded', event);
        const onError = (event: Event) => settle('error', event);
        img.addEventListener('load', onLoad);
        img.addEventListener('error', onError);
        // As Zag's `src.change` → `loading`, whose entry action checks the image at once.
        const observer = new MutationObserver(() => {
          store.set({ status: 'loading' });
          check();
        });
        observer.observe(img, { attributeFilter: ['src', 'srcset'] });
        return () => {
          img.removeEventListener('load', onLoad);
          img.removeEventListener('error', onError);
          observer.disconnect();
          bound.delete(img);
          // StrictMode and a moved element bind again in the same task.
          queueMicrotask(() => {
            if (bound.size === 0) store.set({ status: 'error' });
          });
        };
      },
    };
  },
  agent: { read: state => ({ status: state.status }) },
  slots: {
    root: {},
    image: {
      attrs: ({ status }) => ({
        hidden: status === 'loaded' ? undefined : true,
        'data-state': status === 'loaded' ? 'visible' : 'hidden',
      }),
      bind: (el, { api }) =>
        el instanceof viewOf(el).HTMLImageElement ? api.watchImage(el) : undefined,
    },
    fallback: {
      attrs: ({ status }) => ({
        hidden: status === 'loaded' ? true : undefined,
        'data-state': status === 'loaded' ? 'hidden' : 'visible',
      }),
    },
  },
});
