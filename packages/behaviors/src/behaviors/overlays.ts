// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The overlay host: a registry of overlays opened imperatively from anywhere,
// like `toast()` and `confirm()`, and later sheets. Each framework has one host
// component that the app mounts once. It renders every entry by its type.
// Core never renders anything itself. Today the toast region is the only host.
import { DEV } from '../kernel/dev';

/**
 * One overlay a host renders.
 * @experimental
 */
export type OverlayEntry = {
  /** Unique within its registry. */
  id: string;
  /** What kind of overlay it is, which picks the component that renders it, like `"toaster"`. */
  type: string;
  /** What the renderer needs, like the toast it shows. */
  data: unknown;
};

/**
 * A registry of overlays, from `createOverlays()`.
 * @experimental
 */
export type Overlays = {
  /**
   * Adds an overlay for the hosts to render. Returns its id; pass it to
   * `unmount()` once the overlay has finished closing. `rendered` says
   * whether something else already shows it, like a region the app placed,
   * so development builds don't warn about a missing host.
   */
  mount(type: string, data: unknown, rendered?: () => boolean): string;
  /** Removes an overlay. */
  unmount(id: string): void;
  /** The overlays to render, oldest first. The same array until something changes. */
  entries(): readonly OverlayEntry[];
  /** Calls `listener` whenever an overlay is added or removed. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
  /** Counts a host that renders this registry. Hosts call it while mounted. Returns a release. */
  attachHost(): () => void;
  /** Whether a host is mounted to render the overlays. */
  hasHost(): boolean;
};

let count = 0;

/**
 * Creates a registry of overlays. Most apps use the shared `overlays`; a
 * separate one is for a separate host, like one inside an iframe.
 * @experimental
 */
export function createOverlays(): Overlays {
  // Replaced on every change, so a framework can compare snapshots by identity.
  let entries: readonly OverlayEntry[] = [];
  const listeners = new Set<() => void>();
  let hosts = 0;

  const notify = () => {
    for (const listener of listeners) listener();
  };

  function unmount(id: string) {
    const next = entries.filter(entry => entry.id !== id);
    if (next.length === entries.length) {
      return;
    }
    entries = next;
    notify();
  }

  return {
    mount(type, data, rendered) {
      const id = `${type}-${++count}`;
      entries = [...entries, { id, type, data }];
      notify();
      // A host that mounts in the same task, like during hydration, still counts.
      if (DEV && typeof window !== 'undefined') {
        setTimeout(() => {
          if (!hosts && !rendered?.() && entries.some(entry => entry.id === id)) {
            // biome-ignore lint/suspicious/noConsole: dev-only missing-host warning
            console.warn(`[behaviors] A ${type} opened, but no host renders it.`);
          }
        }, 1000);
      }
      return id;
    },
    unmount,
    entries: () => entries,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    attachHost() {
      hosts++;
      let attached = true;
      return () => {
        if (attached) {
          hosts--;
        }
        attached = false;
      };
    },
    hasHost: () => hosts > 0,
  };
}

/**
 * The shared registry the shared toaster opens into. One per realm, even when
 * two copies of the package load on one page.
 * @experimental
 */
export const overlays = ((globalThis as Record<symbol, unknown>)[
  Symbol.for('wallarm.overlays@1')
] ??= createOverlays()) as Overlays;
