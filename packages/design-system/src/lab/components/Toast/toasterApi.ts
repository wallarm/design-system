import { defaultToastDuration, sharedToastStore, type ToastStore } from '@wallarm-org/behaviors';

import { toastContent } from './toastContent';
import type { ToasterApi, ToastOptions, ToastUpdateOptions, ToastVariant } from './types';

export const SIMPLE_TOAST_DURATION_MS = 5000;
export const EXTENDED_TOAST_DURATION_MS = 10000;

/** What a toast holds: the options as merged so far, without `id` (the record's). */
export type ToastContent = Omit<ToastOptions, 'id'>;

/** The realm store every lab `Toaster` renders (`wds.toaster@1`). */
export const toastStore: ToastStore = sharedToastStore();

/** A description forces `extended`: `simple` would drop it (DS `resolveToastVariant`). */
export const resolveToastVariant = (
  variant: ToastVariant | undefined,
  description: string | undefined,
): ToastVariant => (description || variant === 'extended' ? 'extended' : 'simple');

/** A closing toast counts as absent (Zag removes it at once): an upsert starts fresh. */
const stored = (id: string) =>
  toastStore.toasts().find(toast => toast.id === id && toast.state === 'open');

/**
 * The lab toaster over the kernel store (R158). `create` is DS `toaster.create`: the duration comes
 * from the variant when not given. `update` is Zag `create({ ...toast, ...data })`.
 */
export const toaster: ToasterApi = {
  create({ id, ...options }) {
    const duration =
      options.duration ??
      (resolveToastVariant(options.variant, options.description) === 'extended'
        ? EXTENDED_TOAST_DURATION_MS
        : SIMPLE_TOAST_DURATION_MS);
    if (id !== undefined) return toaster.update(id, { ...options, duration });
    // Zag: a new toast is `{ type: 'info', ...data }`, an explicit undefined normalised (O5).
    return toastStore.create({ type: options.type ?? 'info', duration, content: options });
  },
  update(id, options: ToastUpdateOptions) {
    const previous = stored(id);
    // An absent key keeps the stored value; a present `undefined` takes the default.
    const type = options.type ?? (previous && !('type' in options) ? previous.type : 'info');
    const duration =
      'duration' in options || !previous
        ? (options.duration ?? defaultToastDuration(type))
        : previous.duration;
    return toastStore.update(id, {
      type,
      duration,
      content: { ...toastContent(previous?.content), ...options },
    });
  },
  dismiss: id => toastStore.dismiss(id),
  isVisible: id => toastStore.isVisible(id),
};

/** The same object as `toaster`, kept for the `useToast()` call sites. */
export const useToast = (): ToasterApi => toaster;
