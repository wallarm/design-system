import type { ReactNode } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default';
export type ToastVariant = 'simple' | 'extended';

export interface ToastOptions {
  /** Upsert key: creating with an id that is showing updates that toast. */
  id?: string;
  title?: string;
  /** Forces `extended` (and its longer timer). */
  description?: string;
  /** Default `'info'`; an explicit `undefined` is `'info'` too (O5). */
  type?: ToastType;
  variant?: ToastVariant;
  icon?: ReactNode;
  actions?: ReactNode;
  /** Default true. */
  closable?: boolean;
  /** In ms. Default 5000 (`simple`) or 10000 (`extended`); `Infinity` or `loading` persist. */
  duration?: number;
}

export type ToastUpdateOptions = Omit<ToastOptions, 'id'>;

export interface ToasterApi {
  /** Shows a toast, or updates the one with the same `id`. Returns its id. */
  create(options: ToastOptions): string;
  /**
   * Merges into a toast (`create({ ...toast, ...options })`); recreates it when gone (O7). An absent
   * `duration` keeps the stored one; a present `undefined` takes the type's default.
   */
  update(id: string, options: ToastUpdateOptions): string;
  /** Closes one toast, or every toast without an id. */
  dismiss(id?: string): void;
  isVisible(id: string): boolean;
}
