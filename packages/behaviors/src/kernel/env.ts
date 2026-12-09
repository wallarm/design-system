// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Where the code runs. Ours: `isIOS` stays in `behaviors/modal.ts` and `isAndroid` in
// `behaviors/shortcut.ts`.

/** Whether a window and a document exist: false on the server. */
const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

/** Whether `el` lays out right to left, from its computed direction. False on the server. */
function isRTL(el: Element | null | undefined) {
  return !!el && isBrowser && getComputedStyle(el).direction === 'rtl';
}

export { isBrowser, isRTL };
